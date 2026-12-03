const { supabaseAdmin } = require('../config/supabase');

/**
 * Xử lý Webhook tự động từ SePay (cho production hoặc khi đã có tài khoản SePay)
 * SePay gửi payload dạng JSON:
 * {
 *   "id": 123456,
 *   "gateway": "MBBank",
 *   "transactionDate": "2026-11-29 15:30:00",
 *   "accountNumber": "098765432100",
 *   "transferType": "in",
 *   "transferAmount": 100000,
 *   "content": "SEVQR DH12345678",
 *   ...
 * }
 */
async function handleSepayWebhook(req, res) {
  try {
    const payload = req.body;
    console.log('[SEPAY WEBHOOK RECEIVED]:', JSON.stringify(payload));

    const content = String(payload.content || payload.description || '');
    const transferAmount = Number(payload.transferAmount || payload.amount || 0);

    // Trích xuất mã đơn hàng dạng DHxxxxxxxx
    const match = content.match(/DH\d{6,16}/i);
    if (!match) {
      console.warn('[SEPAY WEBHOOK] Không tìm thấy mã đơn hàng DH trong nội dung:', content);
      return res.status(200).json({ success: true, message: 'Bỏ qua giao dịch không chứa mã đơn hàng.' });
    }

    const orderCode = match[0].toUpperCase();

    // Tìm đơn hàng trong DB
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('*, profiles(credit_balance)')
      .eq('order_code', orderCode)
      .maybeSingle();

    if (orderErr || !order) {
      console.warn(`[SEPAY WEBHOOK] Không tìm thấy đơn hàng mã ${orderCode}`);
      return res.status(200).json({ success: true, message: 'Không tìm thấy đơn hàng.' });
    }

    if (order.status === 'paid') {
      console.log(`[SEPAY WEBHOOK] Đơn hàng ${orderCode} đã được thanh toán trước đó.`);
      return res.status(200).json({ success: true, message: 'Đơn hàng đã thanh toán.' });
    }

    // Kiểm tra số tiền nhận được
    if (transferAmount < Number(order.amount)) {
      console.warn(`[SEPAY WEBHOOK] Số tiền không khớp (chuyển ${transferAmount}, cần ${order.amount})`);
      return res.status(200).json({ success: true, message: 'Số tiền chuyển không đủ cho đơn hàng.' });
    }

    const paidAt = new Date().toISOString();
    const currentBalance = Number(order.profiles?.credit_balance || 0);
    const creditsToAdd = Number(order.credits_granted || 0);
    const newBalance = currentBalance + creditsToAdd;

    // 1. Cập nhật trạng thái đơn hàng
    await supabaseAdmin
      .from('orders')
      .update({ status: 'paid', paid_at: paidAt })
      .eq('id', order.id);

    // 2. Cập nhật số dư tài khoản
    await supabaseAdmin
      .from('profiles')
      .update({ credit_balance: newBalance })
      .eq('id', order.user_id);

    // 3. Ghi vào bảng credit_transactions
    await supabaseAdmin
      .from('credit_transactions')
      .insert({
        user_id: order.user_id,
        order_id: order.id,
        credits_delta: creditsToAdd,
        created_at: paidAt,
      });

    console.log(`[SEPAY WEBHOOK THÀNH CÔNG] Đơn ${orderCode} đã thanh toán, cộng +${creditsToAdd} credits cho user ${order.user_id}.`);
    return res.status(200).json({ success: true, message: 'Xử lý thanh toán SePay thành công.' });
  } catch (err) {
    console.error('[SEPAY WEBHOOK ERROR]:', err);
    return res.status(500).json({ error: 'Lỗi xử lý webhook: ' + err.message });
  }
}

module.exports = {
  handleSepayWebhook,
};
