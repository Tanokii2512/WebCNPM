import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePersistentState } from '../data/store'

const TONE = {
  orange: 'border-l-[#FF9011] bg-[#FFF4E5]/60',
  green: 'border-l-[#516537] bg-[#EDF3E8]/60',
  brown: 'border-l-[#AA6423] bg-[#F7EFE5]/60',
  muted: 'border-l-[#EADBCC] bg-white',
}

// Component cha truyền key theo user để danh sách "đã đọc" được nạp lại khi đổi tài khoản
export default function NotificationBell({ storageKey, notifications, onCopyCode, onAction }) {
  const [open, setOpen] = useState(false)
  const [readIds, setReadIds] = usePersistentState(storageKey, [])
  const unread = notifications.filter((n) => !readIds.includes(n.id)).length

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next && unread > 0) setReadIds(notifications.map((n) => n.id))
  }

  return (
    <div className="relative">
      <button
        onClick={toggle}
        className="relative p-2.5 rounded-xl bg-white hover:bg-[#FFF4E5] text-[#241810] hover:text-[#FF9011] border border-[#EADBCC] transition-colors cursor-pointer"
        aria-label={`Thông báo ưu đãi${unread ? `, ${unread} chưa đọc` : ''}`}
        aria-expanded={open}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] bg-white border border-[#EADBCC] rounded-xl shadow-xl z-50 overflow-hidden"
              role="dialog"
              aria-label="Thông báo ưu đãi"
            >
              <div className="px-4 py-3 border-b border-[#EADBCC] bg-[#FAF5ED]">
                <p className="font-extrabold text-[#241810]" style={{ fontFamily: "'Baloo 2', cursive" }}>
                  🔔 Ưu Đãi & Thông Báo
                </p>
              </div>
              <div className="max-h-96 overflow-y-auto divide-y divide-[#EADBCC]/60">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#726257]">Chưa có thông báo mới.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`p-3.5 border-l-4 text-xs ${TONE[n.tone] || TONE.muted}`}>
                      <p className="font-bold text-[#241810]">
                        {n.icon} {n.title}
                      </p>
                      <p className="text-[#726257] mt-0.5">{n.body}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {n.code && (
                          <button
                            onClick={() => onCopyCode(n.code)}
                            className="px-2.5 py-1 rounded-md border border-dashed border-[#FF9011] bg-white font-mono font-extrabold text-[#FF9011] cursor-pointer hover:bg-[#FFF4E5]"
                            title="Bấm để áp dụng vào giỏ hàng"
                          >
                            {n.code} • Dùng ngay
                          </button>
                        )}
                        {n.action && (
                          <button
                            onClick={() => {
                              setOpen(false)
                              onAction(n.action)
                            }}
                            className="px-2.5 py-1 rounded-md bg-[#516537] text-white font-bold cursor-pointer"
                          >
                            Cập nhật ngay →
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
