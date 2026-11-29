import { useState, useEffect, useCallback, useRef } from 'react'

// MÙA VIỆT — Lưu trữ cục bộ (localStorage) có đồng bộ giữa các tab.
// Khách đặt đơn ở tab này, admin mở tab khác sẽ thấy ngay đơn mới / món hết hàng.
// LƯU Ý: đây là giải pháp demo phía trình duyệt. Khi chạy thật cần backend + database.

export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* bỏ qua: trình duyệt chặn bộ nhớ */
  }
}

export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => readStorage(key, initialValue))
  const initialRef = useRef(initialValue)

  // Ghi lại mỗi khi thay đổi
  useEffect(() => {
    writeStorage(key, value)
  }, [key, value])

  // Nhận thay đổi từ tab khác
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key) return
      setValue(e.newValue ? JSON.parse(e.newValue) : initialRef.current)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  const reset = useCallback(() => setValue(initialValue), [initialValue])
  return [value, setValue, reset]
}

// Đơn đang xử lý = khách đã đặt nhưng chưa hoàn thành / chưa hủy (kể cả đơn đang treo)
export const ACTIVE_ORDER_STATUSES = ['pending', 'confirmed', 'brewing', 'shipping', 'on_hold']

// Trạng thái có thể treo đơn (tạm dừng xử lý) — đơn đã giao cho shipper thì không treo được
export const HOLDABLE_STATUSES = ['pending', 'confirmed', 'brewing']

// Khách chỉ được tự hủy khi cửa hàng chưa xác nhận
export const CUSTOMER_CANCELLABLE_STATUSES = ['pending']

// Hủy một đơn. Nếu khách đã thanh toán online thì tự động tạo yêu cầu hoàn tiền.
export function buildCancellation(order, reason, cancelledBy) {
  const needsRefund = order.paymentStatus === 'paid'
  return {
    status: 'cancelled',
    cancelReason: reason,
    cancelledBy, // 'customer' | 'store'
    cancelledAt: formatNow(),
    heldFrom: undefined,
    holdReason: undefined,
    ...(needsRefund && {
      refund: { status: 'pending', amount: order.total, requestedAt: formatNow(), reason },
    }),
  }
}

export const REFUND_STATUS = {
  pending: { label: 'Đang chờ hoàn tiền', color: 'bg-amber-50 text-amber-800 border-amber-300' },
  completed: { label: 'Đã hoàn tiền', color: 'bg-green-50 text-green-800 border-green-300' },
}

export function countActiveOrdersForProduct(orders, productId) {
  return orders.filter(
    (o) => ACTIVE_ORDER_STATUSES.includes(o.status) && o.items.some((it) => it.id === productId)
  ).length
}

export function isProductAvailable(product) {
  return product && product.isAvailable !== false
}

// Ngày đặt đơn dạng Date. Đơn mẫu cũ chỉ có chuỗi 'HH:mm - dd/MM/yyyy'.
export function orderDate(order) {
  if (order.createdAtISO) return new Date(order.createdAtISO)
  const m = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(order.createdAt || '')
  return m ? new Date(+m[5], +m[4] - 1, +m[3], +m[1], +m[2]) : new Date(0)
}

export function formatNow() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())} - ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}
