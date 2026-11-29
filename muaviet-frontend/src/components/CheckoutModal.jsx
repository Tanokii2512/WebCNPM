import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatNow } from '../data/store'
import { isStoreOpen, storeStatus, storeLabel } from '../data/stores'
import { potentialPoints } from '../data/loyalty'

export default function CheckoutModal({
  checkoutData,
  currentUser,
  stores,
  onClose,
  onSubmitOrder,
  onViewMyOrders,
}) {
  const { cartItems, subtotal, discountAmount, shippingFee, finalTotal, voucherCode } = checkoutData
  const activeStores = stores.filter((s) => s.isActive)
  const [storeId, setStoreId] = useState(() => (activeStores.find((s) => isStoreOpen(s)) || activeStores[0])?.id || '')
  const selectedStore = activeStores.find((s) => s.id === storeId)
  const selectedStatus = selectedStore ? storeStatus(selectedStore) : null

  const [fullName, setFullName] = useState(currentUser.fullName || '')
  const [phone, setPhone] = useState(currentUser.phone || '')
  const [address, setAddress] = useState(currentUser.address || '')
  const [customerNote, setCustomerNote] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [submitting, setSubmitting] = useState(false)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [error, setError] = useState('')

  const paymentOptions = [
    { id: 'cod', name: 'Tiền mặt khi nhận hàng (COD)', icon: '💵', desc: 'Thanh toán trực tiếp cho shipper khi nhận ly' },
    { id: 'vietqr', name: 'Chuyển khoản VietQR tức thì', icon: '📲', desc: 'Quét mã QR từ mọi ứng dụng ngân hàng' },
    { id: 'momo', name: 'Ví Điện Tử MoMo', icon: '🟣', desc: 'Xác nhận thanh toán một chạm siêu tốc' },
    { id: 'zalopay', name: 'Ví ZaloPay', icon: '🔵', desc: 'Thanh toán qua ví ZaloPay hoặc thẻ ATM' },
  ]

  const handleSubmitOrder = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    if (!/^0\d{9}$/.test(phone.replace(/[^\d]/g, ''))) {
      setError('Số điện thoại phải gồm 10 số và bắt đầu bằng 0.')
      return
    }
    if (!selectedStore) {
      setError('Hiện chưa có chi nhánh nào hoạt động, vui lòng gọi hotline 1900 6868.')
      return
    }

    const newOrderObj = {
      createdAt: formatNow(),
      createdAtISO: new Date().toISOString(),
      customerId: currentUser.id,
      storeId: selectedStore.id,
      storeName: storeLabel(selectedStore),
      customer: {
        fullName,
        phone,
        address,
        note: customerNote,
      },
      items: cartItems.map((it) => ({
        id: it.product.id,
        productId: it.product.id,
        name: it.product.name,
        size: it.size,
        sweetness: it.sweetness,
        ice: it.ice,
        toppings:
          it.toppings?.map((t) => `${t.name.split('(')[0].trim()}${(t.qty || 1) > 1 ? ` x${t.qty}` : ''}`) || [],
        // Topping có số lượng: lặp lại id theo số phần để backend cộng đúng giá
        toppingIds: it.toppings?.flatMap((t) => Array(t.qty || 1).fill(t.id)) || [],
        note: it.note || '',
        quantity: it.quantity,
        price: it.totalPrice,
      })),
      subtotal,
      discount: discountAmount,
      voucherCode: voucherCode || null,
      shippingFee,
      total: finalTotal,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
      status: 'pending',
    }

    setSubmitting(true)
    try {
      const result = await onSubmitOrder(newOrderObj)
      if (!result.ok) {
        setError(
          result.storeError
            ? result.storeError
            : result.voucherError
            ? `${result.voucherError} Vui lòng quay lại giỏ hàng để bỏ mã hoặc chọn mã khác.`
            : `Rất tiếc, ${(result.unavailable || []).join(', ')} vừa hết hàng. Vui lòng quay lại giỏ hàng để bỏ món này rồi đặt lại.`
        )
        return
      }
      setOrderId(result.order?.id || '')
      setOrderPlaced(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={orderPlaced ? undefined : onClose}
          className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto z-10 p-5 sm:p-7"
        >
          {!orderPlaced ? (
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#EADBCC] mb-6">
                <div>
                  <h2
                    className="text-2xl font-extrabold text-[#241810]"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    Xác Nhận & Đặt Hàng
                  </h2>
                  <p className="text-xs text-[#726257]">
                    Giao tận tay bạn ly trà sữa mát lạnh trong 15 - 25 phút
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8] cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmitOrder} className="space-y-5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#241810] mb-3 flex items-center gap-1.5">
                    <span>📍</span>
                    <span>Thông Tin Nhận Hàng</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#726257] mb-1">Họ và tên *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm text-[#241810] focus:outline-none focus:border-[#FF9011]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#726257] mb-1">Số điện thoại *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm text-[#241810] focus:outline-none focus:border-[#FF9011]"
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs text-[#726257] mb-1">Địa chỉ giao hàng chi tiết *</label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm text-[#241810] focus:outline-none focus:border-[#FF9011]"
                    />
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs text-[#726257] mb-1">Chi nhánh phục vụ *</label>
                    <select
                      value={storeId}
                      onChange={(e) => setStoreId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm text-[#241810] bg-white focus:outline-none focus:border-[#FF9011]"
                    >
                      {activeStores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.city} {isStoreOpen(s) ? '(đang mở)' : '(đã đóng cửa)'}
                        </option>
                      ))}
                    </select>
                    {selectedStatus && (
                      <p className={`mt-1 text-[11px] font-semibold ${selectedStatus.open ? 'text-[#516537]' : 'text-amber-700'}`}>
                        {selectedStatus.open
                          ? `● ${selectedStatus.label}`
                          : `○ ${selectedStatus.label} — đơn sẽ được pha chế ngay khi cửa hàng mở cửa.`}
                      </p>
                    )}
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs text-[#726257] mb-1">Ghi chú giao hàng cho Barista / Shipper</label>
                    <input
                      type="text"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder="Ví dụ: Để đá riêng, gọi trước 5 phút..."
                      className="w-full px-3.5 py-2 rounded-xl border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#241810] mb-3 flex items-center gap-1.5">
                    <span>💳</span>
                    <span>Phương Thức Thanh Toán</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {paymentOptions.map((opt) => (
                      <div
                        key={opt.id}
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`p-3 rounded-xl border cursor-pointer flex items-center gap-3 transition-colors ${
                          paymentMethod === opt.id
                            ? 'border-2 border-[#FF9011] bg-[#FFF4E5]'
                            : 'border-[#EADBCC] bg-white hover:border-[#FF9011]/40'
                        }`}
                      >
                        <span className="text-2xl">{opt.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-[#241810] truncate">{opt.name}</p>
                          <p className="text-[10px] text-[#726257] truncate">{opt.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FAF5ED] p-4 rounded-xl border border-[#EADBCC] text-xs space-y-2">
                  <div className="font-bold text-[#241810] mb-1">
                    Danh sách {cartItems.length} món đặt:
                  </div>
                  {cartItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-[#726257]">
                      <span>{item.quantity}x {item.product.name} (Size {item.size})</span>
                      <span className="font-semibold text-[#241810]">{item.totalPrice.toLocaleString('vi-VN')}đ</span>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-[#EADBCC] space-y-1">
                    <div className="flex justify-between">
                      <span>Tạm tính:</span>
                      <span>{subtotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#516537]">
                        <span>Giảm giá{voucherCode ? ` (${voucherCode})` : ''}:</span>
                        <span>-{discountAmount.toLocaleString('vi-VN')}đ</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Phí giao hàng:</span>
                      <span>{shippingFee === 0 ? 'Miễn phí' : `${shippingFee.toLocaleString('vi-VN')}đ`}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-[#EADBCC] text-base">
                      <span className="font-bold text-[#241810]">Tổng cộng:</span>
                      <span
                        className="text-2xl font-black text-[#FF9011]"
                        style={{ fontFamily: "'Baloo 2', cursive" }}
                      >
                        {finalTotal.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                    <p className="text-right text-[11px] font-bold text-[#516537]">
                      ⭐ Tích +{potentialPoints({ total: finalTotal })} điểm khi đơn hoàn thành
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  {error && (
                    <p className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold" role="alert">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 mv-btn-primary text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? 'Đang gửi đơn hàng...'
                        : `🧋 Xác Nhận Đặt Hàng (${finalTotal.toLocaleString('vi-VN')}đ)`}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="text-center py-6 sm:py-8 space-y-5">
              <div className="w-20 h-20 rounded-full bg-[#EDF3E8] text-[#516537] text-4xl mx-auto flex items-center justify-center shadow-inner">
                ✓
              </div>

              <div>
                <span className="px-3 py-1 rounded-full bg-[#FFF4E5] text-[#FF9011] text-xs font-bold">
                  Đã tiếp nhận đơn hàng thành công!
                </span>
                <h2
                  className="text-3xl font-extrabold text-[#241810] mt-3"
                  style={{ fontFamily: "'Baloo 2', cursive" }}
                >
                  Cảm Ơn Bạn Đã Chọn Mùa Việt!
                </h2>
                <p className="text-sm text-[#726257] mt-1">
                  Mã đơn hàng của bạn là: <strong className="text-[#FF9011] font-mono text-base">{orderId}</strong>
                </p>
              </div>

              <div className="bg-[#FAF5ED] p-5 rounded-2xl border border-[#EADBCC] text-left max-w-md mx-auto space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[#516537] animate-ping" />
                  <p className="text-xs font-bold text-[#241810]">
                    Trạng thái: <span className="text-[#516537]">Đang gửi thông tin tới cửa hàng</span>
                  </p>
                </div>
                <p className="text-xs text-[#726257]">
                  Người nhận: <strong>{fullName}</strong> ({phone})
                </p>
                <p className="text-xs text-[#726257]">
                  Giao đến: <strong>{address}</strong>
                </p>
                <p className="text-xs text-[#726257]">
                  Thời gian dự kiến: <strong>15 - 20 phút</strong>
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-[#EADBCC] text-xs font-bold hover:bg-[#FAF5ED]"
                >
                  Tiếp Tục Mua Sắm
                </button>
                <button
                  onClick={onViewMyOrders}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#241810] hover:bg-[#AA6423] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <span>📦 Theo Dõi Đơn Hàng Của Tôi</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  )
}