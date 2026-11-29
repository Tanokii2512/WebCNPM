import { useState, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Header from './components/Header'
import HeroSection from './components/HeroSection'
import SeasonalBanners from './components/SeasonalBanners'
import MenuSection from './components/MenuSection'
import CraftSection from './components/CraftSection'
import AboutView from './components/AboutView'
import StoresView from './components/StoresView'
import PolicyView from './components/PolicyView'
import Footer from './components/Footer'
import FloatingParticles from './components/FloatingParticles'
import ProductDetailModal from './components/ProductDetailModal'
import CartDrawer from './components/CartDrawer'
import CheckoutModal from './components/CheckoutModal'
import AuthModal from './components/AuthModal'
import MyOrdersView from './components/MyOrdersView'
import AccountView from './components/AccountView'
import ReviewModal from './components/ReviewModal'
import FeedbackModal from './components/FeedbackModal'
import { usePersistentState, isProductAvailable } from './data/store'
import { calcCartTotals, findVoucher, evaluateVoucher } from './data/vouchers'
import { computeLoyalty, buildRedemption, POINTS_PER_REVIEW } from './data/loyalty'
import { getNotifications } from './data/promotions'
import { updateProfile } from './auth/auth'
import { useIsMobile } from './hooks/useIsMobile'
import { communityApi } from './services/api'

const MAX_QTY_PER_ITEM = 99

// So sánh topping kèm số lượng (vd: trân châu x2 khác trân châu x1)
const toppingKey = (toppings) =>
  (toppings || [])
    .map((t) => `${t.id}:${t.qty || 1}`)
    .sort()
    .join()

const sameConfig = (a, b) =>
  a.product.id === b.product.id &&
  a.size === b.size &&
  a.sweetness === b.sweetness &&
  a.ice === b.ice &&
  (a.note || '').trim() === (b.note || '').trim() &&
  toppingKey(a.toppings) === toppingKey(b.toppings)

const mergeIntoCart = (cart, item) => {
  const idx = cart.findIndex((x) => sameConfig(x, item))
  if (idx === -1) return [...cart, item]
  return cart.map((x, i) => {
    if (i !== idx) return x
    const qty = Math.min(MAX_QTY_PER_ITEM, x.quantity + item.quantity)
    return { ...x, quantity: qty, totalPrice: x.unitPrice * qty }
  })
}

// Các trang hợp lệ có thể lưu trên URL (#/menu, #/stores, ...) để F5 không bị về trang chủ
const VALID_VIEWS = ['home', 'menu', 'about', 'stores', 'account', 'my-orders']
const viewFromHash = () => {
  const v = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))
  return VALID_VIEWS.includes(v) || v.startsWith('policy-') ? v : 'home'
}

