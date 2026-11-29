// MÙA VIỆT — Engine voucher dùng chung cho giỏ hàng (khách) và trang quản trị.
// type: 'percent' (giảm % tạm tính) | 'fixed' (giảm số tiền cố định) | 'freeship' (miễn phí giao hàng)
// Các hằng số giá dưới đây PHẢI khớp với backend (muaviet-backend/src/helpers.js)

export const FREESHIP_THRESHOLD = 99000
export const SHIPPING_FEE = 18000

export const formatVnd = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`

export function findVoucher(vouchers, code) {
  const c = (code || '').trim().toUpperCase()
  return vouchers.find((v) => v.code.toUpperCase() === c) || null
}

export function describeVoucher(v) {
  if (v.type === 'fixed') return `Giảm ${formatVnd(v.discount)}`
  if (v.type === 'freeship') return 'Miễn phí giao hàng'
  return `Giảm ${v.discount}%`
}

const todayIso = (now) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

// Số lần khách đã dùng mã (không tính đơn đã hủy)
export function countUserVoucherUses(orders, userId, code) {
  return orders.filter((o) => o.customerId === userId && o.voucherCode === code && o.status !== 'cancelled').length
}

// Kiểm tra mã với tạm tính hiện tại. Luôn gọi lại khi giỏ hàng thay đổi
// để mã có điều kiện (đơn tối thiểu) không bị "lọt" khi khách bớt món.
// ctx = { user, orders, now } — cần cho mã cá nhân, mã sinh nhật, giới hạn lượt dùng, hạn sử dụng.
// code: lý do dạng máy đọc ('min_order' là lý do duy nhất khách có thể tự khắc phục bằng cách mua thêm)
export function evaluateVoucher(voucher, subtotal, ctx = {}) {
  const { user = null, orders = [], now = new Date() } = ctx
  const fail = (code, reason) => ({ ok: false, code, reason })
  if (!voucher) return fail('not_found', 'Mã voucher không tồn tại.')
  if (!voucher.active) return fail('inactive', `Mã ${voucher.code} đã dừng áp dụng hoặc hết hạn.`)
  const today = todayIso(now)
  if (voucher.validFrom && today < voucher.validFrom) return fail('not_started', `Mã ${voucher.code} chưa đến thời gian áp dụng.`)
  if (voucher.validTo && today > voucher.validTo) return fail('expired', `Mã ${voucher.code} đã hết hạn.`)
  if (voucher.ownerId && voucher.ownerId !== user?.id) return fail('not_owner', `Mã ${voucher.code} không thuộc tài khoản của bạn.`)
  if (voucher.birthdayOnly) {
    if (!user) return fail('login', 'Đăng nhập để dùng quà sinh nhật.')
    if (!user.birthday || Number(user.birthday.slice(5, 7)) !== now.getMonth() + 1) {
      return fail('not_birthday', `Mã ${voucher.code} chỉ dùng trong tháng sinh nhật của bạn.`)
    }
  }
  if (voucher.maxUsesPerUser) {
    if (!user) return fail('login', `Đăng nhập để dùng mã ${voucher.code}.`)
    if (countUserVoucherUses(orders, user.id, voucher.code) >= voucher.maxUsesPerUser) {
      return fail('used', `Bạn đã dùng mã ${voucher.code} rồi.`)
    }
  }
  if (subtotal < (voucher.minOrder || 0)) {
    return fail(
      'min_order',
      `Mã ${voucher.code} áp dụng cho đơn từ ${formatVnd(voucher.minOrder)}. Mua thêm ${formatVnd(
        voucher.minOrder - subtotal
      )} nhé!`
    )
  }
  // 'freeship' chỉ miễn phí giao hàng (giống backend) — trường discount của mã freeship
  // từ backend là số tiền ship (vd 18000), KHÔNG phải %, nên không được dùng để giảm giá.
  const discountAmount =
    voucher.type === 'fixed'
      ? Math.min(voucher.discount, subtotal)
      : voucher.type === 'freeship'
        ? 0
        : Math.round((subtotal * (voucher.discount || 0)) / 100)
  return { ok: true, discountAmount, freeShip: voucher.type === 'freeship' }
}

// Tính toàn bộ tiền của giỏ hàng — nguồn sự thật duy nhất cho CartDrawer & CheckoutModal
// Mã hiển thị trong danh sách gợi ý của khách: dùng được ngay, hoặc chỉ thiếu tiền tối thiểu
export function isVoucherSuggestable(voucher, ctx) {
  const res = evaluateVoucher(voucher, Number.MAX_SAFE_INTEGER, ctx)
  return res.ok || res.code === 'min_order'
}

export function calcCartTotals(cartItems, vouchers, appliedCode, ctx = {}) {
  const subtotal = cartItems.reduce((sum, item) => sum + item.totalPrice, 0)
  const voucher = appliedCode ? findVoucher(vouchers, appliedCode) : null
  const result = appliedCode ? evaluateVoucher(voucher, subtotal, ctx) : null
  const discountAmount = result?.ok ? result.discountAmount : 0
  const freeShip = !!result?.ok && result.freeShip
  const shippingFee = freeShip || subtotal >= FREESHIP_THRESHOLD || cartItems.length === 0 ? 0 : SHIPPING_FEE
  return {
    subtotal,
    voucher,
    voucherValid: !!result?.ok,
    voucherError: result && !result.ok ? result.reason : null,
    discountAmount,
    shippingFee,
    finalTotal: Math.max(0, subtotal - discountAmount + shippingFee),
  }
}
