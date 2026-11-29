import { useState } from 'react'
import { motion } from 'framer-motion'
import { FEEDBACK_TYPES, FEEDBACK_TOPICS, newId } from '../data/feedback'

const inputClass =
  'w-full px-3 py-2.5 rounded-xl border border-[#EADBCC] bg-white text-sm text-[#241810] focus:outline-none focus:border-[#FF9011]'

// Gửi góp ý / khiếu nại / khen ngợi tới một chi nhánh (có thể gắn với một đơn hàng)
export default function FeedbackModal({ currentUser, stores, myOrders, preset = {}, onSubmit, onClose }) {
  const presetOrder = myOrders.find((o) => o.id === preset.orderId)
  const [type, setType] = useState(preset.type || 'complaint')
  const [storeId, setStoreId] = useState(presetOrder?.storeId || preset.storeId || stores[0]?.id || '')
  const [orderId, setOrderId] = useState(preset.orderId || '')
  const [topic, setTopic] = useState(FEEDBACK_TOPICS[0])
  const [content, setContent] = useState('')
  const [phone, setPhone] = useState(currentUser.phone || '')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (content.trim().length < 10) {
      setError('Vui lòng mô tả chi tiết hơn (tối thiểu 10 ký tự).')
      return
    }
    if (!/^0\d{9}$/.test(phone.replace(/[^\d]/g, ''))) {
      setError('Số điện thoại liên hệ phải gồm 10 số và bắt đầu bằng 0.')
      return
    }
    const now = new Date().toISOString()
    onSubmit({
      id: newId('fb'),
      userId: currentUser.id,
      userName: currentUser.fullName,
      phone,
      type,
      topic,
      storeId,
      orderId: orderId || null,
      content: content.trim(),
      status: 'new',
      reply: null,
      createdAt: now,
      updatedAt: now,
    })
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
        aria-label="Gửi phản hồi"
      >
        <div className="flex items-start justify-between pb-3 border-b border-[#EADBCC] mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
              Gửi Phản Hồi Tới Mùa Việt
            </h2>
            <p className="text-xs text-[#726257]">Cửa hàng sẽ phản hồi bạn trong vòng 24 giờ</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8] cursor-pointer"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(FEEDBACK_TYPES).map(([id, t]) => (
              <button
                key={id}
                type="button"
                onClick={() => setType(id)}
                className={`py-2.5 rounded-xl border font-bold cursor-pointer transition-colors ${
                  type === id ? 'border-2 border-[#FF9011] bg-[#FFF4E5] text-[#241810]' : 'border-[#EADBCC] text-[#726257] hover:bg-[#FAF5ED]'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          <label className="block">
            <span className="block text-[#726257] mb-1">Chi nhánh *</span>
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={inputClass} required>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[#726257] mb-1">Liên quan đến đơn hàng</span>
              <select
                value={orderId}
                onChange={(e) => {
                  setOrderId(e.target.value)
                  const o = myOrders.find((x) => x.id === e.target.value)
                  if (o) setStoreId(o.storeId)
                }}
                className={inputClass}
              >
                <option value="">Không gắn đơn</option>
                {myOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} — {o.createdAt}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-[#726257] mb-1">Chủ đề</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className={inputClass}>
                {FEEDBACK_TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-[#726257] mb-1">Nội dung *</span>
            <textarea
              rows={4}
              maxLength={1000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mô tả cụ thể điều bạn muốn chia sẻ với cửa hàng..."
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="block text-[#726257] mb-1">Số điện thoại liên hệ *</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </label>

          {error && (
            <p className="text-red-600 font-semibold" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="w-full py-3 mv-btn-primary text-sm cursor-pointer">
            Gửi Phản Hồi
          </button>
        </form>
      </motion.div>
    </div>
  )
}
