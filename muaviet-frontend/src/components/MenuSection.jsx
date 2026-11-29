import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { PRODUCTS, BRAND_COLLECTIONS } from '../data/products'
import { isProductAvailable } from '../data/store'

export default function MenuSection({
  products = PRODUCTS,
  selectedCollection,
  setSelectedCollection,
  onOpenProductDetail,
  onAddToCartDirect,
  searchQuery,
  setSearchQuery,
}) {
  const [sortBy, setSortBy] = useState('popular') // 'popular' | 'price-asc' | 'price-desc'

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let result = [...products]

    // Category filter
    if (selectedCollection && selectedCollection !== 'all') {
      result = result.filter((p) => p.category === selectedCollection)
    }

    // Search query filter
    // Sản phẩm lấy từ backend có thể thiếu một số trường (vd: categoryName),
    // nên luôn ép về chuỗi rỗng để không bị crash (trắng màn hình) khi tìm kiếm.
    // Bỏ dấu tiếng Việt để gõ "tra sua" vẫn tìm ra "Trà Sữa".
    const normalize = (s) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
    if ((searchQuery || '').trim()) {
      const q = normalize(searchQuery.trim())
      const collectionName = (p) => BRAND_COLLECTIONS.find((c) => c.id === p.category)?.name
      result = result.filter((p) =>
        [p.name, p.description, p.origin, p.categoryName, collectionName(p)].some((field) =>
          normalize(field).includes(q)
        )
      )
    }

    // Sorting
    if (sortBy === 'price-asc') {
      result.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'popular') {
      result.sort((a, b) => (b.isSignature ? 1 : 0) - (a.isSignature ? 1 : 0))
    }

    // Món tạm hết hàng luôn xếp cuối để khách thấy món còn phục vụ trước
    result.sort((a, b) => (isProductAvailable(a) ? 0 : 1) - (isProductAvailable(b) ? 0 : 1))

    return result
  }, [products, selectedCollection, searchQuery, sortBy])

  const getBadgeClass = (type) => {
    switch (type) {
      case 'orange':
        return 'mv-badge-orange'
      case 'green':
        return 'mv-badge-green'
      case 'brown':
        return 'mv-badge-brown'
      default:
        return 'mv-badge-orange'
    }
  }

  return (
    <section id="menu-section" className="py-16 md:py-24 bg-[#FAF5ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF4E5] text-[#FF9011] text-xs font-bold uppercase mb-2">
            <span>🧋</span>
            <span>Thực Đơn Thủ Công</span>
          </div>
          <h2
            className="text-3xl sm:text-5xl font-extrabold text-[#241810]"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            Món Ngon <span className="text-[#FF9011]">Đang Vào Mùa</span>
          </h2>
          <p className="text-sm sm:text-base text-[#726257] mt-2">
            Pha chế tươi mới theo từng mẻ nhỏ, cam kết giữ trọn hương vị mộc mạc thanh sạch.
          </p>
        </div>

        {/* Controls Bar: Category Pills + Search + Sort */}
        <div className="flex flex-col gap-4 mb-10">
          
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {BRAND_COLLECTIONS.map((col) => {
              const isActive = selectedCollection === col.id
              return (
                <button
                  key={col.id}
                  onClick={() => setSelectedCollection(col.id)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-[#FF9011] text-white shadow-sm'
                      : 'bg-white text-[#241810] border border-[#EADBCC] hover:bg-[#FFF4E5] hover:text-[#FF9011]'
                  }`}
                  style={{ fontFamily: "'Baloo 2', cursive" }}
                >
                  <span>{col.icon}</span>
                  <span>{col.name}</span>
                </button>
              )
            })}
          </div>

          {/* Search & Sort Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <input
                id="mv-menu-search"
                type="text"
                placeholder="Tìm món, vùng nguyên liệu, trà..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#EADBCC] text-sm text-[#241810] placeholder-[#726257]/60 focus:outline-none focus:border-[#FF9011] focus:ring-1 focus:ring-[#FF9011]"
              />
              <svg
                className="w-4 h-4 text-[#726257] absolute left-3.5 top-1/2 -translate-y-1/2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#726257] hover:text-[#241810]"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort & Count */}
            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto text-xs text-[#726257]">
              <span>Hiển thị <strong>{filteredProducts.length}</strong> món</span>
              <div className="flex items-center gap-1.5">
                <span className="hidden sm:inline">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-white border border-[#EADBCC] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#241810] focus:outline-none focus:border-[#FF9011]"
                >
                  <option value="popular">Nổi bật nhất</option>
                  <option value="price-asc">Giá thấp đến cao</option>
                  <option value="price-desc">Giá cao đến thấp</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#EADBCC] p-8">
            <div className="text-4xl mb-3">🍃</div>
            <h3 className="text-lg font-bold text-[#241810]">Không tìm thấy thức uống phù hợp</h3>
            <p className="text-sm text-[#726257] mt-1">
              Thử tìm kiếm với từ khóa khác như "nho", "matcha", "bơ", "trân châu"...
            </p>
            <button
              onClick={() => {
                setSearchQuery('')
                setSelectedCollection('all')
              }}
              className="mt-4 px-4 py-2 mv-btn-secondary text-xs"
            >
              Xem tất cả thực đơn
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {filteredProducts.map((product) => {
                const soldOut = !isProductAvailable(product)
                return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  key={product.id}
                  className={`mv-card flex flex-col overflow-hidden group cursor-pointer ${soldOut ? 'opacity-75' : ''}`}
                  onClick={() => onOpenProductDetail(product)}
                >
                  {/* Product Image Frame */}
                  <div className="relative aspect-4/3 bg-[#FAF5ED] overflow-hidden border-b border-[#EADBCC]/60">
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover object-center group-hover:scale-106 transition-transform duration-500 ${soldOut ? 'grayscale' : ''}`}
                    />

                    {/* Lớp phủ tạm hết hàng */}
                    {soldOut && (
                      <div className="absolute inset-0 bg-[#241810]/45 flex items-center justify-center">
                        <span className="px-3 py-1.5 rounded-lg bg-white text-red-600 text-xs font-black uppercase tracking-wider shadow">
                          Tạm hết hàng
                        </span>
                      </div>
                    )}

                    {/* Origin Tag */}
                    <div className="absolute bottom-2.5 left-2.5 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-md text-[10px] font-bold text-[#516537] border border-[#516537]/20 flex items-center gap-1">
                      <span>📍</span>
                      <span>{product.origin}</span>
                    </div>

                    {/* Badge */}
                    {product.badge && (
                      <div className="absolute top-2.5 right-2.5">
                        <span className={`mv-badge ${getBadgeClass(product.badgeType)} shadow-xs text-[10px]`}>
                          {product.badge}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex flex-col flex-grow justify-between">
                    <div>
                      {/* Category Label */}
                      <span className="text-[11px] font-semibold text-[#726257] uppercase tracking-wider">
                        {product.categoryName || BRAND_COLLECTIONS.find((c) => c.id === product.category)?.name || ''}
                      </span>

                      {/* Product Name in Baloo 2 */}
                      <h3
                        className="text-base font-bold text-[#241810] group-hover:text-[#FF9011] transition-colors duration-200 mt-1 line-clamp-1"
                        style={{ fontFamily: "'Baloo 2', cursive" }}
                      >
                        {product.name}
                      </h3>

                      {/* Description */}
                      <p className="text-xs text-[#726257] line-clamp-2 mt-1 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    {/* Footer: Price + Quick Add Button */}
                    <div className="mt-4 pt-3 border-t border-[#EADBCC]/60 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-[#726257]">Giá chỉ từ</span>
                        <div
                          className="text-lg font-extrabold text-[#FF9011] leading-none"
                          style={{ fontFamily: "'Baloo 2', cursive" }}
                        >
                          {product.priceFormatted}
                        </div>
                      </div>

                      {/* Quick Add Button */}
                      {soldOut ? (
                        <span className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-500 border border-gray-200 font-bold text-xs">
                          Hết hàng
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            onAddToCartDirect(product)
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#FFF4E5] hover:bg-[#FF9011] text-[#FF9011] hover:text-white border border-[#FF9011]/30 font-bold text-xs flex items-center gap-1.5 transition-colors duration-200"
                          title="Thêm nhanh vào giỏ"
                        >
                          <span>+ Thêm</span>
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}

      </div>
    </section>
  )
}
