import { useState } from 'react'
import MuaVietLogo from './MuaVietLogo'

export default function Footer({ onNavigate, onSelectCollection }) {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (email && email.includes('@')) {
      setSubscribed(true)
      setEmail('')
    }
  }

  const collections = [
    { id: 'mua-tra-ngon', label: 'Mùa Trà Ngon (Trà sữa làng nghề)' },
    { id: 'mua-trai-chin', label: 'Mùa Trái Chín (100% trái tươi)' },
    { id: 'mua-xanh', label: 'Mùa Xanh (Nước ép & Matcha)' },
    { id: 'mua-pheee', label: 'Mùa Phêee (Cà phê phin bơ sáp)' },
    { id: 'tra-thanh-nhan', label: 'Trà Thanh Nhãn Bạc Liêu' },
  ]

  const aboutLinks = [
    { label: 'Câu Chuyện Thương Hiệu', view: 'about' },
    { label: 'Hệ Thống Cửa Hàng', view: 'stores' },
    { label: 'Hợp Tác Nhượng Quyền & Nông Hộ', view: 'policy-franchise' },
    { label: 'Câu Hỏi Thường Gặp (FAQ)', view: 'policy-faq' },
  ]

  const legalLinks = [
    { label: 'Chính Sách Giao Hàng & Đổi Trả', view: 'policy-shipping' },
    { label: 'Hướng Dẫn Đặt Hàng & Thanh Toán', view: 'policy-guide' },
    { label: 'Điều Khoản Dịch Vụ', view: 'policy-terms' },
    { label: 'Chính Sách Bảo Mật Thông Tin', view: 'policy-privacy' },
  ]

  return (
    <footer className="bg-[#241810] text-[#FAF5ED] pt-16 pb-12 border-t-4 border-[#FF9011]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Newsletter Callout */}
        <div className="bg-[#FAF5ED]/5 border border-white/10 rounded-2xl p-6 sm:p-8 mb-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-md text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF9011] block mb-1">
              Thư Mời Mùa Mới
            </span>
            <h3
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Nhận Thông Báo Mùa Nông Sản & Ưu Đãi 20%
            </h3>
            <p className="text-xs text-[#FAF5ED]/70 mt-1">
              Mỗi khi một loại quả chín rộ vào mùa, Mùa Việt sẽ gửi tặng bạn một tấm thiệp ưu đãi bí mật.
            </p>
          </div>

          <div className="w-full md:w-auto">
            {subscribed ? (
              <div className="px-5 py-3 rounded-xl bg-[#516537] text-white text-xs font-bold flex items-center gap-2">
                <span>✓</span>
                <span>Cảm ơn bạn! Mã ưu đãi 20% đã được gửi tới hòm thư.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2 w-full sm:w-80">
                <input
                  type="email"
                  required
                  placeholder="Nhập email của bạn..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white text-[#241810] text-xs placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF9011]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#FF9011] text-white text-xs font-bold hover:bg-[#E07A00] transition-colors shrink-0"
                >
                  Đăng Ký
                </button>
              </form>
            )}
          </div>
        </div>

        {/* 4 Columns Footer Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          
          {/* Brand Info (2 cols) */}
          <div className="lg:col-span-2">
            <div className="mb-4">
              <MuaVietLogo variant="horizontal" size="md" colorScheme="white" showSlogan={true} />
            </div>

            <p className="text-xs text-[#FAF5ED]/70 leading-relaxed max-w-sm mb-5">
              Thương hiệu đồ uống tiên phong tôn vinh nông sản bản địa Việt Nam. Tươi mộc, không chất bảo quản, chế biến thủ công giữ trọn vị quê nhà.
            </p>

            <div className="space-y-1.5 text-xs text-[#FAF5ED]/80">
              <p>🏢 <strong>Trụ sở chính:</strong> 68 Nguyễn Huệ, P. Bến Nghé, Quận 1, TP. HCM</p>
              <p>📞 <strong>Tổng đài đặt món:</strong> <a href="tel:19006868" className="text-[#FF9011] font-bold hover:underline">1900 6868</a></p>
              <p>✉️ <strong>Hỗ trợ khách hàng:</strong> <a href="mailto:cskh@muaviet.vn" className="text-[#FAF5ED] hover:underline">cskh@muaviet.vn</a></p>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 mt-5">
              {['Facebook', 'Instagram', 'TikTok', 'YouTube'].map((social) => (
                <a
                  key={social}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-[#FF9011] text-white text-xs flex items-center justify-center transition-colors"
                  aria-label={social}
                >
                  {social[0]}
                </a>
              ))}
            </div>
          </div>

          {/* Collections Column */}
          <div>
            <h4
              className="text-sm font-bold text-white uppercase tracking-wider mb-4"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              5 Mùa Thức Uống
            </h4>
            <ul className="space-y-2 text-xs text-[#FAF5ED]/70">
              {collections.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => {
                      if (onSelectCollection) onSelectCollection(item.id)
                      onNavigate('menu')
                    }}
                    className="hover:text-[#FF9011] transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* About Mùa Việt Column */}
          <div>
            <h4
              className="text-sm font-bold text-white uppercase tracking-wider mb-4"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Về Mùa Việt
            </h4>
            <ul className="space-y-2 text-xs text-[#FAF5ED]/70">
              {aboutLinks.map((item, idx) => (
                <li key={idx}>
                  <button
                    onClick={() => onNavigate(item.view)}
                    className="hover:text-[#FF9011] transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Policy Column */}
          <div>
            <h4
              className="text-sm font-bold text-white uppercase tracking-wider mb-4"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Chính Sách & Hỗ Trợ
            </h4>
            <ul className="space-y-2 text-xs text-[#FAF5ED]/70">
              {legalLinks.map((item, idx) => (
                <li key={idx}>
                  <button
                    onClick={() => onNavigate(item.view)}
                    className="hover:text-[#FF9011] transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-6 p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-[#FAF5ED]/70">
              <span className="font-bold text-[#516537] block mb-0.5">🌱 100% Nông Sản Việt</span>
              Chứng nhận VSATTP số 88/2026/ATTP-BKHCN
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF5ED]/50">
          <p>© 2026 MÙA VIỆT. Bản quyền thuộc về Công Ty Cổ Phần Nông Sản Mùa Việt.</p>
          <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('policy-terms')} className="hover:text-white">
              Điều khoản sử dụng
            </button>
            <span>•</span>
            <button onClick={() => onNavigate('policy-privacy')} className="hover:text-white">
              Chính sách bảo mật
            </button>
            <span>•</span>
            <button onClick={() => onNavigate('policy-shipping')} className="hover:text-white">
              Vận chuyển & Đổi trả
            </button>
          </div>
        </div>

      </div>
    </footer>
  )
}
