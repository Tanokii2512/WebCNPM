const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const { initDb } = require('./db');
const { requireAdminPage } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const catalogRoutes = require('./routes/catalog');
const storesRoutes = require('./routes/stores');
const vouchersRoutes = require('./routes/vouchers');
const ordersRoutes = require('./routes/orders');
const communityRoutes = require('./routes/community');
const adminRoutes = require('./routes/admin');

const PORT = process.env.PORT || 4000;

async function start() {
  await initDb();

  const app = express();
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json());

  // Phục vụ ảnh sản phẩm /brand dùng chung với Frontend
  const frontendBrandDir = path.join(__dirname, '..', '..', 'muaviet-frontend', 'public', 'brand');
  if (fs.existsSync(frontendBrandDir)) {
    app.use('/brand', express.static(frontendBrandDir));
  }

  // Phục vụ giao diện React Admin đóng gói tại http://localhost:4000/admin
  const adminAppDir = path.join(__dirname, '..', 'public', 'admin-app');
  app.use('/admin-app', express.static(adminAppDir));
  app.get('/admin', (req, res) => {
    res.sendFile(path.join(adminAppDir, 'admin.html'));
  });

  // Ẩn thông tin mật khẩu mẫu khỏi Swagger UI & khóa bằng quyền Admin
  const openapiPath = path.join(__dirname, '..', 'openapi.json');
  const openapiSpec = JSON.parse(fs.readFileSync(openapiPath, 'utf-8'));
  if (openapiSpec.info) {
    openapiSpec.info.description =
      'chọn mùa ngon • giữ vị Việt — REST API nội bộ cho Website, Mobile App và Cổng Quản Trị Mùa Việt (Yêu cầu xác thực JWT).';
  }

  app.get('/openapi.json', requireAdminPage, (req, res) => res.json(openapiSpec));
  app.use('/api-docs', requireAdminPage, swaggerUi.serve, swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'Mùa Việt API Docs (Admin)'
  }));

  app.get('/', (req, res) => {
    res.redirect('/admin');
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api/stores', storesRoutes);
  app.use('/api/vouchers', vouchersRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api', communityRoutes);
  app.use('/api', adminRoutes);

  // Global error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({
      message: 'Lỗi máy chủ nội bộ.',
      code: 'INTERNAL_SERVER_ERROR'
    });
  });

  app.listen(PORT, () => {
    console.log('====================================================');
    console.log(`🍃 Mùa Việt Backend API:   http://localhost:${PORT}`);
    console.log(`🔐 Cổng Quản Trị Admin:    http://localhost:${PORT}/admin`);
    console.log(`📘 Swagger API (Admin):    http://localhost:${PORT}/api-docs`);
    console.log('====================================================');
  });
}

start();