import { NavLink, Outlet, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, Tags, Layers, Factory, Ticket,
  Image, Square, FileText, Users, ShoppingBag, CreditCard, BarChart3, UserCog, LogOut, Store
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export default function AdminLayout() {
  const { admin, authLoading, logoutAdmin } = useStore();

  if (authLoading) {
    return <div style={{ padding: 24 }}>Loading...</div>;
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">Smart Cart Admin</div>
        <NavLink to="/admin" end><LayoutDashboard size={16} /> Dashboard</NavLink>
        <NavLink to="/admin/products"><Package size={16} /> Products</NavLink>
        <NavLink to="/admin/categories"><Tags size={16} /> Categories</NavLink>
        <NavLink to="/admin/product-categories"><Layers size={16} /> Product Categories</NavLink>
        <NavLink to="/admin/manufacturers"><Factory size={16} /> Manufacturers</NavLink>
        <NavLink to="/admin/coupons"><Ticket size={16} /> Coupons</NavLink>
        <NavLink to="/admin/slides"><Image size={16} /> Slides</NavLink>
        <NavLink to="/admin/boxes"><Square size={16} /> Info Boxes</NavLink>
        <NavLink to="/admin/terms"><FileText size={16} /> Terms</NavLink>
        <NavLink to="/admin/customers"><Users size={16} /> Customers</NavLink>
        <NavLink to="/admin/orders"><ShoppingBag size={16} /> Orders</NavLink>
        <NavLink to="/admin/payments"><CreditCard size={16} /> Payments</NavLink>
        <NavLink to="/admin/report"><BarChart3 size={16} /> Sales Report</NavLink>
        <NavLink to="/admin/users"><UserCog size={16} /> Admin Users</NavLink>
        <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <Link to="/"><Store size={16} /> View Store</Link>
          <button onClick={logoutAdmin}><LogOut size={16} /> Log Out</button>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
