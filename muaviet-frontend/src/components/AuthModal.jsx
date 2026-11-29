import { useState } from 'react'
import { motion } from 'framer-motion'
import MuaVietLogo from './MuaVietLogo'
import { login, register } from '../auth/auth'

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm text-[#241810] focus:outline-none focus:border-[#FF9011]'

// Hiển thị có điều kiện từ component cha để state luôn được làm mới khi mở lại
export default function AuthModal({ initialTab = 'login', reason, onClose, onAuthed }) {
  const [tab, setTab] = useState(initialTab) // 'login' | 'register'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [confirm, setConfirm] = useState('')
  const [birthday, setBirthday] = useState('')

  const switchTab = (t) => {
    setTab(t)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (tab === 'register' && password !== confirm) {
      setError('Mật khẩu nhập lại không khớp.')
      return
    }
    setLoading(true)
    try {
      const user =
        tab === 'login'
          ? await login(identifier, password)
          : await register({ fullName, phone, email, password, birthday })
      onAuthed(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-[#241810]/60 backdrop-blur-xs" onClick={onClose} />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="relative bg-white rounded-2xl border border-[#EADBCC] shadow-2xl max-w-md w-full p-6 z-10"
        role="dialog"
        aria-modal="true"
        aria-label={tab === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FAF5ED] text-[#241810] flex items-center justify-center hover:bg-[#F3E8D8] cursor-pointer"
          aria-label="Đóng"
        >
          ✕
        </button>

        <div className="flex justify-center mb-4">
          <MuaVietLogo variant="horizontal" size="sm" showSlogan={false} />
        </div>

        {reason && (
          <p className="mb-4 p-3 rounded-xl bg-[#FFF4E5] border border-[#FF9011]/30 text-xs text-[#AA6423] font-semibold text-center">
            {reason}
          </p>
        )}

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF5ED] border border-[#EADBCC] mb-5">
          {[
            { id: 'login', label: 'Đăng Nhập' },
            { id: 'register', label: 'Đăng Ký' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                tab === t.id ? 'bg-[#FF9011] text-white shadow-xs' : 'text-[#726257] hover:text-[#241810]'
              }`}
              style={{ fontFamily: "'Baloo 2', cursive" }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'login' ? (
            <>
              <div>
                <label className="block text-xs text-[#726257] mb-1">Số điện thoại hoặc email *</label>
                <input
                  required
                  autoFocus
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="0909 123 456"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#726257] mb-1">Mật khẩu *</label>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs text-[#726257] mb-1">Họ và tên *</label>
                <input
                  required
                  autoFocus
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#726257] mb-1">Số điện thoại *</label>
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0909123456"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#726257] mb-1">Email (không bắt buộc)</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#726257] mb-1">
                  Ngày sinh (không bắt buộc) — nhận voucher giảm 30% trong tháng sinh nhật 🎂
                </label>
                <input
                  type="date"
                  autoComplete="bday"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#726257] mb-1">Mật khẩu * (≥ 6 ký tự)</label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#726257] mb-1">Nhập lại mật khẩu *</label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="text-xs text-red-600 font-semibold" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mv-btn-primary text-sm cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {loading ? 'Đang xử lý...' : tab === 'login' ? 'Đăng Nhập' : 'Tạo Tài Khoản'}
          </button>

          <p className="text-center text-xs text-[#726257]">
            {tab === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
            <button
              type="button"
              onClick={() => switchTab(tab === 'login' ? 'register' : 'login')}
              className="font-bold text-[#FF9011] hover:underline cursor-pointer"
            >
              {tab === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>
        </form>
      </motion.div>
    </div>
  )
}
