const { queryAll, queryOne } = require('./db');

// Bảng giá dùng chung — PHẢI khớp với frontend:
//   SHIPPING_FEE / FREESHIP_THRESHOLD ↔ muaviet-frontend/src/data/vouchers.js
//   SIZE_L_EXTRA ↔ muaviet-frontend/src/components/ProductDetailModal.jsx
const SHIPPING_FEE = 18000;
const FREESHIP_THRESHOLD = 99000;
const SIZE_L_EXTRA = 6000;

const TIERS = [
  { id: 'mam', name: 'Mầm Trà', min: 0, icon: '🌱', perk: 'Tích 1 điểm mỗi 10.000đ' },
  { id: 'la', name: 'Lá Trà', min: 100, icon: '🍃', perk: 'Ưu tiên đổi topping & freeship' },
  { id: 'bup', name: 'Búp Non', min: 300, icon: '🌿', perk: 'Tặng voucher sinh nhật 25%' },
  { id: 'mua', name: 'Tri Kỷ Mùa Việt', min: 600, icon: '🏆', perk: 'Freeship mọi đơn + quà đặc quyền' }
];

const REWARDS = [
  {
    id: 'topping',
    name: 'Miễn phí 1 phần Topping',
    cost: 20,
    icon: '🧋',
    desc: 'Giảm 10.000đ cho topping bất kỳ',
    voucher: { type: 'fixed', discount: 10000, minOrder: 0 }
  },
  {
    id: 'freeship',
    name: 'Mã Freeship 18.000đ',
    cost: 30,
    icon: '🛵',
    desc: 'Miễn phí vận chuyển cho đơn bất kỳ',
    voucher: { type: 'freeship', discount: SHIPPING_FEE, minOrder: 0 }
  },
  {
    id: 'v20k',
    name: 'Voucher giảm 20.000đ',
    cost: 50,
    icon: '🎟️',
    desc: 'Áp dụng cho đơn từ 60.000đ',
    voucher: { type: 'fixed', discount: 20000, minOrder: 60000 }
  },
  {
    id: 'v15p',
    name: 'Voucher giảm 15%',
    cost: 70,
    icon: '✨',
    desc: 'Giảm 15% tổng giá trị đơn hàng',
    voucher: { type: 'percent', discount: 15, minOrder: 0 }
  },
  {
    id: 'freedrink',
    name: 'Tặng 1 ly size M bất kỳ',
    cost: 120,
    icon: '🎁',
    desc: 'Giảm 45.000đ cho đơn từ 45.000đ',
    voucher: { type: 'fixed', discount: 45000, minOrder: 45000 }
  }
];

