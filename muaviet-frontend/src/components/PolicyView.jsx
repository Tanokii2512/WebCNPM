import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { POLICIES_DATA } from '../data/policies'

export default function PolicyView({
  initialPolicyId = 'shipping',
  onExploreMenu,
  onNavigateHome,
}) {
  const [activePolicyId, setActivePolicyId] = useState(initialPolicyId)

  useEffect(() => {
    if (initialPolicyId && POLICIES_DATA[initialPolicyId]) {
      setActivePolicyId(initialPolicyId)
    }
  }, [initialPolicyId])

  const policyList = [
    { id: 'shipping', label: 'Chính Sách Giao Hàng & Đổi Trả', icon: '🛵' },
    { id: 'guide', label: 'Hướng Dẫn Đặt Hàng & Thanh Toán', icon: '📖' },
    { id: 'terms', label: 'Điều Khoản Dịch Vụ', icon: '📜' },
    { id: 'privacy', label: 'Chính Sách Bảo Mật Thông Tin', icon: '🔒' },
    { id: 'franchise', label: 'Nhượng Quyền & Vùng Trồng', icon: '🌾' },
    { id: 'faq', label: 'Hỏi Đáp Thường Gặp (FAQ)', icon: '❓' },
  ]

  const currentPolicy = POLICIES_DATA[activePolicyId] || POLICIES_DATA.shipping

  return (
    <div className="py-10 md:py-16 bg-[#FAF5ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#726257] mb-8 select-none">
          <button
            onClick={onNavigateHome}
            className="hover:text-[#FF9011] transition-colors"
          >
            Trang Chủ
          </button>
          <span>/</span>
          <span className="text-[#AA6423] font-medium">Chính Sách & Quy Định</span>
          <span>/</span>
          <span className="text-[#241810] font-bold">{currentPolicy.title}</span>
        </nav>

        {/* Layout Grid: Sidebar Tabs + Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Sidebar Menu (Desktop) */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#EADBCC] p-4 shadow-sm sticky top-28">
            <div className="pb-3 mb-3 border-b border-[#EADBCC]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF9011] block">
                Trung Tâm Hỗ Trợ & Pháp Lý
              </span>
              <h2
                className="text-lg font-bold text-[#241810] mt-0.5"
                style={{ fontFamily: "'Baloo 2', cursive" }}
              >
                Quy Định Mùa Việt
              </h2>
            </div>

            <div className="flex flex-col gap-1.5">
              {policyList.map((item) => {
                const isActive = activePolicyId === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePolicyId(item.id)
                      window.scrollTo({ top: 120, behavior: 'smooth' })
                    }}
                    className={`w-full px-3.5 py-3 rounded-xl text-xs sm:text-sm font-bold text-left transition-all duration-200 flex items-center gap-3 cursor-pointer ${
                      isActive
                        ? 'bg-[#FF9011] text-white shadow-sm'
                        : 'text-[#241810] hover:bg-[#FFF4E5] hover:text-[#FF9011]'
                    }`}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span className="line-clamp-1">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Support Card in Sidebar */}
            <div className="mt-6 pt-5 border-t border-[#EADBCC] bg-[#FAF5ED] p-3.5 rounded-xl text-xs space-y-2">
              <span className="font-bold text-[#516537] block">Cần hỗ trợ trực tiếp?</span>
              <p className="text-[#726257] leading-relaxed">
                Đội ngũ Chăm sóc khách hàng Mùa Việt sẵn sàng giải đáp mọi thắc mắc của bạn:
              </p>
              <div className="pt-1">
                <p className="font-bold text-[#241810]">
                  📞 Hotline: <a href="tel:19006868" className="text-[#FF9011] hover:underline">1900 6868</a>
                </p>
                <p className="font-bold text-[#241810]">
                  ✉️ Email: <a href="mailto:cskh@muaviet.vn" className="text-[#AA6423] hover:underline">cskh@muaviet.vn</a>
                </p>
              </div>
            </div>
          </aside>

          {/* Right Main Content Area */}
          <main className="lg:col-span-8 bg-white rounded-2xl border border-[#EADBCC] p-6 sm:p-10 shadow-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentPolicy.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-8"
              >
                {/* Header Title of Policy */}
                <div className="border-b border-[#EADBCC] pb-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="mv-badge mv-badge-green text-[10px]">
                      <span>{currentPolicy.icon}</span>
                      <span>Chính Thức Mùa Việt</span>
                    </span>
                    <span className="text-xs text-[#726257]">
                      Hiệu lực cập nhật: <strong>{currentPolicy.lastUpdated}</strong>
                    </span>
                  </div>

                  <h1
                    className="text-2xl sm:text-4xl font-extrabold text-[#241810] mt-2 leading-tight"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {currentPolicy.title}
                  </h1>
                  <p className="text-sm sm:text-base text-[#726257] mt-2">
                    {currentPolicy.subtitle}
                  </p>
                </div>

                {/* Policy Sections */}
                <div className="space-y-8 divide-y divide-[#EADBCC]/60">
                  {currentPolicy.sections.map((sec, idx) => (
                    <div key={idx} className={idx > 0 ? 'pt-8' : ''}>
                      <h3
                        className="text-lg sm:text-xl font-bold text-[#241810] mb-3 flex items-start gap-2"
                        style={{ fontFamily: "'Baloo 2', cursive" }}
                      >
                        <span className="text-[#FF9011] mt-0.5">•</span>
                        <span>{sec.heading}</span>
                      </h3>
                      <div className="text-xs sm:text-sm text-[#726257] leading-relaxed space-y-2 whitespace-pre-line pl-4 border-l-2 border-[#FAF5ED]">
                        {sec.content.split('\n').map((line, lIdx) => (
                          <p key={lIdx}>{line.trim()}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Callout Notice Box */}
                <div className="p-4 sm:p-5 rounded-xl bg-[#FFF4E5] border border-[#FF9011]/30 flex items-start gap-3.5">
                  <span className="text-2xl">🌱</span>
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold text-[#FF9011]">Cam kết đạo đức kinh doanh nông sản</p>
                    <p className="text-[#726257] mt-0.5 leading-relaxed">
                      Mọi quy trình từ gieo trồng, thu hái đến pha chế và giao vận tại Mùa Việt đều hướng đến tôn trọng tự nhiên, hỗ trợ người nông dân Việt và mang lại lợi ích tốt nhất cho sức khỏe người tiêu dùng.
                    </p>
                  </div>
                </div>

                {/* Return to Menu Action Banner */}
                <div className="pt-6 border-t border-[#EADBCC] flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FAF5ED] p-6 rounded-xl">
                  <div>
                    <h4
                      className="text-base font-bold text-[#241810]"
                      style={{ fontFamily: "'Baloo 2', cursive" }}
                    >
                      Bạn Đã Sẵn Sàng Thưởng Thức?
                    </h4>
                    <p className="text-xs text-[#726257]">
                      Ghé thăm thực đơn 5 mùa thức uống thủ công ngay bây giờ.
                    </p>
                  </div>
                  <button
                    onClick={onExploreMenu}
                    className="w-full sm:w-auto px-6 py-2.5 mv-btn-primary text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>🧋 Đặt Món Ngay</span>
                    <span>→</span>
                  </button>
                </div>

              </motion.div>
            </AnimatePresence>
          </main>

        </div>

      </div>
    </div>
  )
}
