const express = require('express');
const bcrypt = require('bcryptjs');
const { queryOne, runSql } = require('../db');
const { ADMIN_COOKIE_NAME, generateToken, sanitizeUser, requireAuth } = require('../middleware/auth');
const { computeLoyalty } = require('../helpers');

const router = express.Router();
// Track failed logins: identifier -> { count, lockedUntil }
const loginAttempts = new Map();

router.post('/register', (req, res) => {
  const { fullName, phone, email, password, birthday } = req.body || {};
  if (!fullName || !String(fullName).trim()) {
    return res.status(400).json({ message: 'Vui lòng nhập họ tên.', code: 'VALIDATION_ERROR' });
  }
  if (!phone || !String(phone).trim()) {
    return res.status(400).json({ message: 'Vui lòng nhập số điện thoại.', code: 'VALIDATION_ERROR' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ message: 'Mật khẩu cần tối thiểu 6 ký tự.', code: 'VALIDATION_ERROR' });
  }

  const cleanPhone = String(phone).trim();
  const cleanEmail = email ? String(email).trim().toLowerCase() : null;

  if (queryOne('SELECT id FROM users WHERE phone = ?', [cleanPhone])) {
    return res.status(409).json({ message: 'Số điện thoại này đã được đăng ký.', code: 'PHONE_EXISTS' });
  }
  if (cleanEmail && queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail])) {
    return res.status(409).json({ message: 'Email này đã được đăng ký.', code: 'EMAIL_EXISTS' });
  }

  const hash = bcrypt.hashSync(String(password), 10);
  const now = new Date().toISOString();
  runSql(
    `INSERT INTO users (username, fullName, phone, email, passwordHash, birthday, address, role, branchId, points, isLocked, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'customer', NULL, 0, 0, ?)`,
    [null, String(fullName).trim(), cleanPhone, cleanEmail, hash, birthday || null, '', now]
  );

  const created = queryOne('SELECT * FROM users WHERE phone = ?', [cleanPhone]);
  const token = generateToken(created);
  return res.status(201).json({
    token,
    user: sanitizeUser(created)
  });
});

router.post('/login', (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập tài khoản và mật khẩu.', code: 'VALIDATION_ERROR' });
  }

  const key = String(identifier).trim().toLowerCase();
  const attempt = loginAttempts.get(key);
  if (attempt && attempt.lockedUntil && Date.now() < attempt.lockedUntil) {
    return res.status(423).json({
      message: 'Nhập sai quá 5 lần, tài khoản bị khóa tạm thời 15 phút.',
      code: 'ACCOUNT_LOCKED'
    });
  }

  const user = queryOne(
    'SELECT * FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? OR phone = ?',
    [key, key, String(identifier).trim()]
  );

  if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
    const nextCount = (attempt ? attempt.count : 0) + 1;
    if (nextCount >= 5) {
      loginAttempts.set(key, { count: nextCount, lockedUntil: Date.now() + 15 * 60 * 1000 });
      return res.status(423).json({
        message: 'Nhập sai quá 5 lần, tài khoản bị khóa tạm thời 15 phút.',
        code: 'ACCOUNT_LOCKED'
      });
    }
    loginAttempts.set(key, { count: nextCount, lockedUntil: null });
    return res.status(401).json({
      message: 'Thông tin đăng nhập không đúng',
      code: 'INVALID_CREDENTIALS'
    });
  }

  if (user.isLocked) {
    return res.status(403).json({
      message: 'Tài khoản đã bị khóa, vui lòng liên hệ cửa hàng.',
      code: 'ACCOUNT_DISABLED'
    });
  }

  loginAttempts.delete(key);
  const token = generateToken(user);
  const outUser = sanitizeUser(user);
  if (user.role === 'customer') {
    outUser.points = computeLoyalty(user.id).balance;
  }

  if (user.role === 'admin') {
    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60 * 1000 // 8 giờ
    });
  }

  return res.json({ token, user: outUser });
});

router.post('/logout', requireAuth, (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  return res.status(204).send();
});

router.get('/me', requireAuth, (req, res) => {
  const outUser = sanitizeUser(req.user);
  if (req.user.role === 'customer') {
    outUser.points = computeLoyalty(req.user.id).balance;
  }
  return res.json(outUser);
});

router.put('/me', requireAuth, (req, res) => {
  const { fullName, address, email, avatarUrl, birthday } = req.body || {};
  if (birthday && req.user.birthday && birthday !== req.user.birthday) {
    return res.status(400).json({
      message: 'Ngày sinh chỉ được khai báo 1 lần.',
      code: 'VALIDATION_ERROR'
    });
  }

  const nextFullName = fullName !== undefined ? String(fullName).trim() : req.user.fullName;
  if (!nextFullName) {
    return res.status(400).json({ message: 'Họ tên không được để trống.', code: 'VALIDATION_ERROR' });
  }
  const nextAddress = address !== undefined ? String(address) : req.user.address;
  const nextEmail = email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : req.user.email;
  const nextAvatar = avatarUrl !== undefined ? avatarUrl : req.user.avatarUrl;
  const nextBirthday = req.user.birthday || birthday || null;

  runSql(
    'UPDATE users SET fullName = ?, address = ?, email = ?, avatarUrl = ?, birthday = ? WHERE id = ?',
    [nextFullName, nextAddress, nextEmail, nextAvatar, nextBirthday, req.user.id]
  );

  const updated = queryOne('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const outUser = sanitizeUser(updated);
  if (updated.role === 'customer') {
    outUser.points = computeLoyalty(updated.id).balance;
  }
  return res.json(outUser);
});

router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({
      message: 'Mật khẩu cần tối thiểu 6 ký tự.',
      code: 'VALIDATION_ERROR'
    });
  }
  if (!bcrypt.compareSync(String(currentPassword), req.user.passwordHash)) {
    return res.status(400).json({
      message: 'Mật khẩu hiện tại không chính xác.',
      code: 'VALIDATION_ERROR'
    });
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  runSql('UPDATE users SET passwordHash = ? WHERE id = ?', [hash, req.user.id]);
  return res.json({ message: 'Đổi mật khẩu thành công.' });
});

module.exports = router;
