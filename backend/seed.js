require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const requiredEnv = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY'];
const missing = requiredEnv.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Thiếu biến môi trường: ${missing.join(', ')}`);
  process.exit(1);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

async function seed() {
  console.log('===========================================================');
  console.log('   BẮT ĐẦU KHỞI TẠO VÀ SEED DỮ LIỆU DATABASE SUPABASE     ');
  console.log('===========================================================\n');

  // -------------------------------------------------------------------------
  // 1. KHỞI TẠO TÀI KHOẢN ADMIN TỪ FILE .ENV
  // -------------------------------------------------------------------------
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@credithub.vn').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
  const adminFullName = process.env.ADMIN_FULL_NAME || 'CreditHub Admin';

  const { data: userList, error: listError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) throw listError;
  const existingUsers = userList?.users || [];

  let adminUser = existingUsers.find((u) => u.email?.toLowerCase() === adminEmail);

  if (adminUser) {
    const { data, error } = await supabase.auth.admin.updateUserById(adminUser.id, {
      password: adminPassword,
      email_confirm: true,
      user_metadata: { ...adminUser.user_metadata, full_name: adminFullName },
    });
    if (error) throw error;
    adminUser = data.user;
    console.log(`[1] Cập nhật tài khoản Admin thành công: ${adminEmail}`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: adminFullName },
    });
    if (error) throw error;
    adminUser = data.user;
    console.log(`[1] Tạo mới tài khoản Admin thành công: ${adminEmail}`);
  }

  await supabase.from('profiles').upsert(
    {
      id: adminUser.id,
      full_name: adminFullName,
      email: adminEmail,
      role: 'admin',
    },
    { onConflict: 'id' }
  );

  // -------------------------------------------------------------------------
  // 2. KHỞI TẠO CÁC TÀI KHOẢN NGƯỜI DÙNG THỰC TẾ
  // -------------------------------------------------------------------------
  console.log('\n[2] Khởi tạo danh sách người dùng...');
  const usersToSeed = [
    { email: 'hieu@gmail.com', fullName: 'Nguyễn Huy Hiếu', role: 'user' },
    { email: 'minhquan.nguyen@techviet.vn', fullName: 'Nguyễn Minh Quân', role: 'user' },
    { email: 'thuha.tran@growthlab.vn', fullName: 'Trần Thị Thu Hà', role: 'user' },
    { email: 'hoangnam@studio360.io', fullName: 'Lê Hoàng Nam', role: 'user' },
    { email: 'ngoclan.pham@saigonmedia.vn', fullName: 'Phạm Ngọc Lan', role: 'user' },
  ];

  const userMap = new Map();
  userMap.set(adminEmail, adminUser);

  for (const u of usersToSeed) {
    let authUser = existingUsers.find((x) => x.email?.toLowerCase() === u.email.toLowerCase());

    if (!authUser) {
      const { data: created, error } = await supabase.auth.admin.createUser({
        email: u.email,
        password: 'Password123!',
        email_confirm: true,
        user_metadata: { full_name: u.fullName },
      });
      if (error) {
        console.error(`  - Lỗi tạo user ${u.email}:`, error.message);
        continue;
      }
      authUser = created.user;
      console.log(`  + Đã tạo tài khoản Auth: ${u.fullName} (${u.email})`);
    } else {
      console.log(`  = Đã tồn tại tài khoản Auth: ${u.fullName} (${u.email})`);
    }

    if (authUser) {
      userMap.set(u.email, authUser);
      await supabase.from('profiles').upsert(
        {
          id: authUser.id,
          full_name: u.fullName,
          email: u.email,
          role: u.role,
        },
        { onConflict: 'id' }
      );
    }
  }

  // -------------------------------------------------------------------------
  // 3. ĐẢM BẢO CÁC GÓI CREDIT CƠ BẢN
  // -------------------------------------------------------------------------
  console.log('\n[3] Kiểm tra các gói credit...');
  let { data: packages } = await supabase.from('credit_packages').select('*').order('price', { ascending: true });

  if (!packages || packages.length === 0) {
    const defaultPackages = [
      {
        title: 'Gói Khởi Đầu',
        description: 'Dành cho cá nhân trải nghiệm nhanh. Không giới hạn thời gian sử dụng.',
        credits: 500,
        price: 100000,
        is_active: true,
      },
      {
        title: 'Gói Tiêu Chuẩn',
        description: 'Phù hợp cho người dùng thường xuyên. Tiết kiệm 10% so với Gói Khởi Đầu.',
        credits: 1500,
        price: 270000,
        is_active: true,
      },
      {
        title: 'Gói Chuyên Nghiệp',
        description: 'Tối ưu chi phí cho đội nhóm & freelancer. Tốc độ xử lý ưu tiên.',
        credits: 5000,
        price: 790000,
        is_active: true,
      },
      {
        title: 'Gói Doanh Nghiệp',
        description: 'Sản lượng lớn cho vận hành doanh nghiệp. Hỗ trợ đối soát và cấp hạn mức riêng.',
        credits: 15000,
        price: 2100000,
        is_active: true,
      },
    ];
    const { data: insertedPkgs } = await supabase.from('credit_packages').insert(defaultPackages).select('*');
    packages = insertedPkgs;
    console.log(`  + Đã tạo mới ${defaultPackages.length} gói credit mặc định.`);
  } else {
    console.log(`  = Đã có sẵn ${packages.length} gói credit trong bảng credit_packages.`);
  }

  const pkgStarter = packages.find((p) => p.credits === 500) || packages[0];
  const pkgStandard = packages.find((p) => p.credits === 1500) || packages[1] || packages[0];
  const pkgPro = packages.find((p) => p.credits === 5000) || packages[2] || packages[0];
  const pkgEnterprise = packages.find((p) => p.credits === 15000) || packages[3] || packages[2];

  // -------------------------------------------------------------------------
  // 4. SEED DANH SÁCH ĐƠN HÀNG THỰC TẾ
  // -------------------------------------------------------------------------
  console.log('\n[4] Khởi tạo danh sách đơn hàng mẫu...');
  const ordersToSeed = [
    {
      order_code: 'DH26112901',
      user_email: 'hieu@gmail.com',
      package: pkgStandard,
      status: 'pending',
      created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      paid_at: null,
    },
    {
      order_code: 'DH26112802',
      user_email: 'hieu@gmail.com',
      package: pkgStarter,
      status: 'paid',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 24 * 60 * 60 * 1000 + 90 * 1000).toISOString(),
    },
    {
      order_code: 'DH26112503',
      user_email: 'hieu@gmail.com',
      package: pkgPro,
      status: 'paid',
      created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000 + 45 * 1000).toISOString(),
    },
    {
      order_code: 'DH26112004',
      user_email: 'hieu@gmail.com',
      package: pkgStandard,
      status: 'failed',
      created_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: null,
    },
    {
      order_code: 'DH26112805',
      user_email: 'minhquan.nguyen@techviet.vn',
      package: pkgStandard,
      status: 'pending',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      paid_at: null,
    },
    {
      order_code: 'DH26112506',
      user_email: 'minhquan.nguyen@techviet.vn',
      package: pkgStandard,
      status: 'paid',
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 80 * 1000).toISOString(),
    },
    {
      order_code: 'DH26111907',
      user_email: 'minhquan.nguyen@techviet.vn',
      package: pkgStarter,
      status: 'paid',
      created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 + 60 * 1000).toISOString(),
    },
    {
      order_code: 'DH26112208',
      user_email: 'thuha.tran@growthlab.vn',
      package: pkgPro,
      status: 'paid',
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 70 * 1000).toISOString(),
    },
    {
      order_code: 'DH26111209',
      user_email: 'ngoclan.pham@saigonmedia.vn',
      package: pkgEnterprise,
      status: 'paid',
      created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      paid_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000 + 120 * 1000).toISOString(),
    },
  ];

  for (const item of ordersToSeed) {
    const authUser = userMap.get(item.user_email);
    if (!authUser) continue;

    const { data: existingOrder } = await supabase
      .from('orders')
      .select('id, status')
      .eq('order_code', item.order_code)
      .maybeSingle();

    let orderId = existingOrder?.id;

    if (!existingOrder) {
      const { data: inserted, error: insErr } = await supabase
        .from('orders')
        .insert({
          order_code: item.order_code,
          user_id: authUser.id,
          package_id: item.package.id,
          amount: item.package.price,
          credits_granted: item.package.credits,
          status: item.status,
          created_at: item.created_at,
          paid_at: item.paid_at,
        })
        .select('*')
        .single();

      if (insErr) {
        console.error(`  - Lỗi tạo đơn ${item.order_code}:`, insErr.message);
        continue;
      }
      orderId = inserted.id;
      console.log(`  + Đã tạo đơn: ${item.order_code} [${item.status}] cho ${item.user_email}`);
    } else {
      console.log(`  = Đơn ${item.order_code} đã tồn tại.`);
    }

    if (item.status === 'paid' && orderId) {
      const { data: existingTxn } = await supabase
        .from('credit_transactions')
        .select('id')
        .eq('order_id', orderId)
        .maybeSingle();

      if (!existingTxn) {
        await supabase.from('credit_transactions').insert({
          user_id: authUser.id,
          order_id: orderId,
          credits_delta: item.package.credits,
          description: `Nạp thành công ${item.package.title} qua SePay (${item.order_code})`,
          created_at: item.paid_at,
        });
        console.log(`    -> Ghi nhận sổ cái: +${item.package.credits} credits cho ${item.user_email}`);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. ĐỒNG BỘ LẠI SỐ DƯ TÀI KHOẢN PROFILES THEO SỔ CÁI
  // -------------------------------------------------------------------------
  console.log('\n[5] Đồng bộ số dư credit_balance trong profiles...');
  for (const [email, authUser] of userMap.entries()) {
    const { data: txns } = await supabase
      .from('credit_transactions')
      .select('credits_delta')
      .eq('user_id', authUser.id);

    const calculatedBalance = (txns || []).reduce((sum, t) => sum + Number(t.credits_delta || 0), 0);

    await supabase
      .from('profiles')
      .update({ credit_balance: calculatedBalance })
      .eq('id', authUser.id);

    console.log(`  * ${email}: ${calculatedBalance.toLocaleString('vi-VN')} credits`);
  }

  console.log('\n===========================================================');
  console.log('   TẤT CẢ DỮ LIỆU ĐÃ ĐƯỢC SEED THÀNH CÔNG VÀO SUPABASE!   ');
  console.log('===========================================================');
}

seed().catch((err) => {
  console.error('Lỗi khi chạy seed:', err);
  process.exit(1);
});
