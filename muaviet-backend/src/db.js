const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'muaviet.sqlite');

let db = null;

function saveDb() {
  if (!db) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(sql, params = []) {
  db.run(sql, params);
  saveDb();
}

function createSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      fullName TEXT NOT NULL,
      phone TEXT UNIQUE,
      email TEXT UNIQUE,
      passwordHash TEXT NOT NULL,
      birthday TEXT,
      avatarUrl TEXT,
      address TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      branchId TEXT,
      points INTEGER NOT NULL DEFAULT 0,
      isLocked INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tagline TEXT DEFAULT '',
      banner TEXT DEFAULT '',
      accentColor TEXT DEFAULT '#2D5A27',
      icon TEXT DEFAULT '🍃'
    );

    CREATE TABLE IF NOT EXISTS toppings (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      description TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      image TEXT DEFAULT '',
      badge TEXT DEFAULT '',
      badgeType TEXT DEFAULT '',
      origin TEXT DEFAULT '',
      calories TEXT DEFAULT '',
      description TEXT DEFAULT '',
      ingredients TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      isSignature INTEGER NOT NULL DEFAULT 0,
      isAvailable INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      city TEXT NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      features TEXT DEFAULT '[]',
      isPopular INTEGER NOT NULL DEFAULT 0,
      openTime TEXT NOT NULL DEFAULT '07:00',
      closeTime TEXT NOT NULL DEFAULT '22:00',
      closedDays TEXT DEFAULT '[]',
      isActive INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      code TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      discount INTEGER NOT NULL,
      minOrder INTEGER NOT NULL DEFAULT 0,
      desc TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      usageCount INTEGER NOT NULL DEFAULT 0,
      ownerId INTEGER,
      maxUsesPerUser INTEGER,
      validFrom TEXT,
      validTo TEXT,
      source TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customerId INTEGER,
      storeId TEXT NOT NULL,
      storeName TEXT NOT NULL,
      customer TEXT NOT NULL,
      items TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      shippingFee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      voucherCode TEXT,
      paymentMethod TEXT NOT NULL DEFAULT 'cod',
      paymentStatus TEXT NOT NULL DEFAULT 'pending',
      status TEXT NOT NULL DEFAULT 'pending',
      heldFrom TEXT,
      holdReason TEXT,
      cancelReason TEXT,
      cancelledBy TEXT,
      cancelledAt TEXT,
      refund TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      userName TEXT NOT NULL,
      productId TEXT NOT NULL,
      orderId TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT DEFAULT '',
      hidden INTEGER NOT NULL DEFAULT 0,
      reply TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      type TEXT NOT NULL,
      topic TEXT NOT NULL,
      content TEXT NOT NULL,
      orderId TEXT DEFAULT '',
      storeId TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      reply TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT DEFAULT '',
      icon TEXT DEFAULT '🍂',
      voucherCode TEXT,
      startDate TEXT,
      endDate TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      fullName TEXT NOT NULL,
      phone TEXT NOT NULL,
      role TEXT NOT NULL,
      storeId TEXT NOT NULL,
      shift TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'working',
      startDate TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS redemptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      userName TEXT NOT NULL,
      rewardId TEXT NOT NULL,
      rewardName TEXT NOT NULL,
      cost INTEGER NOT NULL,
      voucherCode TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);
}

// Danh sách topping chuẩn — đồng bộ với frontend (muaviet-frontend/src/data/products.js → TOPPINGS_LIST)
const DEFAULT_TOPPINGS = [
  ['t-lang-nghe', 'Trân Châu Làng Nghề (Đen dẻo mộc)', 10000, 'Làm thủ công mỗi 4 tiếng từ bột củ mì Tây Ninh'],
  ['t-khoai-bi', 'Khoai Bi Ngũ Sắc', 10000, 'Khoai môn, khoai lang tím dẻo bùi tự nhiên'],
  ['t-thach-dua', 'Thạch Dừa Non Bến Tre', 8000, 'Thạch nấu từ nước dừa tươi thanh mát giòn giòn'],
  ['t-macchiato', 'Kem Phô Mai Macchiato', 12000, 'Lớp bọt sữa béo mịn mằn mặn thơm ngậy'],
  ['t-gao-rang', 'Gạo Rang Giòn Tan', 6000, 'Gạo nếp nương rang vàng óng thơm nức mũi'],
  ['t-nhan-tuoi', 'Nhãn Tươi Tách Hạt (3 trái)', 15000, 'Nhãn lồng ngọt lịm mọng nước']
];

