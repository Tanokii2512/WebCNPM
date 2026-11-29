const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const {
  validateVoucherForUser,
  formatOrder,
  removeVietnameseTones,
  SHIPPING_FEE,
  FREESHIP_THRESHOLD,
  SIZE_L_EXTRA
} = require('../helpers');

const router = express.Router();

const TRANSITIONS = {
  pending: 'confirmed',
  confirmed: 'brewing',
  brewing: 'shipping',
  shipping: 'completed'
};

function computeOrderDraft(body, user, enforceAvailability = true) {
  const { storeId, items, voucherCode } = body || {};
  if (!storeId || !Array.isArray(items) || items.length === 0) {
    return { error: { status: 400, message: 'Vui lòng chọn chi nhánh và ít nhất 1 món.', code: 'VALIDATION_ERROR' } };
  }

  const store = queryOne('SELECT * FROM stores WHERE id = ?', [storeId]);
  if (!store) {
    return { error: { status: 400, message: 'Chi nhánh không tồn tại.', code: 'VALIDATION_ERROR' } };
  }
  if (enforceAvailability && !store.isActive) {
    return { error: { status: 409, message: 'Chi nhánh hiện đang tạm ngưng nhận đơn.', code: 'STORE_UNAVAILABLE' } };
  }

  const builtItems = [];
  for (const item of items) {
    const prod = queryOne('SELECT * FROM products WHERE id = ?', [item.productId]);
    if (!prod) {
      return { error: { status: 400, message: `Sản phẩm không tồn tại: ${item.productId}`, code: 'VALIDATION_ERROR' } };
    }
    if (enforceAvailability && !prod.isAvailable) {
      return {
        error: {
          status: 409,
          message: `Món đã hết hàng: ${prod.name}.`,
          code: 'PRODUCT_UNAVAILABLE'
        }
      };
    }

    const size = item.size === 'L' ? 'L' : 'M';
    const sizeExtra = size === 'L' ? SIZE_L_EXTRA : 0;
    // toppingIds có thể lặp lại 1 id nhiều lần = số phần topping đó (tối đa 3 phần / loại / ly)
    const MAX_TOPPING_QTY = 3;
    const rawToppingIds = Array.isArray(item.toppingIds) ? item.toppingIds : [];
    const toppingCounts = new Map();
    for (const tId of rawToppingIds) {
      toppingCounts.set(tId, Math.min(MAX_TOPPING_QTY, (toppingCounts.get(tId) || 0) + 1));
    }
    const toppingIds = [];
    const toppingNames = [];
    let toppingsPrice = 0;

    for (const [tId, count] of toppingCounts) {
      const t = queryOne('SELECT * FROM toppings WHERE id = ?', [tId]);
      if (t) {
        toppingNames.push(count > 1 ? `${t.name} x${count}` : t.name);
        toppingsPrice += Number(t.price) * count;
        for (let i = 0; i < count; i++) toppingIds.push(tId);
      }
    }

    const qty = Math.max(1, Math.min(99, Number(item.quantity || 1)));
    const unitPrice = Number(prod.price) + sizeExtra + toppingsPrice;
    const price = unitPrice * qty;

    builtItems.push({
      id: prod.id,
      name: prod.name,
      image: prod.image || '',
      size,
      sweetness: item.sweetness || '100%',
      ice: item.ice || '100%',
      toppings: toppingNames,
      toppingIds,
      quantity: qty,
      unitPrice,
      price,
      note: item.note || ''
    });
  }

  const subtotal = builtItems.reduce((s, it) => s + it.price, 0);
  let discount = 0;
  let freeShip = subtotal >= FREESHIP_THRESHOLD;
  let validCode = null;

  if (voucherCode && String(voucherCode).trim()) {
    const vRes = validateVoucherForUser(voucherCode, subtotal, user.id);
    if (!vRes.ok) {
      return { error: { status: 400, message: vRes.message, code: vRes.code } };
    }
    discount = vRes.discountAmount;
    freeShip = vRes.freeShip;
    validCode = vRes.voucher.code;
  }

  const shippingFee = freeShip ? 0 : SHIPPING_FEE;
  const total = Math.max(0, subtotal - discount) + shippingFee;

  return {
    store,
    builtItems,
    subtotal,
    discount,
    shippingFee,
    total,
    validCode
  };
}