function removeVietnameseTones(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function slugify(str) {
  return removeVietnameseTones(str)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function formatProduct(row) {
  if (!row) return null;
  const reviews = queryAll(
    'SELECT rating FROM reviews WHERE productId = ? AND hidden = 0',
    [row.id]
  );
  const count = reviews.length;
  const avg = count > 0
    ? Number((reviews.reduce((s, r) => s + Number(r.rating), 0) / count).toFixed(1))
    : 0;
  let ingredients = [];
  try {
    ingredients = JSON.parse(row.ingredients || '[]');
  } catch (_) {}

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    image: row.image || '',
    badge: row.badge || '',
    badgeType: row.badgeType || '',
    origin: row.origin || '',
    calories: row.calories || '',
    description: row.description || '',
    ingredients,
    notes: row.notes || '',
    isSignature: Boolean(row.isSignature),
    isAvailable: Boolean(row.isAvailable),
    rating: { count, avg }
  };
}

function isStoreOpenNow(storeRow) {
  if (!storeRow || !storeRow.isActive) return false;
  const now = new Date();
  const day = now.getDay(); // 0..6
  let closedDays = [];
  try {
    closedDays = JSON.parse(storeRow.closedDays || '[]');
  } catch (_) {}
  if (closedDays.includes(day)) return false;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const current = `${hh}:${mm}`;
  return current >= storeRow.openTime && current <= storeRow.closeTime;
}

function formatStore(row) {
  if (!row) return null;
  let features = [];
  let closedDays = [];
  try { features = JSON.parse(row.features || '[]'); } catch (_) {}
  try { closedDays = JSON.parse(row.closedDays || '[]'); } catch (_) {}
  return {
    id: row.id,
    city: row.city,
    name: row.name,
    address: row.address,
    phone: row.phone,
    features,
    isPopular: Boolean(row.isPopular),
    openTime: row.openTime,
    closeTime: row.closeTime,
    closedDays,
    isActive: Boolean(row.isActive),
    isOpenNow: isStoreOpenNow(row)
  };
}

function formatVoucher(row) {
  if (!row) return null;
  return {
    code: row.code,
    type: row.type,
    discount: Number(row.discount),
    minOrder: Number(row.minOrder || 0),
    desc: row.desc || '',
    active: Boolean(row.active),
    usageCount: Number(row.usageCount || 0),
    ownerId: row.ownerId !== null && row.ownerId !== undefined ? Number(row.ownerId) : null,
    maxUsesPerUser: row.maxUsesPerUser !== null && row.maxUsesPerUser !== undefined ? Number(row.maxUsesPerUser) : null,
    validFrom: row.validFrom || null,
    validTo: row.validTo || null,
    source: row.source || 'admin'
  };
}

function validateVoucherForUser(code, subtotal, userId) {
  const cleanCode = String(code || '').trim().toUpperCase();
  const row = queryOne('SELECT * FROM vouchers WHERE UPPER(code) = ?', [cleanCode]);
  if (!row) {
    return { ok: false, code: 'VOUCHER_INVALID', reason: 'not_found', message: 'Mã giảm giá không tồn tại.' };
  }
  const voucher = formatVoucher(row);
  if (!voucher.active) {
    return { ok: false, code: 'VOUCHER_INVALID', reason: 'inactive', message: 'Mã giảm giá đã tạm ngưng.' };
  }
  if (voucher.ownerId && voucher.ownerId !== userId) {
    return { ok: false, code: 'VOUCHER_INVALID', reason: 'not_owner', message: 'Mã giảm giá này thuộc tài khoản khác.' };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (voucher.validFrom && today < voucher.validFrom) {
    return { ok: false, code: 'VOUCHER_INVALID', reason: 'not_started', message: 'Mã giảm giá chưa đến thời gian áp dụng.' };
  }
  if (voucher.validTo && today > voucher.validTo) {
    return { ok: false, code: 'VOUCHER_INVALID', reason: 'expired', message: 'Mã giảm giá đã hết hạn.' };
  }
  if (voucher.maxUsesPerUser && userId) {
    const usedOrders = queryAll(
      "SELECT id FROM orders WHERE customerId = ? AND UPPER(voucherCode) = ? AND status != 'cancelled'",
      [userId, cleanCode]
    );
    if (usedOrders.length >= voucher.maxUsesPerUser) {
      return { ok: false, code: 'VOUCHER_INVALID', reason: 'max_uses', message: 'Bạn đã sử dụng hết lượt của mã này.' };
    }
  }
  if (subtotal < voucher.minOrder) {
    return {
      ok: false,
      code: 'VOUCHER_INVALID',
      reason: 'min_order',
      message: `Mã ${voucher.code} áp dụng cho đơn từ ${voucher.minOrder.toLocaleString('vi-VN')}đ.`
    };
  }

  let discountAmount = 0;
  let freeShip = subtotal >= FREESHIP_THRESHOLD;
  if (voucher.type === 'percent') {
    discountAmount = Math.round((subtotal * voucher.discount) / 100);
  } else if (voucher.type === 'fixed') {
    discountAmount = Math.min(subtotal, voucher.discount);
  } else if (voucher.type === 'freeship') {
    freeShip = true;
  }

  const shippingFee = freeShip ? 0 : SHIPPING_FEE;
  const total = Math.max(0, subtotal - discountAmount) + shippingFee;

  return {
    ok: true,
    voucher,
    discountAmount,
    freeShip,
    shippingFee,
    total
  };
}

function formatOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    customerId: row.customerId !== null && row.customerId !== undefined ? Number(row.customerId) : null,
    storeId: row.storeId,
    storeName: row.storeName,
    customer: JSON.parse(row.customer || '{}'),
    items: JSON.parse(row.items || '[]'),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shippingFee: Number(row.shippingFee),
    total: Number(row.total),
    voucherCode: row.voucherCode || null,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    status: row.status,
    heldFrom: row.heldFrom || null,
    holdReason: row.holdReason || null,
    cancelReason: row.cancelReason || null,
    cancelledBy: row.cancelledBy || null,
    cancelledAt: row.cancelledAt || null,
    refund: row.refund ? JSON.parse(row.refund) : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function computeLoyalty(userId) {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  const orders = queryAll('SELECT total, status FROM orders WHERE customerId = ?', [userId]);
  const reviews = queryAll('SELECT id FROM reviews WHERE userId = ?', [userId]);
  const redemptions = queryAll('SELECT * FROM redemptions WHERE userId = ? ORDER BY id DESC', [userId]);

  const fromOrders = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + Math.floor(Number(o.total) / 10000), 0);

  const fromReviews = reviews.length * 5;
  const baseBonus = user ? Number(user.points || 0) : 0;
  const earned = fromOrders + fromReviews + baseBonus;
  const spent = redemptions.reduce((sum, r) => sum + Number(r.cost), 0);
  const balance = Math.max(0, earned - spent);

  const pending = orders
    .filter((o) => !['completed', 'cancelled'].includes(o.status))
    .reduce((sum, o) => sum + Math.floor(Number(o.total) / 10000), 0);

  let tierIndex = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (earned >= TIERS[i].min) tierIndex = i;
  }
  const tier = TIERS[tierIndex];
  const nextTier = tierIndex + 1 < TIERS.length ? TIERS[tierIndex + 1] : null;

  return {
    earned,
    fromOrders,
    fromReviews,
    spent,
    balance,
    pending,
    tier,
    nextTier,
    redemptions: redemptions.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      rewardId: r.rewardId,
      rewardName: r.rewardName,
      cost: Number(r.cost),
      voucherCode: r.voucherCode,
      createdAt: r.createdAt
    }))
  };
}

module.exports = {
  SHIPPING_FEE,
  FREESHIP_THRESHOLD,
  SIZE_L_EXTRA,
  TIERS,
  REWARDS,
  removeVietnameseTones,
  slugify,
  formatProduct,
  formatStore,
  formatVoucher,
  validateVoucherForUser,
  formatOrder,
  computeLoyalty
};
