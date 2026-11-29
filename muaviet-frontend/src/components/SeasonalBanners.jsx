import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { BRAND_COLLECTIONS } from '../data/products'

export default function SeasonalBanners({ onSelectCollection, selectedCollection }) {
  const scrollRef = useRef(null)
  const collections = BRAND_COLLECTIONS.filter((c) => c.id !== 'all')

  const scroll = (direction) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({
        left: direction * 360,
        behavior: 'smooth',
      })
    }
  }

  return (
    <section className="py-12 md:py-16 bg-[#FAF5ED] border-y border-[#EADBCC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EDF3E8] text-[#516537] text-xs font-bold uppercase mb-2">
              <span>🌾</span>
              <span>Bộ Sưu Tập Theo Mùa Vụ</span>
            </div>
            <h2
              className="text-3xl sm:text-4xl font-extrabold text-[#241810]"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              5 Mùa Thức Uống <span className="text-[#FF9011]">Đậm Chất Việt</span>
            </h2>
            <p className="text-sm text-[#726257] mt-1 max-w-xl">
              Khám phá các bộ sưu tập đặc sản được thiết kế trọn vẹn theo từng mùa nông sản thu hoạch.
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-2 self-end">
            <button
              onClick={() => scroll(-1)}
              className="p-2.5 rounded-xl bg-white border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5] hover:border-[#FF9011] transition-colors"
              aria-label="Xem trước"
            >
              ←
            </button>
            <button
              onClick={() => scroll(1)}
              className="p-2.5 rounded-xl bg-white border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5] hover:border-[#FF9011] transition-colors"
              aria-label="Xem tiếp"
            >
              →
            </button>
          </div>
        </div>

        {/* Horizontal Carousel */}
        <div
          ref={scrollRef}
          className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory"
        >
          {collections.map((col) => {
            const isSelected = selectedCollection === col.id
            return (
              <motion.div
                key={col.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                onClick={() => onSelectCollection(col.id)}
                className={`snap-start shrink-0 w-[300px] sm:w-[360px] rounded-2xl overflow-hidden bg-white border cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? 'border-2 border-[#FF9011] shadow-lg ring-2 ring-[#FF9011]/20'
                    : 'border-[#EADBCC] hover:border-[#FF9011]/60 shadow-sm'
                }`}
              >
                {/* Banner Image */}
                <div className="relative aspect-16/9 bg-[#FAF5ED] overflow-hidden">
                  <img
                    src={col.banner}
                    alt={col.name}
                    className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-[#FAF5ED]/90 backdrop-blur-xs px-2.5 py-1 rounded-lg text-xs font-bold text-[#241810] border border-[#EADBCC]/60 flex items-center gap-1.5">
                    <span>{col.icon}</span>
                    <span>{col.name}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h3
                      className="text-lg font-bold text-[#241810]"
                      style={{ fontFamily: "'Baloo 2', cursive" }}
                    >
                      {col.name}
                    </h3>
                    <p className="text-xs text-[#726257] mt-0.5 line-clamp-1">{col.tagline}</p>
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#FF9011] text-white'
                        : 'bg-[#FAF5ED] text-[#241810] hover:bg-[#FFF4E5] hover:text-[#FF9011]'
                    }`}
                  >
                    Xem Menu →
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
