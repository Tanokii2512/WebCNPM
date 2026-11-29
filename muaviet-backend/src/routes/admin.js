const express = require('express');
const bcrypt = require('bcryptjs');
const { queryAll, queryOne, runSql } = require('../db');
const { sanitizeUser, requireAuth, requireRoles } = require('../middleware/auth');
const { removeVietnameseTones, formatOrder, computeLoyalty } = require('../helpers');

const router = express.Router();

// --- Users ---
router.get('/users', requireAuth, requireRoles('admin'), (req, res) => {
  const { role, q } = req.query;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));

  let users = queryAll('SELECT * FROM users ORDER BY id ASC');
  if (role) users = users.filter((u) => u.role === role);
  if (q) {
    const kw = removeVietnameseTones(q);
    users = users.filter(
      (u) =>
        removeVietnameseTones(u.fullName).includes(kw) ||
        removeVietnameseTones(u.username).includes(kw) ||
        String(u.phone || '').includes(String(q).trim()) ||
        String(u.email || '').toLowerCase().includes(kw)
    );
  }

  const enriched = users.map((u) => {
    const base = sanitizeUser(u);
    if (u.role === 'customer') {
      base.points = computeLoyalty(u.id).balance;
    }
    const orders = queryAll('SELECT total, status FROM orders WHERE customerId = ?', [u.id]);
    const completed = orders.filter((o) => o.status === 'completed');
    return {
      ...base,
      orderCount: orders.length,
      totalSpent: completed.reduce((s, o) => s + Number(o.total), 0)
    };
  });

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return res.json({
    data: enriched.slice(start, start + limit),
    pagination: { page, limit, total, totalPages }
  });
});

router.post('/users', requireAuth, requireRoles('admin'), (req, res) => {
  const { username, fullName, password, phone, role, branchId } = req.body || {};
  if (!username || !fullName || !password || String(password).length < 6) {
    return res.status(400).json({
      message: 'Thiếu username, họ tên hoặc mật khẩu (tối thiểu 6 ký tự).',
      code: 'VALIDATION_ERROR'
    });
  }
  const safeRole = ['admin', 'staff'].includes(role) ? role : 'staff';
  if (queryOne('SELECT id FROM users WHERE LOWER(username) = ?', [String(username).trim().toLowerCase()])) {
    return res.status(409).json({ message: 'Tên đăng nhập đã tồn tại.', code: 'USERNAME_EXISTS' });
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const now = new Date().toISOString();
  runSql(
    `INSERT INTO users (username, fullName, phone, email, passwordHash, role, branchId, points, isLocked, createdAt)
     VALUES (?, ?, ?, NULL, ?, ?, ?, 0, 0, ?)`,
    [String(username).trim(), String(fullName).trim(), phone || '', hash, safeRole, branchId || null, now]
  );

  const created = queryOne('SELECT * FROM users WHERE username = ?', [String(username).trim()]);
  return res.status(201).json(sanitizeUser(created));
});

router.get('/users/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!user) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const orders = queryAll('SELECT * FROM orders WHERE customerId = ? ORDER BY createdAt DESC', [user.id])
    .map(formatOrder);
  const base = sanitizeUser(user);
  if (user.role === 'customer') {
    base.points = computeLoyalty(user.id).balance;
  }
  return res.json({ ...base, orders });
});

router.patch('/users/:id/lock', requireAuth, requireRoles('admin'), (req, res) => {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!user) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const isLocked = Boolean(req.body && req.body.isLocked);
  runSql('UPDATE users SET isLocked = ? WHERE id = ?', [isLocked ? 1 : 0, req.params.id]);
  const updated = queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
  return res.json(sanitizeUser(updated));
});

router.post('/users/:id/reset-password', requireAuth, requireRoles('admin'), (req, res) => {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!user) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ message: 'Mật khẩu cần tối thiểu 6 ký tự.', code: 'VALIDATION_ERROR' });
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  runSql('UPDATE users SET passwordHash = ? WHERE id = ?', [hash, req.params.id]);
  return res.json({ message: 'Đã đặt lại mật khẩu.' });
});

// --- Staff ---
router.get('/staff', requireAuth, requireRoles('admin'), (req, res) => {
  const { storeId, role, status } = req.query;
  let list = queryAll('SELECT * FROM staff');
  if (storeId) list = list.filter((s) => s.storeId === storeId);
  if (role) list = list.filter((s) => s.role === role);
  if (status) list = list.filter((s) => s.status === status);
  return res.json(list);
});

