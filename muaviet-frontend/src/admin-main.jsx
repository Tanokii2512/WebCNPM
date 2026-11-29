import { StrictMode, useState, useEffect, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './App.css'
import AdminApp from './AdminApp'
import AdminLogin from './components/AdminLogin'
import { PRODUCTS } from './data/products'
import { INITIAL_STORES } from './data/stores'
import { getCurrentUser, syncCurrentUser, logout, ROLES, SESSION_STORAGE_KEY } from './auth/auth'
import { apiRequest, catalogApi, orderApi, communityApi, adminApi } from './services/api'

const STOREFRONT_URL = 'http://localhost:5173'

function BackendAdminRoot() {
  const [currentUser, setCurrentUser] = useState(getCurrentUser)
  const [products, setProducts] = useState(PRODUCTS)
  const [orders, setOrders] = useState([])
  const [vouchers, setVouchers] = useState([])
  const [stores, setStores] = useState(INITIAL_STORES)
  const [staff, setStaff] = useState([])
  const [reviews, setReviews] = useState([])
  const [feedbacks, setFeedbacks] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [announcements, setAnnouncements] = useState([])

  const loadAdminData = useCallback(async () => {
    try {
      const [prods, storeList, ordRes, vList, revList, fbList, annAll, staffList] = await Promise.all([
        catalogApi.getProducts(),
        catalogApi.getStores(),
        orderApi.getAllOrders(),
        orderApi.getVouchers(),
        communityApi.getAllReviews(),
        communityApi.getAllFeedbacks(),
        communityApi.getAnnouncements(true),
        adminApi.getStaff(),
      ])
      if (Array.isArray(prods) && prods.length > 0) setProducts(prods)
      if (Array.isArray(storeList) && storeList.length > 0) setStores(storeList)
      setOrders(ordRes?.data || [])
      setVouchers(vList || [])
      setReviews(revList || [])
      setFeedbacks(fbList || [])
      setAnnouncements(annAll || [])
      setStaff(staffList || [])
    } catch (err) {
      console.error('Lỗi tải dữ liệu quản trị:', err)
    }
  }, [])

  useEffect(() => {
    syncCurrentUser().then((verified) => {
      if (verified && verified.role === ROLES.ADMIN) {
        setCurrentUser(verified)
      } else {
        setCurrentUser(null)
      }
    })
  }, [])

  useEffect(() => {
    if (currentUser?.role === ROLES.ADMIN) {
      loadAdminData()
    }
  }, [currentUser, loadAdminData])

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_STORAGE_KEY || e.key === null) setCurrentUser(getCurrentUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const goToStore = () => {
    window.location.href = STOREFRONT_URL
  }

  const handleLogout = () => {
    logout()
    setCurrentUser(null)
  }

  if (currentUser?.role !== ROLES.ADMIN) {
    return <AdminLogin currentUser={currentUser} onAuthed={setCurrentUser} onExit={goToStore} />
  }

  const shared = {
    stores,
    setStores,
    staff,
    setStaff,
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
    <AdminApp
      orders={orders}
      setOrders={setOrders}
      products={products}
      setProducts={setProducts}
      vouchers={vouchers}
      setVouchers={setVouchers}
      shared={shared}
      onExit={goToStore}
      onLogout={handleLogout}
    />
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BackendAdminRoot />
  </StrictMode>
)