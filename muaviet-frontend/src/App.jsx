import { useState, useEffect, useCallback, useMemo } from 'react'
import CustomerApp from './CustomerApp'
import { PRODUCTS, TOPPINGS_LIST } from './data/products'
import { INITIAL_STORES } from './data/stores'
import { getAutoVouchers } from './data/promotions'
import { getCurrentUser, syncCurrentUser, logout, SESSION_STORAGE_KEY } from './auth/auth'
import { apiRequest, catalogApi, orderApi, communityApi } from './services/api'

export default function App() {
  const [currentUser, setCurrentUser] = useState(getCurrentUser)
  const [products, setProducts] = useState(PRODUCTS)
  const [toppings, setToppings] = useState(TOPPINGS_LIST)
  const [orders, setOrders] = useState([])
  const [vouchers, setVouchers] = useState([])
  const [stores, setStores] = useState(INITIAL_STORES)
  const [reviews, setReviews] = useState([])
  const [feedbacks, setFeedbacks] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [announcements, setAnnouncements] = useState([])

  const today = new Date().toDateString()
  const allVouchers = useMemo(() => [...vouchers, ...getAutoVouchers(new Date(today))], [vouchers, today])

  const loadPublicData = useCallback(async () => {
    try {
      const [prods, storeList, annList, toppingList] = await Promise.all([
        catalogApi.getProducts(),
        catalogApi.getStores(),
        communityApi.getAnnouncements(false),
        catalogApi.getToppings().catch(() => null),
      ])
      // Giá topping lấy từ backend để giỏ hàng luôn khớp với số tiền backend tính khi đặt đơn
      if (Array.isArray(toppingList) && toppingList.length > 0) {
        setToppings(
          toppingList.map((t) => ({
            id: t.id,
            name: t.name,
            price: Number(t.price) || 0,
            desc: t.description || t.desc || '',
          }))
        )
      }
      if (Array.isArray(prods) && prods.length > 0) {
        setProducts(prods)
        const reviewGroups = await Promise.all(
          prods.map((p) => apiRequest(`/api/products/${p.id}/reviews`).catch(() => ({ reviews: [] })))
        )
        setReviews(reviewGroups.flatMap((g) => g.reviews || []))
      }
      if (Array.isArray(storeList) && storeList.length > 0) setStores(storeList)
      if (Array.isArray(annList)) setAnnouncements(annList)
    } catch (err) {
      console.error('Không thể tải dữ liệu từ Backend:', err)
    }
  }, [])

  const loadUserData = useCallback(async (user) => {
    if (!user) {
      setOrders([])
      setVouchers([])
      setRedemptions([])
      setFeedbacks([])
      return
    }
    try {
      const [myOrds, vList, loyaltyData, myFbs] = await Promise.all([
        orderApi.getMyOrders(),
        orderApi.getVouchers(),
        communityApi.getLoyaltyMe(),
        communityApi.getMyFeedbacks(),
      ])
      setOrders(myOrds || [])
      setVouchers(vList || [])
      setRedemptions(loyaltyData?.redemptions || [])
      setFeedbacks(myFbs || [])
    } catch (err) {
      console.error('Lỗi đồng bộ dữ liệu người dùng:', err)
    }
  }, [])

  useEffect(() => {
    loadPublicData()
    syncCurrentUser().then((verifiedUser) => {
      setCurrentUser(verifiedUser)
    })
  }, [loadPublicData])

  useEffect(() => {
    loadUserData(currentUser)
  }, [currentUser, loadUserData])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_STORAGE_KEY || e.key === null) setCurrentUser(getCurrentUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const handleLogout = useCallback(() => {
    logout()
    setCurrentUser(null)
  }, [])

  const placeOrder = useCallback(async (order) => {
    try {
      const created = await orderApi.createOrder({
        storeId: order.storeId,
        customer: order.customer,
        items: order.items.map((it) => ({
          productId: it.productId || it.id,
          size: it.size,
          sweetness: it.sweetness,
          ice: it.ice,
          toppingIds: it.toppingIds || [],
          quantity: it.quantity,
          note: it.note || '',
        })),
        voucherCode: order.voucherCode || undefined,
        paymentMethod: order.paymentMethod,
      })
      setOrders((prev) => [created, ...prev])
      if (created.voucherCode) {
        setVouchers((prev) =>
          prev.map((v) =>
            v.code === created.voucherCode ? { ...v, usageCount: (v.usageCount || 0) + 1 } : v
          )
        )
      }
      return { ok: true, order: created }
    } catch (err) {
      const msg = err.message || 'Không thể đặt đơn hàng.'
      if (msg.includes('Chi nhánh')) return { ok: false, storeError: msg }
      if (msg.includes('Mã') || msg.includes('voucher')) return { ok: false, voucherError: msg }
      return { ok: false, storeError: msg }
    }
  }, [])

  const cancelOrderByCustomer = useCallback(async (orderId, reason) => {
    try {
      const updated = await orderApi.cancelOrder(orderId, reason)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
      return { ok: true, refund: Boolean(updated.refund) }
    } catch (err) {
      return { ok: false, error: err.message || 'Không thể hủy đơn hàng.' }
    }
  }, [])

  const shared = {
    stores,
    setStores,
    reviews,
    setReviews,
    feedbacks,
    setFeedbacks,
    redemptions,
    setRedemptions,
    announcements,
    setAnnouncements,
  }

  return (
    <CustomerApp
      products={products}
      toppings={toppings}
      orders={orders}
      placeOrder={placeOrder}
      cancelOrder={cancelOrderByCustomer}
      vouchers={allVouchers}
      setVouchers={setVouchers}
      shared={shared}
      currentUser={currentUser}
      setCurrentUser={setCurrentUser}
      onLogout={handleLogout}
    />
  )
}