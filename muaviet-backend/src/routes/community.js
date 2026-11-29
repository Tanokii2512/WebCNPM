const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { TIERS, REWARDS, computeLoyalty, formatVoucher } = require('../helpers');

const router = express.Router();

// --- Loyalty ---
router.get('/loyalty/rewards', (req, res) => {
  return res.json({ tiers: TIERS, rewards: REWARDS });
});

router.get('/loyalty/me', requireAuth, (req, res) => {
  return res.json(computeLoyalty(req.user.id));
});

router.post('/loyalty/redeem', requireAuth, (req, res) => {
  if (req.user.role !== 'customer') {
    return res.status(403).json({
      message: 'Chỉ khách hàng mới đổi điểm được.',
      code: 'FORBIDDEN'
    });
  }
  const rewardId = req.body && req.body.rewardId;
  const reward = REWARDS.find((r) => r.id === rewardId);
  if (!reward) {
    return res.status(400).json({ message: 'Gói quà đổi điểm không hợp lệ.', code: 'VALIDATION_ERROR' });
  }

  const loyalty = computeLoyalty(req.user.id);
  if (loyalty.balance < reward.cost) {
    return res.status(409).json({
      message: `Bạn cần ${reward.cost} điểm, hiện có ${loyalty.balance} điểm.`,
      code: 'NOT_ENOUGH_POINTS'
    });
  }

  const voucherCode = `MV-${reward.id.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();

  runSql(
    `INSERT INTO vouchers (code, type, discount, minOrder, desc, active, usageCount, ownerId, maxUsesPerUser, source)
     VALUES (?, ?, ?, ?, ?, 1, 0, ?, 1, 'loyalty')`,
    [
      voucherCode,
      reward.voucher.type,
      reward.voucher.discount,
      reward.voucher.minOrder,
      `Quà đổi điểm: ${reward.name}`,
      req.user.id
    ]
  );

  runSql(
    `INSERT INTO redemptions (userId, userName, rewardId, rewardName, cost, voucherCode, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.fullName, reward.id, reward.name, reward.cost, voucherCode, now]
  );

  const redemption = queryOne('SELECT * FROM redemptions WHERE voucherCode = ?', [voucherCode]);
  const voucher = queryOne('SELECT * FROM vouchers WHERE code = ?', [voucherCode]);
  const updatedLoyalty = computeLoyalty(req.user.id);

  return res.status(201).json({
    redemption: {
      id: redemption.id,
      userId: redemption.userId,
      userName: redemption.userName,
      rewardId: redemption.rewardId,
      rewardName: redemption.rewardName,
      cost: Number(redemption.cost),
      voucherCode: redemption.voucherCode,
      createdAt: redemption.createdAt
    },
    voucher: formatVoucher(voucher),
    balance: updatedLoyalty.balance
  });
});

// --- Reviews ---
router.post('/reviews', requireAuth, (req, res) => {
  const { orderId, productId, rating, comment } = req.body || {};
  if (!orderId || !productId || !rating) {
    return res.status(400).json({ message: 'Thiếu thông tin đánh giá.', code: 'VALIDATION_ERROR' });
  }
  const order = queryOne('SELECT * FROM orders WHERE id = ? AND customerId = ?', [orderId, req.user.id]);
  if (!order || order.status !== 'completed') {
    return res.status(409).json({
      message: 'Chỉ có thể đánh giá món trong đơn hàng đã hoàn thành của bạn.',
      code: 'INVALID_REVIEW'
    });
  }
  const items = JSON.parse(order.items || '[]');
  if (!items.some((it) => it.id === productId)) {
    return res.status(409).json({
      message: 'Sản phẩm không nằm trong đơn hàng này.',
      code: 'INVALID_REVIEW'
    });
  }
  const dup = queryOne('SELECT id FROM reviews WHERE userId = ? AND orderId = ? AND productId = ?', [
    req.user.id,
    orderId,
    productId
  ]);
  if (dup) {
    return res.status(409).json({
      message: 'Bạn đã đánh giá món này cho đơn hàng này rồi.',
      code: 'ALREADY_REVIEWED'
    });
  }

  const now = new Date().toISOString();
  const safeRating = Math.max(1, Math.min(5, Number(rating)));
  runSql(
    `INSERT INTO reviews (userId, userName, productId, orderId, rating, comment, hidden, reply, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?)`,
    [req.user.id, req.user.fullName, productId, orderId, safeRating, comment || '', now]
  );

  const created = queryOne('SELECT * FROM reviews WHERE userId = ? AND orderId = ? AND productId = ?', [
    req.user.id,
    orderId,
    productId
  ]);
  return res.status(201).json({
    id: created.id,
    userId: created.userId,
    userName: created.userName,
    productId: created.productId,
    orderId: created.orderId,
    rating: Number(created.rating),
    comment: created.comment,
    hidden: Boolean(created.hidden),
    reply: created.reply || null,
    createdAt: created.createdAt
  });
});

