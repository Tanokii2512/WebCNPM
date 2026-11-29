import React from 'react'
import { motion } from 'framer-motion'
import MuaVietLogo from './MuaVietLogo'

export default function AboutView({ onExploreMenu }) {
  const farmRegions = [
    {
      region: 'Bảo Lộc (Lâm Đồng)',
      altitude: '800m - 1.000m',
      crop: 'Trà Oolong & Trà Lài Mộc',
      image: '/brand/banner-mua-tra-ngon.png',
      desc: 'Nơi mây mù bao phủ quanh năm giúp lá trà tích tụ hàm lượng theanine cao, tạo nên vị ngọt êm dịu không gắt chát.',
    },
    {
      region: 'Buôn Ma Thuột (Đắk Lắk)',
      altitude: '500m',
      crop: 'Cà Phê Robusta Sẻ & Bơ Sáp 034',
      image: '/brand/phin-bo-dua-non.jpg',
      desc: 'Đất đỏ bazan màu mỡ tạo nên những hạt Robusta đậm chất, kết hợp bơ sáp béo ngậy tạo nên ly Phin Bơ độc bản.',
    },
    {
      region: 'Bến Tre & Miền Tây',
      altitude: 'Phù Sa Ven Sông',
      crop: 'Dừa Non, Xoài Cát, Nhãn Xuồng',
      image: '/brand/tra-trai-cay-trio.jpg',
      desc: 'Những dòng sông chở nặng phù sa nuôi dưỡng dừa nạo béo bùi và những thức quả chín cây thơm ngọt lịm.',
    },
  ]

  const colorMeanings = [
    {
      name: '50% SẮC CAM (PANTONE 1505 C)',
      color: '#FF9011',
      title: 'Nhiệt Huyết & Ánh Nắng Nhiệt Đới',
      desc: 'Biểu trưng cho năng lượng tươi trẻ, nụ cười hiếu khách của người Việt và sắc màu rực rỡ của những quả chín vào vụ mùa.',
    },
    {
      name: '30% SẮC NÂU (PANTONE 471 C)',
      color: '#AA6423',
      title: 'Đất Mẹ & Hương Cà Phê Mộc',
      desc: 'Tượng trưng cho sự trầm ấm, thổ nhưỡng bazan đại ngàn và giọt cà phê phin nhỏ chậm rãi qua bao thế hệ.',
    },
    {
      name: '20% SẮC XANH LÁ (PANTONE P 159-8 C)',
      color: '#516537',
      title: 'Đồi Trà Tươi & Phát Triển Bền Vững',
      desc: 'Đại diện cho búp trà tươi mát sớm mai, cam kết thuần nông nghiệp tự nhiên và lối sống xanh bảo vệ môi trường.',
    },
  ]

  return (
    <div className="py-12 md:py-20 bg-[#FAF5ED]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Hero Banner */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EDF3E8] text-[#516537] text-xs font-bold uppercase mb-3">
            <span>🌿</span>
            <span>Câu Chuyện Thương Hiệu</span>
          </div>
          <h1
            className="text-4xl sm:text-6xl font-extrabold text-[#241810] leading-tight mb-4"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            Sinh Ra Từ Lòng <span className="text-[#FF9011]">Đất Mẹ Việt Nam</span>
          </h1>
          <p className="text-base sm:text-lg text-[#726257] leading-relaxed">
            Mùa Việt được ấp ủ từ niềm tự hào vô tận về nguồn nông sản trù phú của quê hương. Chúng tôi kể câu chuyện bốn mùa qua từng giọt trà, hạt cà phê và viên trân châu thủ công.
          </p>
        </div>

        {/* Brand Guideline Color Philosophy Section */}
        <div className="mb-20">
          <div className="text-center mb-10">
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#241810]"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Hệ Màu Nhận Diện — Tinh Thần Mùa Việt
            </h2>
            <p className="text-xs sm:text-sm text-[#726257] mt-1">
              Quy chuẩn nhận diện thương hiệu theo Brand Guideline V1.0
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {colorMeanings.map((c, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#EADBCC] p-6 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    className="h-20 rounded-xl mb-4 flex items-center justify-center text-white font-mono font-bold text-xs shadow-inner"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.color}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#726257] block">
                    {c.name}
                  </span>
                  <h3
                    className="text-lg font-bold text-[#241810] mt-1"
                    style={{ fontFamily: "'Baloo 2', cursive" }}
                  >
                    {c.title}
                  </h3>
                  <p className="text-xs text-[#726257] mt-2 leading-relaxed">
                    {c.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Origin Journey 3 Regions */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <span className="text-xs font-bold text-[#FF9011] uppercase tracking-wider">
              Vùng Nguyên Liệu
            </span>
            <h2
              className="text-3xl sm:text-4xl font-extrabold text-[#241810] mt-1"
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              Hành Trình Tìm Kiếm Hương Vị Bản Địa
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {farmRegions.map((f, i) => (
              <div
                key={i}
                className="mv-card overflow-hidden flex flex-col bg-white"
              >
                <div className="aspect-16/10 bg-[#FAF5ED] overflow-hidden relative">
                  <img
                    src={f.image}
                    alt={f.region}
                    className="w-full h-full object-cover object-center"
                  />
                  <span className="absolute bottom-2.5 left-2.5 bg-white/95 px-2.5 py-1 rounded text-[11px] font-bold text-[#516537] border border-[#516537]/20">
                    Độ cao: {f.altitude}
                  </span>
                </div>
                <div className="p-5 flex flex-col flex-grow justify-between">
                  <div>
                    <h3
                      className="text-xl font-bold text-[#241810]"
                      style={{ fontFamily: "'Baloo 2', cursive" }}
                    >
                      {f.region}
                    </h3>
                    <p className="text-xs font-bold text-[#FF9011] mt-0.5">{f.crop}</p>
                    <p className="text-xs text-[#726257] mt-2 leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mission & Founders Quote */}
        <div className="bg-white rounded-3xl border border-[#EADBCC] p-8 sm:p-14 shadow-md max-w-4xl mx-auto text-center relative overflow-hidden">
          <div className="w-16 h-16 rounded-full bg-[#FFF4E5] mx-auto flex items-center justify-center text-3xl mb-4">
            🌾
          </div>
          <blockquote
            className="text-xl sm:text-2xl font-bold text-[#241810] leading-relaxed mb-6"
            style={{ fontFamily: "'Baloo 2', cursive" }}
          >
            "Chúng tôi không chạy theo các loại siro công nghiệp có sẵn. Mùa Việt chọn con đường gập ghềnh hơn: lặn lội tới từng vườn cây, đợi từng vụ mùa chín tới, và tỉ mẩn nhào nặn từng hạt trân châu. Bởi vì vị ngon chân thực nhất luôn bắt đầu từ sự mộc mạc."
          </blockquote>
          <div className="flex flex-col items-center">
            <span className="font-extrabold text-sm text-[#FF9011]">Đội ngũ Sáng lập Mùa Việt</span>
            <span className="text-xs text-[#726257] mt-0.5">Sài Gòn, 2026</span>
          </div>

          <div className="mt-8 pt-8 border-t border-[#EADBCC] flex justify-center">
            <button
              onClick={onExploreMenu}
              className="px-8 py-3.5 mv-btn-primary flex items-center gap-2"
            >
              <span>Thưởng Thức Thực Đơn Mùa Việt</span>
              <span>→</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
