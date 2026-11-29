import { useState } from 'react'
import { orderDate } from '../../data/store'

// SCRUM-32 — Báo cáo doanh thu theo chi nhánh
// Doanh thu thuần = tổng tiền đơn HOÀN THÀNH − tiền đã hoàn cho khách (khớp với tab Tổng quan).

const PERIODS = [
  { id: 'today', label: 'Hôm nay' },
  { id: '7d', label: '7 ngày' },
  { id: '30d', label: '30 ngày' },
  { id: 'month', label: 'Tháng này' },
  { id: 'all', label: 'Tất cả' },
  { id: 'custom', label: 'Tùy chọn' },
]

const DAY = 86400000
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const toInput = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const vnd = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`
const shortVnd = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')}tr` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`)

const netOf = (o) => o.total - (o.refund?.status === 'completed' ? o.refund.amount : 0)

function periodRange(period, custom, orders) {
  const today = startOfDay(new Date())
  const end = new Date(today.getTime() + DAY) // exclusive
  switch (period) {
    case 'today':
      return [today, end]
    case '7d':
      return [new Date(today.getTime() - 6 * DAY), end]
    case '30d':
      return [new Date(today.getTime() - 29 * DAY), end]
    case 'month':
      return [new Date(today.getFullYear(), today.getMonth(), 1), end]
    case 'custom': {
      const from = custom.from ? new Date(`${custom.from}T00:00:00`) : today
      const to = custom.to ? new Date(new Date(`${custom.to}T00:00:00`).getTime() + DAY) : end
      return [from, to]
    }
    default: {
      const first = orders.reduce((min, o) => Math.min(min, orderDate(o).getTime()), today.getTime())
      return [startOfDay(new Date(first)), end]
    }
  }
}

export default function ReportsTab({ orders, stores }) {
  const [period, setPeriod] = useState('all')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [branchFilter, setBranchFilter] = useState('all')
  const [hoverDay, setHoverDay] = useState(null)

  const [from, to] = periodRange(period, custom, orders)
  const invalidRange = from >= to

  const inRange = orders.filter((o) => {
    const d = orderDate(o)
    return d >= from && d < to
  })

  // Bảng tổng hợp theo chi nhánh (kể cả chi nhánh đã xóa nhưng còn đơn)
  const rows = (() => {
    const ids = [...new Set([...stores.map((s) => s.id), ...inRange.map((o) => o.storeId)])]
    return ids.map((id) => {
      const list = inRange.filter((o) => o.storeId === id)
      const completed = list.filter((o) => o.status === 'completed')
      const gross = completed.reduce((s, o) => s + o.total, 0)
      const refunds = list.reduce((s, o) => s + (o.refund?.status === 'completed' ? o.refund.amount : 0), 0)
      const refundOfCompleted = completed.reduce((s, o) => s + (o.refund?.status === 'completed' ? o.refund.amount : 0), 0)
      const net = gross - refundOfCompleted
      const store = stores.find((s) => s.id === id)
      return {
        id,
        name: store?.name || list[0]?.storeName || 'Chi nhánh đã xóa',
        city: store?.city || '',
        orders: list.length,
        completed: completed.length,
        cancelled: list.filter((o) => o.status === 'cancelled').length,
        processing: list.length - completed.length - list.filter((o) => o.status === 'cancelled').length,
        discount: completed.reduce((s, o) => s + (o.discount || 0), 0),
        refunds,
        gross,
        net,
        cups: completed.reduce((s, o) => s + o.items.reduce((c, it) => c + it.quantity, 0), 0),
        aov: completed.length ? net / completed.length : 0,
      }
    })
  })()

  const totals = rows.reduce(
    (t, r) => ({
      orders: t.orders + r.orders,
      completed: t.completed + r.completed,
      cancelled: t.cancelled + r.cancelled,
      processing: t.processing + r.processing,
      discount: t.discount + r.discount,
      refunds: t.refunds + r.refunds,
      gross: t.gross + r.gross,
      net: t.net + r.net,
      cups: t.cups + r.cups,
    }),
    { orders: 0, completed: 0, cancelled: 0, processing: 0, discount: 0, refunds: 0, gross: 0, net: 0, cups: 0 }
  )
  const maxNet = Math.max(1, ...rows.map((r) => r.net))
  const sortedRows = [...rows].sort((a, b) => b.net - a.net)

  // Doanh thu theo ngày (tối đa 31 cột gần nhất trong khoảng)
  const scoped = branchFilter === 'all' ? inRange : inRange.filter((o) => o.storeId === branchFilter)
  const days = (() => {
    if (invalidRange) return []
    const n = Math.min(31, Math.max(1, Math.round((to - from) / DAY)))
    const start = new Date(to.getTime() - n * DAY)
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(start.getTime() + i * DAY)
      const next = new Date(d.getTime() + DAY)
      const list = scoped.filter((o) => {
        const od = orderDate(o)
        return od >= d && od < next && o.status === 'completed'
      })
      return { date: d, net: list.reduce((s, o) => s + netOf(o), 0), count: list.length }
    })
  })()
  const maxDay = Math.max(1, ...days.map((d) => d.net))

  // Món bán chạy (đơn hoàn thành)
  const topProducts = (() => {
    const map = new Map()
    for (const o of scoped) {
      if (o.status !== 'completed') continue
      for (const it of o.items) {
        const cur = map.get(it.id) || { name: it.name, qty: 0, revenue: 0 }
        cur.qty += it.quantity
        cur.revenue += it.price
        map.set(it.id, cur)
      }
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
  })()

  const exportCsv = () => {
    const header = ['Chi nhánh', 'Thành phố', 'Tổng đơn', 'Hoàn thành', 'Đang xử lý', 'Đã hủy', 'Số ly', 'Doanh thu gộp', 'Giảm giá', 'Đã hoàn tiền', 'Doanh thu thuần', 'Giá trị TB/đơn']
    const lines = sortedRows.map((r) => [r.name, r.city, r.orders, r.completed, r.processing, r.cancelled, r.cups, r.gross, r.discount, r.refunds, r.net, Math.round(r.aov)])
    lines.push(['TỔNG', '', totals.orders, totals.completed, totals.processing, totals.cancelled, totals.cups, totals.gross, totals.discount, totals.refunds, totals.net, totals.completed ? Math.round(totals.net / totals.completed) : 0])
    const csv = [header, ...lines].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
    // BOM để Excel đọc đúng tiếng Việt
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bao-cao-doanh-thu_${toInput(from)}_${toInput(new Date(to.getTime() - DAY))}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const rangeLabel = invalidRange ? '—' : `${from.toLocaleDateString('vi-VN')} → ${new Date(to.getTime() - DAY).toLocaleDateString('vi-VN')}`

  return (
    <div className="space-y-5">
      {/* Bộ lọc — một hàng phía trên biểu đồ */}
      <div className="bg-white p-4 rounded-2xl border border-[#EADBCC] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
            📈 Báo Cáo Doanh Thu Theo Chi Nhánh
          </h3>
          <p className="text-xs text-[#726257]">Khoảng thời gian: {rangeLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${period === p.id ? 'bg-[#FF9011] text-white' : 'bg-[#FAF5ED] text-[#726257] hover:text-[#241810]'}`}
            >
              {p.label}
            </button>
          ))}
          {period === 'custom' && (
            <span className="flex items-center gap-1">
              <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="px-2 py-1 rounded-lg border border-[#EADBCC] font-normal" aria-label="Từ ngày" />
              →
              <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="px-2 py-1 rounded-lg border border-[#EADBCC] font-normal" aria-label="Đến ngày" />
            </span>
          )}
          <button onClick={exportCsv} disabled={invalidRange} className="px-3 py-1.5 rounded-lg bg-[#516537] text-white hover:bg-[#374623] cursor-pointer disabled:opacity-50">
            ⬇ Xuất Excel (CSV)
          </button>
        </div>
      </div>

      {invalidRange ? (
        <p className="p-6 bg-white rounded-2xl border border-[#EADBCC] text-center text-sm text-red-600">Ngày bắt đầu phải trước ngày kết thúc.</p>
      ) : (
        <>
          {/* KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Doanh thu thuần', value: vnd(totals.net), sub: `Gộp ${vnd(totals.gross)} − hoàn ${vnd(totals.gross - totals.net)}`, tone: 'text-[#FF9011]' },
              { label: 'Đơn hoàn thành', value: `${totals.completed}/${totals.orders}`, sub: `${totals.cancelled} hủy • ${totals.processing} đang xử lý`, tone: 'text-[#241810]' },
              { label: 'Số ly đã bán', value: totals.cups, sub: 'Chỉ tính đơn hoàn thành', tone: 'text-[#516537]' },
              { label: 'Giá trị TB / đơn', value: vnd(totals.completed ? totals.net / totals.completed : 0), sub: `Giảm giá đã chi ${vnd(totals.discount)}`, tone: 'text-[#AA6423]' },
            ].map((k) => (
              <div key={k.label} className="bg-white p-4 rounded-2xl border border-[#EADBCC] shadow-xs">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#726257]">{k.label}</p>
                <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${k.tone}`} style={{ fontFamily: "'Baloo 2', cursive" }}>
                  {k.value}
                </p>
                <p className="text-[11px] text-[#726257] mt-1">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* So sánh doanh thu thuần giữa các chi nhánh — một chuỗi, một màu */}
            <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
              <h4 className="text-sm font-bold text-[#241810] mb-4">Doanh thu thuần theo chi nhánh</h4>
              <div className="space-y-3">
                {sortedRows.map((r) => (
                  <div key={r.id} title={`${r.name}: ${vnd(r.net)} • ${r.completed} đơn hoàn thành`}>
                    <div className="flex justify-between text-xs mb-1 gap-2">
                      <span className="font-semibold text-[#241810] truncate">{r.name}</span>
                      <span className="font-bold text-[#241810] shrink-0">
                        {vnd(r.net)} <span className="font-normal text-[#726257]">({totals.net ? Math.round((r.net / totals.net) * 100) : 0}%)</span>
                      </span>
                    </div>
                    <div className="h-3 bg-[#FAF5ED] rounded-r">
                      <div className="h-full bg-[#FF9011] rounded-r transition-all" style={{ width: `${(r.net / maxNet) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Doanh thu theo ngày */}
            <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h4 className="text-sm font-bold text-[#241810]">Doanh thu thuần theo ngày</h4>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-[#FAF5ED] border border-[#EADBCC] text-xs font-semibold"
                  aria-label="Lọc chi nhánh cho biểu đồ ngày"
                >
                  <option value="all">Toàn hệ thống</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <div className="h-40 flex items-end gap-[2px] border-b border-[#EADBCC]" onMouseLeave={() => setHoverDay(null)}>
                  {days.map((d, i) => (
                    <div
                      key={i}
                      className="flex-1 h-full flex items-end cursor-default"
                      onMouseEnter={() => setHoverDay(i)}
                      onFocus={() => setHoverDay(i)}
                      tabIndex={0}
                      aria-label={`${d.date.toLocaleDateString('vi-VN')}: ${vnd(d.net)}, ${d.count} đơn`}
                    >
                      <div
                        className={`w-full rounded-t-[4px] transition-colors ${hoverDay === i ? 'bg-[#E07A00]' : 'bg-[#FF9011]'}`}
                        style={{ height: d.net ? `${Math.max(3, (d.net / maxDay) * 100)}%` : 0 }}
                      />
                    </div>
                  ))}
                </div>
                {hoverDay !== null && days[hoverDay] && (
                  <div
                    className="absolute -top-2 px-2.5 py-1.5 rounded-lg bg-[#241810] text-white text-[11px] pointer-events-none whitespace-nowrap -translate-x-1/2 -translate-y-full"
                    style={{ left: `${((hoverDay + 0.5) / days.length) * 100}%` }}
                  >
                    <strong>{days[hoverDay].date.toLocaleDateString('vi-VN')}</strong> • {vnd(days[hoverDay].net)} • {days[hoverDay].count} đơn
                  </div>
                )}
                <div className="flex justify-between text-[10px] text-[#726257] mt-1">
                  <span>{days[0]?.date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
                  <span>Cao nhất: {shortVnd(maxDay === 1 ? 0 : maxDay)}</span>
                  <span>{days.at(-1)?.date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</span>
                </div>
              </div>

              <h4 className="text-sm font-bold text-[#241810] mt-5 mb-2">Top món bán chạy</h4>
              {topProducts.length === 0 ? (
                <p className="text-xs text-[#726257]">Chưa có đơn hoàn thành trong khoảng này.</p>
              ) : (
                <ol className="space-y-1.5 text-xs">
                  {topProducts.map((p, i) => (
                    <li key={p.name} className="flex justify-between gap-2 p-2 rounded-lg bg-[#FAF5ED]">
                      <span className="truncate">
                        <strong className="text-[#AA6423]">#{i + 1}</strong> {p.name}
                      </span>
                      <span className="shrink-0 font-bold text-[#241810]">
                        {p.qty} ly • {vnd(p.revenue)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {/* Bảng chi tiết */}
          <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead>
                  <tr className="bg-[#FAF5ED] text-[#726257] uppercase text-[11px] font-bold">
                    <th className="py-3 px-4 text-left">Chi nhánh</th>
                    <th className="py-3 px-3">Tổng đơn</th>
                    <th className="py-3 px-3">Hoàn thành</th>
                    <th className="py-3 px-3">Hủy</th>
                    <th className="py-3 px-3">Số ly</th>
                    <th className="py-3 px-3">Doanh thu gộp</th>
                    <th className="py-3 px-3">Giảm giá</th>
                    <th className="py-3 px-3">Hoàn tiền</th>
                    <th className="py-3 px-3">Thuần</th>
                    <th className="py-3 px-4">TB/đơn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EADBCC]/60">
                  {sortedRows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAF5ED]/50">
                      <td className="py-3 px-4 text-left">
                        <p className="font-bold text-[#241810]">{r.name}</p>
                        <p className="text-[10px] text-[#726257]">{r.city}</p>
                      </td>
                      <td className="py-3 px-3">{r.orders}</td>
                      <td className="py-3 px-3">{r.completed}</td>
                      <td className="py-3 px-3">{r.cancelled}</td>
                      <td className="py-3 px-3">{r.cups}</td>
                      <td className="py-3 px-3">{vnd(r.gross)}</td>
                      <td className="py-3 px-3">{r.discount ? `-${vnd(r.discount)}` : '—'}</td>
                      <td className="py-3 px-3">{r.refunds ? `-${vnd(r.refunds)}` : '—'}</td>
                      <td className="py-3 px-3 font-extrabold text-[#241810]">{vnd(r.net)}</td>
                      <td className="py-3 px-4">{vnd(r.aov)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#FFF4E5] font-extrabold text-[#241810]">
                    <td className="py-3 px-4 text-left">TỔNG CỘNG</td>
                    <td className="py-3 px-3">{totals.orders}</td>
                    <td className="py-3 px-3">{totals.completed}</td>
                    <td className="py-3 px-3">{totals.cancelled}</td>
                    <td className="py-3 px-3">{totals.cups}</td>
                    <td className="py-3 px-3">{vnd(totals.gross)}</td>
                    <td className="py-3 px-3">{totals.discount ? `-${vnd(totals.discount)}` : '—'}</td>
                    <td className="py-3 px-3">{totals.refunds ? `-${vnd(totals.refunds)}` : '—'}</td>
                    <td className="py-3 px-3 text-[#FF9011]">{vnd(totals.net)}</td>
                    <td className="py-3 px-4">{vnd(totals.completed ? totals.net / totals.completed : 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="px-4 py-2 text-[11px] text-[#726257] border-t border-[#EADBCC]">
              Doanh thu chỉ tính đơn đã hoàn thành. "Hoàn tiền" gồm cả đơn bị hủy đã hoàn cho khách; "Thuần" chỉ trừ phần hoàn của đơn hoàn thành.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
