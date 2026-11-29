import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BRAND_COLLECTIONS } from '../data/products'
import BranchesTab from './admin/BranchesTab'
import StaffTab from './admin/StaffTab'
import ReportsTab from './admin/ReportsTab'
import FeedbackTab from './admin/FeedbackTab'
import MembersTab from './admin/MembersTab'
import { INVENTORY_ITEMS } from '../data/adminMockData'
import {
  countActiveOrdersForProduct,
  isProductAvailable,
  HOLDABLE_STATUSES,
  REFUND_STATUS,
} from '../data/store'
import { describeVoucher } from '../data/vouchers'
import { catalogApi, orderApi } from '../services/api'

const EMPTY_VOUCHER_FORM = { code: '', type: 'percent', discount: 10, minOrder: 0, desc: '' }

export default function AdminPortal({
  orders,
  setOrders,
  products,
  setProducts,
  vouchers,
  setVouchers,
  shared,
  onExitAdmin,
  onLogout,
}) {
  const { stores, setStores, staff, setStaff, reviews, setReviews, feedbacks, setFeedbacks } = shared
  const openFeedbackCount = feedbacks.filter((f) => f.status !== 'resolved').length
  const [activeTab, setActiveTab] = useState('orders')
  const [selectedStoreId, setSelectedStoreId] = useState('all')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSearch, setOrderSearch] = useState('')
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState(null)
  const [printBillOrder, setPrintBillOrder] = useState(null)

  const [editingProduct, setEditingProduct] = useState(null)
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [productForm, setProductForm] = useState({
    name: '',
    category: 'mua-tra-ngon',
    price: 55000,
    origin: 'Bảo Lộc, Lâm Đồng',
    calories: '220 kcal',
    description: '',
    notes: '',
    badge: 'Món Mới',
    badgeType: 'orange',
    image: '/brand/hong-tra-sua-duo.jpg',
    isSignature: false,
    ingredients: ['Trà mộc', 'Sữa tươi'],
  })

  const [inventory, setInventory] = useState(INVENTORY_ITEMS)
  const [voucherForm, setVoucherForm] = useState(EMPTY_VOUCHER_FORM)
  const [voucherFormError, setVoucherFormError] = useState('')

  const orderStatusConfig = {
    on_hold: { label: 'Đang treo', color: 'bg-slate-100 text-slate-800 border-slate-300', dot: 'bg-slate-500' },
    pending: { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-800 border-amber-300', dot: 'bg-amber-500 animate-pulse' },
    confirmed: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800 border-blue-300', dot: 'bg-blue-500' },
    brewing: { label: 'Đang pha chế', color: 'bg-orange-100 text-orange-800 border-orange-300', dot: 'bg-orange-500' },
    shipping: { label: 'Đang giao hàng', color: 'bg-purple-100 text-purple-800 border-purple-300', dot: 'bg-purple-500' },
    completed: { label: 'Hoàn thành', color: 'bg-green-100 text-green-800 border-green-300', dot: 'bg-green-500' },
    cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-800 border-red-300', dot: 'bg-red-500' },
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (selectedStoreId !== 'all' && o.storeId !== selectedStoreId) return false
      if (orderStatusFilter === 'refund') {
        if (o.refund?.status !== 'pending') return false
      } else if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase().trim()
        const matchId = o.id.toLowerCase().includes(q)
        const matchName = o.customer.fullName.toLowerCase().includes(q)
        const matchPhone = o.customer.phone.includes(q)
        if (!matchId && !matchName && !matchPhone) return false
      }
      return true
    })
  }, [orders, selectedStoreId, orderStatusFilter, orderSearch])

  const pendingCount = useMemo(() => orders.filter((o) => o.status === 'pending').length, [orders])
  const pendingRefundCount = useMemo(() => orders.filter((o) => o.refund?.status === 'pending').length, [orders])

  const storeStats = useMemo(() => {
    const relevantOrders = selectedStoreId === 'all'
      ? orders
      : orders.filter((o) => o.storeId === selectedStoreId)

    const completed = relevantOrders.filter((o) => o.status === 'completed' || o.status === 'shipping')
    const totalRevenue = completed.reduce(
      (sum, o) => sum + o.total - (o.refund?.status === 'completed' ? o.refund.amount : 0),
      0
    )
    const totalCups = relevantOrders.reduce((sum, o) => {
      const cups = o.items.reduce((cSum, i) => cSum + i.quantity, 0)
      return sum + cups
    }, 0)
    const avgOrderValue = completed.length > 0 ? Math.round(totalRevenue / completed.length) : 0

    return {
      revenue: totalRevenue,
      totalOrders: relevantOrders.length,
      completedOrders: completed.length,
      totalCups,
      avgOrderValue,
    }
  }, [orders, selectedStoreId])

  const patchOrder = (orderId, patch) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)))
    if (selectedOrderForDetail && selectedOrderForDetail.id === orderId) {
      setSelectedOrderForDetail((prev) => ({ ...prev, ...patch }))
    }
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const updated = await orderApi.updateStatus(orderId, newStatus)
      patchOrder(orderId, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật trạng thái đơn hàng.')
    }
  }

  const handleCancelOrder = async (order) => {
    const refundNote = order.paymentStatus === 'paid'
      ? `\n(Khách đã thanh toán ${order.total.toLocaleString('vi-VN')}đ — hệ thống sẽ tạo yêu cầu hoàn tiền)`
      : ''
    const reason = window.prompt(
      `Lý do hủy đơn (khách sẽ thấy lý do này):${refundNote}`,
      'Món đã hết hàng, cửa hàng xin lỗi quý khách'
    )
    if (reason === null) return
    try {
      const updated = await orderApi.cancelOrder(order.id, reason.trim() || 'Cửa hàng hủy đơn')
      patchOrder(order.id, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể hủy đơn hàng.')
    }
  }

  const handleHoldOrder = async (order) => {
    const reason = window.prompt('Lý do treo đơn (khách sẽ thấy lý do này):', 'Đang liên hệ xác nhận lại địa chỉ giao hàng')
    if (reason === null) return
    try {
      const updated = await orderApi.holdOrder(order.id, reason.trim() || 'Cửa hàng tạm treo đơn')
      patchOrder(order.id, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể treo đơn hàng.')
    }
  }

  const handleResumeOrder = async (order) => {
    try {
      const updated = await orderApi.resumeOrder(order.id)
      patchOrder(order.id, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể tiếp tục xử lý đơn.')
    }
  }

  const handleRequestRefund = async (order) => {
    const raw = window.prompt(
      `Số tiền hoàn cho khách (tối đa ${order.total.toLocaleString('vi-VN')}đ):`,
      String(order.total)
    )
    if (raw === null) return
    const amount = Number(raw.replace(/[^\d]/g, ''))
    if (!amount || amount <= 0 || amount > order.total) {
      window.alert('Số tiền hoàn không hợp lệ.')
      return
    }
    const reason = window.prompt('Lý do hoàn tiền:', 'Khách phản ánh món bị đổ khi giao')
    if (reason === null) return
    try {
      const updated = await orderApi.refundOrder(order.id, amount, reason.trim() || 'Hoàn tiền cho khách')
      patchOrder(order.id, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể tạo yêu cầu hoàn tiền.')
    }
  }

  const handleConfirmRefund = async (order) => {
    if (!window.confirm(`Xác nhận đã chuyển hoàn ${order.refund.amount.toLocaleString('vi-VN')}đ cho khách ${order.customer.fullName}?`)) return
    try {
      const updated = await orderApi.completeRefund(order.id)
      patchOrder(order.id, updated)
    } catch (err) {
      window.alert(err.message || 'Không thể xác nhận hoàn tiền.')
    }
  }

  const handleCreateVoucher = async (e) => {
    e.preventDefault()
    setVoucherFormError('')
    const code = voucherForm.code.trim().toUpperCase()
    const discount = Number(voucherForm.discount)
    const minOrder = Number(voucherForm.minOrder) || 0
    if (!/^[A-Z0-9]{3,20}$/.test(code)) {
      setVoucherFormError('Mã gồm 3-20 ký tự chữ in hoa hoặc số, không dấu, không khoảng trắng.')
      return
    }
    if (vouchers.some((v) => v.code === code)) {
      setVoucherFormError(`Mã ${code} đã tồn tại.`)
      return
    }
    if (voucherForm.type === 'fixed' ? discount < 1000 : discount < 0 || discount > 100) {
      setVoucherFormError(voucherForm.type === 'fixed' ? 'Số tiền giảm tối thiểu 1.000đ.' : 'Phần trăm giảm phải từ 0 đến 100.')
      return
    }
    const payload = {
      code,
      type: voucherForm.type,
      discount,
      minOrder,
      active: true,
      desc:
        voucherForm.desc.trim() ||
        `${describeVoucher({ code, type: voucherForm.type, discount })}${minOrder ? ` cho đơn từ ${minOrder.toLocaleString('vi-VN')}đ` : ''}`,
    }
    try {
      const created = await orderApi.createVoucher(payload)
      setVouchers((prev) => [...prev, created])
      setVoucherForm(EMPTY_VOUCHER_FORM)
    } catch (err) {
      setVoucherFormError(err.message || 'Không thể tạo voucher.')
    }
  }

  const handleToggleVoucher = async (vc) => {
    try {
      const updated = await orderApi.updateVoucher(vc.code, { active: !vc.active })
      setVouchers((prev) => prev.map((v) => (v.code === vc.code ? updated : v)))
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật trạng thái voucher.')
    }
  }

  const handleDeleteVoucher = async (code) => {
    if (!window.confirm(`Xóa vĩnh viễn mã ${code}? Khách đang giữ mã này trong giỏ sẽ không dùng được nữa.`)) return
    try {
      await orderApi.deleteVoucher(code)
      setVouchers((prev) => prev.filter((v) => v.code !== code))
    } catch (err) {
      window.alert(err.message || 'Không thể xóa voucher.')
    }
  }

  const activeOrderCountByProduct = useMemo(() => {
    const map = {}
    for (const p of products) map[p.id] = countActiveOrdersForProduct(orders, p.id)
    return map
  }, [orders, products])

  const soldOutCount = products.filter((p) => !isProductAvailable(p)).length

  const handleToggleAvailability = async (prod) => {
    const nextAvailable = !isProductAvailable(prod)
    if (!nextAvailable && activeOrderCountByProduct[prod.id] > 0) {
      const ok = window.confirm(
        `Đang có ${activeOrderCountByProduct[prod.id]} đơn chưa hoàn thành chứa "${prod.name}".\n` +
          'Đánh dấu hết hàng sẽ chặn đơn MỚI; các đơn cũ vẫn cần bạn xử lý (phục vụ hoặc hủy). Tiếp tục?'
      )
      if (!ok) return
    }
    try {
      const updated = await catalogApi.setAvailability(prod.id, nextAvailable)
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? { ...p, ...updated, isAvailable: nextAvailable } : p)))
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật trạng thái món.')
    }
  }

  const getNextStatus = (current) => {
    switch (current) {
      case 'pending': return 'confirmed'
      case 'confirmed': return 'brewing'
      case 'brewing': return 'shipping'
      case 'shipping': return 'completed'
      default: return null
    }
  }

  const getNextStatusLabel = (current) => {
    switch (current) {
      case 'pending': return 'Xác nhận đơn'
      case 'confirmed': return 'Chuyển pha chế'
      case 'brewing': return 'Bàn giao shipper'
      case 'shipping': return 'Hoàn thành đơn'
      default: return null
    }
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    const payload = {
      ...productForm,
      price: Number(productForm.price),
      categoryName:
        BRAND_COLLECTIONS.find((c) => c.id === productForm.category)?.name || 'Mùa Trà Ngon',
    }
    try {
      if (editingProduct) {
        const updated = await catalogApi.updateProduct(editingProduct.id, payload)
        setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? updated : p)))
        setEditingProduct(null)
      } else {
        const created = await catalogApi.createProduct(payload)
        setProducts((prev) => [created, ...prev])
        setIsAddProductOpen(false)
      }
    } catch (err) {
      window.alert(err.message || 'Không thể lưu sản phẩm.')
    }
  }

  const handleDeleteProduct = async (productId) => {
    const activeCount = countActiveOrdersForProduct(orders, productId)
    if (activeCount > 0) {
      window.alert(
        `Không thể xóa: món này đang nằm trong ${activeCount} đơn khách đặt chưa hoàn thành.\n` +
          'Hãy hoàn tất hoặc hủy các đơn đó trước. Nếu muốn ngừng bán ngay, dùng nút "Đánh dấu hết hàng".'
      )
      return
    }
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi thực đơn?')) return
    try {
      await catalogApi.deleteProduct(productId)
      setProducts((prev) => prev.filter((p) => p.id !== productId))
    } catch (err) {
      window.alert(err.message || 'Không thể xóa sản phẩm.')
    }
  }

  const openEditProduct = (prod) => {
    setEditingProduct(prod)
    setProductForm({
      name: prod.name,
      category: prod.category,
      price: prod.price,
      origin: prod.origin,
      calories: prod.calories,
      description: prod.description,
      notes: prod.notes || '',
      badge: prod.badge || '',
      badgeType: prod.badgeType || 'orange',
      image: prod.image,
      isSignature: prod.isSignature || false,
      ingredients: prod.ingredients || [],
    })
  }

  const navGroups = [
    {
      title: 'Vận Hành Quầy',
      items: [
        { id: 'overview', icon: '📊', label: 'Tổng Quan' },
        { id: 'orders', icon: '📦', label: 'Đơn Hàng', badge: pendingCount > 0 ? pendingCount : null },
        { id: 'products', icon: '🧋', label: 'Sản Phẩm', badge: products.length },
        { id: 'inventory', icon: '🌿', label: 'Kho Nông Sản' },
      ],
    },
    {
      title: 'Kinh Doanh & Chuỗi',
      items: [
        { id: 'reports', icon: '📈', label: 'Báo Cáo' },
        { id: 'vouchers', icon: '🎟️', label: 'Mã Khuyến Mãi' },
        { id: 'branches', icon: '🏪', label: 'Chi Nhánh', badge: stores.length },
      ],
    },
    {
      title: 'Khách Hàng & Nhân Sự',
      items: [
        { id: 'members', icon: '⭐', label: 'Thành Viên' },
        { id: 'feedback', icon: '💬', label: 'Phản Hồi', badge: openFeedbackCount > 0 ? openFeedbackCount : null },
        { id: 'staff', icon: '👥', label: 'Nhân Viên' },
      ],
    },
  ]

  const allNavItems = navGroups.flatMap((g) => g.items)
  const currentTabInfo = allNavItems.find((t) => t.id === activeTab) || allNavItems[0]

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Logo Header */}
      <div className="px-5 py-5 border-b border-[#EADBCC] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF9011] flex items-center justify-center text-white text-xl font-black shadow-xs shrink-0">
            M
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className="font-extrabold text-lg text-[#241810] tracking-tight"
                style={{ fontFamily: "'Baloo 2', cursive" }}
              >
                MÙA VIỆT
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-[#FF9011] text-white">
                Admin
              </span>
            </div>
            <span className="text-[11px] text-[#726257] block -mt-0.5">
              Quản trị chuỗi & đơn hàng
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden w-8 h-8 rounded-lg bg-[#FAF5ED] text-[#241810] flex items-center justify-center text-sm"
        >
          ✕
        </button>
      </div>

      {/* Vertical Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#9A887A]">
              {group.title}
            </p>
            <div className="space-y-1">
              {group.items.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id)
                      setMobileNavOpen(false)
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      isActive
                        ? 'bg-[#FF9011] text-white shadow-xs'
                        : 'text-[#5A4B41] hover:text-[#241810] hover:bg-[#FAF5ED]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-sm">{tab.icon}</span>
                      <span>{tab.label}</span>
                    </span>
                    {tab.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          isActive ? 'bg-white text-[#FF9011]' : 'bg-[#FFF4E5] text-[#FF9011]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Bottom Actions (Single unified location) */}
      <div className="p-3.5 border-t border-[#EADBCC] bg-[#FAF5ED]/70 space-y-2">
        <a
          href="http://localhost:4000/api-docs"
          target="_blank"
          rel="noreferrer"
          className="w-full px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FFF4E5] text-[#241810] border border-[#EADBCC] text-xs font-bold transition-colors flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <span>📘</span>
            <span>API Docs (Swagger)</span>
          </span>
          <span className="text-[10px] text-[#726257]">↗</span>
        </a>

        <button
          onClick={onExitAdmin}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#241810] hover:bg-[#AA6423] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <span>← Xem Cửa Hàng</span>
        </button>

        <button
          onClick={onLogout}
          className="w-full px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors cursor-pointer"
        >
          Đăng xuất tài khoản
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F3EFEA] text-[#241810] flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#EADBCC] sticky top-0 h-screen z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#241810]/50 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.2 }}
              className="relative w-68 max-w-[82vw] bg-white h-full z-10 shadow-2xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Context Header */}
        <header className="bg-white/95 backdrop-blur-xs border-b border-[#EADBCC] sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] text-[#241810] text-sm font-bold"
                aria-label="Mở menu quản trị"
              >
                ☰
              </button>
              <div className="truncate">
                <h1
                  className="text-lg sm:text-xl font-extrabold text-[#241810] flex items-center gap-2 truncate"
                  style={{ fontFamily: "'Baloo 2', cursive" }}
                >
                  <span>{currentTabInfo.icon}</span>
                  <span>{currentTabInfo.label}</span>
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {pendingCount > 0 && (
                <button
                  onClick={() => setActiveTab('orders')}
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-bold cursor-pointer transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <span>{pendingCount} đơn mới chờ duyệt</span>
                </button>
              )}

              <div className="flex items-center gap-2 bg-[#FAF5ED] border border-[#EADBCC] px-3 py-1.5 rounded-xl text-xs">
                <span className="text-[#AA6423] font-bold hidden sm:inline">🏪 Chi nhánh:</span>
                <select
                  value={selectedStoreId}
                  onChange={(e) => setSelectedStoreId(e.target.value)}
                  className="bg-transparent font-bold text-[#241810] focus:outline-none cursor-pointer max-w-[200px] sm:max-w-none truncate"
                >
                  <option value="all">Toàn bộ {stores.length} chi nhánh</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#726257] block">
                    Tổng Doanh Thu
                  </span>
                  <div
                    className="text-2xl sm:text-3xl font-extrabold text-[#FF9011] mt-1"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {storeStats.revenue.toLocaleString('vi-VN')}đ
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#516537] font-semibold mt-2">
                    <span>▲ +18.4%</span>
                    <span className="text-[#726257]">so với ngày hôm qua</span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#726257] block">
                    Tổng Đơn Hàng
                  </span>
                  <div
                    className="text-2xl sm:text-3xl font-extrabold text-[#241810] mt-1"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {storeStats.totalOrders} <span className="text-sm font-normal text-[#726257]">đơn</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#726257] font-medium mt-2">
                    <span>Hoàn thành: <strong>{storeStats.completedOrders}/{storeStats.totalOrders}</strong></span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#726257] block">
                    Số Ly Thức Uống Đã Bán
                  </span>
                  <div
                    className="text-2xl sm:text-3xl font-extrabold text-[#516537] mt-1"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {storeStats.totalCups} <span className="text-sm font-normal text-[#726257]">ly</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#726257] font-medium mt-2">
                    <span>Trung bình <strong>2.4 ly</strong> / đơn hàng</span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#726257] block">
                    Giá Trị Đơn Trung Bình (AOV)
                  </span>
                  <div
                    className="text-2xl sm:text-3xl font-extrabold text-[#AA6423] mt-1"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {storeStats.avgOrderValue.toLocaleString('vi-VN')}đ
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-[#726257] font-medium mt-2">
                    <span>Topping thêm chiếm <strong>24%</strong></span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <h3
                    className="text-base font-bold text-[#241810] mb-4 flex items-center justify-between"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    <span>Doanh Thu Theo 5 Mùa Thức Uống</span>
                    <span className="text-xs text-[#726257] font-normal">Hôm nay</span>
                  </h3>

                  <div className="space-y-4">
                    {[
                      { name: 'Mùa Trà Ngon (Trà sữa làng nghề)', percent: 38, amount: '485.000đ', color: 'bg-[#FF9011]' },
                      { name: 'Mùa Phêee (Phin bơ sáp & gạo rang)', percent: 26, amount: '332.000đ', color: 'bg-[#AA6423]' },
                      { name: 'Mùa Trái Chín (100% trái tươi)', percent: 18, amount: '230.000đ', color: 'bg-[#516537]' },
                      { name: 'Mùa Xanh (Matcha dưa hấu & cốt dừa)', percent: 12, amount: '153.000đ', color: 'bg-emerald-600' },
                      { name: 'Trà Thanh Nhãn (Nhãn xuồng cơm vàng)', percent: 6, amount: '76.000đ', color: 'bg-amber-500' },
                    ].map((cat, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-xs font-bold text-[#241810] mb-1">
                          <span>{cat.name}</span>
                          <span>{cat.amount} ({cat.percent}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-[#FAF5ED] rounded-full overflow-hidden">
                          <div className={`h-full ${cat.color} rounded-full`} style={{ width: `${cat.percent}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#EADBCC] shadow-xs">
                  <h3
                    className="text-base font-bold text-[#241810] mb-4 flex items-center justify-between"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    <span>Món Bán Chạy Nhất Tại Quầy</span>
                    <span className="text-xs text-[#FF9011] font-bold">Top 5</span>
                  </h3>

                  <div className="space-y-3">
                    {[
                      { name: 'Hồng Trà Sữa Trân Châu Làng Nghề', cups: 42, rev: '2.184.000đ', badge: '#1' },
                      { name: 'Phin Bơ Dừa Non Đắk Lắk', cups: 36, rev: '1.980.000đ', badge: '#2' },
                      { name: 'Trà Sữa Lài Khoai Bi', cups: 28, rev: '1.540.000đ', badge: '#3' },
                      { name: 'Trà Nho Tươi Ninh Thuận', cups: 24, rev: '1.320.000đ', badge: '#4' },
                      { name: 'Matcha Dưa Hấu Tươi', cups: 19, rev: '1.102.000đ', badge: '#5' },
                    ].map((top, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF5ED] text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-[#FF9011] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                            {top.badge}
                          </span>
                          <span className="font-bold text-[#241810] truncate">{top.name}</span>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <span className="font-bold text-[#FF9011] block">{top.cups} ly</span>
                          <span className="text-[10px] text-[#726257]">{top.rev}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS MANAGEMENT */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="bg-white p-4 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap w-full md:w-auto text-xs font-bold">
                  {[
                    { id: 'all', label: 'Tất cả' },
                    { id: 'pending', label: 'Chờ duyệt' },
                    { id: 'confirmed', label: 'Đã duyệt' },
                    { id: 'brewing', label: 'Pha chế' },
                    { id: 'shipping', label: 'Đang giao' },
                    { id: 'completed', label: 'Hoàn thành' },
                    { id: 'on_hold', label: '⏸ Đang treo', count: orders.filter((o) => o.status === 'on_hold').length },
                    { id: 'cancelled', label: 'Đã hủy' },
                    { id: 'refund', label: '💸 Chờ hoàn tiền', count: pendingRefundCount },
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setOrderStatusFilter(st.id)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        orderStatusFilter === st.id
                          ? 'bg-[#FF9011] text-white'
                          : 'bg-[#FAF5ED] text-[#726257] hover:text-[#241810]'
                      }`}
                    >
                      {st.label}
                      {st.count > 0 && (
                        <span className="ml-1 px-1.5 rounded-full bg-red-500 text-white text-[10px]">{st.count}</span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-72 shrink-0">
                  <input
                    type="text"
                    placeholder="Tìm mã đơn hoặc SĐT khách..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">🔍</span>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF5ED] border-b border-[#EADBCC] text-[#726257] font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3.5 px-4">Mã Đơn / Giờ Đặt</th>
                        <th className="py-3.5 px-4">Khách Hàng & Liên Hệ</th>
                        <th className="py-3.5 px-4">Chi Nhánh</th>
                        <th className="py-3.5 px-4">Thức Uống Đặt</th>
                        <th className="py-3.5 px-4">Tổng Tiền</th>
                        <th className="py-3.5 px-4">Thanh Toán</th>
                        <th className="py-3.5 px-4">Trạng Thái</th>
                        <th className="py-3.5 px-4 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBCC]/60">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-[#726257]">
                            <div className="text-3xl mb-2">📭</div>
                            <p className="font-bold text-sm text-[#241810]">Không có đơn hàng nào phù hợp</p>
                            <p className="text-xs text-[#726257]">Thử đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm</p>
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => {
                          const stConfig = orderStatusConfig[order.status] || orderStatusConfig.pending
                          const nextSt = getNextStatus(order.status)
                          const nextLabel = getNextStatusLabel(order.status)

                          return (
                            <tr key={order.id} className="hover:bg-[#FAF5ED]/50 transition-colors">
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="font-mono font-extrabold text-sm text-[#FF9011] block">
                                  {order.id}
                                </span>
                                <span className="text-[11px] text-[#726257]">{order.createdAt}</span>
                              </td>

                              <td className="py-3.5 px-4">
                                <p className="font-bold text-[#241810] text-sm">{order.customer.fullName}</p>
                                <p className="text-[11px] text-[#FF9011] font-bold">
                                  📞 {order.customer.phone}
                                </p>
                                <p className="text-[11px] text-[#726257] line-clamp-1 max-w-[200px]" title={order.customer.address}>
                                  📍 {order.customer.address}
                                </p>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="font-semibold text-[#516537] bg-[#EDF3E8] px-2 py-0.5 rounded text-[11px]">
                                  {order.storeName.split('(')[0]}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="space-y-0.5 max-w-[220px]">
                                  {order.items.map((it, iIdx) => (
                                    <p key={iIdx} className="text-xs text-[#241810] line-clamp-1 font-medium">
                                      <strong className="text-[#FF9011]">{it.quantity}x</strong> {it.name} (Size {it.size})
                                    </p>
                                  ))}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className="font-extrabold text-sm text-[#241810]"
                                  style={{ fontFamily: "'Baloo 2', cursive" }}
                                >
                                  {order.total.toLocaleString('vi-VN')}đ
                                </span>
                                {order.discount > 0 && (
                                  <span className="text-[10px] text-[#516537] block">
                                    Giảm -{order.discount.toLocaleString('vi-VN')}đ
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className="text-xs font-bold uppercase text-[#726257] block">
                                  {order.paymentMethod}
                                </span>
                                <span className={`text-[10px] font-bold ${order.paymentStatus === 'paid' ? 'text-green-700' : order.paymentStatus === 'refunded' ? 'text-slate-600' : 'text-amber-700'}`}>
                                  {order.paymentStatus === 'paid' ? '● Đã thanh toán' : order.paymentStatus === 'refunded' ? '↺ Đã hoàn tiền' : '○ Chưa thanh toán'}
                                </span>
                                {order.refund?.status === 'pending' && (
                                  <span className="block text-[10px] font-bold text-red-600">
                                    💸 Chờ hoàn {order.refund.amount.toLocaleString('vi-VN')}đ
                                  </span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${stConfig.color}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${stConfig.dot}`} />
                                  <span>{stConfig.label}</span>
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  {nextSt && (
                                    <button
                                      onClick={() => handleUpdateOrderStatus(order.id, nextSt)}
                                      className="px-2.5 py-1 rounded-lg bg-[#516537] hover:bg-[#374623] text-white font-bold text-xs transition-colors shadow-xs"
                                      title={`Chuyển sang: ${nextLabel}`}
                                    >
                                      ✓ {nextLabel}
                                    </button>
                                  )}

                                  {order.status === 'on_hold' && (
                                    <button
                                      onClick={() => handleResumeOrder(order)}
                                      className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs transition-colors shadow-xs"
                                      title={order.holdReason}
                                    >
                                      ▶ Tiếp tục xử lý
                                    </button>
                                  )}

                                  {order.refund?.status === 'pending' && (
                                    <button
                                      onClick={() => handleConfirmRefund(order)}
                                      className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition-colors shadow-xs"
                                    >
                                      💸 Đã hoàn tiền
                                    </button>
                                  )}

                                  <button
                                    onClick={() => setSelectedOrderForDetail(order)}
                                    className="p-1.5 rounded-lg bg-[#FAF5ED] hover:bg-[#F3E8D8] text-[#241810] border border-[#EADBCC]"
                                    title="Xem chi tiết đơn"
                                  >
                                    👁️
                                  </button>

                                  <button
                                    onClick={() => setPrintBillOrder(order)}
                                    className="p-1.5 rounded-lg bg-[#FAF5ED] hover:bg-[#F3E8D8] text-[#241810] border border-[#EADBCC]"
                                    title="In phiếu Barista"
                                  >
                                    🖨️
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRODUCTS CATALOG MANAGEMENT */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="bg-white p-4 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    Danh Mục {products.length} Sản Phẩm Trên Thực Đơn
                  </h3>
                  <p className="text-xs text-[#726257]">
                    Thêm mới, sửa giá, cập nhật nguyên liệu vùng trồng hoặc điều chỉnh trạng thái mở bán.
                  </p>
                  <p className="text-xs mt-1">
                    {soldOutCount > 0 ? (
                      <span className="font-bold text-red-600">⚠️ {soldOutCount} món đang hiển thị "Tạm hết hàng" với khách</span>
                    ) : (
                      <span className="font-bold text-[#516537]">✓ Tất cả món đều đang mở bán</span>
                    )}
                    <span className="text-[#726257]"> • Món đang có đơn chưa hoàn thành sẽ không xóa được.</span>
                  </p>
                </div>

                <button
                  onClick={() => {
                    setEditingProduct(null)
                    setProductForm({
                      name: '',
                      category: 'mua-tra-ngon',
                      price: 55000,
                      origin: 'Bảo Lộc, Lâm Đồng',
                      calories: '220 kcal',
                      description: '',
                      notes: '',
                      badge: 'Món Mới',
                      badgeType: 'orange',
                      image: '/brand/hong-tra-sua-duo.jpg',
                      isSignature: false,
                      ingredients: ['Trà mộc', 'Sữa tươi'],
                    })
                    setIsAddProductOpen(true)
                  }}
                  className="px-4 py-2.5 mv-btn-primary text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                >
                  <span>+ Thêm Món Mới</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF5ED] border-b border-[#EADBCC] text-[#726257] font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">Ảnh & Tên Món</th>
                        <th className="py-3 px-4">Bộ Sưu Tập</th>
                        <th className="py-3 px-4">Giá Bán</th>
                        <th className="py-3 px-4">Vùng Nông Sản</th>
                        <th className="py-3 px-4">Calo</th>
                        <th className="py-3 px-4">Huy Hiệu</th>
                        <th className="py-3 px-4">Tình Trạng</th>
                        <th className="py-3 px-4 text-right">Hành Động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EADBCC]/60">
                      {products.map((prod) => {
                        const available = isProductAvailable(prod)
                        const activeCount = activeOrderCountByProduct[prod.id] || 0
                        return (
                          <tr
                            key={prod.id}
                            className={`transition-colors ${available ? 'hover:bg-[#FAF5ED]/50' : 'bg-red-50/40 hover:bg-red-50'}`}
                          >
                            <td className="py-3 px-4 flex items-center gap-3">
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="w-12 h-12 rounded-xl object-cover bg-[#FAF5ED] border border-[#EADBCC] shrink-0"
                              />
                              <div>
                                <p className="font-bold text-sm text-[#241810]">{prod.name}</p>
                                <p className="text-[11px] text-[#726257] line-clamp-1 max-w-[240px]">
                                  {prod.description}
                                </p>
                              </div>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="font-semibold text-xs text-[#AA6423]">
                                {prod.categoryName}
                              </span>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className="font-extrabold text-sm text-[#FF9011]"
                                style={{ fontFamily: "'Baloo 2', cursive" }}
                              >
                                {prod.price.toLocaleString('vi-VN')}đ
                              </span>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="text-[#516537] font-bold">
                                📍 {prod.origin}
                              </span>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap text-[#726257]">
                              {prod.calories}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {prod.badge ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFF4E5] text-[#FF9011] border border-[#FF9011]/30">
                                  {prod.badge}
                                </span>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {available ? 'Đang bán' : 'Hết hàng'}
                              </span>
                              {activeCount > 0 && (
                                <span className="block text-[10px] text-amber-700 font-bold mt-1">
                                  {activeCount} đơn đang xử lý
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleToggleAvailability(prod)}
                                  className={`px-2.5 py-1 rounded-lg font-bold text-xs border ${
                                    available
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                      : 'bg-green-50 hover:bg-green-100 text-green-700 border-green-200'
                                  }`}
                                >
                                  {available ? 'Đánh dấu hết hàng' : 'Mở bán lại'}
                                </button>
                                <button
                                  onClick={() => openEditProduct(prod)}
                                  className="px-2.5 py-1 rounded-lg bg-[#FAF5ED] hover:bg-[#F3E8D8] text-[#241810] font-bold text-xs border border-[#EADBCC]"
                                >
                                  Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(prod.id)}
                                  disabled={activeCount > 0}
                                  title={
                                    activeCount > 0
                                      ? `Đang có ${activeCount} đơn chưa hoàn thành chứa món này — không thể xóa`
                                      : 'Xóa khỏi thực đơn'
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs border border-red-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-50"
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INVENTORY ALERTS */}
          {activeTab === 'inventory' && (
            <div className="space-y-5">
              <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
                <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  🌿 Theo Dõi Kho Nguyên Liệu & Vụ Mùa Nông Sản
                </h3>
                <p className="text-xs text-[#726257] mt-0.5">
                  Đảm bảo nông sản luôn tươi mới từ các hộ nông dân đối tác; cảnh báo tự động khi lượng tồn kho dưới mức an toàn.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {inventory.map((inv) => (
                  <div
                    key={inv.id}
                    className={`bg-white p-5 rounded-2xl border shadow-xs flex flex-col justify-between ${
                      inv.status === 'low' ? 'border-amber-400 ring-2 ring-amber-100' : 'border-[#EADBCC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-[#516537] bg-[#EDF3E8] px-2 py-0.5 rounded">
                          📍 {inv.origin}
                        </span>
                        {inv.status === 'low' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-700 animate-pulse">
                            Sắp hết hàng
                          </span>
                        ) : inv.status === 'in-season' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800">
                            Đang rộ vụ
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-green-100 text-green-700">
                            Ổn định
                          </span>
                        )}
                      </div>

                      <h4 className="text-base font-bold text-[#241810] mt-1" style={{ fontFamily: "'Baloo 2', cursive" }}>
                        {inv.name}
                      </h4>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-black text-[#FF9011]">{inv.stock}</span>
                        <span className="text-xs text-[#726257] font-semibold">{inv.unit} tồn kho</span>
                      </div>

                      <p className="text-[11px] text-[#726257] mt-1">
                        Mức dự trữ tối thiểu: <strong>{inv.minThreshold} {inv.unit}</strong>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EADBCC] flex items-center justify-between">
                      <button
                        onClick={() => {
                          setInventory((prev) =>
                            prev.map((i) =>
                              i.id === inv.id ? { ...i, stock: i.stock + 20, status: 'optimal' } : i
                            )
                          )
                          alert(`Đã tạo phiếu nhập thêm 20 ${inv.unit} ${inv.name}`)
                        }}
                        className="w-full py-2 rounded-xl bg-[#FAF5ED] hover:bg-[#FFF4E5] text-[#FF9011] font-bold text-xs border border-[#FF9011]/30 transition-colors"
                      >
                        + Nhập Thêm 20 {inv.unit}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: VOUCHERS & PROMOTIONS */}
          {activeTab === 'vouchers' && (
            <div className="space-y-5">
              <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    🎟️ Quản Lý Chương Trình Khuyến Mãi & Voucher
                  </h3>
                  <p className="text-xs text-[#726257] mt-0.5">
                    Tạo các chiến dịch mã giảm giá kích cầu theo vụ mùa thu hoạch nông sản. Bật/tắt mã có hiệu lực ngay trên giỏ hàng khách.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleCreateVoucher}
                className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-xs"
              >
                <label className="block">
                  <span className="block font-bold text-[#241810] mb-1">Mã voucher *</span>
                  <input
                    value={voucherForm.code}
                    onChange={(e) => setVoucherForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="VD: MUATHU10"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] font-mono uppercase focus:outline-none focus:border-[#FF9011]"
                  />
                </label>
                <label className="block">
                  <span className="block font-bold text-[#241810] mb-1">Loại giảm</span>
                  <select
                    value={voucherForm.type}
                    onChange={(e) => setVoucherForm((f) => ({ ...f, type: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                  >
                    <option value="percent">Giảm theo %</option>
                    <option value="fixed">Giảm số tiền (đ)</option>
                    <option value="freeship">Miễn phí giao hàng</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block font-bold text-[#241810] mb-1">
                    {voucherForm.type === 'fixed' ? 'Số tiền giảm (đ)' : 'Phần trăm giảm (%)'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={voucherForm.discount}
                    onChange={(e) => setVoucherForm((f) => ({ ...f, discount: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                  />
                </label>
                <label className="block">
                  <span className="block font-bold text-[#241810] mb-1">Đơn tối thiểu (đ)</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={voucherForm.minOrder}
                    onChange={(e) => setVoucherForm((f) => ({ ...f, minOrder: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                  />
                </label>
                <label className="block">
                  <span className="block font-bold text-[#241810] mb-1">Mô tả</span>
                  <input
                    value={voucherForm.desc}
                    onChange={(e) => setVoucherForm((f) => ({ ...f, desc: e.target.value }))}
                    placeholder="Tự tạo nếu để trống"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
                  />
                </label>
                <button type="submit" className="py-2.5 mv-btn-primary text-xs cursor-pointer">
                  + Tạo Voucher
                </button>
                {voucherFormError && (
                  <p className="sm:col-span-2 lg:col-span-6 text-red-600 font-semibold">{voucherFormError}</p>
                )}
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {vouchers.filter((vc) => !vc.ownerId).map((vc) => (
                  <div key={vc.code} className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono font-extrabold text-sm text-[#FF9011] bg-[#FFF4E5] px-2.5 py-1 rounded-lg border border-[#FF9011]/20">
                          {vc.code}
                        </span>
                        <button
                          onClick={() => handleToggleVoucher(vc)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            vc.active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {vc.active ? 'Đang chạy' : 'Đã dừng'}
                        </button>
                      </div>

                      <h4 className="text-sm font-bold text-[#241810] mt-2">{vc.desc}</h4>
                      <p className="text-xs text-[#726257] mt-1">
                        Đã sử dụng: <strong className="text-[#241810]">{vc.usageCount} lượt</strong>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EADBCC] text-xs text-[#726257] space-y-1">
                      <p>Ưu đãi: <strong className="text-[#241810]">{describeVoucher(vc)}</strong></p>
                      <p>
                        Điều kiện:{' '}
                        <strong className="text-[#241810]">
                          {vc.minOrder ? `Đơn từ ${vc.minOrder.toLocaleString('vi-VN')}đ` : 'Mọi đơn hàng'}
                        </strong>
                      </p>
                      <button
                        onClick={() => handleDeleteVoucher(vc.code)}
                        className="mt-1 text-red-600 font-bold hover:underline cursor-pointer"
                      >
                        Xóa mã
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'reports' && <ReportsTab orders={orders} stores={stores} />}
          {activeTab === 'branches' && <BranchesTab stores={stores} setStores={setStores} staff={staff} orders={orders} />}
          {activeTab === 'staff' && (
            <StaffTab key={selectedStoreId} staff={staff} setStaff={setStaff} stores={stores} selectedStoreId={selectedStoreId} />
          )}
          {activeTab === 'feedback' && (
            <FeedbackTab
              feedbacks={feedbacks}
              setFeedbacks={setFeedbacks}
              reviews={reviews}
              setReviews={setReviews}
              stores={stores}
              selectedStoreId={selectedStoreId}
            />
          )}
          {activeTab === 'members' && <MembersTab orders={orders} vouchers={vouchers} shared={shared} />}
        </main>
      </div>

      {/* MODAL 1: ORDER DETAIL & CONFIRMATION */}
      <AnimatePresence>
        {selectedOrderForDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div
              className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs"
              onClick={() => setSelectedOrderForDetail(null)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-xl w-full p-6 z-10 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#EADBCC]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF9011] block">
                    Chi Tiết Đơn Hàng
                  </span>
                  <h3 className="text-xl font-extrabold text-[#241810] font-mono">
                    {selectedOrderForDetail.id}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedOrderForDetail(null)}
                  className="w-8 h-8 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8]"
                >
                  ✕
                </button>
              </div>

              <div className="bg-[#FAF5ED] p-4 rounded-xl border border-[#EADBCC] text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-[#241810]">
                  <span>Khách hàng: {selectedOrderForDetail.customer.fullName}</span>
                  <a
                    href={`tel:${selectedOrderForDetail.customer.phone}`}
                    className="px-2.5 py-1 rounded bg-[#FF9011] text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    📞 Gọi ngay ({selectedOrderForDetail.customer.phone})
                  </a>
                </div>
                <p className="text-[#726257]">📍 Giao tới: <strong>{selectedOrderForDetail.customer.address}</strong></p>
                {selectedOrderForDetail.customer.note && (
                  <p className="italic text-[#AA6423]">💬 Ghi chú: "{selectedOrderForDetail.customer.note}"</p>
                )}
                <p className="text-[#726257]">🏪 Chi nhánh phục vụ: <strong>{selectedOrderForDetail.storeName}</strong></p>
              </div>

              <div className="space-y-2 text-xs">
                <span className="font-bold text-[#241810] block">Món đã đặt:</span>
                <div className="max-h-40 overflow-y-auto space-y-2 divide-y divide-[#EADBCC]/60 pr-1">
                  {selectedOrderForDetail.items.map((it, idx) => (
                    <div key={idx} className="pt-2 first:pt-0 flex justify-between items-start">
                      <div>
                        <p className="font-bold text-[#241810]">
                          {it.quantity}x {it.name} (Size {it.size})
                        </p>
                        <p className="text-[11px] text-[#726257]">
                          Đường: {it.sweetness} • Đá: {it.ice}
                        </p>
                        {it.toppings && it.toppings.length > 0 && (
                          <p className="text-[10px] text-[#516537]">
                            + Topping: {it.toppings.join(', ')}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-[#FF9011]">
                        {it.price.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EADBCC] text-xs space-y-1 text-[#726257]">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span>{selectedOrderForDetail.subtotal.toLocaleString('vi-VN')}đ</span>
                </div>
                {selectedOrderForDetail.discount > 0 && (
                  <div className="flex justify-between text-[#516537]">
                    <span>Giảm giá{selectedOrderForDetail.voucherCode ? ` (${selectedOrderForDetail.voucherCode})` : ''}:</span>
                    <span>-{selectedOrderForDetail.discount.toLocaleString('vi-VN')}đ</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Phí giao hàng:</span>
                  <span>{selectedOrderForDetail.shippingFee === 0 ? 'Freeship' : `${selectedOrderForDetail.shippingFee.toLocaleString('vi-VN')}đ`}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-[#EADBCC] text-base font-black text-[#241810]">
                  <span>Tổng thanh toán ({selectedOrderForDetail.paymentMethod.toUpperCase()}):</span>
                  <span className="text-xl text-[#FF9011]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    {selectedOrderForDetail.total.toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                {selectedOrderForDetail.status === 'pending' && (
                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrderForDetail.id, 'confirmed')}
                    className="flex-1 py-3 mv-btn-primary text-xs cursor-pointer shadow-md"
                  >
                    ✓ Xác Nhận Đơn Hàng & Chuyển Quầy
                  </button>
                )}
                {selectedOrderForDetail.status === 'confirmed' && (
                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrderForDetail.id, 'brewing')}
                    className="flex-1 py-3 bg-[#516537] hover:bg-[#374623] text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ☕ Bắt Đầu Pha Chế
                  </button>
                )}
                {selectedOrderForDetail.status === 'brewing' && (
                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrderForDetail.id, 'shipping')}
                    className="flex-1 py-3 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    🛵 Bàn Giao Cho Shipper
                  </button>
                )}
                {selectedOrderForDetail.status === 'shipping' && (
                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrderForDetail.id, 'completed')}
                    className="flex-1 py-3 bg-green-700 hover:bg-green-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    🎉 Xác Nhận Đã Giao Thành Công
                  </button>
                )}

                <button
                  onClick={() => setPrintBillOrder(selectedOrderForDetail)}
                  className="px-4 py-3 rounded-xl bg-[#FAF5ED] hover:bg-[#F3E8D8] text-[#241810] border border-[#EADBCC] text-xs font-bold"
                >
                  🖨️ In Phiếu
                </button>

                {selectedOrderForDetail.status === 'on_hold' && (
                  <button
                    onClick={() => handleResumeOrder(selectedOrderForDetail)}
                    className="flex-1 py-3 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ▶ Tiếp Tục Xử Lý ({orderStatusConfig[selectedOrderForDetail.heldFrom]?.label || 'Chờ xác nhận'})
                  </button>
                )}

                {HOLDABLE_STATUSES.includes(selectedOrderForDetail.status) && (
                  <button
                    onClick={() => handleHoldOrder(selectedOrderForDetail)}
                    className="px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                  >
                    ⏸ Treo Đơn
                  </button>
                )}

                {[...HOLDABLE_STATUSES, 'on_hold'].includes(selectedOrderForDetail.status) && (
                  <button
                    onClick={() => handleCancelOrder(selectedOrderForDetail)}
                    className="px-4 py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold cursor-pointer"
                  >
                    ✕ Hủy Đơn
                  </button>
                )}
              </div>

              {selectedOrderForDetail.status === 'on_hold' && (
                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  ⏸ Đơn đang treo từ {selectedOrderForDetail.heldAt}: {selectedOrderForDetail.holdReason}
                </p>
              )}

              {selectedOrderForDetail.status === 'cancelled' && selectedOrderForDetail.cancelReason && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {selectedOrderForDetail.cancelledBy === 'customer' ? 'Khách tự hủy' : 'Lý do hủy'}: {selectedOrderForDetail.cancelReason}
                </p>
              )}

              {selectedOrderForDetail.refund ? (
                <div className={`text-xs border rounded-lg p-3 space-y-1.5 ${REFUND_STATUS[selectedOrderForDetail.refund.status].color}`}>
                  <p className="font-bold">
                    💸 {REFUND_STATUS[selectedOrderForDetail.refund.status].label}:{' '}
                    {selectedOrderForDetail.refund.amount.toLocaleString('vi-VN')}đ qua{' '}
                    {selectedOrderForDetail.paymentMethod.toUpperCase()}
                  </p>
                  <p>Lý do: {selectedOrderForDetail.refund.reason} • Yêu cầu lúc {selectedOrderForDetail.refund.requestedAt}</p>
                  {selectedOrderForDetail.refund.completedAt && <p>Hoàn tất lúc {selectedOrderForDetail.refund.completedAt}</p>}
                  {selectedOrderForDetail.refund.status === 'pending' && (
                    <button
                      onClick={() => handleConfirmRefund(selectedOrderForDetail)}
                      className="mt-1 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                    >
                      ✓ Xác Nhận Đã Chuyển Hoàn Tiền
                    </button>
                  )}
                </div>
              ) : (
                selectedOrderForDetail.status === 'completed' &&
                selectedOrderForDetail.paymentStatus === 'paid' && (
                  <button
                    onClick={() => handleRequestRefund(selectedOrderForDetail)}
                    className="w-full py-2.5 rounded-xl border border-dashed border-red-300 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                  >
                    💸 Hoàn Tiền Cho Khách (khiếu nại / sai món)
                  </button>
                )
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: PRINT ORDER BILL */}
      <AnimatePresence>
        {printBillOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setPrintBillOrder(null)}
            />

            <div className="relative bg-white rounded-xl p-6 max-w-sm w-full font-mono text-xs z-10 border-2 border-dashed border-gray-400 space-y-4">
              <div className="text-center pb-2 border-b border-dashed border-gray-300">
                <h4 className="font-extrabold text-base">PHIẾU PHA CHẾ MÙA VIỆT</h4>
                <p className="text-[11px] text-gray-500">{printBillOrder.storeName}</p>
                <p className="text-[10px] text-gray-400">{printBillOrder.createdAt}</p>
              </div>

              <div>
                <p><strong>MÃ ĐƠN:</strong> {printBillOrder.id}</p>
                <p><strong>KHÁCH:</strong> {printBillOrder.customer.fullName} ({printBillOrder.customer.phone})</p>
                <p className="truncate"><strong>ĐỊA CHỈ:</strong> {printBillOrder.customer.address}</p>
                {printBillOrder.customer.note && (
                  <p className="italic text-red-600"><strong>GHI CHÚ:</strong> {printBillOrder.customer.note}</p>
                )}
              </div>

              <div className="border-t border-b border-dashed border-gray-300 py-2 space-y-1.5">
                {printBillOrder.items.map((it, idx) => (
                  <div key={idx}>
                    <p className="font-bold text-[13px]">{it.quantity}x {it.name} [Size {it.size}]</p>
                    <p className="text-[11px] text-gray-600">Đường: {it.sweetness} | Đá: {it.ice}</p>
                    {it.toppings?.length > 0 && (
                      <p className="text-[11px] text-gray-600">+ {it.toppings.join(', ')}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-between font-bold text-sm">
                <span>TỔNG THU:</span>
                <span>{printBillOrder.total.toLocaleString('vi-VN')}đ</span>
              </div>

              <div className="text-center text-[10px] text-gray-400 pt-1">
                chọn mùa ngon • giữ vị Việt
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => {
                    window.print()
                    setPrintBillOrder(null)
                  }}
                  className="flex-1 py-2 bg-[#241810] text-white rounded font-bold text-xs"
                >
                  In Ngay (Print)
                </button>
                <button
                  onClick={() => setPrintBillOrder(null)}
                  className="px-4 py-2 border rounded font-bold text-xs"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: PRODUCT CREATE / EDIT */}
      <AnimatePresence>
        {(isAddProductOpen || editingProduct) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div
              className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs"
              onClick={() => {
                setIsAddProductOpen(false)
                setEditingProduct(null)
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-xl w-full p-6 z-10 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#EADBCC]">
                <h3 className="text-lg font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  {editingProduct ? 'Cập Nhật Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
                </h3>
                <button
                  onClick={() => {
                    setIsAddProductOpen(false)
                    setEditingProduct(null)
                  }}
                  className="w-8 h-8 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8]"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-[#241810] mb-1">Tên thức uống *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="Ví dụ: Ô Long Quýt Đường Sấy"
                    className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-sm focus:outline-none focus:border-[#FF9011]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#241810] mb-1">Bộ sưu tập mùa *</label>
                    <select
                      value={productForm.category}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
                    >
                      {BRAND_COLLECTIONS.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-[#241810] mb-1">Giá bán cơ bản (VNĐ) *</label>
                    <input
                      type="number"
                      required
                      step={1000}
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-sm focus:outline-none focus:border-[#FF9011]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#241810] mb-1">Vùng nông sản nguồn gốc</label>
                    <input
                      type="text"
                      value={productForm.origin}
                      onChange={(e) => setProductForm({ ...productForm, origin: e.target.value })}
                      placeholder="Ví dụ: Bảo Lộc, Lâm Đồng"
                      className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#241810] mb-1">Lượng Calo ước tính</label>
                    <input
                      type="text"
                      value={productForm.calories}
                      onChange={(e) => setProductForm({ ...productForm, calories: e.target.value })}
                      placeholder="Ví dụ: 195 kcal"
                      className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#241810] mb-1">Đường dẫn ảnh sản phẩm (URL hoặc path)</label>
                  <input
                    type="text"
                    required
                    value={productForm.image}
                    onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
                  />
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-[10px] text-[#726257]">Gợi ý ảnh:</span>
                    {['/brand/hong-tra-sua-duo.jpg', '/brand/tra-sua-khoai-bi.jpg', '/brand/phin-bo-dua-non.jpg', '/brand/tra-nho.jpg', '/brand/matcha-trio.jpg'].map((img) => (
                      <button
                        type="button"
                        key={img}
                        onClick={() => setProductForm({ ...productForm, image: img })}
                        className="text-[10px] text-[#FF9011] hover:underline"
                      >
                        {img.split('/').pop().split('.')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#241810] mb-1">Mô tả thức uống</label>
                  <textarea
                    rows={2}
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                    placeholder="Mô tả hương vị, câu chuyện nông sản..."
                    className="w-full px-3 py-2 rounded-xl border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddProductOpen(false)
                      setEditingProduct(null)
                    }}
                    className="px-4 py-2 rounded-xl border border-[#EADBCC] text-xs font-bold"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl mv-btn-primary text-xs font-bold"
                  >
                    {editingProduct ? 'Lưu Thay Đổi' : 'Tạo Sản Phẩm'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}