router.post('/preview', requireAuth, (req, res) => {
  const draft = computeOrderDraft(req.body, req.user, true);
  if (draft.error) {
    return res.status(draft.error.status).json({
      message: draft.error.message,
      code: draft.error.code
    });
  }
  return res.json({
    items: draft.builtItems,
    subtotal: draft.subtotal,
    discount: draft.discount,
    shippingFee: draft.shippingFee,
    total: draft.total
  });
});

router.post('/', requireAuth, (req, res) => {
  const draft = computeOrderDraft(req.body, req.user, true);
  if (draft.error) {
    return res.status(draft.error.status).json({
      message: draft.error.message,
      code: draft.error.code
    });
  }

  const customerInput = (req.body && req.body.customer) || {};
  const customer = {
    fullName: customerInput.fullName || req.user.fullName,
    phone: customerInput.phone || req.user.phone || '',
    address: customerInput.address || req.user.address || '',
    note: customerInput.note || ''
  };

  const paymentMethod = ['cod', 'momo', 'vietqr', 'zalopay'].includes(req.body.paymentMethod)
    ? req.body.paymentMethod
    : 'cod';
  const paymentStatus = paymentMethod === 'cod' ? 'pending' : 'paid';
  const orderId = `MV-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  runSql(
    `INSERT INTO orders (id, customerId, storeId, storeName, customer, items, subtotal, discount, shippingFee, total, voucherCode, paymentMethod, paymentStatus, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [
      orderId,
      req.user.id,
      draft.store.id,
      draft.store.name,
      JSON.stringify(customer),
      JSON.stringify(draft.builtItems),
      draft.subtotal,
      draft.discount,
      draft.shippingFee,
      draft.total,
      draft.validCode,
      paymentMethod,
      paymentStatus,
      now,
      now
    ]
  );

  if (draft.validCode) {
    runSql('UPDATE vouchers SET usageCount = usageCount + 1 WHERE code = ?', [draft.validCode]);
  }

  const created = queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  return res.status(201).json(formatOrder(created));
});

router.get('/', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const { status, storeId, from, to, q } = req.query;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));

  let list = queryAll('SELECT * FROM orders ORDER BY createdAt DESC').map(formatOrder);

  // Staff only sees orders of their assigned branch
  if (req.user.role === 'staff' && req.user.branchId) {
    list = list.filter((o) => o.storeId === req.user.branchId);
  } else if (storeId) {
    list = list.filter((o) => o.storeId === storeId);
  }

  if (status) {
    list = list.filter((o) => o.status === status);
  }
  if (from) {
    list = list.filter((o) => o.createdAt.slice(0, 10) >= from);
  }
  if (to) {
    list = list.filter((o) => o.createdAt.slice(0, 10) <= to);
  }
  if (q) {
    const kw = removeVietnameseTones(q);
    list = list.filter(
      (o) =>
        removeVietnameseTones(o.id).includes(kw) ||
        removeVietnameseTones(o.customer.fullName).includes(kw) ||
        String(o.customer.phone || '').includes(String(q).trim())
    );
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = list.slice(start, start + limit);

  return res.json({
    data,
    pagination: { page, limit, total, totalPages }
  });
});

router.get('/my', requireAuth, (req, res) => {
  const list = queryAll('SELECT * FROM orders WHERE customerId = ? ORDER BY createdAt DESC', [req.user.id])
    .map(formatOrder);
  return res.json(list);
});

router.get('/:id', requireAuth, (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  if (req.user.role === 'customer' && row.customerId !== req.user.id) {
    return res.status(403).json({ message: 'Bạn không có quyền xem đơn hàng này.', code: 'FORBIDDEN' });
  }
  return res.json(formatOrder(row));
});

