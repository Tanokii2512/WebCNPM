import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import MuaVietLogo from './MuaVietLogo'
import NotificationBell from './NotificationBell'

export default function Header({
  activeView,
  setActiveView,
  cartCount,
  setIsCartOpen,
  onOpenSearch,
  currentUser,
  onOpenAuth,
  onOpenMyOrders,
  onOpenAccount,
  onOpenFeedback,
  notifications = [],
  onCopyCode,
  loyaltyBalance = null,
  onLogout,
}) {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const isAdmin = currentUser?.role === 'admin'
  const openAdmin = () => {
    window.location.hash = '#/admin'
  }

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 25)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const navItems = [
    { id: 'home', label: 'Trang Chủ', icon: '🏠' },
    { id: 'menu', label: 'Thực Đơn Mùa', icon: '🧋', badge: 'Mới' },
    { id: 'about', label: 'Về Mùa Việt', icon: '🌿' },
    { id: 'stores', label: 'Cửa Hàng', icon: '📍' },
    { id: 'policy-shipping', label: 'Chính Sách', icon: '📜' },
  ]

  const handleNavClick = (id) => {
    setActiveView(id)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isPolicyActive = activeView.startsWith('policy-')

  return (
    <>
      {/* Top Banner Alert / Free shipping bar */}
      <div className="bg-[#516537] text-white text-xs font-medium py-1.5 px-4 text-center select-none relative z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="hidden sm:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF9011] animate-ping" />
            <span>Đang vào mùa nhãn xuồng cơm vàng & bơ sáp Đắk Lắk tươi rói</span>
          </div>
          <div className="mx-auto sm:mx-0 flex items-center gap-4 text-[11px] sm:text-xs">
            <button
              onClick={() => handleNavClick('policy-shipping')}
              className="hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>🛵 Miễn phí giao hàng đơn từ <strong>99.000đ</strong></span>
            </button>
            <span className="hidden md:inline text-white/50">|</span>
            <span className="hidden md:inline">
              Hotline: <a href="tel:19006868" className="font-bold hover:underline">1900 6868</a>
            </span>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <motion.header
        className={`sticky top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#FAF5ED]/95 backdrop-blur-md shadow-sm border-b border-[#EADBCC]'
            : 'bg-[#FAF5ED] border-b border-[#EADBCC]/60'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <button
              onClick={() => handleNavClick('home')}
              className="group text-left focus:outline-none cursor-pointer"
              aria-label="Về trang chủ Mùa Việt"
            >
              <MuaVietLogo variant="horizontal" size="md" showSlogan={true} />
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
              {navItems.map((item) => {
                const isActive = item.id === 'policy-shipping'
                  ? isPolicyActive
                  : activeView === item.id

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`relative whitespace-nowrap px-3 xl:px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'text-[#FF9011] bg-[#FFF4E5]'
                        : 'text-[#241810] hover:text-[#FF9011] hover:bg-[#F3E8D8]/50'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#516537] text-white">
                        {item.badge}
                      </span>
                    )}
                    {isActive && (
                      <motion.div
                        layoutId="activeNavIndicator"
                        className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#FF9011] rounded-full"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Right Action Icons */}
            <div className="flex items-center gap-2 sm:gap-3">
              
              {/* Tài khoản: Đăng nhập / menu người dùng */}
              {currentUser ? (
                <div className="relative">
                  <button
                    onClick={() => setAccountOpen((v) => !v)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-[#FFF4E5] text-[#241810] hover:text-[#FF9011] border border-[#EADBCC] text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                    aria-haspopup="menu"
                    aria-expanded={accountOpen}
                  >
                    <span className="w-6 h-6 rounded-full bg-[#FF9011] text-white flex items-center justify-center text-[11px] font-black">
                      {(currentUser.fullName.trim().split(' ').pop() || '?')[0].toUpperCase()}
                    </span>
                    <span className="hidden xl:inline max-w-[110px] truncate">{currentUser.fullName}</span>
                  </button>
                  <AnimatePresence>
                    {accountOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          className="absolute right-0 mt-2 w-56 bg-white border border-[#EADBCC] rounded-xl shadow-xl z-50 p-1.5 text-sm"
                          role="menu"
                        >
                          <div className="px-3 py-2 border-b border-[#EADBCC] mb-1">
                            <p className="font-bold text-[#241810] truncate">{currentUser.fullName}</p>
                            <p className="text-[11px] text-[#726257]">
                              {isAdmin ? 'Quản trị viên' : currentUser.phone}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setAccountOpen(false)
                              if (isAdmin) openAdmin()
                              else onOpenMyOrders()
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FFF4E5] font-semibold cursor-pointer"
                            role="menuitem"
                          >
                            {isAdmin ? '⚙️ Trang quản trị' : '📦 Đơn hàng của tôi'}
                          </button>
                          {!isAdmin && (
                            <>
                              <button
                                onClick={() => {
                                  setAccountOpen(false)
                                  onOpenAccount('points')
                                }}
                                className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FFF4E5] font-semibold cursor-pointer flex justify-between"
                                role="menuitem"
                              >
                                <span>⭐ Điểm thưởng & quà</span>
                                {loyaltyBalance !== null && (
                                  <span className="text-[#FF9011] font-black">{loyaltyBalance}</span>
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setAccountOpen(false)
                                  onOpenAccount('profile')
                                }}
                                className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FFF4E5] font-semibold cursor-pointer"
                                role="menuitem"
                              >
                                👤 Hồ sơ & ngày sinh
                              </button>
                              <button
                                onClick={() => {
                                  setAccountOpen(false)
                                  onOpenFeedback()
                                }}
                                className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FFF4E5] font-semibold cursor-pointer"
                                role="menuitem"
                              >
                                💬 Gửi phản hồi / khiếu nại
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              setAccountOpen(false)
                              onLogout()
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-red-50 text-red-600 font-semibold cursor-pointer"
                            role="menuitem"
                          >
                            ↩ Đăng xuất
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-[#FFF4E5] text-[#241810] hover:text-[#FF9011] border border-[#EADBCC] text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <span>👤</span>
                  <span className="hidden sm:inline">Đăng Nhập</span>
                </button>
              )}

              {!isAdmin && (
                <NotificationBell
                  key={currentUser?.id || 'guest'}
                  storageKey={`muaviet_notif_read_${currentUser?.id || 'guest'}`}
                  notifications={notifications}
                  onCopyCode={onCopyCode}
                  onAction={(action) => (currentUser ? onOpenAccount(action === 'account' ? 'profile' : action) : onOpenAuth('login'))}
                />
              )}

              {/* Quick Search Button */}
              <button
                onClick={() => {
                  setActiveView('menu')
                  if (onOpenSearch) onOpenSearch()
                }}
                className="hidden sm:block p-2.5 rounded-xl bg-white hover:bg-[#FFF4E5] text-[#241810] hover:text-[#FF9011] border border-[#EADBCC] transition-colors cursor-pointer"
                aria-label="Tìm kiếm thức uống"
                title="Tìm món"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              {/* Shopping Cart Pill Button */}
              <motion.button
                onClick={() => setIsCartOpen(true)}
                whileTap={{ scale: 0.94 }}
                className="relative flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FF9011] text-white hover:bg-[#E07A00] transition-colors shadow-sm cursor-pointer"
                aria-label={`Giỏ hàng, có ${cartCount} món`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span className="hidden sm:inline whitespace-nowrap font-bold text-sm" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  Giỏ Hàng
                </span>
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0 }}
                      className="w-5 h-5 rounded-full bg-white text-[#FF9011] text-xs font-black flex items-center justify-center shadow-xs"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Mobile Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2.5 rounded-xl bg-white border border-[#EADBCC] text-[#241810]"
                aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              >
                <div className="w-5 h-4 flex flex-col justify-between">
                  <span
                    className={`block h-0.5 bg-[#241810] rounded-full transition-transform duration-200 ${
                      mobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''
                    }`}
                  />
                  <span
                    className={`block h-0.5 bg-[#241810] rounded-full transition-opacity duration-200 ${
                      mobileMenuOpen ? 'opacity-0' : ''
                    }`}
                  />
                  <span
                    className={`block h-0.5 bg-[#241810] rounded-full transition-transform duration-200 ${
                      mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''
                    }`}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden flex flex-col"
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-[#241810]/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />

            {/* Menu Panel */}
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              className="relative bg-[#FAF5ED] border-b border-[#EADBCC] shadow-xl p-6 pt-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#EADBCC]">
                <MuaVietLogo variant="horizontal" size="sm" showSlogan={false} />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-[#241810] hover:bg-[#F3E8D8]"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-col gap-1.5 py-2">
                {navItems.map((item) => {
                  const isActive = item.id === 'policy-shipping'
                    ? isPolicyActive
                    : activeView === item.id

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-base transition-colors ${
                        isActive
                          ? 'bg-[#FF9011] text-white'
                          : 'text-[#241810] hover:bg-[#FFF4E5]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span>{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-[#516537] text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  )
                })}

                {/* Tài khoản trên mobile */}
                {currentUser ? (
                  <>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        if (isAdmin) openAdmin()
                        else onOpenMyOrders()
                      }}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-base bg-[#FAF5ED] border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5]"
                    >
                      <span>{isAdmin ? '⚙️' : '📦'}</span>
                      <span>{isAdmin ? 'Trang Quản Trị' : 'Đơn Hàng Của Tôi'}</span>
                    </button>
                    {!isAdmin && (
                      <>
                        <button
                          onClick={() => {
                            setMobileMenuOpen(false)
                            onOpenAccount('points')
                          }}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-base bg-[#FAF5ED] border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5]"
                        >
                          <span>⭐</span>
                          <span>Điểm Thưởng & Quà{loyaltyBalance !== null ? ` (${loyaltyBalance})` : ''}</span>
                        </button>
                        <button
                          onClick={() => {
                            setMobileMenuOpen(false)
                            onOpenFeedback()
                          }}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-base bg-[#FAF5ED] border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5]"
                        >
                          <span>💬</span>
                          <span>Gửi Phản Hồi</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        onLogout()
                      }}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-base text-red-600 hover:bg-red-50"
                    >
                      <span>↩</span>
                      <span className="truncate">Đăng xuất ({currentUser.fullName})</span>
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        onOpenAuth('login')
                      }}
                      className="px-4 py-3 rounded-xl font-bold text-sm bg-white border border-[#EADBCC] text-[#241810]"
                    >
                      Đăng Nhập
                    </button>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        onOpenAuth('register')
                      }}
                      className="px-4 py-3 rounded-xl font-bold text-sm bg-[#241810] text-white"
                    >
                      Đăng Ký
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#EADBCC] flex flex-col gap-2">
                <button
                  onClick={() => {
                    handleNavClick('menu')
                  }}
                  className="w-full py-3 mv-btn-primary flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>🧋 Đặt Món Ngay</span>
                </button>
                <div className="text-center text-xs text-[#726257] mt-1">
                  Hotline phục vụ: <a href="tel:19006868" className="font-bold text-[#FF9011]">1900 6868</a> (07:00 - 22:30)
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
