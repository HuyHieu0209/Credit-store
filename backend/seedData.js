require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

async function seedData() {
  console.log('--- BẮT ĐẦU IMPORT DỮ LIỆU MẪU VÀO DATABASE SUPABASE ---');

  // 1. Lấy user để gắn đơn hàng (ưu tiên user hieu@gmail.com hoặc user đầu tiên)
  const { data: profiles, error: profErr } = await supabase.from('profiles').select('*');
  if (profErr || !profiles?.length) {
    throw new Error('Chưa có hồ sơ người dùng trong bảng profiles để import đơn hàng.');
  }

  const targetUser = profiles.find((p) => p.email === 'hieu@gmail.com') || profiles[0];
  console.log(`Gán dữ liệu mẫu cho tài khoản: ${targetUser.full_name} (${targetUser.email} - ID: ${targetUser.id})`);

  // 2. Lấy danh sách gói credit
  const { data: packages, error: pkgErr } = await supabase.from('credit_packages').select('*').order('price', { ascending: true });
  if (pkgErr || !packages?.length) {
    throw new Error('Chưa có gói credit nào trong bảng credit_packages.');
  }

  const pkgStarter = packages.find((p) => p.credits === 500) || packages[0];
  const pkgStandard = packages.find((p) => p.credits === 1500) || packages[1] || packages[0];
  const pkgPro = packages.find((p) => p.credits === 5000) || packages[2] || packages[0];

  // 3. Xóa các đơn hàng cũ nếu muốn import lại sạch sẽ
  console.log('Kiểm tra và chuẩn bị dữ liệu orders...');
  const { count: existingOrdersCount } = await supabase.from('orders').select('*', { count: 'exact', head: true });

  if (existingOrdersCount > 0) {
    console.log(`Đã có ${existingOrdersCount} đơn hàng trong DB. Sẽ bổ sung nếu chưa có.`);
  }

  // 4. Định nghĩa danh sách đơn hàng mẫu
  // - 1 đơn pending để test thanh toán QR SePay
  // - 2 đơn paid đã nạp thành công
  // - 1 đơn expired hết hạn
  const sampleOrders = [
    {
      order_code: 'DH26112901',
      user_id: targetUser.id,
      package_id: pkgStandard.id,
      amount: pkgStandard.price,
      credits_granted: pkgStandard.credits,
      status: 'pending',
      created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 phút trước
      paid_at: null,
    },
    {
      order_code: 'DH26112802',
      user_id: targetUser.id,
      package_id: pkgStarter.id,
      amount: pkgStarter.price,
      credits_granted: pkgStarter.credits,
      status: 'paid',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 ngày trước
      paid_at: new Date(Date.now() - 24 * 60 * 60 * 1000 + 75 * 1000).toISOString(),
    },
    {
      order_code: 'DH26112503',
      user_id: targetUser.id,
      package_id: pkgPro.id,
      amount: pkgPro.price,
      credits_granted: pkgPro.credits,
      status: 'paid',
      created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), // 4 ngày trước
      paid_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000 + 45 * 1000).toISOString(),
    },
    {
      order_code: 'DH26112004',
      user_id: targetUser.id,
      package_id: pkgStandard.id,
      amount: pkgStandard.price,
      credits_granted: pkgStandard.credits,
      status: 'failed',
      created_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), // 9 ngày trước
      paid_at: null,
    },
  ];

  let totalCreditsFromPaid = 0;

  for (const ord of sampleOrders) {
    // Kiểm tra đơn đã tồn tại theo order_code chưa
    const { data: existing } = await supabase.from('orders').select('id, status').eq('order_code', ord.order_code).maybeSingle();
    let orderRecord = existing;

    if (!existing) {
      const { data: inserted, error: insErr } = await supabase.from('orders').insert(ord).select('*').single();
      if (insErr) {
        console.error(`Lỗi tạo đơn ${ord.order_code}:`, insErr.message);
        continue;
      }
      orderRecord = inserted;
      console.log(`+ Đã tạo đơn hàng: ${ord.order_code} [${ord.status}] - Số tiền: ${ord.amount.toLocaleString('vi-VN')}₫`);
    } else {
      console.log(`= Đơn hàng ${ord.order_code} đã tồn tại trong DB.`);
    }

    // Nếu đơn là paid, tạo bản ghi vào credit_transactions nếu chưa có
    if (ord.status === 'paid' && orderRecord) {
      totalCreditsFromPaid += ord.credits_granted;

      const { data: existingTxn } = await supabase.from('credit_transactions').select('id').eq('order_id', orderRecord.id).maybeSingle();
      if (!existingTxn) {
        const { error: txnErr } = await supabase.from('credit_transactions').insert({
          user_id: targetUser.id,
          order_id: orderRecord.id,
          credits_delta: ord.credits_granted,
          created_at: ord.paid_at,
        });

        if (txnErr) {
          console.error(`Lỗi tạo giao dịch credit_transactions cho đơn ${ord.order_code}:`, txnErr.message);
        } else {
          console.log(`  -> Ghi nhận sổ cái: +${ord.credits_granted} credits cho đơn ${ord.order_code}`);
        }
      }
    }
  }

  // 5. Cập nhật số dư credit_balance trong bảng profiles cho user
  const { error: balErr } = await supabase.from('profiles').update({
    credit_balance: totalCreditsFromPaid,
  }).eq('id', targetUser.id);

  if (balErr) {
    console.error('Lỗi cập nhật số dư profile:', balErr.message);
  } else {
    console.log(`\n=> Cập nhật số dư tài khoản ${targetUser.email}: ${totalCreditsFromPaid.toLocaleString('vi-VN')} credits`);
  }

  console.log('\n--- HOÀN THÀNH IMPORT DỮ LIỆU MẪU THÀNH CÔNG! ---');
}

seedData().catch((err) => {
  console.error('Lỗi seed data:', err);
  process.exit(1);
});
