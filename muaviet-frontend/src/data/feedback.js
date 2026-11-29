// MÙA VIỆT — Đánh giá sản phẩm (SCRUM-36) & phản hồi / khiếu nại (SCRUM-37)
// Lưu ở 'muaviet_reviews' và 'muaviet_feedbacks'.

export const FEEDBACK_TYPES = {
  complaint: { label: 'Khiếu nại', icon: '⚠️' },
  suggestion: { label: 'Góp ý', icon: '💡' },
  praise: { label: 'Khen ngợi', icon: '💛' },
}

export const FEEDBACK_TOPICS = ['Chất lượng đồ uống', 'Thái độ phục vụ', 'Giao hàng', 'Thanh toán / hoàn tiền', 'Không gian cửa hàng', 'Khác']

export const FEEDBACK_STATUS = {
  new: { label: 'Mới gửi', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  processing: { label: 'Đang xử lý', color: 'bg-blue-100 text-blue-800 border-blue-300' },
  resolved: { label: 'Đã giải quyết', color: 'bg-green-100 text-green-800 border-green-300' },
}

export const RATING_LABELS = ['', 'Rất tệ', 'Chưa ngon', 'Bình thường', 'Ngon', 'Tuyệt vời']

export function productRatingSummary(reviews, productId) {
  const list = reviews.filter((r) => r.productId === productId && !r.hidden)
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0
  return { count: list.length, avg, list: [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) }
}

export const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
