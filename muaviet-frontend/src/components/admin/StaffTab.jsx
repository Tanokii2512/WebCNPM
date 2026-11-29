import { useState, useMemo } from 'react'
import { STAFF_ROLES, STAFF_SHIFTS, STAFF_STATUS } from '../../data/staff'
import { apiRequest } from '../../services/api'

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = (storeId) => ({
  fullName: '',
  phone: '',
  role: 'barista',
  storeId,
  shift: STAFF_SHIFTS[0],
  status: 'working',
  startDate: today(),
})

const inputClass =
  'w-full px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs text-[#241810] focus:outline-none focus:border-[#FF9011]'

// SCRUM-33 — Quản lý nhân viên theo chi nhánh
export default function StaffTab({ staff, setStaff, stores, selectedStoreId }) {
  const [storeFilter, setStoreFilter] = useState(selectedStoreId)
  const [roleFilter, setRoleFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null) // null | 'new' | staffId
  const [form, setForm] = useState(emptyForm(stores[0]?.id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const storeName = (id) => stores.find((s) => s.id === id)?.name || 'Chi nhánh đã xóa'

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return staff.filter(
      (m) =>
        (storeFilter === 'all' || m.storeId === storeFilter) &&
        (roleFilter === 'all' || m.role === roleFilter) &&
        (!q || m.fullName.toLowerCase().includes(q) || m.phone.includes(q))
    )
  }, [staff, storeFilter, roleFilter, search])

  const openForm = (member) => {
    setError('')
    if (member) {
      setForm({ ...member })
      setEditingId(member.id)
    } else {
      setForm(emptyForm(storeFilter !== 'all' ? storeFilter : stores[0]?.id))
      setEditingId('new')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (saving) return
    setError('')
    const phone = form.phone.replace(/[^\d]/g, '')
    if (form.fullName.trim().length < 3) return setError('Vui lòng nhập họ tên đầy đủ.')
    if (!/^0\d{9}$/.test(phone)) return setError('Số điện thoại phải gồm 10 số và bắt đầu bằng 0.')
    if (staff.some((m) => m.phone === phone && m.id !== editingId)) return setError('Số điện thoại đã thuộc về nhân viên khác.')
    if (!form.storeId) return setError('Vui lòng chọn chi nhánh.')
    // Mỗi chi nhánh chỉ 1 cửa hàng trưởng đang làm việc
    if (
      form.role === 'manager' &&
      form.status !== 'quit' &&
      staff.some((m) => m.id !== editingId && m.storeId === form.storeId && m.role === 'manager' && m.status !== 'quit')
    ) {
      return setError(`${storeName(form.storeId)} đã có cửa hàng trưởng. Hãy đổi vai trò người cũ trước.`)
    }

    const data = { ...form, fullName: form.fullName.trim(), phone }
    setSaving(true)
    try {
      if (editingId === 'new') {
        const payload = { ...data, id: `nv-${Date.now().toString(36)}` }
        const created = await apiRequest('/api/staff', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setStaff((prev) => [...prev, created || payload])
      } else {
        const updated = await apiRequest(`/api/staff/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        })
        setStaff((prev) => prev.map((m) => (m.id === editingId ? updated || data : m)))
      }
      setEditingId(null)
    } catch (err) {
      setError(err.message || 'Không thể lưu hồ sơ nhân viên.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m) => {
    if (!window.confirm(`Xóa hồ sơ nhân viên ${m.fullName}? (Nên chuyển trạng thái "Đã nghỉ việc" nếu muốn giữ lịch sử)`)) return
    try {
      await apiRequest(`/api/staff/${m.id}`, { method: 'DELETE' })
      setStaff((prev) => prev.filter((x) => x.id !== m.id))
    } catch (err) {
      window.alert(err.message || 'Không thể xóa nhân viên.')
    }
  }

  const countByStore = (id) => staff.filter((m) => m.storeId === id && m.status !== 'quit').length

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            👥 Quản Lý Nhân Viên Theo Chi Nhánh
          </h3>
          <p className="text-xs text-[#726257] mt-0.5">
            {staff.filter((m) => m.status === 'working').length} nhân viên đang làm việc trên {stores.length} chi nhánh.
          </p>
        </div>
        <button onClick={() => openForm(null)} className="px-4 py-2 mv-btn-primary text-xs cursor-pointer">
          + Thêm nhân viên
        </button>
      </div>

      {/* Tổng quan theo chi nhánh — bấm để lọc */}
      <div className="flex gap-2 overflow-x-auto pb-1 text-xs font-bold">
        <button
          onClick={() => setStoreFilter('all')}
          className={`px-3 py-2 rounded-xl whitespace-nowrap cursor-pointer ${storeFilter === 'all' ? 'bg-[#FF9011] text-white' : 'bg-white border border-[#EADBCC] text-[#241810]'}`}
        >
          Tất cả ({staff.filter((m) => m.status !== 'quit').length})
        </button>
        {stores.map((s) => (
          <button
            key={s.id}
            onClick={() => setStoreFilter(s.id)}
            className={`px-3 py-2 rounded-xl whitespace-nowrap cursor-pointer ${storeFilter === s.id ? 'bg-[#FF9011] text-white' : 'bg-white border border-[#EADBCC] text-[#241810]'}`}
          >
            {s.name} ({countByStore(s.id)})
          </button>
        ))}
      </div>

      {editingId && (
        <form onSubmit={handleSave} className="bg-white p-5 rounded-2xl border-2 border-[#FF9011] shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <h4 className="sm:col-span-2 lg:col-span-4 font-bold text-sm text-[#241810]">
            {editingId === 'new' ? 'Thêm nhân viên' : `Sửa hồ sơ: ${form.fullName}`}
          </h4>
          <label className="block">
            <span className="block font-bold mb-1">Họ và tên *</span>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Số điện thoại *</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Chi nhánh *</span>
            <select value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })} className={inputClass}>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Vai trò</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputClass}>
              {Object.entries(STAFF_ROLES).map(([id, r]) => (
                <option key={id} value={id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Ca làm</span>
            <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className={inputClass}>
              {STAFF_SHIFTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Trạng thái</span>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
              {Object.entries(STAFF_STATUS).map(([id, s]) => (
                <option key={id} value={id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block font-bold mb-1">Ngày vào làm</span>
            <input type="date" max={today()} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" disabled={saving} className="px-4 py-2.5 mv-btn-primary text-xs cursor-pointer disabled:opacity-60">
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
            <button type="button" onClick={() => setEditingId(null)} className="px-4 py-2.5 rounded-xl border border-[#EADBCC] font-bold cursor-pointer">
              Hủy
            </button>
          </div>
          {error && <p className="sm:col-span-2 lg:col-span-4 text-red-600 font-semibold">{error}</p>}
        </form>
      )}

      <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xs overflow-hidden">
        <div className="p-3 flex flex-col sm:flex-row gap-2 border-b border-[#EADBCC]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc SĐT..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs focus:outline-none focus:border-[#FF9011]"
          />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs">
            <option value="all">Tất cả vai trò</option>
            {Object.entries(STAFF_ROLES).map(([id, r]) => (
              <option key={id} value={id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAF5ED] text-[#726257] uppercase text-[11px] font-bold">
                <th className="py-3 px-4">Nhân viên</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4">Chi nhánh</th>
                <th className="py-3 px-4">Ca làm</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EADBCC]/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#726257]">
                    Không có nhân viên phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className={`hover:bg-[#FAF5ED]/50 ${m.status === 'quit' ? 'opacity-60' : ''}`}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#241810] text-sm">{m.fullName}</p>
                      <p className="text-[11px] text-[#726257]">
                        📞 {m.phone} • từ {m.startDate.split('-').reverse().join('/')}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${STAFF_ROLES[m.role]?.color}`}>
                        {STAFF_ROLES[m.role]?.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{storeName(m.storeId)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">{m.shift}</td>
                    <td className={`py-3 px-4 font-bold whitespace-nowrap ${STAFF_STATUS[m.status]?.color}`}>{STAFF_STATUS[m.status]?.label}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button onClick={() => openForm(m)} className="px-2.5 py-1 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] font-bold mr-1.5 cursor-pointer">
                        ✎ Sửa
                      </button>
                      <button onClick={() => handleDelete(m)} className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-600 font-bold cursor-pointer">
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}