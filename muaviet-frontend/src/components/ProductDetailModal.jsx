import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TOPPINGS_LIST } from '../data/products'
import { isProductAvailable } from '../data/store'
import { productRatingSummary } from '../data/feedback'
import { Stars } from './ReviewModal'

const SIZE_L_EXTRA = 6000 // phụ thu size L — phải khớp với backend (routes/orders.js)
const MAX_TOPPING_QTY = 3 // tối đa 3 phần cho mỗi loại topping trong 1 ly
const MAX_CUPS = 10 // tối đa 10 ly khi chọn "Mỗi ly một kiểu"

const makeConfig = (item, toppingList) => ({
  size: item?.size || 'M',
  sweetness: item?.sweetness || '70%',
  ice: item?.ice || '70%',
  toppings: Object.fromEntries(
    (item?.toppings || [])
      .filter((t) => t && toppingList.some((x) => x.id === t.id))
      .map((t) => [t.id, Math.max(1, Math.min(MAX_TOPPING_QTY, t.qty || 1))])
  ),
  note: item?.note || '',
})

const cloneConfig = (c) => ({ ...c, toppings: { ...c.toppings } })

const configKey = (c) =>
  JSON.stringify([
    c.size,
    c.sweetness,
    c.ice,
    (c.note || '').trim(),
    Object.entries(c.toppings).sort(([a], [b]) => a.localeCompare(b)),
  ])

