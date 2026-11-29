import { readStorage, writeStorage } from '../data/store'
import { authApi, adminApi, getToken, setToken } from '../services/api'

const SESSION_KEY = 'muaviet_session'

export const ROLES = {
  ADMIN: 'admin',
  STAFF: 'staff',
  CUSTOMER: 'customer',
}

const normalizePhone = (s) => String(s || '').replace(/[^\d]/g, '')

export function toPublicUser(u) {
  if (!u) return null
  const { salt: _salt, passwordHash: _hash, ...pub } = u
  return pub
}

export function validateBirthday(birthday) {
  if (!birthday) return null
  const d = new Date(`${birthday}T00:00:00`)
  if (Number.isNaN(d.getTime())) return 'Ngày sinh không hợp lệ.'
  const age = (Date.now() - d.getTime()) / (365.25 * 86400000)
  if (age < 5 || age > 100) return 'Ngày sinh không hợp lệ.'
  return null
}

export async function register({ fullName, phone, email = '', password, birthday = '' }) {
  const name = String(fullName || '').trim()
  const cleanPhone = normalizePhone(phone)
  const cleanEmail = String(email || '').trim().toLowerCase()

  if (name.length < 2) throw new Error('Vui lòng nhập họ tên.')
  const bdayError = validateBirthday(birthday)
  if (bdayError) throw new Error(bdayError)
  if (!/^0\d{9}$/.test(cleanPhone)) throw new Error('Số điện thoại phải gồm 10 số và bắt đầu bằng 0.')
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Email không hợp lệ.')
  if (!password || password.length < 6) throw new Error('Mật khẩu cần tối thiểu 6 ký tự.')

  const { token, user } = await authApi.register({
    fullName: name,
    phone: cleanPhone,
    email: cleanEmail || undefined,
    password,
    birthday: birthday || undefined,
  })

  setToken(token)
  writeStorage(SESSION_KEY, user)
  return toPublicUser(user)
}

export async function login(identifier, password) {
  const { token, user } = await authApi.login(identifier, password)
  setToken(token)
  writeStorage(SESSION_KEY, user)
  return toPublicUser(user)
}

export function logout() {
  authApi.logout()
  setToken(null)
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* bỏ qua */
  }
}

export function getCurrentUser() {
  if (!getToken()) return null
  const session = readStorage(SESSION_KEY, null)
  return toPublicUser(session)
}

export async function syncCurrentUser() {
  if (!getToken()) return null
  try {
    const user = await authApi.getMe()
    writeStorage(SESSION_KEY, user)
    return toPublicUser(user)
  } catch {
    logout()
    return null
  }
}

export async function updateProfile(_userId, patch) {
  if ('birthday' in patch && patch.birthday) {
    const err = validateBirthday(patch.birthday)
    if (err) throw new Error(err)
  }
  const updated = await authApi.updateMe(patch)
  writeStorage(SESSION_KEY, updated)
  return toPublicUser(updated)
}

export async function listCustomers() {
  const res = await adminApi.getUsers({ role: ROLES.CUSTOMER })
  return (res.data || []).map(toPublicUser)
}

export const SESSION_STORAGE_KEY = SESSION_KEY