export default function CustomerApp({
  products,
  toppings,
  orders,
  vouchers,
  setVouchers,
  shared,
  placeOrder,
  cancelOrder,
  currentUser,
  setCurrentUser,
  onLogout,
}) {
  const isMobile = useIsMobile() 
  console.log('📱 useIsMobile đang trả về:', isMobile)
  const { stores, reviews, setReviews, feedbacks, setFeedbacks, redemptions, setRedemptions, announcements } = shared
  const [activeView, setActiveViewState] = useState(viewFromHash)

  // Đồng bộ trang hiện tại lên URL: F5 sẽ giữ nguyên trang, nút Back/Forward của trình duyệt cũng hoạt động
  const setActiveView = (view) => {
    setActiveViewState(view)
    const hash = view === 'home' ? '' : `#/${view}`
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
    }
  }
  useEffect(() => {
    const onNav = () => setActiveViewState(viewFromHash())
    window.addEventListener('popstate', onNav)
    window.addEventListener('hashchange', onNav)
    return () => {
      window.removeEventListener('popstate', onNav)
      window.removeEventListener('hashchange', onNav)
    }
  }, [])
  const [accountTab, setAccountTab] = useState('points')
  const [reviewOrder, setReviewOrder] = useState(null)
  const [feedbackPreset, setFeedbackPreset] = useState(null) // null | { orderId?, storeId?, type? }
  const [selectedCollection, setSelectedCollection] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = usePersistentState('muaviet_cart', [])
  const [voucherCode, setVoucherCode] = usePersistentState('muaviet_cart_voucher', '')
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [detailProduct, setDetailProduct] = useState(null)
  const [editingCartIndex, setEditingCartIndex] = useState(null)
  const [checkoutData, setCheckoutData] = useState(null)
  const [auth, setAuth] = useState(null) // null | { tab, reason, then }
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const showToast = (text, type = 'success') => {
    clearTimeout(toastTimer.current)
    setToast({ text, type })
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // Gắn trạng thái còn/hết hàng mới nhất vào từng món trong giỏ
  const cartItems = useMemo(
    () =>
      cart.map((item) => {
        const latest = products.find((p) => p.id === item.product.id)
        return { ...item, product: latest || item.product, isUnavailable: !isProductAvailable(latest) }
      }),
    [cart, products]
  )
  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0)
  const voucherCtx = useMemo(() => ({ user: currentUser, orders }), [currentUser, orders])
  const totals = useMemo(
    () => calcCartTotals(cartItems, vouchers, voucherCode, voucherCtx),
    [cartItems, vouchers, voucherCode, voucherCtx]
  )

  const myOrders = useMemo(
    () => (currentUser ? orders.filter((o) => o.customerId === currentUser.id) : []),
    [orders, currentUser]
  )
  const loyalty = useMemo(
    () => computeLoyalty(currentUser?.id, { orders, redemptions, reviews }),
    [currentUser, orders, redemptions, reviews]
  )
  const notifications = useMemo(() => getNotifications(currentUser, announcements), [currentUser, announcements])

  const openAccount = (tab = 'points') => {
    setAccountTab(tab)
    navigate('account')
  }

  const openFeedback = (preset = {}) => {
    requireLogin('Vui lòng đăng nhập để gửi phản hồi và theo dõi kết quả xử lý.', () => setFeedbackPreset(preset))
  }

  // Bấm mã ở thông báo / quà: áp dụng thẳng vào giỏ nếu được, nếu không thì chép mã
  const applyPromoCode = (code) => {
    if (cart.length > 0) {
      const res = applyVoucher(code)
      showToast(res.message, res.ok ? 'success' : 'error')
      if (res.ok) setIsCartOpen(true)
      return
    }
    navigator.clipboard?.writeText(code).catch(() => {})
    showToast(`Đã chép mã ${code} — thêm món vào giỏ rồi dán mã để dùng nhé!`)
  }

  const handleRedeem = async (reward) => {
  if (!currentUser || !loyalty || loyalty.balance < reward.cost) {
    showToast('Bạn chưa đủ điểm để đổi phần quà này', 'error')
    return
  }
  try {
    const res = await communityApi.redeemReward(reward.id)
    setRedemptions((prev) => [res.redemption, ...prev])
    setVouchers((prev) => [...prev, res.voucher])
    showToast(`Đổi quà thành công! Mã của bạn: ${res.voucher.code}`)
  } catch (err) {
    showToast(err.message || 'Không thể đổi quà', 'error')
  }
}

  const navigate = (view) => {
    setActiveView(view)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToMenuWithCollection = (collectionId) => {
    setSelectedCollection(collectionId)
    navigate('menu')
  }

  // Nhận 1 món hoặc mảng món (khi khách chọn "Mỗi ly một kiểu" sẽ ra nhiều dòng)
  const addToCart = (itemOrItems) => {
    const items = Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems]
    if (items.length === 0) return
    const product = items[0].product
    if (!isProductAvailable(products.find((p) => p.id === product.id))) {
      showToast(`"${product.name}" đang tạm hết hàng`, 'error')
      return
    }
    setCart((prev) => items.reduce(mergeIntoCart, prev))
    const totalQty = items.reduce((s, i) => s + i.quantity, 0)
    showToast(
      items.length > 1
        ? `Đã thêm ${totalQty} ly ${product.name} (${items.length} kiểu khác nhau) vào giỏ`
        : `Đã thêm ${totalQty} ly ${product.name} vào giỏ`
    )
  }

  // Sửa món trong giỏ (đổi size, đường, đá, topping, ghi chú, số lượng).
  // Nếu cấu hình mới trùng với một dòng khác trong giỏ thì gộp lại thành một dòng.
  const updateCartItem = (index, updated) => {
    setCart((prev) => {
      const dupIdx = prev.findIndex((x, i) => i !== index && sameConfig(x, updated))
      if (dupIdx === -1) return prev.map((x, i) => (i === index ? updated : x))
      return prev
        .map((x, i) => {
          if (i !== dupIdx) return x
          const qty = Math.min(MAX_QTY_PER_ITEM, x.quantity + updated.quantity)
          return { ...x, quantity: qty, totalPrice: x.unitPrice * qty }
        })
        .filter((_, i) => i !== index)
    })
    showToast(`Đã cập nhật ${updated.product.name}`)
  }

  const addToCartDirect = (product) =>
    addToCart({
      product,
      size: 'M',
      sweetness: '70%',
      ice: '70%',
      toppings: [],
      unitPrice: product.price,
      totalPrice: product.price,
      quantity: 1,
      note: '',
    })

  const updateQuantity = (index, qty) => {
    if (qty > MAX_QTY_PER_ITEM) {
      showToast(`Tối đa ${MAX_QTY_PER_ITEM} ly mỗi món, đặt số lượng lớn vui lòng gọi hotline`, 'error')
      return
    }
    setCart((prev) =>
      qty <= 0
        ? prev.filter((_, i) => i !== index)
        : prev.map((x, i) => (i === index ? { ...x, quantity: qty, totalPrice: x.unitPrice * qty } : x))
    )
  }

  const removeItem = (index) => setCart((prev) => prev.filter((_, i) => i !== index))

  const removeItems = (indexes) => setCart((prev) => prev.filter((_, i) => !indexes.includes(i)))

  const clearCart = () => {
    setCart([])
    setVoucherCode('')
  }

  // Trả về { ok, message } để CartDrawer hiển thị
  const applyVoucher = (code) => {
    const c = code.trim().toUpperCase()
    if (!c) return { ok: false, message: 'Vui lòng nhập mã voucher.' }
    const check = evaluateVoucher(findVoucher(vouchers, c), totals.subtotal, voucherCtx)
    if (!check.ok) return { ok: false, message: check.reason }
    setVoucherCode(c)
    return { ok: true, message: `Áp dụng thành công mã ${c}!` }
  }

  const requireLogin = (reason, then) => {
    if (currentUser) {
      then(currentUser)
      return
    }
    setAuth({ tab: 'login', reason, then })
  }

  const openCheckout = (data) => {
    requireLogin('Vui lòng đăng nhập hoặc đăng ký để đặt hàng và theo dõi đơn.', () => setCheckoutData(data))
  }

  const handleSubmitOrder = async (order) => {
  const result = await placeOrder(order)
  if (result.ok) {
    clearCart()
    if (currentUser && order.customer.address !== currentUser.address) {
      try {
        const updated = await updateProfile(currentUser.id, { address: order.customer.address })
        setCurrentUser(updated)
      } catch {
        /* bỏ qua */
      }
    }
  }
  return result
}

  const isPolicy = activeView.startsWith('policy-')

  return (
    <div className="min-h-screen bg-[#FAF5ED] text-[#241810] relative">
      <FloatingParticles />

      <Header
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenSearch={() => setTimeout(() => document.getElementById('mv-menu-search')?.focus(), 150)}
        cartCount={cartCount}
        setIsCartOpen={setIsCartOpen}
        currentUser={currentUser}
        onOpenAuth={(tab) => setAuth({ tab })}
        onOpenMyOrders={() => navigate('my-orders')}
        onOpenAccount={openAccount}
        onOpenFeedback={() => openFeedback()}
        notifications={notifications}
        onCopyCode={applyPromoCode}
        loyaltyBalance={loyalty?.balance ?? null}
        onLogout={() => {
          onLogout()
          if (activeView === 'my-orders' || activeView === 'account') navigate('home')
          showToast('Đã đăng xuất')
        }}
      />

      <main className="relative z-10">
        {activeView === 'home' && (
          <>
            <HeroSection onExploreMenu={() => navigate('menu')} onSelectCollection={goToMenuWithCollection} />
            <SeasonalBanners onSelectCollection={goToMenuWithCollection} selectedCollection={selectedCollection} />
            <MenuSection
              products={products}
              selectedCollection={selectedCollection}
              setSelectedCollection={setSelectedCollection}
              onOpenProductDetail={setDetailProduct}
              onAddToCartDirect={addToCartDirect}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
            />
            <CraftSection />
          </>
        )}

        {activeView === 'menu' && (
          <MenuSection
            products={products}
            selectedCollection={selectedCollection}
            setSelectedCollection={setSelectedCollection}
            onOpenProductDetail={setDetailProduct}
            onAddToCartDirect={addToCartDirect}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
        )}

        {activeView === 'about' && <AboutView onExploreMenu={() => navigate('menu')} />}
        {activeView === 'stores' && (
          <StoresView
            stores={stores}
            reviews={reviews}
            onExploreMenu={() => navigate('menu')}
            onSendFeedback={(storeId) => openFeedback({ storeId })}
          />
        )}
        {activeView === 'account' && (
          <AccountView
            key={`${currentUser?.id || 'guest'}-${accountTab}`}
            initialTab={accountTab}
            currentUser={currentUser}
            loyalty={loyalty}
            myOrders={myOrders}
            myRedemptions={currentUser ? redemptions.filter((r) => r.userId === currentUser.id) : []}
            myFeedbacks={currentUser ? feedbacks.filter((f) => f.userId === currentUser.id) : []}
            vouchers={vouchers}
            stores={stores}
            onRedeem={handleRedeem}
            onUpdateProfile={async (patch) => {
  try {
    const updated = await updateProfile(currentUser.id, patch)
    setCurrentUser(updated)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}}
            onOpenFeedback={() => openFeedback()}
            onOpenAuth={() => setAuth({ tab: 'login' })}
            onCopyCode={applyPromoCode}
          />
        )}
        {isPolicy && (
          <PolicyView
            initialPolicyId={activeView.replace('policy-', '')}
            onExploreMenu={() => navigate('menu')}
            onNavigateHome={() => navigate('home')}
          />
        )}
        {activeView === 'my-orders' && (
          <MyOrdersView
            currentUser={currentUser}
            orders={orders}
            reviews={reviews}
            onReview={setReviewOrder}
            onComplain={(o) => openFeedback({ orderId: o.id, storeId: o.storeId, type: 'complaint' })}
            onOpenAuth={() => setAuth({ tab: 'login' })}
            onExploreMenu={() => navigate('menu')}
            onCancelOrder={async (orderId, reason) => {
  const res = await cancelOrder(orderId, reason)
  if (!res.ok) showToast(res.error, 'error')
  else showToast(res.refund ? 'Đã hủy đơn — Mùa Việt sẽ hoàn tiền trong 1-3 ngày làm việc' : 'Đã hủy đơn hàng')
  return res
}}
          />
        )}
      </main>

      <Footer onNavigate={navigate} onSelectCollection={setSelectedCollection} />

      {detailProduct && (
        <ProductDetailModal
          key={detailProduct.id}
          product={products.find((p) => p.id === detailProduct.id) || detailProduct}
          onClose={() => setDetailProduct(null)}
          onAddToCart={addToCart}
          toppings={toppings}
          reviews={reviews}
        />
      )}

      {reviewOrder && currentUser && (
        <ReviewModal
          order={reviewOrder}
          currentUser={currentUser}
          existingReviews={reviews}
          onClose={() => setReviewOrder(null)}
          onSubmit={async (newReviews) => {
  try {
    const saved = []
    for (const r of newReviews) {
      const created = await communityApi.createReview({
        orderId: r.orderId,
        productId: r.productId,
        rating: r.rating,
        comment: r.comment,
      })
      saved.push(created)
    }
    setReviews((prev) => [
      ...saved.filter((n) => !prev.some((r) => r.orderId === n.orderId && r.productId === n.productId)),
      ...prev,
    ])
    setReviewOrder(null)
    showToast(`Cảm ơn bạn đã đánh giá! +${saved.length * POINTS_PER_REVIEW} điểm thưởng`)
  } catch (err) {
    showToast(err.message || 'Gửi đánh giá thất bại', 'error')
  }
}}
        />
      )}

      {feedbackPreset && currentUser && (
        <FeedbackModal
          currentUser={currentUser}
          stores={stores.filter((s) => s.isActive)}
          myOrders={myOrders}
          preset={feedbackPreset}
          onClose={() => setFeedbackPreset(null)}
          onSubmit={async (fb) => {
  try {
    const created = await communityApi.createFeedback({
      type: fb.type,
      topic: fb.topic,
      content: fb.content,
      orderId: fb.orderId || undefined,
      storeId: fb.storeId || undefined,
    })
    setFeedbacks((prev) => [created, ...prev])
    setFeedbackPreset(null)
    showToast('Đã gửi phản hồi — cửa hàng sẽ liên hệ bạn trong 24 giờ')
  } catch (err) {
    showToast(err.message || 'Gửi phản hồi thất bại', 'error')
  }
}}
        />
      )}

      {editingCartIndex !== null && cartItems[editingCartIndex] && (
        <ProductDetailModal
          key={`edit-${editingCartIndex}`}
          product={cartItems[editingCartIndex].product}
          initialItem={cartItems[editingCartIndex]}
          toppings={toppings}
          onClose={() => {
            setEditingCartIndex(null)
            setIsCartOpen(true)
          }}
          onAddToCart={(items) => {
            const [first, ...rest] = Array.isArray(items) ? items : [items]
            if (!first) return
            updateCartItem(editingCartIndex, first)
            // Nếu khi sửa khách tách thành nhiều kiểu ly, các kiểu còn lại được thêm thành dòng mới
            if (rest.length > 0) setCart((prev) => rest.reduce(mergeIntoCart, prev))
          }}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        totals={totals}
        vouchers={vouchers}
        voucherCtx={voucherCtx}
        appliedVoucherCode={voucherCode}
        onApplyVoucher={applyVoucher}
        onRemoveVoucher={() => setVoucherCode('')}
        onUpdateQuantity={updateQuantity}
        onEditItem={(index) => {
          setIsCartOpen(false)
          setEditingCartIndex(index)
        }}
        onRemoveItem={removeItem}
        onRemoveItems={removeItems}
        onClearCart={clearCart}
        onOpenCheckout={openCheckout}
      />

      {checkoutData && currentUser && (
        <CheckoutModal
          checkoutData={checkoutData}
          currentUser={currentUser}
          stores={stores}
          onClose={() => setCheckoutData(null)}
          onSubmitOrder={handleSubmitOrder}
          onViewMyOrders={() => {
            setCheckoutData(null)
            navigate('my-orders')
          }}
        />
      )}

      {auth && (
        <AuthModal
          initialTab={auth.tab}
          reason={auth.reason}
          onClose={() => setAuth(null)}
          onAuthed={(user) => {
            setCurrentUser(user)
            const then = auth.then
            setAuth(null)
            showToast(`Xin chào, ${user.fullName}!`)
            if (then) then(user)
          }}
        />
      )}

      {/* Thông báo nhanh */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl shadow-lg text-sm font-bold text-white max-w-[90vw] ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-[#516537]'
            }`}
            role="status"
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