router.patch('/:id/status', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const nextStatus = req.body && req.body.status;
  if (TRANSITIONS[row.status] !== nextStatus) {
    return res.status(409).json({
      message: `Không thể chuyển trạng thái đơn từ ${row.status} sang ${nextStatus}.`,
      code: 'INVALID_TRANSITION'
    });
  }
  const now = new Date().toISOString();
  const nextPaymentStatus = nextStatus === 'completed' ? 'paid' : row.paymentStatus;
  runSql(
    'UPDATE orders SET status = ?, paymentStatus = ?, updatedAt = ? WHERE id = ?',
    [nextStatus, nextPaymentStatus, now, req.params.id]
  );
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

router.post('/:id/hold', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  if (['completed', 'cancelled', 'on_hold'].includes(row.status)) {
    return res.status(409).json({ message: 'Không thể treo đơn ở trạng thái hiện tại.', code: 'INVALID_TRANSITION' });
  }
  const reason = (req.body && req.body.reason) || 'Tạm treo xử lý';
  const now = new Date().toISOString();
  runSql(
    "UPDATE orders SET status = 'on_hold', heldFrom = ?, holdReason = ?, updatedAt = ? WHERE id = ?",
    [row.status, reason, now, req.params.id]
  );
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

router.post('/:id/resume', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  if (row.status !== 'on_hold') {
    return res.status(409).json({ message: 'Đơn hàng không ở trạng thái tạm treo.', code: 'INVALID_TRANSITION' });
  }
  const resumeStatus = row.heldFrom || 'pending';
  const now = new Date().toISOString();
  runSql(
    'UPDATE orders SET status = ?, heldFrom = NULL, holdReason = NULL, updatedAt = ? WHERE id = ?',
    [resumeStatus, now, req.params.id]
  );
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

router.post('/:id/cancel', requireAuth, (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  if (req.user.role === 'customer') {
    if (row.customerId !== req.user.id || row.status !== 'pending') {
      return res.status(409).json({
        message: 'Khách hàng chỉ có thể hủy đơn của mình khi chưa được xác nhận.',
        code: 'INVALID_TRANSITION'
      });
    }
  } else if (['completed', 'cancelled'].includes(row.status)) {
    return res.status(409).json({
      message: 'Không thể hủy đơn đã hoàn thành hoặc đã hủy.',
      code: 'INVALID_TRANSITION'
    });
  }

  const now = new Date().toISOString();
  const reason = (req.body && req.body.reason) || 'Hủy đơn';
  const refundObj = row.paymentStatus === 'paid'
    ? JSON.stringify({ status: 'pending', amount: Number(row.total) })
    : row.refund;

  runSql(
    "UPDATE orders SET status = 'cancelled', cancelReason = ?, cancelledBy = ?, cancelledAt = ?, refund = ?, updatedAt = ? WHERE id = ?",
    [reason, req.user.role, now, refundObj, now, req.params.id]
  );
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

router.post('/:id/refund', requireAuth, requireRoles('admin'), (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const amount = (req.body && req.body.amount !== undefined) ? Number(req.body.amount) : Number(row.total);
  const refundObj = JSON.stringify({ status: 'pending', amount });
  const now = new Date().toISOString();
  runSql('UPDATE orders SET refund = ?, updatedAt = ? WHERE id = ?', [refundObj, now, req.params.id]);
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

router.post('/:id/refund/complete', requireAuth, requireRoles('admin'), (req, res) => {
  const row = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const currentRefund = row.refund ? JSON.parse(row.refund) : { amount: Number(row.total) };
  currentRefund.status = 'completed';
  const now = new Date().toISOString();
  runSql('UPDATE orders SET refund = ?, updatedAt = ? WHERE id = ?', [
    JSON.stringify(currentRefund),
    now,
    req.params.id
  ]);
  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  return res.json(formatOrder(updated));
});

module.exports = router;
