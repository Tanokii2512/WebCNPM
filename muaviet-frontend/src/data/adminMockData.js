// MÙA VIỆT — Admin Management Initial Mock Data
// Orders, Inventory Alerts, and Store Stats

export const INITIAL_ORDERS = [
  {
    id: 'MV-914820',
    createdAt: '11:42 - 29/09/2026',
    storeId: 'hcm-flagship',
    storeName: 'Flagship Nguyễn Huệ (Q.1, TP.HCM)',
    customer: {
      fullName: 'Trần Minh Quân',
      phone: '0903 888 234',
      address: 'Phòng 1402, Tòa nhà SunWah, 115 Nguyễn Huệ, Quận 1',
      note: 'Giao lên tầng 14 quầy lễ tân, để đá riêng giúp em',
    },
    items: [
      {
        id: 'hong-tra-sua-lang-nghe',
        name: 'Hồng Trà Sữa Trân Châu Làng Nghề',
        size: 'L',
        sweetness: '50%',
        ice: '70%',
        toppings: ['Trân Châu Làng Nghề', 'Kem Phô Mai Macchiato'],
        quantity: 2,
        price: 82000,
      },
      {
        id: 'phin-bo-dua-non',
        name: 'Phin Bơ Dừa Non Đắk Lắk',
        size: 'M',
        sweetness: '70%',
        ice: '70%',
        toppings: ['Thạch Dừa Non Bến Tre'],
        quantity: 1,
        price: 63000,
      },
    ],
    subtotal: 227000,
    discount: 34050,
    shippingFee: 0,
    total: 192950,
    paymentMethod: 'vietqr',
    paymentStatus: 'paid',
    status: 'pending', // Chờ cửa hàng xác nhận!
  },
  {
    id: 'MV-914812',
    createdAt: '11:28 - 29/09/2026',
    storeId: 'hcm-thao-dien',
    storeName: 'Mùa Việt Concept Thảo Điền (TP. Thủ Đức)',
    customer: {
      fullName: 'Lê Thảo Vy',
      phone: '0978 123 999',
      address: 'Biệt thự 12A, Đường số 44, P. Thảo Điền, TP. Thủ Đức',
      note: 'Dùng ống hút giấy thân thiện môi trường',
    },
    items: [
      {
        id: 'tra-nho-nhiet-doi',
        name: 'Trà Nho Tươi Ninh Thuận',
        size: 'L',
        sweetness: '70%',
        ice: '100%',
        toppings: ['Thạch Dừa Non Bến Tre'],
        quantity: 2,
        price: 71000,
      },
      {
        id: 'matcha-dua-hau',
        name: 'Matcha Dưa Hấu Tươi',
        size: 'M',
        sweetness: '70%',
        ice: '70%',
        toppings: [],
        quantity: 1,
        price: 58000,
      },
    ],
    subtotal: 200000,
    discount: 0,
    shippingFee: 0,
    total: 200000,
    paymentMethod: 'momo',
    paymentStatus: 'paid',
    status: 'brewing', // Đang pha chế
  },
  {
    id: 'MV-914788',
    createdAt: '11:05 - 29/09/2026',
    storeId: 'hn-hoan-kiem',
    storeName: 'Mùa Việt Phố Cổ Hoàn Kiếm (Hà Nội)',
    customer: {
      fullName: 'Hoàng Anh Tuấn',
      phone: '0912 345 678',
      address: '42 Tràng Tiền, Q. Hoàn Kiếm, Hà Nội',
      note: 'Giao trước 11h45 để kịp giờ họp',
    },
    items: [
      {
        id: 'tra-sua-lai-khoai-bi',
        name: 'Trà Sữa Lài Khoai Bi',
        size: 'M',
        sweetness: '70%',
        ice: '70%',
        toppings: ['Khoai Bi Ngũ Sắc'],
        quantity: 4,
        price: 65000,
      },
      {
        id: 'phin-gao-rang',
        name: 'Phin Gạo Rang Mộc',
        size: 'M',
        sweetness: '100%',
        ice: '70%',
        toppings: ['Gạo Rang Giòn Tan'],
        quantity: 2,
        price: 55000,
      },
    ],
    subtotal: 370000,
    discount: 55500,
    shippingFee: 0,
    total: 314500,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    status: 'shipping', // Đang giao
  },
  {
    id: 'MV-914750',
    createdAt: '10:30 - 29/09/2026',
    storeId: 'dn-bach-dang',
    storeName: 'Mùa Việt Riverside Bạch Đằng (Đà Nẵng)',
    customer: {
      fullName: 'Phạm Thu Trang',
      phone: '0935 999 111',
      address: 'Khách sạn Novotel, 36 Bạch Đằng, Q. Hải Châu, Đà Nẵng',
      note: 'Gửi lễ tân khách sạn giúp',
    },
    items: [
      {
        id: 'tra-thanh-nhan-xuong',
        name: 'Trà Thanh Nhãn Mùa Rộ',
        size: 'L',
        sweetness: '50%',
        ice: '70%',
        toppings: ['Nhãn Tươi Tách Hạt (3 trái)'],
        quantity: 2,
        price: 78000,
      },
    ],
    subtotal: 156000,
    discount: 0,
    shippingFee: 0,
    total: 156000,
    paymentMethod: 'zalopay',
    paymentStatus: 'paid',
    status: 'completed', // Hoàn thành
  },
  {
    id: 'MV-914690',
    createdAt: '09:15 - 29/09/2026',
    storeId: 'hcm-flagship',
    storeName: 'Flagship Nguyễn Huệ (Q.1, TP.HCM)',
    customer: {
      fullName: 'Vũ Đức Thịnh',
      phone: '0908 777 444',
      address: '26 Lý Tự Trọng, P. Bến Nghé, Quận 1',
      note: 'Uống ngay',
    },
    items: [
      {
        id: 'cold-brew-macchiato',
        name: 'Cold Brew Trà Đen Macchiato',
        size: 'M',
        sweetness: '50%',
        ice: '100%',
        toppings: [],
        quantity: 1,
        price: 48000,
      },
    ],
    subtotal: 48000,
    discount: 0,
    shippingFee: 18000,
    total: 66000,
    paymentMethod: 'cod',
    paymentStatus: 'paid',
    status: 'completed',
  },
]

