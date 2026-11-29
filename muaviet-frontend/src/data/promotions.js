// MÙA VIỆT — Ưu đãi sinh nhật & khuyến mãi theo ngày lễ (SCRUM-29)
//
// - Ngày lễ: mỗi dịp có một mã tự động, hiệu lực từ LEAD_DAYS ngày trước đến hết ngày lễ.
// - Sinh nhật: trong THÁNG sinh nhật, khách có mã SINHNHAT<năm> giảm 30%, dùng 1 lần.
// - Thông báo admin tự soạn: lưu ở 'muaviet_announcements'.
// Các mã tự động được gộp vào danh sách voucher ở App.jsx nên dùng chung engine trong vouchers.js.

export const LEAD_DAYS = 7

// month: 1-12
export const HOLIDAYS = [
  { id: 'tet-duong', name: 'Tết Dương Lịch', month: 1, day: 1, icon: '🎆', discount: 20, minOrder: 0 },
  { id: 'valentine', name: 'Lễ Tình Nhân', month: 2, day: 14, icon: '💝', discount: 14, minOrder: 80000 },
  { id: 'phu-nu-vn-83', name: 'Quốc tế Phụ nữ 8/3', month: 3, day: 8, icon: '🌷', discount: 20, minOrder: 0 },
  { id: 'giai-phong', name: 'Lễ 30/4 - 1/5', month: 4, day: 30, icon: '🇻🇳', discount: 25, minOrder: 100000 },
  { id: 'thieu-nhi', name: 'Quốc tế Thiếu nhi 1/6', month: 6, day: 1, icon: '🎈', discount: 15, minOrder: 0 },
  { id: 'quoc-khanh', name: 'Quốc Khánh 2/9', month: 9, day: 2, icon: '🎉', discount: 29, minOrder: 100000 },
  { id: 'phu-nu-vn-2010', name: 'Phụ nữ Việt Nam 20/10', month: 10, day: 20, icon: '💐', discount: 20, minOrder: 0 },
  { id: 'halloween', name: 'Halloween', month: 10, day: 31, icon: '🎃', discount: 15, minOrder: 60000 },
  { id: 'nha-giao', name: 'Nhà giáo Việt Nam 20/11', month: 11, day: 20, icon: '📚', discount: 20, minOrder: 0 },
  { id: 'giang-sinh', name: 'Giáng Sinh', month: 12, day: 25, icon: '🎄', discount: 25, minOrder: 100000 },
]

export const BIRTHDAY_DISCOUNT = 30

const pad = (n) => String(n).padStart(2, '0')
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function holidayCode(h, year) {
  return `LE${pad(h.day)}${pad(h.month)}${String(year).slice(-2)}`
}

// Các dịp lễ đang có hiệu lực hoặc sắp tới (kèm khoảng ngày áp dụng)
export function getHolidayWindows(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const result = []
  for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
    for (const h of HOLIDAYS) {
      const end = new Date(year, h.month - 1, h.day)
      const start = new Date(end.getTime() - LEAD_DAYS * 86400000)
      const daysLeft = Math.round((end - today) / 86400000)
      result.push({ ...h, year, code: holidayCode(h, year), start, end, daysLeft, active: today >= start && today <= end })
    }
  }
  return result.filter((h) => h.daysLeft >= 0).sort((a, b) => a.end - b.end)
}

export function isBirthdayMonth(user, now = new Date()) {
  if (!user?.birthday) return false
  return Number(user.birthday.slice(5, 7)) === now.getMonth() + 1
}

export const birthdayCode = (now = new Date()) => `SINHNHAT${now.getFullYear()}`

// Voucher tự động sinh theo lịch — gộp chung với danh sách voucher do admin quản lý
export function getAutoVouchers(now = new Date()) {
  const holidays = getHolidayWindows(now)
    .filter((h) => h.active)
    .map((h) => ({
      code: h.code,
      type: 'percent',
      discount: h.discount,
      minOrder: h.minOrder,
      desc: `${h.icon} Mừng ${h.name}: giảm ${h.discount}%`,
      active: true,
      usageCount: 0,
      maxUsesPerUser: 1,
      validFrom: isoDate(h.start),
      validTo: isoDate(h.end),
      source: 'holiday',
    }))
  const birthday = {
    code: birthdayCode(now),
    type: 'percent',
    discount: BIRTHDAY_DISCOUNT,
    minOrder: 0,
    desc: `🎂 Quà sinh nhật: giảm ${BIRTHDAY_DISCOUNT}% (trong tháng sinh nhật)`,
    active: true,
    usageCount: 0,
    maxUsesPerUser: 1,
    birthdayOnly: true,
    source: 'birthday',
  }
  return [...holidays, birthday]
}

// Danh sách thông báo hiển thị ở chuông 🔔 của khách
export function getNotifications(user, announcements, now = new Date()) {
  const list = []
  const today = isoDate(now)

  if (user && user.role !== 'admin') {
    if (isBirthdayMonth(user, now)) {
      list.push({
        id: `bday-${now.getFullYear()}`,
        icon: '🎂',
        title: `Chúc mừng sinh nhật ${user.fullName.split(' ').pop()}!`,
        body: `Mùa Việt tặng bạn mã giảm ${BIRTHDAY_DISCOUNT}% cho 1 đơn trong tháng sinh nhật.`,
        code: birthdayCode(now),
        tone: 'orange',
      })
    } else if (!user.birthday) {
      list.push({
        id: 'bday-missing',
        icon: '🎁',
        title: 'Cập nhật ngày sinh để nhận quà',
        body: `Thêm ngày sinh trong mục Tài khoản để nhận voucher giảm ${BIRTHDAY_DISCOUNT}% vào tháng sinh nhật.`,
        action: 'account',
        tone: 'green',
      })
    }
  }

  for (const h of getHolidayWindows(now).slice(0, 4)) {
    if (h.active) {
      list.push({
        id: `hol-${h.code}`,
        icon: h.icon,
        title: `Mừng ${h.name}${h.daysLeft === 0 ? ' — hôm nay!' : ` — còn ${h.daysLeft} ngày`}`,
        body: `Giảm ${h.discount}%${h.minOrder ? ` cho đơn từ ${h.minOrder.toLocaleString('vi-VN')}đ` : ''}, mỗi tài khoản dùng 1 lần.`,
        code: h.code,
        tone: 'orange',
      })
    } else if (h.daysLeft <= 30) {
      list.push({
        id: `soon-${h.code}`,
        icon: h.icon,
        title: `Sắp tới: ${h.name} (${pad(h.day)}/${pad(h.month)})`,
        body: `Ưu đãi giảm ${h.discount}% sẽ mở từ ${pad(h.start.getDate())}/${pad(h.start.getMonth() + 1)}.`,
        tone: 'muted',
      })
    }
  }

  for (const a of announcements) {
    if (!a.active) continue
    if (a.startDate && today < a.startDate) continue
    if (a.endDate && today > a.endDate) continue
    list.push({ id: `ann-${a.id}`, icon: a.icon || '📣', title: a.title, body: a.body, code: a.voucherCode || null, tone: 'brown' })
  }
  return list
}
