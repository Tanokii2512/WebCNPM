// MÙA VIỆT — Nhân viên theo chi nhánh (SCRUM-33). Lưu ở localStorage 'muaviet_staff'.

export const STAFF_ROLES = {
  manager: { label: 'Cửa hàng trưởng', color: 'bg-[#FFF4E5] text-[#AA6423] border-[#FF9011]/40' },
  barista: { label: 'Barista', color: 'bg-[#EDF3E8] text-[#374623] border-[#516537]/30' },
  cashier: { label: 'Thu ngân', color: 'bg-blue-50 text-blue-800 border-blue-200' },
  shipper: { label: 'Giao hàng', color: 'bg-purple-50 text-purple-800 border-purple-200' },
}

export const STAFF_SHIFTS = ['Ca sáng (07:00-12:00)', 'Ca chiều (12:00-17:00)', 'Ca tối (17:00-23:00)', 'Toàn thời gian']

export const STAFF_STATUS = {
  working: { label: 'Đang làm việc', color: 'text-green-700' },
  leave: { label: 'Nghỉ phép', color: 'text-amber-700' },
  quit: { label: 'Đã nghỉ việc', color: 'text-gray-500' },
}

export const INITIAL_STAFF = [
  { id: 'nv-001', fullName: 'Trần Minh Khoa', phone: '0901234001', role: 'manager', storeId: 'hcm-flagship', shift: 'Toàn thời gian', status: 'working', startDate: '2024-03-01' },
  { id: 'nv-002', fullName: 'Lê Thị Ngọc Hân', phone: '0901234002', role: 'barista', storeId: 'hcm-flagship', shift: 'Ca sáng (07:00-12:00)', status: 'working', startDate: '2024-06-15' },
  { id: 'nv-003', fullName: 'Phạm Quốc Bảo', phone: '0901234003', role: 'shipper', storeId: 'hcm-flagship', shift: 'Ca chiều (12:00-17:00)', status: 'working', startDate: '2025-01-10' },
  { id: 'nv-004', fullName: 'Nguyễn Thảo Vy', phone: '0901234004', role: 'manager', storeId: 'hcm-thao-dien', shift: 'Toàn thời gian', status: 'working', startDate: '2024-08-01' },
  { id: 'nv-005', fullName: 'Võ Gia Huy', phone: '0901234005', role: 'cashier', storeId: 'hcm-thao-dien', shift: 'Ca tối (17:00-23:00)', status: 'leave', startDate: '2025-04-20' },
  { id: 'nv-006', fullName: 'Đỗ Thu Trang', phone: '0901234006', role: 'manager', storeId: 'hn-hoan-kiem', shift: 'Toàn thời gian', status: 'working', startDate: '2024-02-12' },
  { id: 'nv-007', fullName: 'Bùi Đức Anh', phone: '0901234007', role: 'barista', storeId: 'hn-hoan-kiem', shift: 'Ca chiều (12:00-17:00)', status: 'working', startDate: '2025-07-01' },
  { id: 'nv-008', fullName: 'Hoàng Mỹ Linh', phone: '0901234008', role: 'manager', storeId: 'dn-bach-dang', shift: 'Toàn thời gian', status: 'working', startDate: '2024-11-05' },
  { id: 'nv-009', fullName: 'Ngô Thành Đạt', phone: '0901234009', role: 'barista', storeId: 'dn-bach-dang', shift: 'Ca sáng (07:00-12:00)', status: 'working', startDate: '2025-09-09' },
]
