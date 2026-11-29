import React from 'react'

export default function MuaVietLogo({
  variant = 'horizontal', // 'horizontal' | 'vertical' | 'icon'
  colorScheme = 'original', // 'original' | 'white' | 'monochrome'
  size = 'md', // 'sm' | 'md' | 'lg'
  showSlogan = true,
  className = '',
}) {
  const isWhite = colorScheme === 'white'

  // Size mapping
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
  }

  const titleSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
    xl: 'text-4xl',
  }

  const sloganSizes = {
    sm: 'text-[9px]',
    md: 'text-[11px]',
    lg: 'text-xs',
    xl: 'text-sm',
  }

  // Emblem Vector strictly matching Mùa Việt Brand Guideline
  const Emblem = () => (
    <svg
      viewBox="0 0 100 100"
      className={`${iconSizes[size]} shrink-0 transition-transform duration-300 group-hover:scale-105`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Background Circle: 50% Cam (#FF9011) */}
      <circle
        cx="50"
        cy="50"
        r="48"
        fill={isWhite ? '#FFFFFF' : '#FF9011'}
      />

      {/* Coffee bean: 30% Nâu (#AA6423) */}
      <g transform="translate(36, 18)">
        <ellipse
          cx="14"
          cy="15"
          rx="10"
          ry="13"
          transform="rotate(-25 14 15)"
          fill={isWhite ? '#FF9011' : '#AA6423'}
        />
        {/* Coffee bean center groove */}
        <path
          d="M 12 4 Q 15 15 16 26"
          stroke={isWhite ? '#FFFFFF' : '#FAF5ED'}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* Sprouting tea leaf: 20% Xanh lá (#516537) */}
      <path
        d="M 52 14 C 64 12 70 20 67 29 C 58 31 52 24 52 14 Z"
        fill={isWhite ? '#FF9011' : '#516537'}
      />
      <path
        d="M 54 18 Q 60 21 64 26"
        stroke={isWhite ? '#FFFFFF' : '#FAF5ED'}
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Stylized M-hills / tea waves (White) */}
      <path
        d="M 16 58 C 24 45 32 45 40 56 C 45 63 50 63 55 56 C 63 45 71 45 84 58 L 84 88 C 76 96 64 98 50 98 C 36 98 24 96 16 88 Z"
        fill={isWhite ? '#FF9011' : '#FFFFFF'}
      />
      {/* Lower wave depth line */}
      <path
        d="M 22 70 C 30 62 38 62 46 69 C 51 74 54 74 58 69 C 66 62 74 62 80 70"
        stroke={isWhite ? '#FFFFFF' : '#FF9011'}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )

  if (variant === 'icon') {
    return <Emblem />
  }

  return (
    <div
      className={`inline-flex items-center ${
        variant === 'vertical' ? 'flex-col text-center gap-2' : 'flex-row text-left gap-3'
      } ${className}`}
    >
      <Emblem />

      <div className="flex flex-col leading-tight select-none">
        {/* Brand Name in Baloo 2 */}
        <div
          className={`font-extrabold tracking-tight ${titleSizes[size]}`}
          style={{ fontFamily: "'Baloo 2', cursive, sans-serif" }}
        >
          <span className={isWhite ? 'text-white' : 'text-[#FF9011]'}>Mùa </span>
          <span className={isWhite ? 'text-white' : 'text-[#FF9011]'}>Vi</span>
          {/* Green accent dot for "ệ" as specified in Brand Guidelines */}
          <span className="relative inline-block">
            <span className={isWhite ? 'text-white' : 'text-[#FF9011]'}>ệ</span>
            {!isWhite && (
              <span className="absolute bottom-[2px] left-[50%] -translate-x-1/2 w-[4px] h-[4px] rounded-full bg-[#516537]" />
            )}
          </span>
          <span className={isWhite ? 'text-white' : 'text-[#FF9011]'}>t</span>
        </div>

        {/* Slogan in Be Vietnam Pro */}
        {showSlogan && (
          <span
            className={`font-medium tracking-normal ${sloganSizes[size]} ${
              isWhite ? 'text-white/80' : 'text-[#241810]/75'
            }`}
            style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}
          >
            chọn mùa ngon • giữ vị Việt
          </span>
        )}
      </div>
    </div>
  )
}
