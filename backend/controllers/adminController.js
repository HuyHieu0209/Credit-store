const { supabaseAdmin } = require('../config/supabase');
const { normalizePackage } = require('../utils/packageHelper');

// 1. Màn hình 10: Tổng quan Dashboard & toàn bộ dữ liệu quản trị
async function getAdminOverview(req, res) {
  try {
    // 1. Danh sách người dùng
    const { data: profiles, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (profErr) throw profErr;

    // 2. Danh sách tất cả các gói credit (kể cả gói tạm ẩn)
    const { data: rawPackages, error: pkgErr } = await supabaseAdmin
      .from('credit_packages')
      .select('*')
      .order('price', { ascending: true });

    if (pkgErr) throw pkgErr;
    const packages = (rawPackages || []).map(normalizePackage);

    // 3. Danh sách tất cả đơn hàng trên hệ thống
    const { data: rawOrders, error: ordErr } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(title), profiles(full_name, email)')
      .order('created_at', { ascending: false });

    if (ordErr) throw ordErr;
    const orders = (rawOrders || []).map((o) => ({
      ...o,
      package_name: o.credit_packages?.title || 'Gói credit',
      quantity: 1,
      credits_amount: o.credits_granted,
      amount_vnd: o.amount,
      user_name: o.profiles?.full_name || 'Khách hàng',
      user_email: o.profiles?.email || '—',
      transfer_content: `SEVQR ${o.order_code}`,
    }));

    // 4. Danh sách tất cả giao dịch biến động credit (sổ cái toàn hệ thống)
    const { data: rawTxns, error: txnErr } = await supabaseAdmin
      .from('credit_transactions')
      .select('*, profiles(full_name, email), orders(order_code, package_id, credit_packages(title))')
      .order('created_at', { ascending: false });

    if (txnErr) throw txnErr;
    const transactions = (rawTxns || []).map((t) => {
      const delta = Number(t.credits_delta || 0);
      const isCreditIn = delta >= 0;
      const pkgTitle = t.orders?.credit_packages?.title || 'gói credit';
      const orderCode = t.orders?.order_code || '';
      const defaultDesc = t.description || (isCreditIn
        ? `Nạp thành công ${pkgTitle}${orderCode ? ` (${orderCode})` : ''}`
        : 'Sử dụng dịch vụ credit');

      return {
        id: t.id,
        user_id: t.user_id,
        user_name: t.profiles?.full_name || 'Người dùng',
        user_email: t.profiles?.email || '',
        order_id: t.order_id,
        order_code: orderCode,
        type: isCreditIn ? 'credit_in' : 'credit_out',
        amount: Math.abs(delta),
        description: defaultDesc,
        created_at: t.created_at,
      };
    });

    return res.json({
      profiles: profiles || [],
      packages,
      orders,
      transactions,
    });
  } catch (err) {
    console.error('Lỗi lấy dữ liệu Admin Overview:', err);
    return res.status(500).json({ error: 'Không thể tải dữ liệu quản trị: ' + err.message });
  }
}

// 2. Màn hình 11: Tạo gói credit mới
async function createPackage(req, res) {
  const { name, title, target_audience, description, credits, price_vnd, price, is_active } = req.body;

  const pkgTitle = (name || title || '').trim();
  const pkgDesc = (target_audience || description || '').trim() || 'Gói nạp credit tiêu chuẩn';
  const numCredits = Number(credits);
  const numPrice = Number(price_vnd ?? price);

  if (!pkgTitle) return res.status(400).json({ error: 'Tên gói credit không được để trống.' });
  if (isNaN(numCredits) || numCredits <= 0) return res.status(400).json({ error: 'Số credit phải lớn hơn 0.' });
  if (isNaN(numPrice) || numPrice < 1000) return res.status(400).json({ error: 'Giá bán phải tối thiểu 1.000₫.' });

  try {
    const newRecord = {
      title: pkgTitle,
      description: pkgDesc,
      credits: numCredits,
      price: numPrice,
      is_active: is_active ?? true,
      created_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from('credit_packages')
      .insert(newRecord)
      .select('*')
      .single();

    if (error) throw error;
    return res.status(201).json({ success: true, package: normalizePackage(data) });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi tạo gói credit: ' + err.message });
  }
}

// 3. Màn hình 11: Chỉnh sửa gói credit
async function updatePackage(req, res) {
  const { id } = req.params;
  const { name, title, target_audience, description, credits, price_vnd, price, is_active } = req.body;

  const updates = {};
  if (name !== undefined || title !== undefined) updates.title = (name || title || '').trim();
  if (target_audience !== undefined || description !== undefined) updates.description = (target_audience || description || '').trim();
  if (credits !== undefined) updates.credits = Number(credits);
  if (price_vnd !== undefined || price !== undefined) updates.price = Number(price_vnd ?? price);
  if (is_active !== undefined) updates.is_active = Boolean(is_active);

  try {
    const { data, error } = await supabaseAdmin
      .from('credit_packages')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return res.json({ success: true, package: normalizePackage(data) });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi cập nhật gói credit: ' + err.message });
  }
}

// 4. Màn hình 11: Bật / Tắt mở bán gói credit
async function togglePackage(req, res) {
  const { id } = req.params;

  try {
    const { data: pkg, error: findErr } = await supabaseAdmin
      .from('credit_packages')
      .select('id, is_active')
      .eq('id', id)
      .single();

    if (findErr || !pkg) return res.status(404).json({ error: 'Không tìm thấy gói credit.' });

    const nextStatus = !pkg.is_active;
    const { error: updateErr } = await supabaseAdmin
      .from('credit_packages')
      .update({ is_active: nextStatus })
      .eq('id', id);

    if (updateErr) throw updateErr;
    return res.json({ success: true, is_active: nextStatus });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi thay đổi trạng thái gói: ' + err.message });
  }
}

// 5. Màn hình 12: Điều chỉnh số dư credit người dùng thủ công
async function adjustUserCredits(req, res) {
  const { userId } = req.params;
  const { delta, reason } = req.body;

  const numDelta = Number(delta);
  if (isNaN(numDelta) || numDelta === 0) {
    return res.status(400).json({ error: 'Số lượng credit điều chỉnh phải khác 0.' });
  }

  try {
    // 1. Kiểm tra tài khoản người dùng
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance, full_name, email')
      .eq('id', userId)
      .single();

    if (profErr || !profile) {
      return res.status(404).json({ error: 'Không tìm thấy người dùng này.' });
    }

    const currentBalance = Number(profile.credit_balance || 0);
    const newBalance = Math.max(0, currentBalance + numDelta);
    const now = new Date().toISOString();
    const actionDesc = (reason || '').trim() || (numDelta > 0 ? 'Admin cộng credit thủ công' : 'Admin trừ credit thủ công');

    // 2. Cập nhật số dư profiles
    const { error: updateErr } = await supabaseAdmin
      .from('profiles')
      .update({ credit_balance: newBalance })
      .eq('id', userId);

    if (updateErr) throw updateErr;

    // 3. Ghi vào sổ cái credit_transactions (order_id = null)
    const { data: txn, error: txnErr } = await supabaseAdmin
      .from('credit_transactions')
      .insert({
        user_id: userId,
        order_id: null,
        credits_delta: numDelta,
        description: actionDesc,
        created_at: now,
      })
      .select('*')
      .single();

    if (txnErr) {
      console.error('Lỗi ghi sổ cái khi điều chỉnh credit:', txnErr);
    }

    return res.json({
      success: true,
      message: `Đã ${numDelta > 0 ? 'cộng' : 'trừ'} ${Math.abs(numDelta)} credits cho tài khoản.`,
      newBalance,
      transaction: txn,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi điều chỉnh credit: ' + err.message });
  }
}

// 6. Màn hình 13: Duyệt thu đơn hàng chờ và cộng credit (Đối soát thủ công)
async function approveOrder(req, res) {
  const { orderId } = req.params;

  try {
    const { data: order, error: ordErr } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(title)')
      .eq('id', orderId)
      .single();

    if (ordErr || !order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng cần duyệt.' });

    if (order.status === 'paid') {
      return res.json({ success: true, message: 'Đơn hàng này đã được thanh toán trước đó.' });
    }

    const paidAt = new Date().toISOString();

    // 1. Cập nhật đơn hàng
    await supabaseAdmin
      .from('orders')
      .update({ status: 'paid', paid_at: paidAt })
      .eq('id', order.id);

    // 2. Lấy profile và cộng credit
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance')
      .eq('id', order.user_id)
      .single();

    const currentBalance = Number(profile?.credit_balance || 0);
    const creditsToAdd = Number(order.credits_granted || 0);
    const newBalance = currentBalance + creditsToAdd;

    await supabaseAdmin
      .from('profiles')
      .update({ credit_balance: newBalance })
      .eq('id', order.user_id);

    // 3. Ghi vào credit_transactions
    await supabaseAdmin
      .from('credit_transactions')
      .insert({
        user_id: order.user_id,
        order_id: order.id,
        credits_delta: creditsToAdd,
        description: `Admin đối soát & duyệt đơn ${order.order_code} (${order.credit_packages?.title || 'gói credit'})`,
        created_at: paidAt,
      });

    return res.json({
      success: true,
      message: `Duyệt thu thành công đơn ${order.order_code}! Đã cộng +${creditsToAdd} credits cho khách hàng.`,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi duyệt đơn hàng: ' + err.message });
  }
}

// 7. Màn hình 13: Hủy đơn hàng chờ
async function cancelOrder(req, res) {
  const { orderId } = req.params;

  try {
    const { data: order, error: ordErr } = await supabaseAdmin
      .from('orders')
      .update({ status: 'failed' })
      .eq('id', orderId)
      .select('*')
      .single();

    if (ordErr || !order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng để hủy.' });

    return res.json({ success: true, message: `Đã hủy đơn hàng ${order.order_code}.` });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi hủy đơn hàng: ' + err.message });
  }
}

module.exports = {
  getAdminOverview,
  createPackage,
  updatePackage,
  togglePackage,
  adjustUserCredits,
  approveOrder,
  cancelOrder,
};
