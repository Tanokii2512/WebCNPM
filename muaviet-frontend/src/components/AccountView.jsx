import { useState } from 'react'
import { REWARDS, TIERS, VND_PER_POINT, POINTS_PER_REVIEW, orderPoints } from '../data/loyalty'
import { countUserVoucherUses } from '../data/vouchers'
import { FEEDBACK_STATUS, FEEDBACK_TYPES } from '../data/feedback'
import { BIRTHDAY_DISCOUNT, isBirthdayMonth, birthdayCode } from '../data/promotions'

const TABS = [
  { id: 'points', label: '⭐ Điểm & Đổi quà' },
  { id: 'profile', label: '👤 Hồ sơ' },
  { id: 'feedback', label: '💬 Phản hồi của tôi' },
]

const fmtDate = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })

export default function AccountView({
  initialTab = 'points',
  currentUser,
  loyalty,
  myOrders,
  myRedemptions,
  myFeedbacks,
  vouchers,
  stores,
  onRedeem,
  onUpdateProfile,
  onOpenFeedback,
  onOpenAuth,
  onCopyCode,
}) {
  const [tab, setTab] = useState(initialTab)
  const [fullName, setFullName] = useState(currentUser?.fullName || '')
  const [address, setAddress] = useState(currentUser?.address || '')
  const [birthday, setBirthday] = useState(currentUser?.birthday || '')
  const [profileMsg, setProfileMsg] = useState(null)

  if (!currentUser) {
    return (
      <div className="py-16 bg-[#FAF5ED] min-h-[60vh]">
        <div className="max-w-md mx-auto px-4 bg-white rounded-2xl border border-[#EADBCC] p-8 text-center">
          <div className="text-4xl mb-2">⭐</div>
          <p className="text-sm text-[#726257] mb-4">Đăng nhập để tích điểm, đổi quà và nhận ưu đãi sinh nhật.</p>
          <button onClick={onOpenAuth} className="px-6 py-2.5 mv-btn-primary text-sm cursor-pointer">
            Đăng Nhập / Đăng Ký
          </button>
        </div>
      </div>
    )
  }

  const today = new Date().toISOString().slice(0, 10)
  const { balance, earned, spent, pending, tier, nextTier, fromOrders, fromReviews } = loyalty
  const progress = nextTier ? Math.min(100, ((earned - tier.min) / (nextTier.min - tier.min)) * 100) : 100

  const pointHistory = [
    ...myOrders
      .filter((o) => orderPoints(o) > 0)
      .map((o) => ({ key: o.id, date: o.createdAtISO || null, label: `Đơn ${o.id} (${o.createdAt})`, delta: orderPoints(o) })),
    ...myRedemptions.map((r) => ({ key: r.id, date: r.createdAt, label: `Đổi quà: ${r.rewardName}`, delta: -r.cost })),
  ].sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1))

  const handleSaveProfile = (e) => {
    e.preventDefault()
    const res = onUpdateProfile({ fullName: fullName.trim() || currentUser.fullName, address, ...(birthday && !currentUser.birthday && { birthday }) })
    setProfileMsg(res.ok ? { type: 'ok', text: 'Đã lưu thông tin tài khoản.' } : { type: 'err', text: res.error })
  }

  return (
    <div className="py-10 md:py-14 bg-[#FAF5ED] min-h-[60vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#241810] mb-5" style={{ fontFamily: "'Baloo 2', cursive" }}>
          Tài Khoản <span className="text-[#FF9011]">Thành Viên</span>
        </h1>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                tab === t.id ? 'bg-[#FF9011] text-white' : 'bg-white border border-[#EADBCC] text-[#241810] hover:bg-[#FFF4E5]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'points' && (
          <div className="space-y-5">
            {/* Thẻ thành viên */}
            <div className="rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-[#FF9011] to-[#AA6423] text-white shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-white/80">Hạng thành viên</p>
                  <p className="text-2xl font-extrabold" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    {tier.icon} {tier.name}
                  </p>
                  <p className="text-xs text-white/85 mt-0.5">{currentUser.fullName}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/80">Điểm khả dụng</p>
                  <p className="text-4xl font-black leading-none" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    {balance}
                  </p>
                  {pending > 0 && <p className="text-[11px] text-white/85 mt-1">+{pending} điểm chờ đơn hoàn thành</p>}
                </div>
              </div>
              <div className="mt-4">
                <div className="h-2 rounded-full bg-white/25 overflow-hidden">
                  <div className="h-full bg-white rounded-full" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-[11px] text-white/90 mt-1.5">
                  {nextTier
                    ? `Tích thêm ${nextTier.min - earned} điểm để lên hạng ${nextTier.icon} ${nextTier.name}`
                    : 'Bạn đã đạt hạng cao nhất — cảm ơn bạn đã đồng hành cùng Mùa Việt!'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label: 'Tổng tích lũy', value: earned, sub: `${fromOrders} từ đơn • ${fromReviews} từ đánh giá` },
                { label: 'Đã đổi quà', value: spent, sub: `${myRedemptions.length} lượt đổi` },
                { label: 'Quy đổi', value: `${VND_PER_POINT / 1000}k`, sub: `= 1 điểm • đánh giá +${POINTS_PER_REVIEW}` },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-xl border border-[#EADBCC] p-3">
                  <p className="text-[11px] text-[#726257] font-semibold">{s.label}</p>
                  <p className="text-xl font-extrabold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    {s.value}
                  </p>
                  <p className="text-[10px] text-[#726257]">{s.sub}</p>
                </div>
              ))}
            </div>

            {isBirthdayMonth(currentUser) && (
              <div className="p-4 rounded-2xl bg-[#FFF4E5] border border-[#FF9011]/40 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#241810]">
                  🎂 <strong>Tháng sinh nhật của bạn!</strong> Nhập mã để được giảm {BIRTHDAY_DISCOUNT}% cho 1 đơn.
                </p>
                <button
                  onClick={() => onCopyCode(birthdayCode())}
                  className="px-3 py-1.5 rounded-lg border-2 border-dashed border-[#FF9011] font-mono font-extrabold text-[#FF9011] cursor-pointer"
                >
                  {birthdayCode()}
                </button>
              </div>
            )}

            {/* Đổi quà */}
            <div className="bg-white rounded-2xl border border-[#EADBCC] p-5">
              <h2 className="text-lg font-extrabold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
                🎁 Đổi Điểm Lấy Ưu Đãi & Quà
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {REWARDS.map((r) => {
                  const enough = balance >= r.cost
                  return (
                    <div key={r.id} className="p-4 rounded-xl border border-[#EADBCC] bg-[#FAF5ED]/60 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-2xl">{r.icon}</p>
                        <p className="font-bold text-sm text-[#241810] mt-1">{r.name}</p>
                        <p className="text-[11px] text-[#726257]">{r.desc}</p>
                      </div>
                      <button
                        onClick={() => {
                          if (window.confirm(`Dùng ${r.cost} điểm để đổi "${r.name}"?`)) onRedeem(r)
                        }}
                        disabled={!enough}
                        className="w-full py-2 rounded-lg text-xs font-bold cursor-pointer bg-[#516537] text-white hover:bg-[#374623] disabled:bg-[#EADBCC] disabled:text-[#726257] disabled:cursor-not-allowed"
                      >
                        {enough ? `Đổi ${r.cost} điểm` : `Cần ${r.cost} điểm (thiếu ${r.cost - balance})`}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Quà đã đổi */}
            {myRedemptions.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#EADBCC] p-5">
                <h2 className="text-lg font-extrabold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  🎟️ Quà Của Tôi
                </h2>
                <div className="space-y-2">
                  {myRedemptions.map((r) => {
                    const v = vouchers.find((x) => x.code === r.voucherCode)
                    const used = countUserVoucherUses(myOrders, currentUser.id, r.voucherCode) > 0
                    const expired = v?.validTo && today > v.validTo
                    const status = used ? 'Đã sử dụng' : expired ? 'Đã hết hạn' : `Còn hạn đến ${v?.validTo?.split('-').reverse().join('/')}`
                    return (
                      <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[#EADBCC] text-xs">
                        <div>
                          <p className="font-bold text-[#241810]">{r.rewardName}</p>
                          <p className={used || expired ? 'text-[#726257]' : 'text-[#516537] font-semibold'}>{status}</p>
                        </div>
                        <button
                          onClick={() => onCopyCode(r.voucherCode)}
                          disabled={used || expired}
                          className="px-3 py-1.5 rounded-lg border-2 border-dashed border-[#FF9011] font-mono font-extrabold text-[#FF9011] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Bấm để chép mã"
                        >
                          {r.voucherCode}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Lịch sử điểm & hạng */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#EADBCC] p-5">
                <h2 className="text-base font-extrabold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  Lịch Sử Điểm
                </h2>
                {pointHistory.length === 0 ? (
                  <p className="text-xs text-[#726257]">Chưa có biến động. Điểm được cộng khi đơn hàng hoàn thành.</p>
                ) : (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 text-xs">
                    {pointHistory.map((h) => (
                      <div key={h.key} className="flex justify-between gap-2 py-1 border-b border-[#EADBCC]/60 last:border-0">
                        <span className="text-[#241810]">{h.label}</span>
                        <span className={`font-bold shrink-0 ${h.delta > 0 ? 'text-[#516537]' : 'text-[#AA6423]'}`}>
                          {h.delta > 0 ? '+' : ''}
                          {h.delta}
                        </span>
                      </div>
                    ))}
                    {fromReviews > 0 && (
                      <div className="flex justify-between gap-2 py-1">
                        <span className="text-[#241810]">Thưởng đánh giá sản phẩm</span>
                        <span className="font-bold text-[#516537]">+{fromReviews}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="bg-white rounded-2xl border border-[#EADBCC] p-5">
                <h2 className="text-base font-extrabold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  Các Hạng Thành Viên
                </h2>
                <div className="space-y-2 text-xs">
                  {TIERS.map((t) => (
                    <div
                      key={t.id}
                      className={`p-2.5 rounded-lg border ${t.id === tier.id ? 'border-[#FF9011] bg-[#FFF4E5]' : 'border-[#EADBCC]'}`}
                    >
                      <p className="font-bold text-[#241810]">
                        {t.icon} {t.name} <span className="font-normal text-[#726257]">— từ {t.min} điểm tích lũy</span>
                      </p>
                      <p className="text-[#726257]">{t.perk}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-[#EADBCC] p-5 sm:p-6 space-y-4 max-w-xl text-sm">
            <label className="block">
              <span className="block text-xs text-[#726257] mb-1">Họ và tên</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-[#726257] mb-1">Số điện thoại (dùng để đăng nhập)</span>
              <input value={currentUser.phone} disabled className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] bg-[#FAF5ED] text-[#726257]" />
            </label>
            <label className="block">
              <span className="block text-xs text-[#726257] mb-1">Địa chỉ giao hàng mặc định</span>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] focus:outline-none focus:border-[#FF9011]"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-[#726257] mb-1">
                Ngày sinh {currentUser.birthday ? '(đã xác nhận — liên hệ hotline nếu cần sửa)' : '(chỉ khai báo 1 lần)'}
              </span>
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                disabled={!!currentUser.birthday}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] focus:outline-none focus:border-[#FF9011] disabled:bg-[#FAF5ED] disabled:text-[#726257]"
              />
              <span className="block text-[11px] text-[#516537] mt-1">
                🎂 Nhận voucher giảm {BIRTHDAY_DISCOUNT}% trong tháng sinh nhật.
              </span>
            </label>
            {profileMsg && (
              <p className={`text-xs font-semibold ${profileMsg.type === 'ok' ? 'text-[#516537]' : 'text-red-600'}`}>{profileMsg.text}</p>
            )}
            <button type="submit" className="px-6 py-2.5 mv-btn-primary text-sm cursor-pointer">
              Lưu Thông Tin
            </button>
          </form>
        )}

        {tab === 'feedback' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#726257]">Theo dõi các góp ý, khiếu nại bạn đã gửi và phản hồi từ cửa hàng.</p>
              <button onClick={() => onOpenFeedback()} className="px-4 py-2 mv-btn-primary text-xs cursor-pointer">
                + Gửi phản hồi mới
              </button>
            </div>
            {myFeedbacks.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EADBCC] p-8 text-center text-sm text-[#726257]">
                Bạn chưa gửi phản hồi nào.
              </div>
            ) : (
              myFeedbacks.map((f) => {
                const st = FEEDBACK_STATUS[f.status]
                const store = stores.find((s) => s.id === f.storeId)
                return (
                  <div key={f.id} className="bg-white rounded-2xl border border-[#EADBCC] p-5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EADBCC]">
                      <p className="font-bold text-[#241810]">
                        {FEEDBACK_TYPES[f.type].icon} {FEEDBACK_TYPES[f.type].label} • {f.topic}
                      </p>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.color}`}>{st.label}</span>
                    </div>
                    <p className="text-[11px] text-[#726257] mt-2">
                      {store?.name || 'Chi nhánh'} {f.orderId && `• Đơn ${f.orderId}`} • {fmtDate(f.createdAt)}
                    </p>
                    <p className="text-[#241810] mt-1.5 whitespace-pre-line">{f.content}</p>
                    {f.reply && (
                      <div className="mt-3 p-3 rounded-xl bg-[#EDF3E8] border border-[#516537]/20 text-xs">
                        <p className="font-bold text-[#374623]">Mùa Việt phản hồi • {fmtDate(f.reply.at)}</p>
                        <p className="text-[#241810] mt-0.5 whitespace-pre-line">{f.reply.text}</p>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    </div>
  )
}
