import { motion } from 'framer-motion'

export default function CraftSection() {
  const craftPillars = [
    {
      number: '01',
      title: 'Trà Đồi Cao Hái Sớm',
      region: 'Bảo Lộc, Lâm Đồng',
      desc: 'Búp trà một tôm hai lá hái trước khi mặt trời lên rạng. Sao lửa thủ công giữ trọn tầng hương cốm non và hậu ngọt sâu lắng.',
      icon: '🍃',
      color: '#516537',
    },
    {
      number: '02',
      title: 'Phin Rang Mộc Đậm Đà',
      region: 'Buôn Ma Thuột, Đắk Lắk',
      desc: '100% hạt Robusta chín mọng được phơi nắng tự nhiên trên giàn, rang củi mộc không bơ không phụ gia, nhỏ từng giọt phin sánh ngọc.',
      icon: '☕',
      color: '#AA6423',
    },
    {
      number: '03',
      title: 'Trân Châu Thủ Công',
      region: 'Làng nghề Củ Mì Tây Ninh',
      desc: 'Từng hạt trân châu và khoai bi được nhào bột, nặn tròn và luộc tươi mỗi 4 tiếng. Không chất bảo quản, dẻo dai tự nhiên.',
      icon: '🌾',
      color: '#FF9011',
    },
    {
      number: '04',
      title: 'Nông Sản Chín Cây',
      region: 'Khắp Các Vùng Miền Việt Nam',
      desc: 'Xoài cát Hòa Lộc, bơ sáp 034, nhãn xuồng Bạc Liêu, dừa non Bến Tre. Mùa nào thức nấy, hái tận vườn, ép tươi tại quầy.',
      icon: '🥭',
      color: '#E07A00',
    },
  ]

  return (
    <section className="py-20 md:py-28 bg-[#FAF5ED] relative overflow-hidden border-t border-[#EADBCC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EDF3E8] text-[#516537] text-xs font-bold uppercase mb-3">
            <span>🌾</span>
            <span>Triết Lý Thủ Công</span>
          </div>
          <h2
            className="text-3xl sm:text-5xl font-extrabold text-[#241810] leading-tight"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            Hành Trình <span className="text-[#FF9011]">“Chọn Mùa Ngon • Giữ Vị Việt”</span>
          </h2>
          <p className="text-sm sm:text-base text-[#726257] mt-3 leading-relaxed">
            Chúng tôi tin rằng nông sản Việt Nam khi được thu hoạch đúng vụ mùa và chế biến với lòng trân trọng sẽ mang đến hương vị tuyệt vời nhất mà không cần bất kỳ hương liệu nhân tạo nào.
          </p>
        </div>

        {/* Story Grid with Imagery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
          
          {/* Left Imagery Showcase */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden border-2 border-[#EADBCC] shadow-xl aspect-4/3 bg-white">
              <img
                src="/brand/brand-story.jpg"
                alt="Câu chuyện Mùa Việt"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#241810]/70 via-transparent to-transparent flex items-end p-6">
                <div className="text-white">
                  <span className="px-2.5 py-1 rounded bg-[#FF9011] text-xs font-bold">
                    Trực Tiếp Từ Nông Trại
                  </span>
                  <p className="text-lg font-bold mt-2" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    Liên kết bền vững cùng hơn 40 hộ nông dân Việt
                  </p>
                </div>
              </div>
            </div>

            {/* Overlapping Mini Card */}
            <div className="absolute -bottom-6 -right-4 sm:right-6 bg-white p-4 rounded-xl border border-[#EADBCC] shadow-lg max-w-[220px]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#EDF3E8] flex items-center justify-center text-lg text-[#516537]">
                  100%
                </div>
                <div>
                  <p className="text-xs font-bold text-[#241810]">Tươi Mộc Tự Nhiên</p>
                  <p className="text-[11px] text-[#726257]">Cam kết 0 hương liệu hoá học</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Craft Pillars */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {craftPillars.map((pillar) => (
              <motion.div
                key={pillar.number}
                whileHover={{ x: 6 }}
                transition={{ duration: 0.2 }}
                className="p-4 sm:p-5 rounded-xl bg-white border border-[#EADBCC] hover:border-[#FF9011]/60 shadow-xs transition-colors"
              >
                <div className="flex items-start gap-4">
                  <span
                    className="text-2xl font-black shrink-0 text-[#AA6423]"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {pillar.number}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3
                        className="text-base font-bold text-[#241810]"
                        style={{ fontFamily: "'Baloo 2', cursive" }}
                      >
                        {pillar.title}
                      </h3>
                      <span className="text-[11px] text-[#516537] font-semibold bg-[#EDF3E8] px-2 py-0.5 rounded">
                        {pillar.region}
                      </span>
                    </div>
                    <p className="text-xs text-[#726257] mt-1 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

        </div>

        {/* Commitment Banner */}
        <div className="bg-[#241810] text-[#FAF5ED] rounded-2xl p-6 sm:p-10 border border-[#AA6423]/40 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left divide-y md:divide-y-0 md:divide-x divide-white/10">
            <div className="pr-4">
              <span className="text-3xl font-extrabold text-[#FF9011]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                4 Giờ
              </span>
              <p className="text-sm font-bold text-white mt-1">Thay Mới Nước Cốt Trà</p>
              <p className="text-xs text-white/60 mt-1">Không phục vụ trà cũ tồn dư quá 4 tiếng để tránh vị chát gắt.</p>
            </div>
            <div className="pt-6 md:pt-0 md:px-6">
              <span className="text-3xl font-extrabold text-[#516537]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                100%
              </span>
              <p className="text-sm font-bold text-white mt-1">Trái Cây Thật Tươi Sống</p>
              <p className="text-xs text-white/60 mt-1">Cắt gọt và dầm tay mỗi khi có order, giữ trọn enzyme và vitamin tự nhiên.</p>
            </div>
            <div className="pt-6 md:pt-0 md:pl-6">
              <span className="text-3xl font-extrabold text-[#AA6423]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                Eco-Friendly
              </span>
              <p className="text-sm font-bold text-white mt-1">Bao Bì Thân Thiện Môi Trường</p>
              <p className="text-xs text-white/60 mt-1">Ly giấy tráng sáp thực vật, quai vải đay mây tre đan đậm đà hồn quê Việt.</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