router.get('/reviews', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const { productId, rating } = req.query;
  let list = queryAll('SELECT * FROM reviews ORDER BY id DESC');
  if (productId) list = list.filter((r) => r.productId === productId);
  if (rating) list = list.filter((r) => Number(r.rating) === Number(rating));
  return res.json(
    list.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      productId: r.productId,
      orderId: r.orderId,
      rating: Number(r.rating),
      comment: r.comment,
      hidden: Boolean(r.hidden),
      reply: r.reply || null,
      createdAt: r.createdAt
    }))
  );
});

router.patch('/reviews/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM reviews WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql('UPDATE reviews SET hidden = ?, reply = ? WHERE id = ?', [
    b.hidden !== undefined ? (b.hidden ? 1 : 0) : existing.hidden,
    b.reply !== undefined ? b.reply : existing.reply,
    req.params.id
  ]);
  const updated = queryOne('SELECT * FROM reviews WHERE id = ?', [req.params.id]);
  return res.json({
    id: updated.id,
    userId: updated.userId,
    userName: updated.userName,
    productId: updated.productId,
    orderId: updated.orderId,
    rating: Number(updated.rating),
    comment: updated.comment,
    hidden: Boolean(updated.hidden),
    reply: updated.reply || null,
    createdAt: updated.createdAt
  });
});

// --- Feedbacks ---
router.get('/feedbacks/topics', (req, res) => {
  return res.json({
    types: ['complaint', 'suggestion', 'praise'],
    topics: ['Chất lượng đồ uống', 'Giao hàng', 'Thái độ phục vụ', 'Ứng dụng & Website', 'Khác']
  });
});

router.post('/feedbacks', requireAuth, (req, res) => {
  const { type, topic, content, orderId, storeId } = req.body || {};
  if (!type || !topic || !content) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ nội dung phản hồi.', code: 'VALIDATION_ERROR' });
  }
  const now = new Date().toISOString();
  runSql(
    `INSERT INTO feedbacks (userId, type, topic, content, orderId, storeId, status, reply, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, 'new', '', ?)`,
    [req.user.id, type, topic, content, orderId || '', storeId || '', now]
  );
  const created = queryOne('SELECT * FROM feedbacks ORDER BY id DESC LIMIT 1');
  return res.status(201).json({
    id: created.id,
    type: created.type,
    topic: created.topic,
    content: created.content,
    orderId: created.orderId,
    storeId: created.storeId,
    status: created.status,
    reply: created.reply
  });
});

router.get('/feedbacks', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const { status, type, storeId } = req.query;
  let list = queryAll('SELECT * FROM feedbacks ORDER BY id DESC');
  if (status) list = list.filter((f) => f.status === status);
  if (type) list = list.filter((f) => f.type === type);
  if (storeId) list = list.filter((f) => f.storeId === storeId);
  return res.json(
    list.map((f) => ({
      id: f.id,
      type: f.type,
      topic: f.topic,
      content: f.content,
      orderId: f.orderId,
      storeId: f.storeId,
      status: f.status,
      reply: f.reply
    }))
  );
});

