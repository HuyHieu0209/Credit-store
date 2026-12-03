const { supabaseAdmin } = require('../config/supabase');

// Lấy lịch sử giao dịch / sổ cái credit của người dùng
async function getTransactions(req, res) {
  const userId = req.user.id;

  try {
    const { data: rawTxns, error } = await supabaseAdmin
      .from('credit_transactions')
      .select('*, orders(order_code, amount, credits_granted, package_id, credit_packages(title))')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }); // sắp xếp tăng dần để tính running balance

    if (error) {
      console.error('Lỗi truy vấn credit_transactions:', error);
      return res.status(500).json({ error: `Không thể tải lịch sử giao dịch: ${error.message}` });
    }

    // Tính toán số dư luỹ kế (balance_before và balance_after)
    let runningBalance = 0;
    const formatted = (rawTxns || []).map((txn) => {
      const delta = Number(txn.credits_delta || 0);
      const before = runningBalance;
      const after = runningBalance + delta;
      runningBalance = after;

      const isCreditIn = delta >= 0;
      const pkgTitle = txn.orders?.credit_packages?.title || 'gói credit';
      const orderCode = txn.orders?.order_code || '';
      const defaultDesc = isCreditIn
        ? `Nạp thành công ${pkgTitle}${orderCode ? ` qua SePay (${orderCode})` : ''}`
        : 'Sử dụng dịch vụ credit';

      return {
        id: txn.id,
        user_id: txn.user_id,
        order_id: txn.order_id,
        order_code: orderCode,
        type: isCreditIn ? 'credit_in' : 'credit_out',
        amount: Math.abs(delta),
        balance_before: before,
        balance_after: after,
        description: txn.description || defaultDesc,
        created_at: txn.created_at,
      };
    });

    // Trả về theo thứ tự mới nhất trước
    return res.json({ transactions: formatted.reverse() });
  } catch (err) {
    console.error('Lỗi máy chủ khi lấy transactions:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi tải sổ cái credit.' });
  }
}

module.exports = {
  getTransactions,
};
