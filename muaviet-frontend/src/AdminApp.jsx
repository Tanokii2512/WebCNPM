import AdminPortal from './components/AdminPortal'

// Layout quản trị riêng — chỉ được render khi người dùng có role 'admin' (xem App.jsx)
export default function AdminApp({ orders, setOrders, products, setProducts, vouchers, setVouchers, shared, onExit, onLogout }) {
  return (
    <AdminPortal
      orders={orders}
      setOrders={setOrders}
      products={products}
      setProducts={setProducts}
      vouchers={vouchers}
      setVouchers={setVouchers}
      shared={shared}
      onExitAdmin={onExit}
      onLogout={onLogout}
    />
  )
}
