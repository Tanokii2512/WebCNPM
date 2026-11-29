import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FREESHIP_THRESHOLD, describeVoucher, formatVnd, isVoucherSuggestable } from '../data/vouchers'

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  totals,
  vouchers,
  voucherCtx,
  appliedVoucherCode,
  onApplyVoucher,
  onRemoveVoucher,
  onUpdateQuantity,
  onEditItem,
  onRemoveItem,
  onRemoveItems,
  onClearCart,
  onOpenCheckout,
}) {
  const [voucherInput, setVoucherInput] = useState('')
  const [voucherMessage, setVoucherMessage] = useState(null)
  const [showVoucherList, setShowVoucherList] = useState(false)

  const unavailableItems = cartItems.filter((i) => i.isUnavailable)
  const hasUnavailable = unavailableItems.length > 0

  const { subtotal, discountAmount, shippingFee, finalTotal, voucher, voucherValid, voucherError } = totals
  const activeVouchers = vouchers.filter((v) => isVoucherSuggestable(v, voucherCtx))

  const applyCode = (code) => {
    const res = onApplyVoucher(code)
    setVoucherMessage({ type: res.ok ? 'success' : 'error', text: res.message })
    if (res.ok) {
      setVoucherInput('')
      setShowVoucherList(false)
    }
  }

  const handleApplyVoucher = (e) => {
    e.preventDefault()
    applyCode(voucherInput)
  }

  const handleClearCart = () => {
    if (window.confirm('Xóa toàn bộ món trong giỏ hàng?')) onClearCart()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#241810]/50 backdrop-blur-xs transition-opacity"
          />

          {/* Slide-over panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-screen max-w-md bg-white border-l border-[#EADBCC] shadow-2xl flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 bg-[#FAF5ED] border-b border-[#EADBCC] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🧋</span>
                  <div>
                    <h2
                      className="text-lg font-extrabold text-[#241810] leading-none"
                      style={{ fontFamily: "'Baloo 2', cursive" }}
                    >
                      Giỏ Hàng Của Bạn
                    </h2>
                    <span className="text-xs text-[#726257]">
                      {cartItems.length} món đã chọn
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {cartItems.length > 0 && (
                    <button
                      onClick={handleClearCart}
                      className="text-xs text-[#AA6423] hover:underline px-2 py-1"
                    >
                      Xóa hết
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="w-8 h-8 rounded-full bg-white border border-[#EADBCC] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8] transition-colors"
                    aria-label="Đóng giỏ hàng"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Free shipping progress bar */}
              <div className="px-5 py-2.5 bg-[#EDF3E8] border-b border-[#EADBCC] text-xs text-[#516537] flex flex-col gap-1.5">
                <div className="flex justify-between items-center font-bold">
                  <span>{subtotal >= FREESHIP_THRESHOLD ? '🎉 Bạn đã được Miễn Phí Giao Hàng!' : `Mua thêm ${formatVnd(FREESHIP_THRESHOLD - subtotal)} để Freeship`}</span>
                  <span>{Math.min(100, Math.round((subtotal / FREESHIP_THRESHOLD) * 100))}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#FAF5ED] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#516537] transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotal / FREESHIP_THRESHOLD) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {cartItems.length === 0 ? (
                  <div className="text-center py-16 text-[#726257]">
                    <div className="text-5xl mb-3">🧺</div>
                    <p className="font-bold text-[#241810] text-base">Giỏ hàng của bạn đang trống</p>
                    <p className="text-xs mt-1">Hãy chọn những ly trà sữa & cà phê mùa ngon nhé!</p>
                    <button
                      onClick={onClose}
                      className="mt-4 px-6 py-2.5 mv-btn-primary text-xs"
                    >
                      Xem thực đơn ngay
                    </button>
                  </div>
                ) : (
                  cartItems.map((item, index) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      key={`${item.product.id}-${index}`}
                      className={`p-3.5 rounded-xl border flex gap-3 relative ${
                        item.isUnavailable ? 'border-red-300 bg-red-50/60' : 'border-[#EADBCC] bg-[#FAF5ED]/50'
                      }`}
                    >
                      {/* Product Thumbnail */}
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className={`w-16 h-20 rounded-lg object-cover bg-white shrink-0 border border-[#EADBCC] ${item.isUnavailable ? 'grayscale' : ''}`}
                      />

                      {/* Detail Info */}
                      <div className="flex-1 min-w-0 pr-6">
                        <h4
                          className="font-bold text-sm text-[#241810] truncate"
                          style={{ fontFamily: "'Baloo 2', cursive" }}
                        >
                          {item.product.name}
                        </h4>
                        {item.isUnavailable && (
                          <p className="text-[11px] font-bold text-red-600 mt-0.5">
                            ⚠️ Món vừa hết hàng — vui lòng xóa khỏi giỏ
                          </p>
                        )}

                        {/* Specs Pills */}
                        <div className="text-[11px] text-[#726257] mt-1 space-y-0.5">
                          <p>
                            <span className="font-semibold text-[#241810]">Cỡ ly:</span> Size {item.size} • {item.sweetness} Đường • {item.ice} Đá
                          </p>
                          {item.toppings && item.toppings.length > 0 && (
                            <p className="truncate">
                              <span className="font-semibold text-[#516537]">+ Topping:</span>{' '}
                              {item.toppings
                                .map((t) => `${t.name.split('(')[0].trim()}${(t.qty || 1) > 1 ? ` x${t.qty}` : ''}`)
                                .join(', ')}
                            </p>
                          )}
                          {item.note && (
                            <p className="italic text-[10px] text-[#AA6423]">"{item.note}"</p>
                          )}
                        </div>

                        {/* Price & Quantity Stepper */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#EADBCC]/60">
                          <span className="text-sm font-extrabold text-[#FF9011]">
                            {item.totalPrice.toLocaleString('vi-VN')}đ
                          </span>

                          <div className="flex items-center gap-2">
                            {!item.isUnavailable && (
                              <button
                                onClick={() => onEditItem(index)}
                                className="h-7 px-2 rounded-lg border border-[#EADBCC] bg-white text-[11px] font-bold text-[#AA6423] hover:bg-[#F7EFE5]"
                                aria-label={`Sửa tùy chọn ${item.product.name}`}
                              >
                                ✎ Sửa
                              </button>
                            )}
                            <div className="flex items-center bg-white border border-[#EADBCC] rounded-lg">
                              <button
                                onClick={() => {
                                  if (item.quantity === 1 && !window.confirm(`Xóa "${item.product.name}" khỏi giỏ?`)) return
                                  onUpdateQuantity(index, item.quantity - 1)
                                }}
                                className="w-7 h-7 flex items-center justify-center text-xs font-bold text-[#241810] hover:bg-[#FFF4E5]"
                                aria-label="Giảm số lượng"
                              >
                                −
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-[#241810]">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => onUpdateQuantity(index, item.quantity + 1)}
                                disabled={item.isUnavailable}
                                className="w-7 h-7 flex items-center justify-center text-xs font-bold text-[#241810] hover:bg-[#FFF4E5] disabled:opacity-40"
                                aria-label="Tăng số lượng"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Remove item button */}
                      <button
                        onClick={() => onRemoveItem(index)}
                        className="absolute top-2.5 right-2.5 text-[#726257] hover:text-[#AA6423] p-1 text-xs"
                        aria-label="Xóa món"
                      >
                        ✕
                      </button>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Bottom Summary & Checkout Section */}
              {cartItems.length > 0 && (
                <div className="p-4 sm:p-5 bg-[#FAF5ED] border-t border-[#EADBCC] space-y-3">
                  
                  {/* Voucher: đang áp dụng */}
                  {appliedVoucherCode ? (
                    <div
                      className={`p-2.5 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                        voucherValid ? 'bg-[#EDF3E8] border-[#516537]/30' : 'bg-amber-50 border-amber-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#241810]">
                          🎟️ <span className="font-mono">{appliedVoucherCode}</span>
                          {voucher && <span className="font-normal text-[#726257]"> • {describeVoucher(voucher)}</span>}
                        </p>
                        {voucherValid ? (
                          <p className="text-[#516537] font-semibold mt-0.5">Đã áp dụng cho đơn hàng</p>
                        ) : (
                          <p className="text-amber-800 mt-0.5">⚠️ {voucherError} Mã tạm chưa được tính.</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveVoucher()
                          setVoucherMessage(null)
                        }}
                        className="shrink-0 px-2 py-1 rounded-md text-[#AA6423] font-bold hover:bg-white/70"
                        aria-label="Bỏ mã giảm giá"
                      >
                        Bỏ mã
                      </button>
                    </div>
                  ) : (
                    <>
                      <form onSubmit={handleApplyVoucher} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Mã voucher (Ví dụ: MUAVIET15)"
                          value={voucherInput}
                          onChange={(e) => setVoucherInput(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg bg-white border border-[#EADBCC] text-xs uppercase text-[#241810] placeholder-gray-400 focus:outline-none focus:border-[#FF9011]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#516537] text-white text-xs font-bold hover:bg-[#374623] transition-colors"
                        >
                          Áp Dụng
                        </button>
                      </form>

                      {activeVouchers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowVoucherList((v) => !v)}
                          className="text-xs font-bold text-[#AA6423] hover:underline"
                        >
                          {showVoucherList ? '▲ Ẩn mã khuyến mãi' : `▼ Xem ${activeVouchers.length} mã khuyến mãi đang có`}
                        </button>
                      )}

                      {showVoucherList && (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                          {activeVouchers.map((v) => {
                            const missing = (v.minOrder || 0) - subtotal
                            return (
                              <button
                                key={v.code}
                                type="button"
                                onClick={() => applyCode(v.code)}
                                disabled={missing > 0}
                                className="w-full text-left p-2 rounded-lg border border-dashed border-[#FF9011]/50 bg-white hover:bg-[#FFF4E5] disabled:opacity-60 disabled:cursor-not-allowed text-xs flex items-center justify-between gap-2"
                              >
                                <span className="min-w-0">
                                  <span className="font-mono font-extrabold text-[#FF9011]">{v.code}</span>
                                  <span className="block text-[11px] text-[#726257] truncate">{v.desc}</span>
                                  {missing > 0 && (
                                    <span className="block text-[10px] text-amber-700">
                                      Mua thêm {formatVnd(missing)} để dùng
                                    </span>
                                  )}
                                </span>
                                <span className="shrink-0 font-bold text-[#516537]">{missing > 0 ? '' : 'Dùng'}</span>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {voucherMessage && voucherMessage.type === 'error' && (
                        <p className="text-xs text-red-600">{voucherMessage.text}</p>
                      )}
                    </>
                  )}

                  {/* Pricing Breakdown */}
                  <div className="space-y-1.5 text-xs text-[#726257] pt-1">
                    <div className="flex justify-between">
                      <span>Tạm tính ({cartItems.reduce((acc, i) => acc + i.quantity, 0)} ly):</span>
                      <span className="font-semibold text-[#241810]">
                        {subtotal.toLocaleString('vi-VN')}đ
                      </span>
                    </div>

                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#516537]">
                        <span>Giảm giá ({voucher?.code}):</span>
                        <span className="font-bold">
                          -{discountAmount.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between">
                      <span>Phí giao hàng:</span>
                      <span className="font-semibold text-[#241810]">
                        {shippingFee === 0 ? (
                          <span className="text-[#516537] font-bold">Miễn phí</span>
                        ) : (
                          `${shippingFee.toLocaleString('vi-VN')}đ`
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between items-baseline pt-2 border-t border-[#EADBCC] text-base">
                      <span className="font-bold text-[#241810]">Tổng thanh toán:</span>
                      <span
                        className="text-2xl font-black text-[#FF9011]"
                        style={{ fontFamily: "'Baloo 2', cursive" }}
                      >
                        {finalTotal.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  </div>

                  {/* Checkout CTA */}
                  {hasUnavailable && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 space-y-1.5">
                      <p className="font-bold">
                        Có {unavailableItems.length} món trong giỏ đã hết hàng, cửa hàng không thể phục vụ.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItems(
                            cartItems.map((it, idx) => (it.isUnavailable ? idx : -1)).filter((idx) => idx >= 0)
                          )
                        }
                        className="font-bold underline cursor-pointer"
                      >
                        Xóa các món hết hàng
                      </button>
                    </div>
                  )}
                  <button
                    disabled={hasUnavailable}
                    onClick={() => {
                      if (hasUnavailable) return
                      onClose()
                      onOpenCheckout({
                        cartItems,
                        subtotal,
                        discountAmount,
                        shippingFee,
                        finalTotal,
                        voucherCode: voucherValid ? voucher.code : null,
                      })
                    }}
                    className="w-full py-3.5 mv-btn-primary flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Tiến Hành Đặt Hàng</span>
                    <span>→</span>
                  </button>
                </div>
              )}

            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  )
}
