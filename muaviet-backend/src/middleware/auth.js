const jwt = require('jsonwebtoken');
const { queryOne } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'muaviet_super_secret_key_2026';
const ADMIN_COOKIE_NAME = 'mv_admin_token';

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req);
  return cookies[ADMIN_COOKIE_NAME] || null;
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, branchId: user.branchId || null },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username || null,
    fullName: row.fullName,
    phone: row.phone || '',
    email: row.email || null,
    birthday: row.birthday || null,
    avatarUrl: row.avatarUrl || null,
    address: row.address || '',
    role: row.role,
    branchId: row.branchId || null,
    points: Number(row.points || 0),
    isLocked: Boolean(row.isLocked),
    createdAt: row.createdAt
  };
}

function resolveUserFromRequest(req) {
  const token = extractToken(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = queryOne('SELECT * FROM users WHERE id = ?', [payload.id]);
    if (!user || user.isLocked) return null;
    return user;
  } catch (_) {
    return null;
  }
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      message: 'Chưa đăng nhập hoặc token hết hạn.',
      code: 'UNAUTHORIZED'
    });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = queryOne('SELECT * FROM users WHERE id = ?', [payload.id]);
    if (!user) {
      return res.status(401).json({
        message: 'Chưa đăng nhập hoặc token hết hạn.',
        code: 'UNAUTHORIZED'
      });
    }
    if (user.isLocked) {
      return res.status(403).json({
        message: 'Tài khoản đã bị khóa, vui lòng liên hệ cửa hàng.',
        code: 'ACCOUNT_DISABLED'
      });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      message: 'Chưa đăng nhập hoặc token hết hạn.',
      code: 'UNAUTHORIZED'
    });
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Bạn không có quyền thực hiện thao tác này.',
        code: 'FORBIDDEN'
      });
    }
    next();
  };
}

// Chặn truy cập trực tiếp /api-docs và /openapi.json nếu chưa đăng nhập tài khoản admin
function requireAdminPage(req, res, next) {
  const user = resolveUserFromRequest(req);
  if (!user || user.role !== 'admin') {
    return res.redirect('/admin');
  }
  req.user = user;
  next();
}

module.exports = {
  ADMIN_COOKIE_NAME,
  generateToken,
  sanitizeUser,
  requireAuth,
  requireRoles,
  requireAdminPage
};