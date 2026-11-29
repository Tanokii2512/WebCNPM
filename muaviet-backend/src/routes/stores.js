const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { slugify, formatStore } = require('../helpers');

const router = express.Router();

router.get('/', (req, res) => {
  const { city, active } = req.query;
  let list = queryAll('SELECT * FROM stores').map(formatStore);
  if (city) {
    list = list.filter((s) => s.city.toLowerCase().includes(String(city).toLowerCase()));
  }
  if (active === 'true' || active === '1') {
    list = list.filter((s) => s.isActive);
  }
  return res.json(list);
});

router.post('/', requireAuth, requireRoles('admin'), (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.city || !b.address || !b.phone) {
    return res.status(400).json({ message: 'Thiếu thông tin chi nhánh bắt buộc.', code: 'VALIDATION_ERROR' });
  }
  const storeId = b.id || slugify(b.name);
  runSql(
    `INSERT INTO stores (id, city, name, address, phone, features, isPopular, openTime, closeTime, closedDays, isActive)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      storeId,
      b.city,
      b.name,
      b.address,
      b.phone,
      JSON.stringify(Array.isArray(b.features) ? b.features : []),
      b.isPopular ? 1 : 0,
      b.openTime || '07:00',
      b.closeTime || '22:00',
      JSON.stringify(Array.isArray(b.closedDays) ? b.closedDays : []),
      b.isActive === false ? 0 : 1
    ]
  );
  const created = queryOne('SELECT * FROM stores WHERE id = ?', [storeId]);
  return res.status(201).json(formatStore(created));
});

router.get('/:id', (req, res) => {
  const row = queryOne('SELECT * FROM stores WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  return res.json(formatStore(row));
});

router.put('/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM stores WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql(
    `UPDATE stores SET city = ?, name = ?, address = ?, phone = ?, features = ?, isPopular = ?, openTime = ?, closeTime = ?, closedDays = ?, isActive = ? WHERE id = ?`,
    [
      b.city !== undefined ? b.city : existing.city,
      b.name !== undefined ? b.name : existing.name,
      b.address !== undefined ? b.address : existing.address,
      b.phone !== undefined ? b.phone : existing.phone,
      b.features !== undefined ? JSON.stringify(b.features) : existing.features,
      b.isPopular !== undefined ? (b.isPopular ? 1 : 0) : existing.isPopular,
      b.openTime !== undefined ? b.openTime : existing.openTime,
      b.closeTime !== undefined ? b.closeTime : existing.closeTime,
      b.closedDays !== undefined ? JSON.stringify(b.closedDays) : existing.closedDays,
      b.isActive !== undefined ? (b.isActive ? 1 : 0) : existing.isActive,
      req.params.id
    ]
  );
  const updated = queryOne('SELECT * FROM stores WHERE id = ?', [req.params.id]);
  return res.json(formatStore(updated));
});

router.delete('/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM stores WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const activeOrder = queryOne(
    "SELECT id FROM orders WHERE storeId = ? AND status NOT IN ('completed', 'cancelled') LIMIT 1",
    [req.params.id]
  );
  if (activeOrder) {
    return res.status(409).json({
      message: 'Chi nhánh đang có đơn hàng chưa hoàn thành.',
      code: 'STORE_HAS_ACTIVE_ORDERS'
    });
  }
  runSql('DELETE FROM stores WHERE id = ?', [req.params.id]);
  return res.status(204).send();
});

module.exports = router;
