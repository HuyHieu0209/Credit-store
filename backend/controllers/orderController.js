const { supabaseAdmin } = require('../config/supabase');
const { normalizePackage } = require('../utils/packageHelper');

// 1. Tạo đơn hàng mua credit
async function createOrder(req, res) {
  const { packageId, quantity = 1, buyerName, buyerEmail } = req.body;

  if (!packageId) {
    return res.status(400).json({ error: 'Vui lòng chọn gói credit cần mua.' });
  }

  const numQuantity = Math.max(1, parseInt(quantity, 10) || 1);

  try {
    // 1. Kiểm tra gói credit trong database
    const { data: pkg, error: pkgError } = await supabaseAdmin
      .from('credit_packages')
      .select('*')
      .eq('id', packageId)
      .eq('is_active', true)
      .maybeSingle();

    if (pkgError || !pkg) {
      return res.status(404).json({ error: 'Gói credit không tồn tại hoặc đã tạm dừng bán.' });
    }

    // 2. Xác định tài khoản mua (user_id)
    let userId = req.user?.id;

    if (!userId && buyerEmail) {
      const cleanEmail = buyerEmail.trim().toLowerCase();
      const { data: userProfile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (userProfile) {
        userId = userProfile.id;
      }
    }

    if (!userId) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập trước khi tạo đơn hàng.' });
    }

    // 3. Tính toán tổng tiền và số credits
    const totalPrice = pkg.price * numQuantity;
    const totalCredits = pkg.credits * numQuantity;
    const orderCode = `DH${Date.now().toString().slice(-8)}`;

    // 4. Tạo bản ghi đơn hàng trong bảng orders
    const newOrder = {
      order_code: orderCode,
      user_id: userId,
      package_id: pkg.id,
      amount: totalPrice,
      credits_granted: totalCredits,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    const { data: createdOrder, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert(newOrder)
      .select('*')
      .single();

    if (orderError) {
      console.error('Lỗi tạo đơn hàng trong orders:', orderError);
      return res.status(500).json({ error: 'Không thể tạo đơn hàng: ' + orderError.message });
    }

    // 5. Nội dung chuyển khoản QR SePay
    const transferContent = `SEVQR ${orderCode}`;

    return res.status(201).json({
      success: true,
      message: 'Tạo đơn hàng thành công!',
      order: {
        ...createdOrder,
        package_name: pkg.title,
        quantity: numQuantity,
        transfer_content: transferContent,
        buyer_name: buyerName || req.user?.user_metadata?.full_name || 'Khách hàng',
        buyer_email: buyerEmail || req.user?.email,
      },
      package: normalizePackage(pkg),
    });
  } catch (err) {
    console.error('Lỗi xử lý tạo đơn hàng:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi tạo đơn hàng.' });
  }
}

// 2. Lấy danh sách đơn hàng của người dùng hiện tại
async function getOrders(req, res) {
  try {
    const { data: orders, error } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(title), profiles(full_name, email)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: `Không thể tải đơn hàng: ${error.message}` });

    return res.json({
      orders: (orders || []).map((order) => ({
        ...order,
        package_name: order.credit_packages?.title || 'Gói credit',
        quantity: 1,
        credits_amount: order.credits_granted,
        amount_vnd: order.amount,
        user_name: order.profiles?.full_name || req.user.user_metadata?.full_name || req.user.email,
        user_email: order.profiles?.email || req.user.email,
        transfer_content: `SEVQR ${order.order_code}`,
      })),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi tải danh sách đơn hàng.' });
  }
}

// 3. Lấy chi tiết một đơn hàng theo ID hoặc order_code
async function getOrderById(req, res) {
  const { id } = req.params;
  try {
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(*), profiles(full_name, email)')
      .or(`id.eq.${id},order_code.eq.${id}`)
      .maybeSingle();

    if (error || !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    }

    const formattedOrder = {
      ...order,
      package_name: order.credit_packages?.title || 'Gói credit',
      quantity: 1,
      credits_amount: order.credits_granted,
      amount_vnd: order.amount,
      user_name: order.profiles?.full_name || 'Khách hàng',
      user_email: order.profiles?.email,
      transfer_content: `SEVQR ${order.order_code}`,
    };

    return res.json({ order: formattedOrder });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi truy vấn đơn hàng.' });
  }
}

// 4. Xác nhận thanh toán đơn hàng (Chế độ mô phỏng / Sandbox SePay & Demo UI)
async function confirmPayment(req, res) {
  const { id } = req.params;

  try {
    // 1. Tìm đơn hàng
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(title, credits)')
      .or(`id.eq.${id},order_code.eq.${id}`)
      .maybeSingle();

    if (orderErr || !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    }

    if (order.status === 'paid') {
      return res.json({
        success: true,
        message: 'Đơn hàng này đã được thanh toán trước đó.',
        order: {
          ...order,
          package_name: order.credit_packages?.title || 'Gói credit',
          transfer_content: `SEVQR ${order.order_code}`,
        },
      });
    }

    // 2. Lấy số dư hiện tại của người dùng
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance, full_name, email')
      .eq('id', order.user_id)
      .single();

    if (profErr || !profile) {
      return res.status(404).json({ error: 'Không tìm thấy hồ sơ người dùng nhận credit.' });
    }

    const currentBalance = Number(profile.credit_balance || 0);
    const creditsToAdd = Number(order.credits_granted || 0);
    const newBalance = currentBalance + creditsToAdd;
    const paidAt = new Date().toISOString();

    // 3. Cập nhật trạng thái đơn hàng thành paid
    const { error: updateOrderErr } = await supabaseAdmin
      .from('orders')
      .update({ status: 'paid', paid_at: paidAt })
      .eq('id', order.id);

    if (updateOrderErr) {
      return res.status(500).json({ error: `Không thể cập nhật đơn hàng: ${updateOrderErr.message}` });
    }

    // 4. Cộng dồn số dư credit_balance trong bảng profiles
    const { error: updateProfErr } = await supabaseAdmin
      .from('profiles')
      .update({ credit_balance: newBalance })
      .eq('id', order.user_id);

    if (updateProfErr) {
      console.error('Lỗi cộng dồn credit_balance:', updateProfErr);
    }

    // 5. Ghi nhận giao dịch vào bảng credit_transactions
    const { data: txn, error: txnErr } = await supabaseAdmin
      .from('credit_transactions')
      .insert({
        user_id: order.user_id,
        order_id: order.id,
        credits_delta: creditsToAdd,
        created_at: paidAt,
      })
      .select('*')
      .single();

    if (txnErr) {
      console.error('Lỗi lưu credit_transactions:', txnErr);
    }

    const updatedOrder = {
      ...order,
      status: 'paid',
      paid_at: paidAt,
      package_name: order.credit_packages?.title || 'Gói credit',
      quantity: 1,
      credits_amount: order.credits_granted,
      amount_vnd: order.amount,
      user_name: profile.full_name || 'Khách hàng',
      user_email: profile.email,
      transfer_content: `SEVQR ${order.order_code}`,
    };

    return res.json({
      success: true,
      message: 'Xác nhận thanh toán thành công! Credit đã được nạp vào tài khoản.',
      order: updatedOrder,
      newBalance,
      transaction: txn,
    });
  } catch (err) {
    console.error('Lỗi khi xác nhận thanh toán:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi xử lý thanh toán.' });
  }
}

// 5. Cập nhật trạng thái đơn hàng sang hết hạn / thất bại
async function expireOrder(req, res) {
  const { id } = req.params;
  try {
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .update({ status: 'failed' })
      .or(`id.eq.${id},order_code.eq.${id}`)
      .eq('user_id', req.user.id)
      .eq('status', 'pending')
      .select('*')
      .maybeSingle();

    if (error || !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng để cập nhật hết hạn.' });
    }

    return res.json({ success: true, message: 'Đơn hàng đã được đánh dấu hết hạn/thất bại.', order });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật đơn hàng.' });
  }
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  confirmPayment,
  expireOrder,
};