export const INVENTORY_ITEMS = [
  { id: 'inv-tra-bao-loc', name: 'Lá Trà Oolong Bảo Lộc (Kg)', origin: 'Lâm Đồng', stock: 48.5, minThreshold: 20, unit: 'kg', status: 'optimal' },
  { id: 'inv-bo-sap', name: 'Bơ Sáp 034 Chín Cây (Kg)', origin: 'Đắk Lắk', stock: 12.0, minThreshold: 15, unit: 'kg', status: 'low' }, // Cảnh báo sắp hết
  { id: 'inv-nhan-xuong', name: 'Nhãn Xuồng Cơm Vàng (Kg)', origin: 'Bạc Liêu', stock: 65.0, minThreshold: 25, unit: 'kg', status: 'in-season' }, // Đang vào vụ
  { id: 'inv-bot-cu-mi', name: 'Bột Củ Mì Làm Trân Châu', origin: 'Tây Ninh', stock: 85.0, minThreshold: 30, unit: 'kg', status: 'optimal' },
  { id: 'inv-robusta', name: 'Cà Phê Robusta Hạt Mộc', origin: 'Buôn Ma Thuột', stock: 34.0, minThreshold: 15, unit: 'kg', status: 'optimal' },
  { id: 'inv-dua-ben-tre', name: 'Dừa Non Bến Tre (Trái)', origin: 'Bến Tre', stock: 110, minThreshold: 40, unit: 'trái', status: 'optimal' },
  { id: 'inv-matcha-uji', name: 'Bột Matcha Uji Ceremonial', origin: 'Kyoto (Nhập khẩu)', stock: 4.2, minThreshold: 5, unit: 'kg', status: 'low' }, // Sắp hết
]

export const PROMO_VOUCHERS = [
  { code: 'MUAVIET15', discount: 15, type: 'percent', minOrder: 0, desc: 'Giảm 15% cho đơn hàng đầu tiên', active: true, usageCount: 142 },
  { code: 'MUAVIET20', discount: 20, type: 'percent', minOrder: 150000, desc: 'Ưu đãi VIP 20% cho đơn từ 150.000đ', active: true, usageCount: 68 },
  { code: 'FREESHIP', discount: 10, type: 'freeship', minOrder: 0, desc: 'Freeship + tặng thêm 10%', active: true, usageCount: 289 },
  { code: 'MUAHE2026', discount: 25000, type: 'fixed', minOrder: 100000, desc: 'Giảm 25.000đ mừng mùa trái chín', active: false, usageCount: 54 },
]
