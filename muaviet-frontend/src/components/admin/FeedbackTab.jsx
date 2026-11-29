import { useState } from 'react'
import { FEEDBACK_STATUS, FEEDBACK_TYPES } from '../../data/feedback'
import { Stars } from '../ReviewModal'
import { apiRequest } from '../../services/api'

const fmt = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })

// SCRUM-37 (phản hồi / khiếu nại) & SCRUM-36 (đánh giá sản phẩm) — phía quản trị
export default function FeedbackTab({ feedbacks, setFeedbacks, reviews, setReviews, stores, selectedStoreId }) {
  const [section, setSection] = useState('feedback') // 'feedback' | 'reviews'
  const [statusFilter, setStatusFilter] = useState('open') // 'open' | 'all' | status
  const [typeFilter, setTypeFilter] = useState('all')
  const [ratingFilter, setRatingFilter] = useState('all') // 'all' | 'low' | '1'..'5'
  const [drafts, setDrafts] = useState({})

  const storeName = (id) => stores.find((s) => s.id === id)?.name || 'Chi nhánh đã xóa'
  const byStore = (x) => selectedStoreId === 'all' || x.storeId === selectedStoreId

  const scopedFeedbacks = feedbacks.filter(byStore)
  const visibleFeedbacks = scopedFeedbacks.filter(
    (f) =>
      (statusFilter === 'all' || (statusFilter === 'open' ? f.status !== 'resolved' : f.status === statusFilter)) &&
      (typeFilter === 'all' || f.type === typeFilter)
  )
  const scopedReviews = reviews.filter(byStore)
  const visibleReviews = scopedReviews.filter((r) =>
    ratingFilter === 'all' ? true : ratingFilter === 'low' ? r.rating <= 2 : r.rating === Number(ratingFilter)
  )
  const avgRating = scopedReviews.length ? scopedReviews.reduce((s, r) => s + r.rating, 0) / scopedReviews.length : 0
  const openCount = scopedFeedbacks.filter((f) => f.status !== 'resolved').length

  const updateFeedback = async (id, patch) => {
    const current = feedbacks.find((f) => f.id === id)
    if (!current) return
    const next = { ...current, ...patch, updatedAt: new Date().toISOString() }
    try {
      const updated = await apiRequest(`/api/feedbacks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(next),
      })
      setFeedbacks((prev) => prev.map((f) => (f.id === id ? updated || next : f)))
      return true
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật phản hồi.')
      return false
    }
  }

  const sendFeedbackReply = async (f, resolve) => {
    const text = (drafts[f.id] ?? '').trim()
    if (!text) return window.alert('Vui lòng nhập nội dung phản hồi cho khách.')
    const ok = await updateFeedback(f.id, {
      reply: { text, at: new Date().toISOString() },
      status: resolve ? 'resolved' : 'processing',
    })
    if (ok) setDrafts((d) => ({ ...d, [f.id]: undefined }))
  }

  const toggleReviewHidden = async (r) => {
    const next = { ...r, hidden: !r.hidden }
    try {
      const updated = await apiRequest(`/api/reviews/${r.id}`, {
        method: 'PUT',
        body: JSON.stringify(next),
      })
      setReviews((prev) => prev.map((x) => (x.id === r.id ? updated || next : x)))
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật hiển thị đánh giá.')
    }
  }

  const sendReviewReply = async (r) => {
    const text = (drafts[r.id] ?? '').trim()
    if (!text) return
    const next = { ...r, reply: { text, at: new Date().toISOString() } }
    try {
      const updated = await apiRequest(`/api/reviews/${r.id}`, {
        method: 'PUT',
        body: JSON.stringify(next),
      })
      setReviews((prev) => prev.map((x) => (x.id === r.id ? updated || next : x)))
      setDrafts((d) => ({ ...d, [r.id]: undefined }))
    } catch (err) {
      window.alert(err.message || 'Không thể gửi câu trả lời đánh giá.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Phản hồi chưa xử lý', value: openCount, tone: openCount ? 'text-red-600' : 'text-[#516537]' },
          { label: 'Khiếu nại (tất cả)', value: scopedFeedbacks.filter((f) => f.type === 'complaint').length, tone: 'text-[#AA6423]' },
          { label: 'Điểm đánh giá TB', value: scopedReviews.length ? `${avgRating.toFixed(1)} ★` : '—', tone: 'text-[#FF9011]' },
          { label: 'Đánh giá ≤ 2 sao', value: scopedReviews.filter((r) => r.rating <= 2).length, tone: 'text-[#241810]' },
        ].map((k) => (
          <div key={k.label} className="bg-white p-4 rounded-2xl border border-[#EADBCC] shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#726257]">{k.label}</p>
            <p className={`text-2xl font-extrabold mt-1 ${k.tone}`} style={{ fontFamily: "'Baloo 2', cursive" }}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white p-3 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-bold">
        <div className="flex gap-1.5">
          <button
            onClick={() => setSection('feedback')}
            className={`px-4 py-2 rounded-lg cursor-pointer ${section === 'feedback' ? 'bg-[#FF9011] text-white' : 'bg-[#FAF5ED] text-[#726257]'}`}
          >
            💬 Phản hồi & khiếu nại ({scopedFeedbacks.length})
          </button>
          <button
            onClick={() => setSection('reviews')}
            className={`px-4 py-2 rounded-lg cursor-pointer ${section === 'reviews' ? 'bg-[#FF9011] text-white' : 'bg-[#FAF5ED] text-[#726257]'}`}
          >
            ⭐ Đánh giá sản phẩm ({scopedReviews.length})
          </button>
        </div>
        {section === 'feedback' ? (
          <div className="flex flex-wrap gap-2">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2 py-1.5 rounded-lg bg-[#FAF5ED] border border-[#EADBCC]">
              <option value="open">Chưa giải quyết</option>
              <option value="all">Tất cả trạng thái</option>
              {Object.entries(FEEDBACK_STATUS).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.label}
                </option>
              ))}
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-2 py-1.5 rounded-lg bg-[#FAF5ED] border border-[#EADBCC]">
              <option value="all">Tất cả loại</option>
              {Object.entries(FEEDBACK_TYPES).map(([id, t]) => (
                <option key={id} value={id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} className="px-2 py-1.5 rounded-lg bg-[#FAF5ED] border border-[#EADBCC]">
            <option value="all">Tất cả số sao</option>
            <option value="low">Cần chú ý (≤ 2 sao)</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} sao
              </option>
            ))}
          </select>
        )}
      </div>

      {section === 'feedback' && (
        <div className="space-y-3">
          {visibleFeedbacks.length === 0 ? (
            <p className="bg-white p-8 rounded-2xl border border-[#EADBCC] text-center text-sm text-[#726257]">Không có phản hồi nào phù hợp. 🎉</p>
          ) : (
            visibleFeedbacks.map((f) => (
              <div
                key={f.id}
                className={`bg-white p-5 rounded-2xl border shadow-xs text-xs ${f.type === 'complaint' && f.status !== 'resolved' ? 'border-red-200' : 'border-[#EADBCC]'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#241810]">
                      {FEEDBACK_TYPES[f.type].icon} {FEEDBACK_TYPES[f.type].label} • {f.topic}
                    </p>
                    <p className="text-[#726257] mt-0.5">
                      {f.userName} •{' '}
                      <a href={`tel:${f.phone}`} className="text-[#FF9011] font-bold">
                        {f.phone}
                      </a>{' '}
                      - 🏪 {storeName(f.storeId)} {f.orderId && `• Đơn ${f.orderId}`} • {fmt(f.createdAt)}
                    </p>
                  </div>
                  <select
                    value={f.status}
                    onChange={(e) => updateFeedback(f.id, { status: e.target.value })}
                    className={`px-2 py-1 rounded-full border font-bold cursor-pointer ${FEEDBACK_STATUS[f.status].color}`}
                    aria-label="Trạng thái xử lý"
                  >
                    {Object.entries(FEEDBACK_STATUS).map(([id, s]) => (
                      <option key={id} value={id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-2 text-sm text-[#241810] whitespace-pre-line">{f.content}</p>
                {f.reply && (
                  <div className="mt-3 p-3 rounded-xl bg-[#EDF3E8] border border-[#516537]/20">
                    <p className="font-bold text-[#374623]">Đã phản hồi • {fmt(f.reply.at)}</p>
                    <p className="text-[#241810] whitespace-pre-line">{f.reply.text}</p>
                  </div>
                )}
                <div className="mt-3 flex flex-col sm:flex-row gap-2">
                  <textarea
                    rows={2}
                    value={drafts[f.id] ?? ''}
                    onChange={(e) => setDrafts((d) => ({ ...d, [f.id]: e.target.value }))}
                    placeholder={f.reply ? 'Gửi thêm phản hồi (sẽ thay nội dung cũ)...' : 'Nội dung phản hồi cho khách...'}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                  />
                  <div className="flex sm:flex-col gap-2">
                    <button onClick={() => sendFeedbackReply(f, false)} className="px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] font-bold cursor-pointer">
                      Gửi & đang xử lý
                    </button>
                    <button onClick={() => sendFeedbackReply(f, true)} className="px-3 py-2 rounded-lg bg-[#516537] text-white font-bold cursor-pointer">
                      ✓ Gửi & đóng
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'reviews' && (
        <div className="space-y-3">
          {visibleReviews.length === 0 ? (
            <p className="bg-white p-8 rounded-2xl border border-[#EADBCC] text-center text-sm text-[#726257]">Chưa có đánh giá nào phù hợp.</p>
          ) : (
            visibleReviews.map((r) => (
              <div key={r.id} className={`bg-white p-4 rounded-2xl border shadow-xs text-xs ${r.hidden ? 'border-dashed border-gray-300 opacity-60' : 'border-[#EADBCC]'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[#241810]">
                      {r.productName} <Stars value={r.rating} size="text-sm" />
                    </p>
                    <p className="text-[#726257]">
                      {r.userName} • Đơn {r.orderId} • 🏪 {storeName(r.storeId)} • {fmt(r.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleReviewHidden(r)}
                    className="px-2.5 py-1 rounded-lg border border-[#EADBCC] bg-[#FAF5ED] font-bold cursor-pointer"
                    title="Ẩn đánh giá vi phạm (spam, ngôn từ không phù hợp) khỏi trang sản phẩm"
                  >
                    {r.hidden ? '👁 Hiện lại' : '🙈 Ẩn'}
                  </button>
                </div>
                {r.comment && <p className="mt-1.5 text-sm text-[#241810]">"{r.comment}"</p>}
                {r.reply ? (
                  <p className="mt-2 pl-2 border-l-2 border-[#516537] text-[#516537]">
                    <strong>Đã trả lời:</strong> {r.reply.text}
                  </p>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input
                      value={drafts[r.id] ?? ''}
                      onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && sendReviewReply(r)}
                      placeholder="Trả lời công khai đánh giá này..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                    />
                    <button onClick={() => sendReviewReply(r)} className="px-3 py-2 rounded-lg bg-[#516537] text-white font-bold cursor-pointer">
                      Trả lời
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}