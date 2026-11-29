import { STORE_LOCATIONS } from './products'

// MÙA VIỆT — Chi nhánh & giờ mở cửa (SCRUM-30)
// Danh sách chi nhánh lưu ở localStorage 'muaviet_stores', admin thêm/sửa/xóa trong tab "Chi nhánh".

const SEED_HOURS = {
  'hcm-flagship': ['07:00', '23:00'],
  'hcm-thao-dien': ['07:30', '22:30'],
  'hn-hoan-kiem': ['08:00', '23:00'],
  'dn-bach-dang': ['07:00', '22:30'],
}

export const INITIAL_STORES = STORE_LOCATIONS.map((s) => {
  const [openTime, closeTime] = SEED_HOURS[s.id] || ['07:00', '22:00']
  const { hours: _hours, ...rest } = s
  return { ...rest, openTime, closeTime, closedDays: [], isActive: true }
})

export const CITIES = ['Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Hải Phòng', 'Khác']

// 0 = Chủ nhật ... 6 = Thứ bảy (theo Date.getDay)
export const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const toMinutes = (hhmm) => {
  const [h, m] = (hhmm || '00:00').split(':').map(Number)
  return h * 60 + m
}

export function formatHours(store) {
  const closed = store.closedDays?.length
    ? ` • Nghỉ ${store.closedDays.map((d) => WEEKDAYS[d]).join(', ')}`
    : ' (Mỗi ngày)'
  return `${store.openTime} - ${store.closeTime}${closed}`
}

// Hỗ trợ cả ca qua đêm (vd 18:00 - 02:00)
export function isStoreOpen(store, now = new Date()) {
  if (!store?.isActive) return false
  if (store.closedDays?.includes(now.getDay())) return false
  const cur = now.getHours() * 60 + now.getMinutes()
  const open = toMinutes(store.openTime)
  const close = toMinutes(store.closeTime)
  return open <= close ? cur >= open && cur < close : cur >= open || cur < close
}

export function storeStatus(store, now = new Date()) {
  if (!store?.isActive) return { open: false, label: 'Tạm ngưng hoạt động' }
  if (isStoreOpen(store, now)) return { open: true, label: `Đang mở cửa • đóng lúc ${store.closeTime}` }
  if (store.closedDays?.includes(now.getDay())) return { open: false, label: 'Hôm nay nghỉ' }
  return { open: false, label: `Đã đóng cửa • mở lại lúc ${store.openTime}` }
}

export const storeLabel = (store) => (store ? `${store.name} (${store.city})` : 'Chi nhánh đã xóa')
