import { useState } from 'react'
import { CITIES, WEEKDAYS, formatHours, storeStatus } from '../../data/stores'
import { ACTIVE_ORDER_STATUSES } from '../../data/store'
import { STAFF_ROLES } from '../../data/staff'
import { apiRequest } from '../../services/api'

const EMPTY_FORM = {
  name: '',
  city: CITIES[0],
  address: '',
  phone: '',
  openTime: '07:00',
  closeTime: '22:00',
  closedDays: [],
  features: '',
  isPopular: false,
  isActive: true,
}

const inputClass =
  'w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]'

const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30)

// SCRUM-30 — Quản lý danh sách chi nhánh & giờ mở cửa
export default function BranchesTab({ stores, setStores, staff, orders }) {
  const [editingId, setEditingId] = useState(null) // null | 'new' | storeId
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const openForm = (store) => {
    setError('')
    if (!store) {
      setForm(EMPTY_FORM)
      setEditingId('new')
      return
    }
    setForm({ ...EMPTY_FORM, ...store, features: (store.features || []).join(', ') })
    setEditingId(store.id)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (saving) return
    setError('')
    if (form.name.trim().length < 3) return setError('Tên chi nhánh tối thiểu 3 ký tự.')
    if (form.address.trim().length < 5) return setError('Vui lòng nhập địa chỉ chi nhánh.')
    if (!/^[\d\s]{9,13}$/.test(form.phone.trim())) return setError('Số điện thoại chi nhánh không hợp lệ.')
    if (form.openTime === form.closeTime) return setError('Giờ mở cửa và đóng cửa không được trùng nhau.')
    if (form.closedDays.length === 7) return setError('Chi nhánh phải mở ít nhất 1 ngày trong tuần.')

    const data = {
      ...form,
      name: form.name.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      features: form.features
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
    }

    setSaving(true)
    try {
      if (editingId === 'new') {
        const id = `${slugify(data.name) || 'chi-nhanh'}-${Date.now().toString(36)}`
        const payload = { ...data, id }
        const created = await apiRequest('/api/stores', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setStores((prev) => [...prev, created || payload])
      } else {
        const updated = await apiRequest(`/api/stores/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        })
        setStores((prev) => prev.map((s) => (s.id === editingId ? updated || { ...s, ...data } : s)))
      }
      setEditingId(null)
    } catch (err) {
      setError(err.message || 'Không thể lưu chi nhánh xuống máy chủ.')
    } finally {
      setSaving(false)
    }
  }

  const activeOrdersAt = (storeId) => orders.filter((o) => o.storeId === storeId && ACTIVE_ORDER_STATUSES.includes(o.status)).length
  const staffAt = (storeId) => staff.filter((s) => s.storeId === storeId && s.status !== 'quit')

  const handleToggleActive = async (store) => {
    if (store.isActive && activeOrdersAt(store.id) > 0) {
      if (!window.confirm(`Chi nhánh còn ${activeOrdersAt(store.id)} đơn đang xử lý. Tạm ngưng sẽ chặn đơn MỚI, đơn cũ vẫn cần xử lý. Tiếp tục?`)) return
    }
    const payload = { ...store, isActive: !store.isActive }
    try {
      const updated = await apiRequest(`/api/stores/${store.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setStores((prev) => prev.map((s) => (s.id === store.id ? updated || payload : s)))
    } catch (err) {
      window.alert(err.message || 'Không thể cập nhật trạng thái chi nhánh.')
    }
  }

  const handleDelete = async (store) => {
    const hasOrders = orders.some((o) => o.storeId === store.id)
    if (hasOrders || staffAt(store.id).length > 0) {
      window.alert(
        'Không thể xóa chi nhánh đã có đơn hàng hoặc còn nhân viên (để giữ lịch sử báo cáo).\n' +
          'Hãy chuyển nhân viên sang chi nhánh khác, hoặc dùng "Tạm ngưng" thay vì xóa.'
      )
      return
    }
    if (!window.confirm(`Xóa vĩnh viễn chi nhánh "${store.name}"?`)) return
    try {
      await apiRequest(`/api/stores/${store.id}`, { method: 'DELETE' })
      setStores((prev) => prev.filter((s) => s.id !== store.id))
    } catch (err) {
      window.alert(err.message || 'Không thể xóa chi nhánh.')
    }
  }

  const toggleDay = (d) =>
    setForm((f) => ({ ...f, closedDays: f.closedDays.includes(d) ? f.closedDays.filter((x) => x !== d) : [...f.closedDays, d] }))

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            🏪 Quản Lý Chi Nhánh & Giờ Mở Cửa
          </h3>
          <p className="text-xs text-[#726257] mt-0.5">
            {stores.filter((s) => s.isActive).length}/{stores.length} chi nhánh đang hoạt động. Giờ mở cửa hiển thị ngay trên trang Cửa Hàng và lúc khách đặt đơn.
          </p>
        </div>
        <button onClick={() => openForm(null)} className="px-4 py-2 mv-btn-primary text-xs cursor-pointer">
          + Thêm chi nhánh
        </button>
      </div>

      {editingId && (
        <form onSubmit={handleSave} className="bg-white p-5 rounded-2xl border-2 border-[#FF9011] shadow-xs grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <h4 className="md:col-span-2 font-bold text-sm text-[#241810]">
            {editingId === 'new' ? 'Thêm chi nhánh mới' : `Sửa: ${stores.find((s) => s.id === editingId)?.name}`}
          </h4>
          <label className="block">
            <span className="block font-bold mb-1">Tên chi nhánh *</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Mùa Việt — Ninh Kiều" />
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Thành phố</span>
            <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass}>
              {[...new Set([...CITIES, form.city])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block md:col-span-2">
            <span className="block font-bold mb-1">Địa chỉ *</span>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Số điện thoại *</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} placeholder="0292 386 8686" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block font-bold mb-1">Giờ mở cửa</span>
              <input type="time" value={form.openTime} onChange={(e) => setForm({ ...form, openTime: e.target.value })} className={inputClass} />
            </label>
            <label className="block">
              <span className="block font-bold mb-1">Giờ đóng cửa</span>
              <input type="time" value={form.closeTime} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} className={inputClass} />
            </label>
          </div>
          <div className="md:col-span-2">
            <span className="block font-bold mb-1">Ngày nghỉ trong tuần</span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((label, d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`w-11 h-9 rounded-lg border font-bold cursor-pointer ${
                    form.closedDays.includes(d) ? 'bg-red-50 border-red-300 text-red-700 line-through' : 'bg-white border-[#EADBCC] text-[#241810]'
                  }`}
                  aria-pressed={form.closedDays.includes(d)}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-[#726257]">Bấm để đánh dấu ngày nghỉ. Ca qua đêm (vd 18:00 - 02:00) được hỗ trợ.</span>
          </div>
          <label className="block md:col-span-2">
            <span className="block font-bold mb-1">Tiện ích (phân cách bằng dấu phẩy)</span>
            <input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className={inputClass} placeholder="WiFi tốc độ cao, Chỗ đậu ô tô" />
          </label>
          <div className="md:col-span-2 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-[#FF9011]" />
              Đang hoạt động
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} className="accent-[#FF9011]" />
              Gắn nhãn Flagship
            </label>
          </div>
          {error && <p className="md:col-span-2 text-red-600 font-semibold">{error}</p>}
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" disabled={saving} className="px-5 py-2.5 mv-btn-primary text-xs cursor-pointer disabled:opacity-60">
              {saving ? 'Đang lưu...' : 'Lưu chi nhánh'}
            </button>
            <button type="button" onClick={() => setEditingId(null)} className="px-5 py-2.5 rounded-xl border border-[#EADBCC] font-bold cursor-pointer">
              Hủy
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stores.map((s) => {
          const st = storeStatus(s)
          const team = staffAt(s.id)
          const manager = team.find((m) => m.role === 'manager')
          return (
            <div key={s.id} className={`bg-white p-5 rounded-2xl border shadow-xs ${s.isActive ? 'border-[#EADBCC]' : 'border-dashed border-gray-300 opacity-75'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#516537] bg-[#EDF3E8] px-2 py-0.5 rounded">{s.city}</span>
                  <h4 className="font-bold text-[#241810] mt-1" style={{ fontFamily: "'Baloo 2', cursive" }}>
                    {s.name}
                  </h4>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${st.open ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                  {st.open ? '● Đang mở' : '○ Đóng'}
                </span>
              </div>
              <div className="text-xs text-[#726257] space-y-1 mt-2">
                <p>📍 {s.address}</p>
                <p>⏰ {formatHours(s)} — <span className={st.open ? 'text-green-700' : ''}>{st.label}</span></p>
                <p>📞 {s.phone}</p>
                <p>
                  👥 {team.length} nhân viên
                  {manager && (
                    <>
                      {' '}• {STAFF_ROLES.manager.label}: <strong className="text-[#241810]">{manager.fullName}</strong>
                    </>
                  )}
                </p>
                <p>📦 {activeOrdersAt(s.id)} đơn đang xử lý</p>
              </div>
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#EADBCC] text-xs font-bold">
                <button onClick={() => openForm(s)} className="px-3 py-1.5 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] hover:bg-[#F3E8D8] cursor-pointer">
                  ✎ Sửa
                </button>
                <button
                  onClick={() => handleToggleActive(s)}
                  className={`px-3 py-1.5 rounded-lg border cursor-pointer ${s.isActive ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-green-300 bg-green-50 text-green-800'}`}
                >
                  {s.isActive ? '⏸ Tạm ngưng' : '▶ Mở lại'}
                </button>
                <button onClick={() => handleDelete(s)} className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 cursor-pointer">
                  Xóa
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}