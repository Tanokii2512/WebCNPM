# Mùa Việt Backend API (Express 5 + SQLite)

Máy chủ REST API dùng chung dữ liệu cho **Website Mùa Việt (`boba-brand`)** và **Mobile App** sau này, được xây dựng khớp 100% với đặc tả `openapi.json` (45 API endpoints).

## 1. Cách cài đặt & khởi chạy

Mở terminal tại thư mục `muaviet-backend` và chạy:

```bash
npm install
npm start
```

Sau khi chạy thành công:
- **API Base URL:** `http://localhost:4000`
- **Swagger UI (test API trực tiếp):** `http://localhost:4000/api-docs`
- **File cơ sở dữ liệu SQLite tự tạo:** `data/muaviet.sqlite`

## 2. Tài khoản mẫu có sẵn

- **Admin:** `admin` / `muaviet@2026`
- **Nhân viên (Chi nhánh Nguyễn Huệ):** `nhanvien` / `nhanvien@2026`
- **Khách hàng:** `0912345678` (hoặc `khachhang@muaviet.vn`) / `khachhang123`

## 3. Kết nối Website & Mobile App vào cùng dữ liệu

1. Trên **Web (`boba-brand`)**: tạo file `src/services/api.js` trỏ `BASE_URL = "http://localhost:4000"` và lưu JWT `token` nhận từ `POST /api/auth/login` vào `localStorage` để gửi kèm header `Authorization: Bearer <token>`.
2. Trên **Mobile App (React Native / Expo)**: dùng cùng `BASE_URL` (hoặc địa chỉ IP LAN của máy tính như `http://192.168.1.x:4000` khi test trên điện thoại thật) và lưu `token` vào `AsyncStorage` / `SecureStore`.
