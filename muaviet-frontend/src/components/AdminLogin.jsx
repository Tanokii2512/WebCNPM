import { useState } from 'react'
import MuaVietLogo from './MuaVietLogo'
import { login, logout, ROLES } from '../auth/auth'

// Trang đăng nhập riêng cho quản trị (/#/admin).
// Tài khoản khách hàng đăng nhập ở đây sẽ bị từ chối.
export default function AdminLogin({ currentUser, onAuthed, onExit }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isCustomerLoggedIn = currentUser && currentUser.role !== ROLES.ADMIN

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(username, password)
      if (user.role !== ROLES.ADMIN) {
        logout()
        onAuthed(null)
        throw new Error('Tài khoản này không có quyền quản trị.')
      }
      onAuthed(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F3EFEA] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EADBCC] shadow-xl max-w-sm w-full p-7">
        <div className="flex flex-col items-center text-center mb-6">
          <MuaVietLogo variant="horizontal" size="md" showSlogan={false} />
          <span className="mt-3 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#241810] text-white">
            Khu vực quản trị
          </span>
          <p className="text-xs text-[#726257] mt-2">Chỉ dành cho Quản trị viên (Admin) được cấp quyền cao nhất.</p>
        </div>

        {isCustomerLoggedIn && (
          <p className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
            Bạn đang đăng nhập bằng tài khoản khách hàng ({currentUser.fullName}) — tài khoản này không có quyền
            truy cập trang quản trị.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-[#726257] mb-1">Tên đăng nhập</label>
            <input
              required
              autoFocus
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm focus:outline-none focus:border-[#FF9011]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#726257] mb-1">Mật khẩu</label>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCC] text-sm focus:outline-none focus:border-[#FF9011]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 font-semibold" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mv-btn-primary text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Đang kiểm tra...' : 'Đăng Nhập Quản Trị'}
          </button>
        </form>

        <button
          onClick={onExit}
          className="mt-4 w-full text-center text-xs text-[#726257] hover:text-[#FF9011] cursor-pointer"
        >
          ← Quay lại cửa hàng
        </button>
      </div>
    </div>
  )
}
