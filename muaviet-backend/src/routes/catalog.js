const express = require('express');
const { queryAll, queryOne, runSql } = require('../db');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { removeVietnameseTones, slugify, formatProduct } = require('../helpers');

const router = express.Router();

// Categories
router.get('/categories', (req, res) => {
  const rows = queryAll('SELECT * FROM categories');
  return res.json(rows);
});

// Toppings
router.get('/toppings', (req, res) => {
  const rows = queryAll('SELECT * FROM toppings');
  return res.json(rows.map((r) => ({ ...r, price: Number(r.price) })));
});

router.post('/toppings', requireAuth, requireRoles('admin'), (req, res) => {
  const { id, name, price, description } = req.body || {};
  if (!name || price === undefined) {
    return res.status(400).json({ message: 'Thiếu tên hoặc giá topping.', code: 'VALIDATION_ERROR' });
  }
  const toppingId = id || `t-${slugify(name)}`;
  runSql('INSERT INTO toppings (id, name, price, description) VALUES (?, ?, ?, ?)', [
    toppingId,
    String(name).trim(),
    Number(price),
    description || ''
  ]);
  const created = queryOne('SELECT * FROM toppings WHERE id = ?', [toppingId]);
  return res.status(201).json({ ...created, price: Number(created.price) });
});

router.delete('/toppings/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM toppings WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  runSql('DELETE FROM toppings WHERE id = ?', [req.params.id]);
  return res.status(204).send();
});

// Products
router.get('/products', (req, res) => {
  const { category, q, sort, available } = req.query;
  let list = queryAll('SELECT * FROM products').map(formatProduct);

  if (category) {
    list = list.filter((p) => p.category === category);
  }
  if (available === 'true' || available === '1') {
    list = list.filter((p) => p.isAvailable);
  } else if (available === 'false' || available === '0') {
    list = list.filter((p) => !p.isAvailable);
  }
  if (q) {
    const kw = removeVietnameseTones(q);
    list = list.filter(
      (p) =>
        removeVietnameseTones(p.name).includes(kw) ||
        removeVietnameseTones(p.origin).includes(kw) ||
        removeVietnameseTones(p.description).includes(kw)
    );
  }
  if (sort === 'price_asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.price - a.price);
  } else if (sort === 'name') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }

  return res.json(list);
});

router.post('/products', requireAuth, requireRoles('admin'), (req, res) => {
  const { id, name, category, price, image, description, ingredients, isSignature, isAvailable, badge, badgeType, origin, calories, notes } = req.body || {};
  if (!name || !category || price === undefined) {
    return res.status(400).json({ message: 'Thiếu thông tin sản phẩm bắt buộc.', code: 'VALIDATION_ERROR' });
  }
  const prodId = id ? String(id).trim() : slugify(name);
  if (queryOne('SELECT id FROM products WHERE id = ?', [prodId])) {
    return res.status(409).json({ message: 'Mã sản phẩm đã tồn tại.', code: 'DUPLICATE_ID' });
  }

  runSql(
    `INSERT INTO products (id, name, category, price, image, badge, badgeType, origin, calories, description, ingredients, notes, isSignature, isAvailable)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      prodId,
      String(name).trim(),
      String(category).trim(),
      Number(price),
      image || '',
      badge || '',
      badgeType || '',
      origin || '',
      calories || '',
      description || '',
      JSON.stringify(Array.isArray(ingredients) ? ingredients : []),
      notes || '',
      isSignature ? 1 : 0,
      isAvailable === false ? 0 : 1
    ]
  );

  const created = queryOne('SELECT * FROM products WHERE id = ?', [prodId]);
  return res.status(201).json(formatProduct(created));
});

router.get('/products/:id', (req, res) => {
  const row = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!row) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  return res.json(formatProduct(row));
});

router.put('/products/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const b = req.body || {};
  runSql(
    `UPDATE products SET name = ?, category = ?, price = ?, image = ?, badge = ?, badgeType = ?, origin = ?, calories = ?, description = ?, ingredients = ?, notes = ?, isSignature = ?, isAvailable = ? WHERE id = ?`,
    [
      b.name !== undefined ? String(b.name).trim() : existing.name,
      b.category !== undefined ? String(b.category).trim() : existing.category,
      b.price !== undefined ? Number(b.price) : existing.price,
      b.image !== undefined ? b.image : existing.image,
      b.badge !== undefined ? b.badge : existing.badge,
      b.badgeType !== undefined ? b.badgeType : existing.badgeType,
      b.origin !== undefined ? b.origin : existing.origin,
      b.calories !== undefined ? b.calories : existing.calories,
      b.description !== undefined ? b.description : existing.description,
      b.ingredients !== undefined ? JSON.stringify(b.ingredients) : existing.ingredients,
      b.notes !== undefined ? b.notes : existing.notes,
      b.isSignature !== undefined ? (b.isSignature ? 1 : 0) : existing.isSignature,
      b.isAvailable !== undefined ? (b.isAvailable ? 1 : 0) : existing.isAvailable,
      req.params.id
    ]
  );
  const updated = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  return res.json(formatProduct(updated));
});

router.delete('/products/:id', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const activeOrders = queryAll(
    "SELECT items FROM orders WHERE status NOT IN ('completed', 'cancelled')"
  );
  const inUse = activeOrders.some((o) => {
    try {
      const items = JSON.parse(o.items || '[]');
      return items.some((it) => it.id === req.params.id);
    } catch (_) {
      return false;
    }
  });
  if (inUse) {
    return res.status(409).json({
      message: 'Không thể xóa sản phẩm đang nằm trong đơn hàng chưa hoàn thành.',
      code: 'PRODUCT_IN_ACTIVE_ORDER'
    });
  }
  runSql('DELETE FROM products WHERE id = ?', [req.params.id]);
  return res.status(204).send();
});

router.patch('/products/:id/availability', requireAuth, requireRoles('admin'), (req, res) => {
  const existing = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ message: 'Không tìm thấy dữ liệu.', code: 'NOT_FOUND' });
  }
  const isAvailable = Boolean(req.body && req.body.isAvailable);
  runSql('UPDATE products SET isAvailable = ? WHERE id = ?', [isAvailable ? 1 : 0, req.params.id]);
  const updated = queryOne('SELECT * FROM products WHERE id = ?', [req.params.id]);
  return res.json(formatProduct(updated));
});

router.get('/products/:id/reviews', (req, res) => {
  const rows = queryAll(
    'SELECT * FROM reviews WHERE productId = ? AND hidden = 0 ORDER BY id DESC',
    [req.params.id]
  );
  const count = rows.length;
  const avg = count > 0
    ? Number((rows.reduce((s, r) => s + Number(r.rating), 0) / count).toFixed(1))
    : 0;
  return res.json({
    count,
    avg,
    reviews: rows.map((r) => ({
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
  });
});

module.exports = router;