router.post('/staff', requireAuth, requireRoles('admin'), (req, res) => {
  const b = req.body || {};
  if (!b.fullName || !b.phone || !b.role || !b.storeId) {
    return res.status(400).json({ message: 'Thiếu thông tin nhân viên bắt buộc.', code: 'VALIDATION_ERROR' });
  }
  const id = b.id || `NV-${Math.floor(100 + Math.random() * 900)}`;
  const startDate = b.startDate || new Date().toISOString().slice(0, 10);
  runSql(
    `INSERT INTO staff (id, fullName, phone, role, storeId, shift, status, startDate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, b.fullName, b.phone, b.role, b.storeId, b.shift || 'Ca sáng (07:00-15:00)', b.status || 'working', startDate]
  );
  const created = queryOne('SELECT * FROM staff WHERE id = ?', [id]);
  return res.status(201).json(created);
});

router.put('/staff/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql(
    `UPDATE staff SET fullName = ?, phone = ?, role = ?, storeId = ?, shift = ?, status = ?, startDate = ? WHERE id = ?`,
    [
      b.fullName !== undefined ? b.fullName : existing.fullName,
      b.phone !== undefined ? b.phone : existing.phone,
      b.role !== undefined ? b.role : existing.role,
      b.storeId !== undefined ? b.storeId : existing.storeId,
      b.shift !== undefined ? b.shift : existing.shift,
      b.status !== undefined ? b.status : existing.status,
      b.startDate !== undefined ? b.startDate : existing.startDate,
      req.params.id
    ]
  );
  const updated = queryOne('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  return res.json(updated);
});

router.delete('/staff/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM staff WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  runSql('DELETE FROM staff WHERE id = ?', [req.params.id]);
  return res.status(204).send();
});

// --- Reports ---
router.get('/reports/summary', requireAuth, requireRoles('admin'), (req, res) => {
  const { from, to, storeId } = req.query;
  let orders = queryAll('SELECT * FROM orders').map(formatOrder);
  if (storeId) orders = orders.filter((o) => o.storeId === storeId);
  if (from) orders = orders.filter((o) => o.createdAt.slice(0, 10) >= from);
  if (to) orders = orders.filter((o) => o.createdAt.slice(0, 10) <= to);

  const totalOrders = orders.length;
  const completed = orders.filter((o) => o.status === 'completed');
  const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;

  const completedSum = completed.reduce((s, o) => s + o.total, 0);
  const refundedCompleted = orders
    .filter((o) => o.refund && o.refund.status === 'completed')
    .reduce((s, o) => s + Number(o.refund.amount || 0), 0);
  const revenue = Math.max(0, completedSum - refundedCompleted);
  const averageOrderValue = completed.length > 0 ? Math.round(revenue / completed.length) : 0;

  const pendingRefunds = orders
    .filter((o) => o.refund && o.refund.status === 'pending')
    .reduce((s, o) => s + Number(o.refund.amount || 0), 0);

  const byStatus = {};
  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
  }

  const storeMap = new Map();
  const prodMap = new Map();
  const dayMap = new Map();

  for (const o of completed) {
    // By store
    const st = storeMap.get(o.storeId) || { storeId: o.storeId, storeName: o.storeName, orders: 0, revenue: 0 };
    st.orders += 1;
    st.revenue += o.total;
    storeMap.set(o.storeId, st);

    // By day
    const day = o.createdAt.slice(0, 10);
    dayMap.set(day, (dayMap.get(day) || 0) + o.total);

    // Top products
    for (const it of o.items) {
      const p = prodMap.get(it.id) || { productId: it.id, name: it.name, quantity: 0, revenue: 0 };
      p.quantity += it.quantity;
      p.revenue += it.price;
      prodMap.set(it.id, p);
    }
  }

  const byStore = Array.from(storeMap.values());
  const topProducts = Array.from(prodMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  const revenueByDay = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, rev]) => ({ date, revenue: rev }));

  const customers = queryAll("SELECT id FROM users WHERE role = 'customer'").length;

  return res.json({
    totalOrders,
    completedOrders: completed.length,
    cancelledOrders,
    revenue,
    averageOrderValue,
    pendingRefunds,
    byStatus,
    byStore,
    topProducts,
    revenueByDay,
    customers
  });
});

module.exports = router;
