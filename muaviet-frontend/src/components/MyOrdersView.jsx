import { useMemo } from 'react'
import { CUSTOMER_CANCELLABLE_STATUSES, REFUND_STATUS } from '../data/store'
import { orderPoints, potentialPoints } from '../data/loyalty'
import { Stars } from './ReviewModal'

const STATUS = {
  on_hold: { label: 'Đang tạm treo', color: 'bg-slate-100 text-slate-800 border-slate-300' },
  pending: { label: 'Chờ cửa hàng xác nhận', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  confirmed: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800 border-blue-300' },
  brewing: { label: 'Đang pha chế', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  shipping: { label: 'Đang giao hàng', color: 'bg-purple-100 text-purple-800 border-purple-300' },
  completed: { label: 'Hoàn thành', color: 'bg-green-100 text-green-800 border-green-300' },
  cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-800 border-red-300' },
}

const STEPS = ['pending', 'confirmed', 'brewing', 'shipping', 'completed']

export default function MyOrdersView({
  currentUser,
  orders,
  reviews = [],
  onOpenAuth,
  onExploreMenu,
  onCancelOrder,
  onReview,
  onComplain,
}) {
  const handleCancel = (o) => {
    const reason = window.prompt(
      o.paymentStatus === 'paid'
        ? 'Lý do hủy đơn? Số tiền đã thanh toán sẽ được hoàn lại trong 1-3 ngày làm việc.'
        : 'Lý do hủy đơn?',
      'Tôi muốn đổi món khác'
    )
    if (reason === null) return
    onCancelOrder(o.id, reason.trim() || 'Khách hủy đơn')
  }

  const myOrders = useMemo(
    () => (currentUser ? orders.filter((o) => o.customerId === currentUser.id) : []),
    [orders, currentUser]
  )

  return (
    <div className="py-12 md:py-16 bg-[#FAF5ED] min-h-[60vh]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h1
          className="text-3xl sm:text-4xl font-extrabold text-[#241810] mb-6"
          style={{ fontFamily: "'Baloo 2', cursive" }}
        >
          Đơn Hàng <span className="text-[#FF9011]">Của Tôi</span>
        </h1>

        {!currentUser ? (
          <div className="bg-white rounded-2xl border border-[#EADBCC] p-8 text-center">
            <p className="text-sm text-[#726257] mb-4">Đăng nhập để xem lịch sử và trạng thái đơn hàng.</p>
            <button onClick={onOpenAuth} className="px-6 py-2.5 mv-btn-primary text-sm cursor-pointer">
              Đăng Nhập
            </button>
          </div>
        ) : myOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EADBCC] p-8 text-center">
            <div className="text-4xl mb-2">🧋</div>
            <p className="text-sm text-[#726257] mb-4">Bạn chưa có đơn hàng nào.</p>
            <button onClick={onExploreMenu} className="px-6 py-2.5 mv-btn-primary text-sm cursor-pointer">
              Xem Thực Đơn
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((o) => {
              const st = STATUS[o.status] || STATUS.pending
              // Đơn đang treo vẫn hiển thị tiến độ tại bước trước khi bị treo
              const stepIdx = STEPS.indexOf(o.status === 'on_hold' ? o.heldFrom : o.status)
              const refund = o.refund && REFUND_STATUS[o.refund.status]
              return (
                <div key={o.id} className="bg-white rounded-2xl border border-[#EADBCC] p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EADBCC]">
                    <div>
                      <span className="font-mono font-extrabold text-[#FF9011]">{o.id}</span>
                      <span className="text-xs text-[#726257] ml-2">{o.createdAt}</span>
                      {o.storeName && <span className="block text-[11px] text-[#516537]">🏪 {o.storeName}</span>}
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.color}`}>
                      {st.label}
                    </span>
                  </div>

                  {o.status !== 'cancelled' && (
                    <div className="flex gap-1 my-3" aria-label={`Tiến độ: ${st.label}`}>
                      {STEPS.map((s, i) => (
                        <div
                          key={s}
                          className={`h-1.5 flex-1 rounded-full ${i <= stepIdx ? 'bg-[#516537]' : 'bg-[#EADBCC]'}`}
                        />
                      ))}
                    </div>
                  )}
                  {o.status === 'on_hold' && (
                    <p className="my-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      ⏸ Cửa hàng tạm treo đơn{o.holdReason ? `: ${o.holdReason}` : ''}. Mùa Việt sẽ liên hệ bạn sớm.
                    </p>
                  )}
                  {o.status === 'cancelled' && o.cancelReason && (
                    <p className="my-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                      {o.cancelledBy === 'customer' ? 'Bạn đã hủy đơn' : 'Lý do hủy'}: {o.cancelReason}
                    </p>
                  )}
                  {refund && (
                    <p className={`my-3 text-xs border rounded-lg p-2.5 ${refund.color}`}>
                      💸 {refund.label}: <strong>{o.refund.amount.toLocaleString('vi-VN')}đ</strong>
                      {o.refund.status === 'completed' && o.refund.completedAt && ` • lúc ${o.refund.completedAt}`}
                      {o.refund.status === 'pending' && ' • dự kiến 1-3 ngày làm việc'}
                    </p>
                  )}

                  <div className="space-y-1 text-sm">
                    {o.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-3">
                        <span className="text-[#241810]">
                          <strong className="text-[#FF9011]">{it.quantity}x</strong> {it.name} (Size {it.size})
                        </span>
                        <span className="text-[#726257] shrink-0">{it.price.toLocaleString('vi-VN')}đ</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#EADBCC] flex justify-between items-baseline">
                    <span className="text-xs text-[#726257]">
                      {o.paymentMethod.toUpperCase()} •{' '}
                      {o.paymentStatus === 'refunded'
                        ? 'Đã hoàn tiền'
                        : o.paymentStatus === 'paid'
                          ? 'Đã thanh toán'
                          : 'Thanh toán khi nhận'}
                      {o.voucherCode && ` • Mã ${o.voucherCode}`}
                    </span>
                    <span className="text-lg font-black text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                      {o.total.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                  {(() => {
                    const orderReviews = reviews.filter((r) => r.orderId === o.id)
                    const reviewableCount = new Set(o.items.map((it) => it.id)).size
                    const fullyReviewed = orderReviews.length >= reviewableCount
                    const earned = orderPoints(o)
                    return (
                      <>
                        {o.status === 'completed' && earned > 0 && (
                          <p className="mt-2 text-[11px] font-bold text-[#516537]">⭐ +{earned} điểm thưởng đã cộng</p>
                        )}
                        {['pending', 'confirmed', 'brewing', 'shipping', 'on_hold'].includes(o.status) && (
                          <p className="mt-2 text-[11px] text-[#726257]">
                            ⭐ Nhận +{potentialPoints(o)} điểm khi đơn hoàn thành
                          </p>
                        )}
                        {orderReviews.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {orderReviews.map((r) => (
                              <div key={r.id} className="text-[11px] text-[#726257]">
                                <Stars value={r.rating} size="text-xs" /> <strong className="text-[#241810]">{r.productName}</strong>
                                {r.comment && ` — "${r.comment}"`}
                                {r.reply && (
                                  <p className="ml-4 text-[#516537]">↳ Mùa Việt: {r.reply.text}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                          {o.status === 'completed' && !fullyReviewed && (
                            <button
                              onClick={() => onReview(o)}
                              className="px-4 py-2 rounded-xl mv-btn-primary text-xs cursor-pointer"
                            >
                              ⭐ Đánh giá món
                            </button>
                          )}
                          {o.status !== 'pending' && (
                            <button
                              onClick={() => onComplain(o)}
                              className="px-4 py-2 rounded-xl border border-[#EADBCC] bg-white hover:bg-[#FAF5ED] text-[#AA6423] text-xs font-bold cursor-pointer"
                            >
                              💬 Phản hồi / khiếu nại
                            </button>
                          )}
                          {CUSTOMER_CANCELLABLE_STATUSES.includes(o.status) && (
                            <button
                              onClick={() => handleCancel(o)}
                              className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold cursor-pointer"
                            >
                              ✕ Hủy đơn
                            </button>
                          )}
                        </div>
                      </>
                    )
                  })()}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
