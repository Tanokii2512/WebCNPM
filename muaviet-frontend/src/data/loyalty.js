// MÙA VIỆT — Tích điểm (SCRUM-27) & đổi điểm lấy ưu đãi / quà (SCRUM-28)
//
// Điểm KHÔNG lưu thành con số riêng mà được tính lại từ lịch sử, nên không thể lệch:
//   điểm tích được = Σ đơn đã HOÀN THÀNH (trừ phần đã hoàn tiền) / 10.000đ + thưởng đánh giá
//   điểm đã dùng   = Σ lượt đổi quà ('muaviet_redemptions')
// Đơn bị hủy / hoàn tiền toàn bộ sẽ không được tính điểm.

export const VND_PER_POINT = 10000
export const POINTS_PER_REVIEW = 5

export const TIERS = [
  { id: 'mam', name: 'Mầm Xanh', min: 0, icon: '🌱', perk: 'Tích 1 điểm cho mỗi 10.000đ' },
  { id: 'la', name: 'Lá Trà', min: 100, icon: '🍃', perk: 'Ưu tiên pha chế giờ cao điểm' },
  { id: 'hoa', name: 'Hoa Mùa', min: 300, icon: '🌸', perk: 'Quà sinh nhật nâng cấp size L' },
  { id: 'qua', name: 'Quả Ngọt', min: 600, icon: '🥭', perk: 'Freeship mọi đơn & quà tri ân cuối năm' },
]

// Mỗi phần quà khi đổi sẽ sinh ra 1 mã voucher cá nhân, dùng 1 lần, hạn 30 ngày
export const REWARDS = [
  { id: 'topping', name: 'Tặng 1 topping', cost: 20, icon: '🧋', voucher: { type: 'fixed', discount: 10000, minOrder: 0 }, desc: 'Giảm 10.000đ — đủ cho 1 phần topping bất kỳ' },
  { id: 'freeship', name: 'Miễn phí giao hàng', cost: 30, icon: '🛵', voucher: { type: 'freeship', discount: 0, minOrder: 0 }, desc: 'Freeship cho 1 đơn bất kỳ' },
  { id: 'v20k', name: 'Voucher 20.000đ', cost: 50, icon: '🎟️', voucher: { type: 'fixed', discount: 20000, minOrder: 60000 }, desc: 'Giảm 20.000đ cho đơn từ 60.000đ' },
  { id: 'v15p', name: 'Giảm 15% cả đơn', cost: 80, icon: '💸', voucher: { type: 'percent', discount: 15, minOrder: 0 }, desc: 'Giảm 15% tổng tiền món' },
  { id: 'freedrink', name: '1 ly miễn phí', cost: 120, icon: '🎁', voucher: { type: 'fixed', discount: 65000, minOrder: 0 }, desc: 'Quà tặng 1 ly bất kỳ (tối đa 65.000đ)' },
]

export const REWARD_VALID_DAYS = 30

export function orderPoints(order) {
  if (order.status !== 'completed') return 0
  const refunded = order.refund?.status === 'completed' ? order.refund.amount : 0
  return Math.max(0, Math.floor((order.total - refunded) / VND_PER_POINT))
}

export const potentialPoints = (order) => Math.floor(order.total / VND_PER_POINT)

export function computeLoyalty(userId, { orders, redemptions, reviews }) {
  if (!userId) return null
  const myOrders = orders.filter((o) => o.customerId === userId)
  const fromOrders = myOrders.reduce((s, o) => s + orderPoints(o), 0)
  const fromReviews = reviews.filter((r) => r.userId === userId).length * POINTS_PER_REVIEW
  const earned = fromOrders + fromReviews
  const spent = redemptions.filter((r) => r.userId === userId).reduce((s, r) => s + r.cost, 0)
  const pending = myOrders
    .filter((o) => ['pending', 'confirmed', 'brewing', 'shipping', 'on_hold'].includes(o.status))
    .reduce((s, o) => s + potentialPoints(o), 0)

  const tierIdx = TIERS.reduce((idx, t, i) => (earned >= t.min ? i : idx), 0)
  const tier = TIERS[tierIdx]
  const nextTier = TIERS[tierIdx + 1] || null

  return { earned, fromOrders, fromReviews, spent, balance: earned - spent, pending, tier, nextTier }
}

const randomCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()

// Tạo bản ghi đổi quà + voucher cá nhân tương ứng
export function buildRedemption(user, reward, now = new Date()) {
  const code = `QUA${randomCode()}`
  const validTo = new Date(now.getTime() + REWARD_VALID_DAYS * 86400000).toISOString().slice(0, 10)
  return {
    redemption: {
      id: `rd-${now.getTime()}`,
      userId: user.id,
      userName: user.fullName,
      rewardId: reward.id,
      rewardName: reward.name,
      cost: reward.cost,
      voucherCode: code,
      createdAt: now.toISOString(),
    },
    voucher: {
      code,
      ...reward.voucher,
      desc: `Quà đổi điểm: ${reward.name}`,
      active: true,
      usageCount: 0,
      ownerId: user.id,
      maxUsesPerUser: 1,
      validTo,
      source: 'loyalty',
    },
  }
}