// DB tạo từ bản cũ chỉ có 4 topping với giá khác frontend → chuyển sang danh sách chuẩn.
// Chỉ chạy 1 lần (khi chưa có 't-khoai-bi'), nên không ghi đè topping admin tự thêm sau này.
function migrateToppings() {
  if (!queryOne('SELECT id FROM users LIMIT 1')) return; // DB mới → seedIfEmpty lo
  if (queryOne("SELECT id FROM toppings WHERE id = 't-khoai-bi'")) return;
  db.run("DELETE FROM toppings WHERE id IN ('t-kem-cheese', 't-hat-sen')");
  for (const t of DEFAULT_TOPPINGS) {
    db.run('INSERT OR REPLACE INTO toppings (id, name, price, description) VALUES (?, ?, ?, ?)', t);
  }
  saveDb();
}

function seedIfEmpty() {
  const existingUser = queryOne('SELECT id FROM users LIMIT 1');
  if (existingUser) return;

  const now = new Date().toISOString();
  const adminHash = bcrypt.hashSync('muaviet@2026', 10);
  const staffHash = bcrypt.hashSync('nhanvien@2026', 10);
  const customerHash = bcrypt.hashSync('khachhang123', 10);

  db.run(
    `INSERT INTO users (username, fullName, phone, email, passwordHash, birthday, address, role, branchId, points, isLocked, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['admin', 'Quản trị viên Mùa Việt', '0900000001', 'admin@muaviet.vn', adminHash, null, '115 Nguyễn Huệ, Quận 1, TP.HCM', 'admin', null, 0, 0, now]
  );

  db.run(
    `INSERT INTO users (username, fullName, phone, email, passwordHash, birthday, address, role, branchId, points, isLocked, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['nhanvien', 'Nhân viên Chi nhánh Nguyễn Huệ', '0900000002', 'nhanvien@muaviet.vn', staffHash, null, '115 Nguyễn Huệ, Quận 1, TP.HCM', 'staff', 'hcm-flagship', 0, 0, now]
  );

  db.run(
    `INSERT INTO users (username, fullName, phone, email, passwordHash, birthday, address, role, branchId, points, isLocked, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [null, 'Nguyễn Văn Khách', '0912345678', 'khachhang@muaviet.vn', customerHash, '2002-05-15', '12 Lê Lợi, Quận 1, TP.HCM', 'customer', null, 35, 0, now]
  );

  // Categories
  // Categories
  const categories = [
    ['mua-tra-ngon', 'Mùa Trà Ngon', 'Trà ô long & hồng trà Bảo Lộc ủ lạnh', '/brand/banner-mua-tra-ngon.png', '#8B4513', '🍂'],
    ['mua-trai-chin', 'Mùa Trái Chín', 'Trái cây tươi miệt vườn theo mùa', '/brand/banner-mua-trai-chin.png', '#D97706', '🍑'],
    ['mua-xanh', 'Mùa Xanh', 'Matcha & trà xanh thanh mát', '/brand/banner-mua-xanh.png', '#2E7D32', '🍃'],
    ['mua-pheee', 'Mùa Phêee', 'Cà phê phin Tây Nguyên đậm vị', '/brand/banner-mua-pheee.png', '#4E342E', '☕'],
    ['tra-thanh-nhan', 'Trà Thanh Nhãn', 'Bộ sưu tập nhãn lồng Hưng Yên đặc biệt', '/brand/banner-tra-thanh-nhan.png', '#B45309', '✨']
  ];
  for (const c of categories) {
    db.run('INSERT INTO categories VALUES (?, ?, ?, ?, ?, ?)', c);
  }

  // Toppings
  for (const t of DEFAULT_TOPPINGS) {
    db.run('INSERT INTO toppings VALUES (?, ?, ?, ?)', t);
  }

  // Products
  const products = [
    [
      'hong-tra-sua-lang-nghe',
      'Hồng Trà Sữa Làng Nghề',
      'mua-tra-ngon',
      45000,
      '/images/hong-tra-sua.jpg',
      'Best Seller',
      'bestseller',
      'Bảo Lộc, Lâm Đồng',
      '240 kcal',
      'Hồng trà cổ thụ Bảo Lộc kết hợp sữa tươi thanh trùng và trân châu đường đen nấu thủ công.',
      JSON.stringify(['Hồng trà Bảo Lộc', 'Sữa tươi thanh trùng', 'Đường mía thô']),
      'Ngon nhất ở mức 50% đường, 70% đá',
      1,
      1
    ],
    [
      'matcha-dua-hau-tuoi',
      'Matcha Dưa Hấu Tươi',
      'mua-xanh',
      52000,
      '/images/matcha-dua-hau.jpg',
      'Theo mùa',
      'seasonal',
      'Long An & Lâm Đồng',
      '195 kcal',
      'Lớp nước ép dưa hấu đỏ ngọt mát hòa quyện cùng matcha đánh tay sánh mịn.',
      JSON.stringify(['Nước ép dưa hấu tươi', 'Bột trà xanh nguyên chất', 'Sữa yến mạch']),
      'Khuấy đều trước khi thưởng thức',
      1,
      1
    ],
    [
      'tra-o-long-dao-tien',
      'Trà Ô Long Đào Tiên',
      'mua-trai-chin',
      48000,
      '/images/olong-dao.jpg',
      'Yêu thích',
      'popular',
      'Mộc Châu & Bảo Lộc',
      '160 kcal',
      'Trà ô long rang nhẹ ủ cùng miếng đào giòn ngâm mật hoa.',
      JSON.stringify(['Trà ô long', 'Đào ngâm giòn', 'Sả tươi']),
      'Thanh mát giải nhiệt',
      0,
      1
    ],
    [
      'ca-phe-sua-da-buon-ma',
      'Cà Phê Sữa Đá Buôn Ma',
      'mua-pheee',
      39000,
      '/images/ca-phe-sua.jpg',
      'Đặc trưng',
      'signature',
      'Buôn Ma Thuột, Đắk Lắk',
      '210 kcal',
      'Cà phê Robusta rang mộc pha phin truyền thống cùng sữa đặc.',
      JSON.stringify(['Cà phê Robusta Đắk Lắk', 'Sữa đặc']),
      'Đậm đà tỉnh táo',
      1,
      1
    ],
    [
      'tra-thanh-nhan-hung-yen',
      'Trà Thanh Nhãn Hưng Yên',
      'tra-thanh-nhan',
      49000,
      '/images/tra-thanh-nhan.jpg',
      'Mới',
      'new',
      'Hưng Yên',
      '175 kcal',
      'Trà lài thanh khiết kết hợp cùi nhãn lồng Hưng Yên giòn ngọt tự nhiên.',
      JSON.stringify(['Trà xanh ướp hoa lài', 'Nhãn lồng Hưng Yên', 'Hạt chia']),
      'Vị ngọt thanh tự nhiên từ nhãn',
      1,
      1
    ],
    [
      'tra-sen-vang-dong-thap',
      'Trà Sen Vàng Đồng Tháp',
      'mua-tra-ngon',
      50000,
      '/images/tra-sen-vang.jpg',
      'Signature',
      'signature',
      'Đồng Tháp Mười',
      '220 kcal',
      'Trà ô long ướp hương sen tự nhiên phủ lớp kem cheese mặn nhẹ và hạt sen bùi.',
      JSON.stringify(['Trà ô long hương sen', 'Hạt sen Đồng Tháp', 'Kem cheese']),
      'Nên uống trực tiếp không dùng ống hút để cảm nhận lớp kem',
      1,
      1
    ]
  ];
  for (const p of products) {
    db.run('INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', p);
  }

  // Stores
  const stores = [
    [
      'hcm-flagship',
      'TP. Hồ Chí Minh',
      'Mùa Việt Flagship Nguyễn Huệ',
      '115 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM',
      '02838221155',
      JSON.stringify(['Không gian 2 tầng', 'Wi-Fi tốc độ cao', 'Ổ cắm làm việc', 'Giao hàng nhanh']),
      1,
      '07:00',
      '23:00',
      JSON.stringify([]),
      1
    ],
    [
      'hcm-thao-dien',
      'TP. Hồ Chí Minh',
      'Mùa Việt Thảo Điền',
      '28 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức, TP.HCM',
      '02837442828',
      JSON.stringify(['Sân vườn thoáng mát', 'Thân thiện thú cưng', 'Chỗ đậu xe máy']),
      0,
      '07:30',
      '22:00',
      JSON.stringify([]),
      1
    ],
    [
      'dl-hoa-binh',
      'Đà Lạt',
      'Mùa Việt Khu Hòa Bình',
      '14 Khu Hòa Bình, Phường 1, TP. Đà Lạt, Lâm Đồng',
      '02633821414',
      JSON.stringify(['View phố núi', 'Trà nóng đặc biệt', 'Quầy nông sản']),
      1,
      '07:00',
      '21:30',
      JSON.stringify([]),
      1
    ]
  ];
  for (const s of stores) {
    db.run('INSERT INTO stores VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', s);
  }

  // Vouchers
  const vouchers = [
    ['MUAVIET15', 'percent', 15, 0, 'Giảm 15% cho mọi đơn hàng Mùa Việt', 1, 1, null, null, null, null, 'admin'],
    ['MUAVIET20', 'percent', 20, 150000, 'Giảm 20% cho đơn từ 150.000đ', 1, 0, null, null, null, null, 'admin'],
    ['FREESHIP', 'freeship', 18000, 50000, 'Miễn phí giao hàng cho đơn từ 50.000đ', 1, 0, null, null, null, null, 'admin'],
    ['GIAM25K', 'fixed', 25000, 100000, 'Giảm trực tiếp 25.000đ cho đơn từ 100.000đ', 1, 0, null, null, null, null, 'admin']
  ];
  for (const v of vouchers) {
    db.run('INSERT INTO vouchers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', v);
  }

  // Sample completed order for customer (id=3)
  const sampleItems = [
    {
      id: 'hong-tra-sua-lang-nghe',
      name: 'Hồng Trà Sữa Làng Nghề',
      image: '/images/hong-tra-sua.jpg',
      size: 'L',
      sweetness: '50%',
      ice: '70%',
      toppings: ['Trân châu đường đen Làng Nghề'],
      toppingIds: ['t-lang-nghe'],
      quantity: 2,
      unitPrice: 59000,
      price: 118000,
      note: 'Ít đá'
    }
  ];
  const sampleCustomer = {
    fullName: 'Nguyễn Văn Khách',
    phone: '0912345678',
    address: '12 Lê Lợi, Quận 1, TP.HCM',
    note: 'Gọi khi tới cổng'
  };
  db.run(
    `INSERT INTO orders (id, customerId, storeId, storeName, customer, items, subtotal, discount, shippingFee, total, voucherCode, paymentMethod, paymentStatus, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'MV-914820',
      3,
      'hcm-flagship',
      'Mùa Việt Flagship Nguyễn Huệ',
      JSON.stringify(sampleCustomer),
      JSON.stringify(sampleItems),
      118000,
      17700,
      0,
      100300,
      'MUAVIET15',
      'momo',
      'paid',
      'completed',
      now,
      now
    ]
  );

  // Sample Review
  db.run(
    `INSERT INTO reviews (userId, userName, productId, orderId, rating, comment, hidden, reply, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [3, 'Nguyễn Văn Khách', 'hong-tra-sua-lang-nghe', 'MV-914820', 5, 'Trà thơm đậm vị Bảo Lộc, trân châu dẻo ngon!', 0, 'Cảm ơn bạn đã yêu thích Mùa Việt!', now]
  );

  // Sample Announcement
  db.run(
    `INSERT INTO announcements (title, body, icon, voucherCode, startDate, endDate, active, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['Mừng mùa thu — giảm 15%', 'Nhập mã MUAVIET15 cho mọi đơn hàng trong tuần.', '🍂', 'MUAVIET15', '2026-01-01', '2026-12-31', 1, now]
  );

  // Sample Staff
  const staffRows = [
    ['NV-001', 'Lê Minh Tuấn', '0901234001', 'manager', 'hcm-flagship', 'Ca sáng (07:00-15:00)', 'working', '2025-03-10'],
    ['NV-002', 'Trần Ngọc Hân', '0901234002', 'barista', 'hcm-flagship', 'Ca chiều (14:00-22:00)', 'working', '2025-06-01'],
    ['NV-003', 'Phạm Quốc Bảo', '0901234003', 'barista', 'hcm-thao-dien', 'Ca sáng (07:30-15:30)', 'working', '2025-08-15']
  ];
  for (const st of staffRows) {
    db.run('INSERT INTO staff VALUES (?, ?, ?, ?, ?, ?, ?, ?)', st);
  }

  saveDb();
}

async function initDb() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  createSchema();
  migrateToppings();
  seedIfEmpty();
  return db;
}

module.exports = {
  initDb,
  queryAll,
  queryOne,
  runSql,
  saveDb
};
