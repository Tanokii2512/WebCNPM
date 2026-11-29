import { useState } from 'react'
import { motion } from 'framer-motion'
import { RATING_LABELS, newId } from '../data/feedback'
import { POINTS_PER_REVIEW } from '../data/loyalty'

export function Stars({ value, size = 'text-sm', onChange }) {
  return (
    <span className={`inline-flex ${size}`} aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`w-9 h-9 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
              n <= value ? 'text-[#FF9011]' : 'text-[#EADBCC]'
            }`}
            aria-label={`${n} sao — ${RATING_LABELS[n]}`}
          >
            ★
          </button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? 'text-[#FF9011]' : 'text-[#EADBCC]'}>
            ★
          </span>
        )
      )}
    </span>
  )
}

// Đánh giá từng món trong một đơn đã hoàn thành. Mỗi món trong mỗi đơn chỉ đánh giá 1 lần.
export default function ReviewModal({ order, currentUser, existingReviews, onSubmit, onClose }) {
  // Gộp các dòng cùng một sản phẩm (khác size / topping) thành một mục đánh giá
  const products = [...new Map(order.items.map((it) => [it.id, it])).values()].filter(
    (it) => !existingReviews.some((r) => r.orderId === order.id && r.productId === it.id)
  )
  const [drafts, setDrafts] = useState(() => Object.fromEntries(products.map((p) => [p.id, { rating: 5, comment: '' }])))
  const [error, setError] = useState('')

  const update = (id, patch) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }))

  const handleSubmit = (e) => {
    e.preventDefault()
    if (products.some((p) => drafts[p.id].rating < 3 && drafts[p.id].comment.trim().length < 5)) {
      setError('Với đánh giá dưới 3 sao, bạn vui lòng ghi rõ lý do (tối thiểu 5 ký tự) để Mùa Việt cải thiện nhé.')
      return
    }
    const now = new Date().toISOString()
    onSubmit(
      products.map((p) => ({
        id: newId('rv'),
        orderId: order.id,
        productId: p.id,
        productName: p.name,
        storeId: order.storeId,
        userId: currentUser.id,
        userName: currentUser.fullName,
        rating: drafts[p.id].rating,
        comment: drafts[p.id].comment.trim(),
        createdAt: now,
        hidden: false,
        reply: null,
      }))
    )
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 z-10"
        role="dialog"
        aria-modal="true"
        aria-label="Đánh giá đơn hàng"
      >
        <div className="flex items-start justify-between pb-3 border-b border-[#EADBCC] mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
              Đánh Giá Đơn {order.id}
            </h2>
            <p className="text-xs text-[#726257]">
              Mỗi món được đánh giá tặng bạn <strong className="text-[#516537]">+{POINTS_PER_REVIEW} điểm</strong> thưởng
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8] cursor-pointer"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        {products.length === 0 ? (
          <p className="text-sm text-[#726257] text-center py-6">Bạn đã đánh giá tất cả các món trong đơn này. Cảm ơn bạn! 💛</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {products.map((p) => (
              <div key={p.id} className="p-3.5 rounded-xl border border-[#EADBCC] bg-[#FAF5ED]/60">
                <p className="font-bold text-sm text-[#241810]">{p.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Stars value={drafts[p.id].rating} size="text-2xl" onChange={(n) => update(p.id, { rating: n })} />
                  <span className="text-xs font-bold text-[#AA6423]">{RATING_LABELS[drafts[p.id].rating]}</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={drafts[p.id].comment}
                  onChange={(e) => update(p.id, { comment: e.target.value })}
                  placeholder="Vị trà, độ ngọt, topping... bạn thấy thế nào?"
                  className="mt-2 w-full px-3 py-2 rounded-lg bg-white border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]"
                />
              </div>
            ))}
            {error && (
              <p className="text-xs text-red-600 font-semibold" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="w-full py-3 mv-btn-primary text-sm cursor-pointer">
              Gửi Đánh Giá (+{products.length * POINTS_PER_REVIEW} điểm)
            </button>
          </form>
        )}
      </motion.div>
    </div>
  )
}
