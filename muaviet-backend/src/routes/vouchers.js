const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { formatVoucher, validateVoucherForUser } = require('../helpers');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const all = queryAll('SELECT * FROM vouchers').map(formatVoucher);
  if (req.user.role === 'admin' || req.user.role === 'staff') {
    return res.json(all);
  }
  const today = new Date().toISOString().slice(0, 10);
  const usable = all.filter((v) => {
    if (!v.active) return false;
    if (v.ownerId && v.ownerId !== req.user.id) return false;
    if (v.validFrom && today < v.validFrom) return false;
    if (v.validTo && today > v.validTo) return false;
    return true;
  });
  return res.json(usable);
});

router.post('/', requireAuth, requireRoles('admin'), (req, res) => {
  const b = req.body || {};
  if (!b.code || !b.type || b.discount === undefined) {
    return res.status(400).json({ message: 'Thiếu mã, loại hoặc giá trị giảm giá.', code: 'VALIDATION_ERROR' });
  }
  const code = String(b.code).trim().toUpperCase();
  if (queryOne('SELECT code FROM vouchers WHERE UPPER(code) = ?', [code])) {
    return res.status(409).json({ message: 'Mã voucher đã tồn tại.', code: 'DUPLICATE_VOUCHER' });
  }
  runSql(
    `INSERT INTO vouchers (code, type, discount, minOrder, desc, active, usageCount, ownerId, maxUsesPerUser, validFrom, validTo, source)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
    [
      code,
      b.type,
      Number(b.discount),
      Number(b.minOrder || 0),
      b.desc || '',
      b.active === false ? 0 : 1,
      b.ownerId || null,
      b.maxUsesPerUser || null,
      b.validFrom || null,
      b.validTo || null,
      b.source || 'admin'
    ]
  );
  const created = queryOne('SELECT * FROM vouchers WHERE code = ?', [code]);
  return res.status(201).json(formatVoucher(created));
});

router.post('/validate', requireAuth, (req, res) => {
  const { code, subtotal } = req.body || {};
  if (!code || subtotal === undefined || Number(subtotal) < 0) {
    return res.status(400).json({
      ok: false,
      code: 'VOUCHER_INVALID',
      reason: 'invalid_input',
      message: 'Vui lòng nhập mã giảm giá và tạm tính hợp lệ.'
    });
  }
  const result = validateVoucherForUser(code, Number(subtotal), req.user.id);
  if (!result.ok) {
    return res.status(400).json(result);
  }
  return res.json(result);
});

router.put('/:code', requireAuth, requireRoles('admin'), (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  const existing = queryOne('SELECT * FROM vouchers WHERE UPPER(code) = ?', [code]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql(
    `UPDATE vouchers SET type = ?, discount = ?, minOrder = ?, desc = ?, active = ?, validFrom = ?, validTo = ? WHERE UPPER(code) = ?`,
    [
      b.type !== undefined ? b.type : existing.type,
      b.discount !== undefined ? Number(b.discount) : existing.discount,
      b.minOrder !== undefined ? Number(b.minOrder) : existing.minOrder,
      b.desc !== undefined ? b.desc : existing.desc,
      b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
      b.validFrom !== undefined ? b.validFrom : existing.validFrom,
      b.validTo !== undefined ? b.validTo : existing.validTo,
      code
    ]
  );
  const updated = queryOne('SELECT * FROM vouchers WHERE UPPER(code) = ?', [code]);
  return res.json(formatVoucher(updated));
});

router.delete('/:code', requireAuth, requireRoles('admin'), (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  const existing = queryOne('SELECT * FROM vouchers WHERE UPPER(code) = ?', [code]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  runSql('DELETE FROM vouchers WHERE UPPER(code) = ?', [code]);
  return res.status(204).send();
});

module.exports = router;
