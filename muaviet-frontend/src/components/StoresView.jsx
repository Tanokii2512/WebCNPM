import { useState, useEffect } from 'react'
import { formatHours, storeStatus } from '../data/stores'

export default function StoresView({ stores, reviews = [], onExploreMenu, onSendFeedback }) {
  const [selectedCity, setSelectedCity] = useState('all')
  const [now, setNow] = useState(() => new Date())

  // Cập nhật trạng thái mở/đóng cửa mỗi phút
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  const activeStores = stores.filter((s) => s.isActive)
  const cities = ['all', ...new Set(activeStores.map((s) => s.city))]

  const filteredStores = selectedCity === 'all'
    ? activeStores
    : activeStores.filter((s) => s.city === selectedCity)

  const storeRating = (storeId) => {
    const list = reviews.filter((r) => r.storeId === storeId && !r.hidden)
    return list.length ? { count: list.length, avg: list.reduce((s, r) => s + r.rating, 0) / list.length } : null
  }

  return (
    <div className="py-12 md:py-20 bg-[#FAF5ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF4E5] text-[#FF9011] text-xs font-bold uppercase mb-3">
            <span>📍</span>
            <span>Không Gian Thưởng Trà</span>
          </div>
          <h1
            className="text-3xl sm:text-5xl font-extrabold text-[#241810]"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            Hệ Thống Cửa Hàng <span className="text-[#FF9011]">Mùa Việt</span>
          </h1>
          <p className="text-sm sm:text-base text-[#726257] mt-2">
            Không gian ấm cúng mang âm hưởng làng quê mộc mạc kết hợp sự tiện nghi hiện đại. Ghé thăm Mùa Việt ngay hôm nay!
          </p>
        </div>

        {/* City Filter Tabs */}
        <div className="flex items-center justify-center gap-2 mb-10 overflow-x-auto pb-2">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
                selectedCity === city
                  ? 'bg-[#FF9011] text-white shadow-sm'
                  : 'bg-white text-[#241810] border border-[#EADBCC] hover:bg-[#FFF4E5]'
              }`}
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              {city === 'all' ? 'Tất Cả Thành Phố' : city}
            </button>
          ))}
        </div>

        {/* Store Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {filteredStores.map((store) => (
            <div
              key={store.id}
              className="bg-white rounded-2xl border border-[#EADBCC] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#516537] bg-[#EDF3E8] px-2.5 py-0.5 rounded">
                      {store.city}
                    </span>
                    <h3
                      className="text-xl font-bold text-[#241810] mt-1.5"
                      style={{ fontFamily: "'Baloo 2', cursive" }}
                    >
                      {store.name}
                    </h3>
                  </div>
                  {store.isPopular && (
                    <span className="mv-badge mv-badge-orange text-[10px] shrink-0">
                      Flagship
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-[#726257] my-4">
                  <p className="flex items-center gap-2.5">
                    <span className="text-base">📍</span>
                    <span className="text-[#241810] font-medium">{store.address}</span>
                  </p>
                  <p className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-base">⏰</span>
                    <span>{formatHours(store)}</span>
                    {(() => {
                      const st = storeStatus(store, now)
                      return (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            st.open ? 'bg-[#EDF3E8] text-[#374623]' : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {st.open ? '● ' : '○ '}
                          {st.label}
                        </span>
                      )
                    })()}
                  </p>
                  {storeRating(store.id) && (
                    <p className="flex items-center gap-2.5">
                      <span className="text-base">⭐</span>
                      <span>
                        <strong className="text-[#241810]">{storeRating(store.id).avg.toFixed(1)}</strong>/5 từ{' '}
                        {storeRating(store.id).count} đánh giá
                      </span>
                    </p>
                  )}
                  <p className="flex items-center gap-2.5">
                    <span className="text-base">📞</span>
                    <span className="font-bold text-[#FF9011]">{store.phone}</span>
                  </p>
                </div>

                {/* Amenity Badges */}
                <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-[#EADBCC]/60">
                  {(store.features || []).map((feat, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-[#FAF5ED] text-[#726257] text-[11px] font-medium"
                    >
                      ✓ {feat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-[#EADBCC] flex items-center gap-3">
                <a
                  href={`tel:${store.phone.replace(/\s+/g, '')}`}
                  className="flex-1 py-2.5 rounded-xl border border-[#AA6423] text-[#AA6423] hover:bg-[#F7EFE5] font-bold text-xs text-center transition-colors"
                >
                  📞 Gọi Cửa Hàng
                </a>
                <button
                  onClick={onExploreMenu}
                  className="flex-1 py-2.5 rounded-xl bg-[#FF9011] hover:bg-[#E07A00] text-white font-bold text-xs text-center transition-colors"
                >
                  🛵 Đặt Giao Tận Nơi
                </button>
              </div>
              <button
                onClick={() => onSendFeedback(store.id)}
                className="mt-2 w-full py-2 rounded-xl text-[#726257] hover:text-[#AA6423] hover:bg-[#FAF5ED] font-bold text-xs transition-colors cursor-pointer"
              >
                💬 Góp ý / khiếu nại về chi nhánh này
              </button>
            </div>
          ))}
        </div>

        {/* Franchise / Wholesale Banner */}
        <div className="bg-[#FAF5ED] border-2 border-dashed border-[#AA6423]/50 rounded-2xl p-8 text-center max-w-2xl mx-auto">
          <h3
            className="text-xl font-bold text-[#241810]"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            Hợp Tác Nhượng Quyền & Cung Ứng Nông Sản
          </h3>
          <p className="text-xs sm:text-sm text-[#726257] mt-2 leading-relaxed">
            Bạn muốn đồng hành mang thương hiệu Mùa Việt tới địa phương của bạn, hoặc là nông hộ muốn kết nối vùng trồng?
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
            <span className="font-bold text-[#241810]">Email: <span className="text-[#FF9011]">hopdong@muaviet.vn</span></span>
            <span>•</span>
            <span className="font-bold text-[#241810]">Hotline: <span className="text-[#FF9011]">0908 68 88 99</span></span>
          </div>
        </div>

      </div>
    </div>
  )
}