// Component cha chỉ render modal khi đã có product (không return sớm trước hook)
// initialItem: truyền vào khi SỬA một món đã có trong giỏ — modal sẽ điền sẵn lựa chọn cũ
export default function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  initialItem = null,
  reviews = [],
  toppings: toppingList = TOPPINGS_LIST, // danh sách topping (giá) lấy từ backend, mặc định dùng dữ liệu tĩnh
}) {
  const isEditing = !!initialItem
  const rating = productRatingSummary(reviews, product.id)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const soldOut = !isProductAvailable(product)
  // Mỗi "cấu hình ly": size, đường, đá, topping ({ [toppingId]: số lượng }), ghi chú.
  // - Chế độ thường: cups[0] áp dụng cho toàn bộ `quantity` ly.
  // - Chế độ "Mỗi ly một kiểu": mỗi phần tử của cups là một ly riêng.
  const [cups, setCups] = useState(() => [makeConfig(initialItem, toppingList)])
  const [perCup, setPerCup] = useState(false)
  const [activeCup, setActiveCup] = useState(0)
  const [quantity, setQuantity] = useState(initialItem?.quantity || 1)
  const [isAddedAnim, setIsAddedAnim] = useState(false)

  const currentIndex = perCup ? Math.min(activeCup, cups.length - 1) : 0
  const current = cups[currentIndex]
  const updateCurrent = (patch) =>
    setCups((prev) => prev.map((c, i) => (i === currentIndex ? { ...c, ...patch } : c)))

  const selectedSize = current.size
  const selectedSweetness = current.sweetness
  const selectedIce = current.ice
  const note = current.note
  const setSelectedSize = (size) => updateCurrent({ size })
  const setSelectedSweetness = (sweetness) => updateCurrent({ sweetness })
  const setSelectedIce = (ice) => updateCurrent({ ice })
  const setNote = (value) => updateCurrent({ note: value })

  const cupCount = perCup ? cups.length : quantity

  const changeCupCount = (delta) => {
    if (!perCup) {
      setQuantity((q) => Math.max(1, Math.min(99, q + delta)))
      return
    }
    if (delta > 0) {
      if (cups.length >= MAX_CUPS) return
      setCups((prev) => [...prev, cloneConfig(current)])
      setActiveCup(cups.length)
    } else if (cups.length > 1) {
      setCups((prev) => prev.slice(0, -1))
      setActiveCup((i) => Math.min(i, cups.length - 2))
    }
  }

  const togglePerCup = () => {
    if (perCup) {
      // Gộp lại: dùng cấu hình ly 1 cho tất cả
      setQuantity(cups.length)
      setCups((prev) => [prev[0]])
      setPerCup(false)
      setActiveCup(0)
    } else {
      const n = Math.max(2, Math.min(MAX_CUPS, quantity))
      setCups((prev) => Array.from({ length: n }, () => cloneConfig(prev[0])))
      setPerCup(true)
      setActiveCup(0)
    }
  }

  const removeCup = (index) => {
    if (cups.length <= 1) return
    setCups((prev) => prev.filter((_, i) => i !== index))
    setActiveCup((i) => (i > index ? i - 1 : Math.min(i, cups.length - 2)))
  }

  const applyCurrentToAll = () => setCups((prev) => prev.map(() => cloneConfig(current)))

  const sizeOptions = [
    { id: 'M', name: 'Size M (500ml)', extra: 0 },
    { id: 'L', name: 'Size L (700ml)', extra: SIZE_L_EXTRA },
  ]

  const sweetnessOptions = ['100%', '70%', '50%', '30%', '0%']
  const iceOptions = ['100%', '70%', '50%', 'Không đá', 'Nóng']

  const toppingQty = (toppingId) => current.toppings[toppingId] || 0

  const setToppingQty = (toppingId, qty) => {
    const next = { ...current.toppings }
    const clamped = Math.max(0, Math.min(MAX_TOPPING_QTY, qty))
    if (clamped === 0) delete next[toppingId]
    else next[toppingId] = clamped
    updateCurrent({ toppings: next })
  }

  const toggleTopping = (toppingId) => setToppingQty(toppingId, toppingQty(toppingId) > 0 ? 0 : 1)

  const priceOf = (config) => {
    const sizeExtra = config.size === 'L' ? SIZE_L_EXTRA : 0
    const toppingsExtra = Object.entries(config.toppings).reduce((sum, [tid, qty]) => {
      const top = toppingList.find((t) => t.id === tid)
      return sum + (top ? top.price * qty : 0)
    }, 0)
    return product.price + sizeExtra + toppingsExtra
  }

  const totalPrice = useMemo(
    () => (perCup ? cups.reduce((s, c) => s + priceOf(c), 0) : priceOf(cups[0]) * quantity),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cups, perCup, quantity, product]
  )

  const handleAdd = () => {
    if (soldOut || isAddedAnim) return

    // Gom các ly có cấu hình giống hệt nhau thành 1 dòng trong giỏ
    const groups = []
    if (perCup) {
      for (const c of cups) {
        const key = configKey(c)
        const g = groups.find((x) => x.key === key)
        if (g) g.quantity += 1
        else groups.push({ key, config: c, quantity: 1 })
      }
    } else {
      groups.push({ key: configKey(cups[0]), config: cups[0], quantity })
    }

    const items = groups.map(({ config, quantity: qty }) => {
      const price = priceOf(config)
      return {
        product,
        size: config.size,
        sweetness: config.sweetness,
        ice: config.ice,
        toppings: Object.entries(config.toppings)
          .map(([tid, tq]) => {
            const top = toppingList.find((t) => t.id === tid)
            return top ? { ...top, qty: tq } : null
          })
          .filter(Boolean),
        unitPrice: price,
        totalPrice: price * qty,
        quantity: qty,
        note: config.note,
      }
    })

    setIsAddedAnim(true)
    setTimeout(() => {
      onAddToCart(items)
      setIsAddedAnim(false)
      onClose()
    }, 400)
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col z-10"
        >
          {/* Header Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#FAF5ED]/90 hover:bg-[#F3E8D8] text-[#241810] flex items-center justify-center border border-[#EADBCC] transition-colors"
            aria-label="Đóng"
          >
            ✕
          </button>

          {/* Modal Content Scrollable Area */}
          <div className="overflow-y-auto p-4 sm:p-6 space-y-6">

            {soldOut && (
              <div className="p-3 pr-12 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-semibold" role="alert">
                ⚠️ Món này đang tạm hết hàng — cửa hàng chưa thể phục vụ. Bạn vui lòng chọn món khác nhé!
              </div>
            )}
            
            {/* Top Grid: Hero Image + Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              
              {/* Product Photo */}
              <div className="md:col-span-5 relative rounded-xl overflow-hidden border border-[#EADBCC] aspect-square bg-[#FAF5ED]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover object-center"
                />
                {product.badge && (
                  <span className="absolute top-2.5 left-2.5 mv-badge mv-badge-orange shadow-xs text-[10px]">
                    {product.badge}
                  </span>
                )}
              </div>

              {/* Product Story & Metadata */}
              <div className="md:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#726257]">
                    <span>📍 {product.origin}</span>
                    <span>•</span>
                    <span>🔥 {product.calories}</span>
                  </div>

                  <h2
                    className="text-2xl sm:text-3xl font-extrabold text-[#241810] mt-1 leading-snug"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {product.name}
                  </h2>

                  <div className="flex items-center gap-1.5 mt-1 text-xs text-[#726257]">
                    {rating.count > 0 ? (
                      <>
                        <Stars value={rating.avg} />
                        <strong className="text-[#241810]">{rating.avg.toFixed(1)}</strong>
                        <span>({rating.count} đánh giá)</span>
                      </>
                    ) : (
                      <span>Chưa có đánh giá — hãy là người đầu tiên sau khi thưởng thức!</span>
                    )}
                  </div>

                  <p className="text-sm text-[#726257] mt-2 leading-relaxed">
                    {product.description}
                  </p>

                  {/* Flavor Notes Quote */}
                  {product.notes && (
                    <div className="mt-3 p-3 rounded-xl bg-[#FAF5ED] border-l-3 border-[#FF9011] text-xs text-[#241810]">
                      <span className="font-bold">Cảm quan vị giác:</span> {product.notes}
                    </div>
                  )}

                  {/* Ingredients Tags */}
                  <div className="mt-4">
                    <span className="text-xs font-bold text-[#241810] block mb-1.5">Nguyên liệu thuần tự nhiên:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(product.ingredients || []).map((ing, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-md bg-[#EDF3E8] text-[#516537] text-xs font-medium"
                        >
                          🌿 {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EADBCC] flex items-baseline gap-2">
                  <span className="text-xs text-[#726257]">Đơn giá cơ bản:</span>
                  <span
                    className="text-2xl font-black text-[#FF9011]"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {product.price.toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </div>
            </div>

            {/* Customization Options */}
            <div className="space-y-5 pt-4 border-t border-[#EADBCC]">

              {/* 0. Mỗi ly một kiểu */}
              <div className="p-3 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                  <span>
                    <span className="block text-sm font-bold text-[#241810]">🥤 Mỗi ly một kiểu</span>
                    <span className="block text-[11px] text-[#726257]">
                      {perCup
                        ? 'Chọn từng ly bên dưới để chỉnh size, đường, đá, topping riêng'
                        : cupCount < 2
                          ? 'Tăng số lượng từ 2 ly trở lên để tùy chỉnh riêng từng ly'
                          : `Tùy chỉnh riêng cho từng ly trong ${Math.min(cupCount, MAX_CUPS)} ly`}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={perCup}
                    disabled={!perCup && cupCount < 2}
                    onChange={togglePerCup}
                    className="w-5 h-5 accent-[#FF9011] cursor-pointer disabled:cursor-not-allowed"
                  />
                </label>
                {!perCup && cupCount > MAX_CUPS && (
                  <p className="text-[11px] text-[#AA6423]">
                    Chế độ này hỗ trợ tối đa {MAX_CUPS} ly — bật lên sẽ giảm còn {MAX_CUPS} ly.
                  </p>
                )}

                {perCup && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {cups.map((c, i) => (
                        <div
                          key={i}
                          className={`flex items-center rounded-lg border text-xs font-bold overflow-hidden ${
                            i === currentIndex
                              ? 'border-[#FF9011] bg-[#FF9011] text-white'
                              : 'border-[#EADBCC] bg-white text-[#241810]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveCup(i)}
                            className="pl-3 pr-2 py-1.5 cursor-pointer"
                            title={`Size ${c.size} • ${c.sweetness} đường • ${c.ice} đá`}
                          >
                            Ly {i + 1}
                            <span className="ml-1 font-normal opacity-80">
                              {priceOf(c).toLocaleString('vi-VN')}đ
                            </span>
                          </button>
                          {cups.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCup(i)}
                              className="px-2 py-1.5 hover:bg-black/10 cursor-pointer"
                              aria-label={`Xóa ly ${i + 1}`}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                      {cups.length < MAX_CUPS && (
                        <button
                          type="button"
                          onClick={() => changeCupCount(1)}
                          className="px-3 py-1.5 rounded-lg border border-dashed border-[#FF9011] text-xs font-bold text-[#FF9011] hover:bg-[#FFF4E5] cursor-pointer"
                        >
                          + Thêm ly
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#241810]">
                        Đang chỉnh: Ly {currentIndex + 1}
                      </span>
                      <button
                        type="button"
                        onClick={applyCurrentToAll}
                        className="font-bold text-[#AA6423] hover:underline cursor-pointer"
                      >
                        Áp dụng tùy chọn ly này cho tất cả
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* 1. Size Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#241810] mb-2">
                  1. Chọn Kích Cỡ Ly
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {sizeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedSize(opt.id)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        selectedSize === opt.id
                          ? 'border-2 border-[#FF9011] bg-[#FFF4E5]'
                          : 'border-[#EADBCC] bg-white hover:border-[#FF9011]/50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#241810]">{opt.name}</p>
                        <p className="text-xs text-[#726257]">
                          {opt.extra === 0 ? 'Mặc định' : `+${opt.extra.toLocaleString('vi-VN')}đ`}
                        </p>
                      </div>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedSize === opt.id ? 'border-[#FF9011] bg-[#FF9011]' : 'border-gray-300'
                      }`}>
                        {selectedSize === opt.id && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Sweetness (Độ ngọt) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#241810] mb-2">
                  2. Lượng Đường (Mía thô tự nhiên)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {sweetnessOptions.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedSweetness(lvl)}
                      className={`py-2 px-1 text-center rounded-lg border text-xs font-bold transition-colors ${
                        selectedSweetness === lvl
                          ? 'bg-[#FF9011] text-white border-[#FF9011]'
                          : 'bg-white border-[#EADBCC] text-[#241810] hover:bg-[#FAF5ED]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Ice (Lượng đá) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#241810] mb-2">
                  3. Lượng Đá Lạnh
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {iceOptions.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedIce(lvl)}
                      className={`py-2 px-1 text-center rounded-lg border text-xs font-bold transition-colors ${
                        selectedIce === lvl
                          ? 'bg-[#516537] text-white border-[#516537]'
                          : 'bg-white border-[#EADBCC] text-[#241810] hover:bg-[#FAF5ED]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Artisanal Toppings Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#241810] mb-2">
                  4. Topping Thủ Công Làm Tươi Mỗi Ngày
                  <span className="ml-1 normal-case font-medium text-[#726257]">
                    (tối đa {MAX_TOPPING_QTY} phần mỗi loại{perCup ? ` — Ly ${currentIndex + 1}` : ''})
                  </span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {toppingList.map((topping) => {
                    const qty = toppingQty(topping.id)
                    const isChecked = qty > 0
                    return (
                      <div
                        key={topping.id}
                        onClick={() => toggleTopping(topping.id)}
                        className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between transition-colors ${
                          isChecked
                            ? 'border-[#FF9011] bg-[#FFF4E5]/80'
                            : 'border-[#EADBCC] bg-white hover:border-[#FF9011]/40'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="mt-1 accent-[#FF9011] rounded"
                          />
                          <div>
                            <p className="text-xs font-bold text-[#241810]">{topping.name}</p>
                            <p className="text-[11px] text-[#726257]">{topping.desc}</p>
                          </div>
                        </div>
                        <div className="shrink-0 ml-2 flex flex-col items-end gap-1">
                          <span className="text-xs font-bold text-[#FF9011]">
                            +{(topping.price * Math.max(1, qty)).toLocaleString('vi-VN')}đ
                          </span>
                          {isChecked && (
                            <div
                              className="flex items-center bg-white border border-[#EADBCC] rounded-lg overflow-hidden"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => setToppingQty(topping.id, qty - 1)}
                                className="w-6 h-6 flex items-center justify-center text-xs font-bold text-[#241810] hover:bg-[#FFF4E5] cursor-pointer"
                                aria-label={`Giảm ${topping.name}`}
                              >
                                −
                              </button>
                              <span className="w-5 text-center text-xs font-extrabold text-[#241810]">{qty}</span>
                              <button
                                type="button"
                                onClick={() => setToppingQty(topping.id, qty + 1)}
                                disabled={qty >= MAX_TOPPING_QTY}
                                className="w-6 h-6 flex items-center justify-center text-xs font-bold text-[#241810] hover:bg-[#FFF4E5] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                aria-label={`Tăng ${topping.name}`}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* 5. Special Notes */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#241810] mb-1.5">
                  Ghi chú cho Barista
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Để đá riêng, không dùng ống hút nhựa..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] text-xs text-[#241810] placeholder-[#726257]/60 focus:outline-none focus:border-[#FF9011]"
                />
              </div>

            </div>

            {/* Đánh giá của khách đã mua */}
            {rating.count > 0 && (
              <div className="pt-4 border-t border-[#EADBCC]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#241810] mb-2">
                  Khách hàng nói gì ({rating.count})
                </h3>
                <div className="space-y-2.5">
                  {(showAllReviews ? rating.list : rating.list.slice(0, 3)).map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#241810]">{r.userName}</span>
                        <span className="text-[10px] text-[#726257]">{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                      <Stars value={r.rating} size="text-xs" />
                      {r.comment && <p className="text-[#241810] mt-1">{r.comment}</p>}
                      {r.reply && (
                        <p className="mt-1.5 pl-2 border-l-2 border-[#516537] text-[#516537]">
                          <strong>Mùa Việt:</strong> {r.reply.text}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {rating.count > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews((v) => !v)}
                    className="mt-2 text-xs font-bold text-[#AA6423] hover:underline cursor-pointer"
                  >
                    {showAllReviews ? 'Thu gọn' : `Xem tất cả ${rating.count} đánh giá`}
                  </button>
                )}
              </div>
            )}

          </div>

          {/* Sticky Modal Bottom Action Bar */}
          <div className="p-4 sm:p-5 bg-[#FAF5ED] border-t border-[#EADBCC] flex flex-col sm:flex-row items-center justify-between gap-3">
            
            {/* Quantity Stepper */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#726257]">Số lượng:</span>
              <div className="flex items-center bg-white border border-[#EADBCC] rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => changeCupCount(-1)}
                  className="w-9 h-9 flex items-center justify-center text-sm font-bold text-[#241810] hover:bg-[#FFF4E5] transition-colors"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-extrabold text-[#241810]">
                  {cupCount}
                </span>
                <button
                  type="button"
                  onClick={() => changeCupCount(1)}
                  disabled={perCup && cups.length >= MAX_CUPS}
                  className="w-9 h-9 flex items-center justify-center text-sm font-bold text-[#241810] hover:bg-[#FFF4E5] transition-colors disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>

            {/* Total Price & Add to Cart Button */}
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="text-right hidden sm:block">
                <span className="text-[11px] text-[#726257] block">Tổng cộng:</span>
                <span
                  className="text-xl font-extrabold text-[#FF9011]"
                  style={{ fontFamily: "'Baloo 2', cursive" }}
                >
                  {totalPrice.toLocaleString('vi-VN')}đ
                </span>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={soldOut}
                className="flex-1 sm:flex-initial px-8 py-3.5 mv-btn-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {soldOut
                    ? 'Tạm Hết Hàng'
                    : isAddedAnim
                      ? isEditing ? '✓ Đã Lưu' : '✓ Đã Thêm'
                      : isEditing ? '💾 Lưu Thay Đổi' : '🧋 Thêm Vào Giỏ'}
                </span>
                <span className="sm:hidden font-mono font-bold">
                  ({totalPrice.toLocaleString('vi-VN')}đ)
                </span>
              </button>
            </div>

          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  )
}
