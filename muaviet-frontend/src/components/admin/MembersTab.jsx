import { useState, useEffect, useMemo } from 'react'
import { listCustomers } from '../../auth/auth'
import { computeLoyalty, TIERS } from '../../data/loyalty'
import { getHolidayWindows, isBirthdayMonth, birthdayCode, BIRTHDAY_DISCOUNT, LEAD_DAYS } from '../../data/promotions'
import { countUserVoucherUses } from '../../data/vouchers'
import { communityApi, apiRequest } from '../../services/api'

const EMPTY_ANN = { title: '', body: '', icon: '📣', voucherCode: '', startDate: '', endDate: '' }
const inputClass =
  'w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]'
const dmy = (d) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

// SCRUM-27 / 28 / 29 — phía quản trị: điểm thành viên, lịch sử đổi quà, thông báo khuyến mãi
export default function MembersTab({ orders, vouchers, shared }) {
  const { redemptions, reviews, announcements, setAnnouncements } = shared
  const [customers, setCustomers] = useState([])
  const [loadingMembers, setLoadingMembers] = useState(true)
  const [form, setForm] = useState(EMPTY_ANN)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  // Nạp danh sách khách hàng từ Backend API (bảng users)
  useEffect(() => {
    let active = true
    setLoadingMembers(true)
    listCustomers()
      .then((list) => {
        if (active) setCustomers(Array.isArray(list) ? list : [])
      })
      .catch((err) => {
        console.error('Lỗi tải danh sách thành viên:', err)
      })
      .finally(() => {
        if (active) setLoadingMembers(false)
      })
    return () => {
      active = false
    }
  }, [])

  const members = useMemo(
    () =>
      customers
        .map((u) => ({ ...u, loyalty: computeLoyalty(u.id, { orders, redemptions, reviews }) }))
        .sort((a, b) => b.loyalty.earned - a.loyalty.earned),
    [customers, orders, redemptions, reviews]
  )

  const q = search.trim().toLowerCase()
  const shownMembers = members.filter((m) => !q || m.fullName.toLowerCase().includes(q) || (m.phone || '').includes(q))
  const birthdayMembers = members.filter((m) => isBirthdayMonth(m))
  const holidays = getHolidayWindows().slice(0, 6)

  const handleCreate = async (e) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    if (form.title.trim().length < 5) return setError('Tiêu đề tối thiểu 5 ký tự.')
    if (form.body.trim().length < 10) return setError('Nội dung tối thiểu 10 ký tự.')
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      return setError('Ngày bắt đầu phải trước ngày kết thúc.')
    }
    const code = form.voucherCode.trim().toUpperCase()
    if (code && !vouchers.some((v) => v.code === code)) {
      return setError(`Mã ${code} chưa tồn tại — hãy tạo ở tab Mã Khuyến Mãi trước.`)
    }

    setSubmitting(true)
    try {
      const created = await communityApi.createAnnouncement({
        title: form.title.trim(),
        body: form.body.trim(),
        icon: form.icon || '📣',
        voucherCode: code || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        active: true,
      })
      setAnnouncements((prev) => [created, ...prev])
      setForm(EMPTY_ANN)
    } catch (err) {
      setError(err.message || 'Không thể đăng thông báo.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleAnnouncement = async (ann) => {
    try {
      const updated = await communityApi.updateAnnouncement(ann.id, {
        ...ann,
        active: !ann.active,
      })
      setAnnouncements((prev) => prev.map((x) => (x.id === ann.id ? updated : x)))
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật trạng thái thông báo.')
    }
  }

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm('Xóa thông báo này?')) return
    try {
      await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' })
      setAnnouncements((prev) => prev.filter((x) => x.id !== id))
    } catch (err) {
      window.alert(err.message || 'Không thể xóa thông báo.')
    }
  }

  return (
    <div className="space-y-5">
      {/* Thông báo khuyến mãi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleCreate} className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs space-y-3 text-xs">
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            📣 Gửi Thông Báo Khuyến Mãi
          </h3>
          <p className="text-[#726257] -mt-2">Hiển thị trong chuông 🔔 của mọi khách hàng trong khoảng ngày đã chọn.</p>
          <div className="grid grid-cols-[64px_1fr] gap-2">
            <label className="block">
              <span className="block font-bold mb-1">Icon</span>
              <input value={form.icon} maxLength={2} onChange={(e) => setForm({ ...form, icon: e.target.value })} className={`${inputClass} text-center text-base`} />
            </label>
            <label className="block">
              <span className="block font-bold mb-1">Tiêu đề *</span>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} placeholder="Mua 2 tặng 1 cuối tuần" />
            </label>
          </div>
          <label className="block">
            <span className="block font-bold mb-1">Nội dung *</span>
            <textarea rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Gắn mã voucher (không bắt buộc)</span>
            <select value={form.voucherCode} onChange={(e) => setForm({ ...form, voucherCode: e.target.value })} className={inputClass}>
              <option value="">— Không gắn mã —</option>
              {vouchers
                .filter((v) => v.active && !v.ownerId)
                .map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.code} — {v.desc}
                  </option>
                ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block font-bold mb-1">Từ ngày</span>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
            </label>
            <label className="block">
              <span className="block font-bold mb-1">Đến ngày</span>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={inputClass} />
            </label>
          </div>
          {error && <p className="text-red-600 font-semibold">{error}</p>}
          <button type="submit" disabled={submitting} className="w-full py-2.5 mv-btn-primary text-xs cursor-pointer disabled:opacity-60">
            {submitting ? 'Đang đăng...' : 'Đăng thông báo'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs text-xs">
          <h3 className="text-base font-bold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
            Thông báo đã đăng ({announcements.length})
          </h3>
          {announcements.length === 0 ? (
            <p className="text-[#726257]">Chưa có thông báo nào. Ưu đãi ngày lễ & sinh nhật vẫn được gửi tự động.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {announcements.map((a) => (
                <div key={a.id} className={`p-3 rounded-xl border ${a.active ? 'border-[#EADBCC]' : 'border-dashed border-gray-300 opacity-60'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#241810]">
                      {a.icon} {a.title}
                    </p>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => handleToggleAnnouncement(a)}
                        className={`px-2 py-0.5 rounded-full font-bold cursor-pointer ${a.active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}
                      >
                        {a.active ? 'Đang hiện' : 'Đã ẩn'}
                      </button>
                      <button
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 font-bold cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                  <p className="text-[#726257] mt-0.5">{a.body}</p>
                  <p className="text-[10px] text-[#726257] mt-1">
                    {a.voucherCode && <>Mã: <strong className="text-[#FF9011]">{a.voucherCode}</strong> • </>}
                    {a.startDate || a.endDate ? `${a.startDate || '…'} → ${a.endDate || '…'}` : 'Không giới hạn thời gian'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lịch ưu đãi tự động */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs text-xs">
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            🎉 Lịch Khuyến Mãi Ngày Lễ (tự động)
          </h3>
          <p className="text-[#726257] mb-3">Mã mở từ {LEAD_DAYS} ngày trước ngày lễ, mỗi tài khoản dùng 1 lần.</p>
          <div className="space-y-1.5">
            {holidays.map((h) => (
              <div key={h.code} className={`flex items-center justify-between gap-2 p-2.5 rounded-lg ${h.active ? 'bg-[#FFF4E5] border border-[#FF9011]/40' : 'bg-[#FAF5ED]'}`}>
                <span>
                  {h.icon} <strong className="text-[#241810]">{h.name}</strong> — {dmy(h.end)}
                  <span className="block text-[10px] text-[#726257]">
                    Giảm {h.discount}%{h.minOrder ? ` • đơn từ ${h.minOrder.toLocaleString('vi-VN')}đ` : ''} • dùng {orders.filter((o) => o.voucherCode === h.code && o.status !== 'cancelled').length} lượt
                  </span>
                </span>
                <span className="text-right shrink-0">
                  <span className="font-mono font-extrabold text-[#FF9011] block">{h.code}</span>
                  <span className={`text-[10px] font-bold ${h.active ? 'text-green-700' : 'text-[#726257]'}`}>
                    {h.active ? '● Đang chạy' : `Còn ${h.daysLeft} ngày`}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs text-xs">
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            🎂 Sinh Nhật Trong Tháng ({birthdayMembers.length})
          </h3>
          <p className="text-[#726257] mb-3">
            Khách tự nhận mã <strong className="text-[#FF9011]">{birthdayCode()}</strong> (giảm {BIRTHDAY_DISCOUNT}%) trong chuông thông báo.
          </p>
          {birthdayMembers.length === 0 ? (
            <p className="text-[#726257]">Không có khách nào sinh nhật tháng này.</p>
          ) : (
            <div className="space-y-1.5">
              {birthdayMembers.map((m) => (
                <div key={m.id} className="flex justify-between gap-2 p-2.5 rounded-lg bg-[#FAF5ED]">
                  <span>
                    <strong className="text-[#241810]">{m.fullName}</strong> • {m.phone}
                    <span className="block text-[10px] text-[#726257]">Ngày sinh {m.birthday.split('-').reverse().join('/')}</span>
                  </span>
                  <span className={`font-bold shrink-0 ${countUserVoucherUses(orders, m.id, birthdayCode()) ? 'text-green-700' : 'text-amber-700'}`}>
                    {countUserVoucherUses(orders, m.id, birthdayCode()) ? '✓ Đã dùng quà' : 'Chưa dùng'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Thành viên & điểm */}
      <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xs overflow-hidden">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EADBCC]">
          <div>
            <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
              ⭐ Thành Viên & Điểm Tích Lũy ({members.length})
            </h3>
            <p className="text-xs text-[#726257]">
              {TIERS.map((t) => `${t.icon} ${t.name}: ${members.filter((m) => m.loyalty.tier.id === t.id).length}`).join(' • ')}
            </p>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên / SĐT..."
            className="px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#FAF5ED] text-[#726257] uppercase text-[11px] font-bold text-right">
                <th className="py-3 px-4 text-left">Khách hàng</th>
                <th className="py-3 px-3 text-left">Hạng</th>
                <th className="py-3 px-3">Tích lũy</th>
                <th className="py-3 px-3">Đã đổi</th>
                <th className="py-3 px-3">Khả dụng</th>
                <th className="py-3 px-4">Chờ cộng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EADBCC]/60 text-right">
              {loadingMembers ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#726257]">
                    Đang tải danh sách thành viên...
                  </td>
                </tr>
              ) : shownMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#726257]">
                    Chưa có khách hàng đăng ký.
                  </td>
                </tr>
              ) : (
                shownMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF5ED]/50">
                    <td className="py-3 px-4 text-left">
                      <p className="font-bold text-[#241810]">{m.fullName}</p>
                      <p className="text-[10px] text-[#726257]">{m.phone}</p>
                    </td>
                    <td className="py-3 px-3 text-left whitespace-nowrap">
                      {m.loyalty.tier.icon} {m.loyalty.tier.name}
                    </td>
                    <td className="py-3 px-3">{m.loyalty.earned}</td>
                    <td className="py-3 px-3">{m.loyalty.spent}</td>
                    <td className="py-3 px-3 font-extrabold text-[#FF9011]">{m.loyalty.balance}</td>
                    <td className="py-3 px-4 text-[#726257]">{m.loyalty.pending ? `+${m.loyalty.pending}` : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lịch sử đổi quà */}
      <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs text-xs">
        <h3 className="text-base font-bold text-[#241810] mb-3" style={{ fontFamily: "'Baloo 2', cursive" }}>
          🎁 Lịch Sử Đổi Quà ({redemptions.length})
        </h3>
        {redemptions.length === 0 ? (
          <p className="text-[#726257]">Chưa có lượt đổi quà nào.</p>
        ) : (
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {redemptions.map((r) => (
              <div key={r.id} className="flex flex-wrap justify-between gap-2 p-2.5 rounded-lg bg-[#FAF5ED]">
                <span>
                  <strong className="text-[#241810]">{r.userName}</strong> đổi <strong>{r.rewardName}</strong> (−{r.cost} điểm)
                  <span className="block text-[10px] text-[#726257]">{new Date(r.createdAt).toLocaleString('vi-VN')}</span>
                </span>
                <span className="font-mono font-bold text-[#FF9011]">
                  {r.voucherCode} {countUserVoucherUses(orders, r.userId, r.voucherCode) ? '• đã dùng' : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}