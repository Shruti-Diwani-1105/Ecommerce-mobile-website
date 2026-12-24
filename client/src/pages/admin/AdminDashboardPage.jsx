import { useEffect, useState } from 'react';
import { Package, Users, Tags, ShoppingBag, IndianRupee } from 'lucide-react';
import { apiFetch, formatINR } from '../../api';
import { useStore } from '../../context/StoreContext';

export default function AdminDashboardPage() {
  const { admin } = useStore();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/admin/dashboard', { auth: 'admin' }).then(setData).catch(() => {});
  }, []);

  if (!data) return <div>Loading dashboard...</div>;

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Dashboard</h1>
      <p style={{ color: 'var(--muted)', marginTop: -8, marginBottom: 20 }}>
        Welcome, {admin.admin_name} ({admin.admin_job || 'Administrator'})
      </p>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-value">{data.counts.products}</div>
            <div className="stat-label">Products</div>
          </div>
          <Package size={28} color="var(--primary)" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{data.counts.customers}</div>
            <div className="stat-label">Customers</div>
          </div>
          <Users size={28} color="#3b82f6" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{data.counts.categories}</div>
            <div className="stat-label">Categories</div>
          </div>
          <Tags size={28} color="#8b5cf6" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{data.counts.pendingOrders}</div>
            <div className="stat-label">Orders</div>
          </div>
          <ShoppingBag size={28} color="#f59e0b" />
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-value">{formatINR(data.sales.dailySales)}</div>
            <div className="stat-label">Today&apos;s Sales</div>
          </div>
          <IndianRupee size={24} color="#10b981" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{formatINR(data.sales.monthlySales)}</div>
            <div className="stat-label">This Month</div>
          </div>
          <IndianRupee size={24} color="#10b981" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{formatINR(data.sales.yearlySales)}</div>
            <div className="stat-label">This Year</div>
          </div>
          <IndianRupee size={24} color="#10b981" />
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-value">{formatINR(data.sales.totalSales)}</div>
            <div className="stat-label">All-Time Revenue</div>
          </div>
          <IndianRupee size={24} color="var(--primary-dark)" />
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent Orders</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Invoice No</th>
                <th>Qty</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((o) => (
                <tr key={o.order_id}>
                  <td>#{o.order_id}</td>
                  <td>{o.customers_email}</td>
                  <td>{o.product_title || `Product #${o.product_id}`}</td>
                  <td>{o.invoice_no}</td>
                  <td>{o.qty}</td>
                  <td>
                    <span className={`badge ${o.order_status === 'Delivered' || o.order_status === 'Complete' ? 'badge-success' : 'badge-warning'}`}>
                      {o.order_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