router.get('/feedbacks/my', requireAuth, (req, res) => {
  const list = queryAll('SELECT * FROM feedbacks WHERE userId = ? ORDER BY id DESC', [req.user.id]);
  return res.json(
    list.map((f) => ({
      id: f.id,
      type: f.type,
      topic: f.topic,
      content: f.content,
      orderId: f.orderId,
      storeId: f.storeId,
      status: f.status,
      reply: f.reply
    }))
  );
});

router.patch('/feedbacks/:id', requireAuth, requireRoles('admin', 'staff'), (req, res) => {
  const existing = queryOne('SELECT * FROM feedbacks WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql('UPDATE feedbacks SET status = ?, reply = ? WHERE id = ?', [
    b.status !== undefined ? b.status : existing.status,
    b.reply !== undefined ? b.reply : existing.reply,
    req.params.id
  ]);
  const updated = queryOne('SELECT * FROM feedbacks WHERE id = ?', [req.params.id]);
  return res.json({
    id: updated.id,
    type: updated.type,
    topic: updated.topic,
    content: updated.content,
    orderId: updated.orderId,
    storeId: updated.storeId,
    status: updated.status,
    reply: updated.reply
  });
});

// --- Announcements ---
router.get('/announcements', (req, res) => {
  const showAll = req.query.all === 'true' || req.query.all === '1';
  let list = queryAll('SELECT * FROM announcements ORDER BY id DESC');
  if (!showAll) {
    const today = new Date().toISOString().slice(0, 10);
    list = list.filter((a) => {
      if (!a.active) return false;
      if (a.startDate && today < a.startDate) return false;
      if (a.endDate && today > a.endDate) return false;
      return true;
    });
  }
  return res.json(
    list.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      icon: a.icon,
      voucherCode: a.voucherCode || null,
      startDate: a.startDate || null,
      endDate: a.endDate || null,
      active: Boolean(a.active),
      createdAt: a.createdAt
    }))
  );
});

router.post('/announcements', requireAuth, requireRoles('admin'), (req, res) => {
  const b = req.body || {};
  if (!b.title) {
    return res.status(400).json({ message: 'Tiêu đề thông báo là bắt buộc.', code: 'VALIDATION_ERROR' });
  }
  const now = new Date().toISOString();
  runSql(
    `INSERT INTO announcements (title, body, icon, voucherCode, startDate, endDate, active, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      b.title,
      b.body || '',
      b.icon || '🍂',
      b.voucherCode || null,
      b.startDate || null,
      b.endDate || null,
      b.active === false ? 0 : 1,
      now
    ]
  );
  const created = queryOne('SELECT * FROM announcements ORDER BY id DESC LIMIT 1');
  return res.status(201).json({
    id: created.id,
    title: created.title,
    body: created.body,
    icon: created.icon,
    voucherCode: created.voucherCode || null,
    startDate: created.startDate || null,
    endDate: created.endDate || null,
    active: Boolean(created.active),
    createdAt: created.createdAt
  });
});

router.put('/announcements/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM announcements WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql(
    `UPDATE announcements SET title = ?, body = ?, icon = ?, voucherCode = ?, startDate = ?, endDate = ?, active = ? WHERE id = ?`,
    [
      b.title !== undefined ? b.title : existing.title,
      b.body !== undefined ? b.body : existing.body,
      b.icon !== undefined ? b.icon : existing.icon,
      b.voucherCode !== undefined ? b.voucherCode : existing.voucherCode,
      b.startDate !== undefined ? b.startDate : existing.startDate,
      b.endDate !== undefined ? b.endDate : existing.endDate,
      b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
      req.params.id
    ]
  );
  const updated = queryOne('SELECT * FROM announcements WHERE id = ?', [req.params.id]);
  return res.json({
    id: updated.id,
    title: updated.title,
    body: updated.body,
    icon: updated.icon,
    voucherCode: updated.voucherCode || null,
    startDate: updated.startDate || null,
    endDate: updated.endDate || null,
    active: Boolean(updated.active),
    createdAt: updated.createdAt
  });
});

module.exports = router;
