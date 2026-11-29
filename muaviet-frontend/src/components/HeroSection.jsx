import { useRef } from 'react'
import { motion, useScroll, useTransform, useSpring } from 'framer-motion'

export default function HeroSection({ onExploreMenu, onSelectCollection }) {
  const containerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  })

  const smoothProgress = useSpring(scrollYProgress, { stiffness: 90, damping: 25 })

  // Multi-layered Parallax Transforms
  const imageY = useTransform(smoothProgress, [0, 1], ['0%', '22%'])
  const textY = useTransform(smoothProgress, [0, 1], ['0%', '-12%'])
  const floatingItem1Y = useTransform(smoothProgress, [0, 1], ['0%', '-45%'])
  const floatingItem2Y = useTransform(smoothProgress, [0, 1], ['0%', '35%'])
  const floatingItem3Y = useTransform(smoothProgress, [0, 1], ['0%', '-25%'])

  const badges = [
    { icon: '🌿', title: 'Nông Sản Thuần Việt', desc: 'Chọn mùa rộ tươi nhất' },
    { icon: '⏱️', title: 'Ủ Trà Mỗi 4 Giờ', desc: 'Hương mộc thanh sạch' },
    { icon: '🪵', title: 'Cà Phê Rang Mộc', desc: 'Robusta Buôn Ma Thuột' },
    { icon: '🌾', title: 'Trân Châu Thủ Công', desc: 'Bột củ mì làng nghề' },
  ]

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden pt-8 pb-16 md:pt-14 md:pb-24 bg-[#FAF5ED]"
    >
      {/* Background Soft Organic Radial Glows */}
      <div className="absolute top-10 left-1/4 w-96 h-96 rounded-full bg-[#FF9011]/8 blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#516537]/8 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Brand Story & Headline */}
          <motion.div
            style={{ y: textY }}
            className="lg:col-span-6 flex flex-col items-start text-left"
          >
            {/* Tagline Badge */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF4E5] border border-[#FF9011]/30 text-[#FF9011] mb-5 shadow-xs"
            >
              <span className="w-2 h-2 rounded-full bg-[#FF9011]" />
              <span className="text-xs font-bold uppercase tracking-wider font-mono">
                MÙA VIỆT • VỊ TRÀ NGUYÊN BẢN
              </span>
            </motion.div>

            {/* Main Headline in Baloo 2 */}
            <motion.h1
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#241810] leading-[1.08] tracking-tight mb-5"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Chọn Mùa Ngon, <br />
              <span className="text-[#FF9011]">Giữ Vị Việt</span> Đầy Ly.
            </motion.h1>

            {/* Paragraph in Be Vietnam Pro */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg text-[#726257] leading-relaxed mb-8 max-w-xl font-normal"
            >
              Từng ly thức uống tại Mùa Việt là sự kết tinh giữa lá trà đồi Bảo Lộc, trái ngọt chín rộ miền nhiệt đới, hạt cà phê phin rang mộc và viên trân châu dẻo bùi làm tay từ làng nghề củ mì.
            </motion.p>

            {/* CTA Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap items-center gap-3.5 w-full sm:w-auto mb-10"
            >
              <button
                onClick={onExploreMenu}
                className="w-full sm:w-auto px-7 py-3.5 mv-btn-primary text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>🧋 Khám Phá Thực Đơn</span>
                <span>→</span>
              </button>
              <button
                onClick={() => onSelectCollection('tra-thanh-nhan')}
                className="w-full sm:w-auto px-6 py-3.5 mv-btn-secondary text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>🌾 Mùa Trà Thanh Nhãn</span>
              </button>
            </motion.div>

            {/* Feature Pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="grid grid-cols-2 gap-3 w-full border-t border-[#EADBCC] pt-6"
            >
              {badges.map((badge, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] flex items-center justify-center text-sm shrink-0">
                    {badge.icon}
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#241810]">{badge.title}</p>
                    <p className="text-[11px] text-[#726257]">{badge.desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right Column: Hero Visual with Parallax Layers */}
          <div className="lg:col-span-6 relative flex items-center justify-center">
            
            {/* Parallax Main Framed Poster */}
            <motion.div
              style={{ y: imageY }}
              className="relative w-full max-w-lg mx-auto z-10"
            >
              {/* Decorative Backplate with brand border */}
              <div className="absolute -inset-2 sm:-inset-3 bg-[#FFFDF9] rounded-2xl border border-[#EADBCC] shadow-md transform rotate-1" />
              <div className="absolute -inset-1 sm:-inset-1.5 bg-[#FF9011]/10 rounded-2xl transform -rotate-1" />

              {/* Main Official Poster */}
              <div className="relative rounded-xl overflow-hidden border-2 border-[#241810]/15 shadow-xl bg-white aspect-16/10">
                <img
                  src="/brand/banner-chon-mua-ngon.png"
                  alt="Mùa Việt - Chọn Mùa Ngon Tươi Đầy Ly"
                  className="w-full h-full object-cover object-center transform hover:scale-102 transition-transform duration-700"
                />
                
                {/* Floating Tag inside image */}
                <div className="absolute bottom-3 left-3 bg-[#FAF5ED]/95 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-[#EADBCC] shadow-sm flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#516537]" />
                  <span className="text-xs font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    5 Dòng Thức Uống Mùa Rộ
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Parallax Floating Element 1: Phin Bơ Dừa Non card */}
            <motion.div
              style={{ y: floatingItem1Y }}
              className="absolute -top-4 -right-2 sm:-right-4 z-20 hidden sm:flex items-center gap-3 bg-white p-2.5 rounded-xl border border-[#EADBCC] shadow-lg max-w-[210px]"
            >
              <img
                src="/brand/phin-bo-dua-non.jpg"
                alt="Phin Bơ Dừa Non"
                className="w-12 h-14 rounded-lg object-cover"
              />
              <div className="leading-tight">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#FFF4E5] text-[#FF9011]">
                  Signature
                </span>
                <p className="text-xs font-bold text-[#241810] mt-1" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  Phin Bơ Dừa Non
                </p>
                <p className="text-[11px] font-bold text-[#FF9011]">55.000đ</p>
              </div>
            </motion.div>

            {/* Parallax Floating Element 2: Trà Sữa Lài Khoai Bi card */}
            <motion.div
              style={{ y: floatingItem2Y }}
              className="absolute -bottom-6 -left-2 sm:-left-4 z-20 hidden sm:flex items-center gap-3 bg-white p-2.5 rounded-xl border border-[#EADBCC] shadow-lg max-w-[220px]"
            >
              <img
                src="/brand/tra-sua-khoai-bi.jpg"
                alt="Trà Sữa Lài Khoai Bi"
                className="w-12 h-14 rounded-lg object-cover"
              />
              <div className="leading-tight">
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#EDF3E8] text-[#516537]">
                  Trân Châu Làng Nghề
                </span>
                <p className="text-xs font-bold text-[#241810] mt-1" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  Trà Sữa Lài Khoai Bi
                </p>
                <p className="text-[11px] font-bold text-[#FF9011]">55.000đ</p>
              </div>
            </motion.div>

            {/* Parallax Floating Natural Leaf / Bean Elements */}
            <motion.div
              style={{ y: floatingItem3Y }}
              className="absolute top-1/2 -right-6 text-3xl select-none z-10 pointer-events-none"
              animate={{ rotate: [0, 12, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            >
              🍃
            </motion.div>
          </div>

        </div>
      </div>
    </section>
  )
}
