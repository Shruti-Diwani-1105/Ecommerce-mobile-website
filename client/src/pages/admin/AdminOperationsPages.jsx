import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { apiFetch, formatINR } from '../../api';
import { useStore } from '../../context/StoreContext';
import PasswordInput from '../../components/PasswordInput';

export function AdminOrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);

  const load = () => apiFetch('/admin/orders', { auth: 'admin' }).then(setOrders);
  useEffect(() => { load(); }, []);

  const updateStatus = async (id, order_status, payment_status) => {
    await apiFetch(`/admin/orders/${id}`, {
      method: 'PUT',
      auth: 'admin',
      body: { order_status, payment_status },
    });
    showToast('Order status updated');
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this order?')) return;
    await apiFetch(`/admin/orders/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Order deleted');
    load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Orders</h1>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Customer</th>
              <th>Invoice</th>
              <th>Product</th>
              <th>Qty</th>
              <th>Order Status</th>
              <th>Payment</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_id}>
                <td>#{o.order_id}</td>
                <td>{o.customers_email}</td>
                <td>{o.invoice_no}</td>
                <td>{o.product_title || o.product_id}</td>
                <td>{o.qty}</td>
                <td>
                  <select
                    className="form-control"
                    style={{ width: 130, padding: '4px 8px' }}
                    value={o.order_status}
                    onChange={(e) => updateStatus(o.order_id, e.target.value, o.payment_status)}
                  >
                    <option value="pending">pending</option>
                    <option value="Complete">Complete</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </td>
                <td>
                  <select
                    className="form-control"
                    style={{ width: 130, padding: '4px 8px' }}
                    value={o.payment_status}
                    onChange={(e) => updateStatus(o.order_id, o.order_status, e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(o.order_id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { showToast } = useStore();
  const [payments, setPayments] = useState([]);

  const load = () => apiFetch('/admin/payments', { auth: 'admin' }).then(setPayments);
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this payment record?')) return;
    await apiFetch(`/admin/payments/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Payment deleted');
    load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Payments</h1>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Invoice No</th>
              <th>Amount</th>
              <th>Mode</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.payment_id}>
                <td>{p.payment_id}</td>
                <td>{p.invoice_no}</td>
                <td>{formatINR(p.amount)}</td>
                <td>{p.payment_mode}</td>
                <td>{p.payment_date}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(p.payment_id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPage() {
  const { showToast } = useStore();
  const [customers, setCustomers] = useState([]);

  const load = () => apiFetch('/admin/customers', { auth: 'admin' }).then(setCustomers);
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this customer?')) return;
    await apiFetch(`/admin/customers/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Customer deleted');
    load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Customers</h1>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>City</th>
              <th>Country</th>
              <th>Contact</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.customers_id}>
                <td>{c.customers_id}</td>
                <td>{c.customers_name}</td>
                <td>{c.customers_email}</td>
                <td>{c.customers_city}</td>
                <td>{c.customers_country}</td>
                <td>{c.customers_contact}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(c.customers_id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReportPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState({ rows: [], totalRevenue: 0 });

  const load = () => {
    const qs = from && to ? `?from=${from}&to=${to}` : '';
    apiFetch(`/admin/report${qs}`, { auth: 'admin' }).then(setReport);
  };

  useEffect(load, []);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Sales Report</h1>
      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>From</label>
          <input type="date" className="form-control" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>To</label>
          <input type="date" className="form-control" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={load}>Filter Report</button>
        <div style={{ marginLeft: 'auto', fontSize: 18 }}>
          Total Revenue: <strong style={{ color: 'var(--primary-dark)' }}>{formatINR(report.totalRevenue)}</strong>
        </div>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Invoice</th>
              <th>Amount</th>
              <th>Qty</th>
              <th>Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((r) => (
              <tr key={r.order_id}>
                <td>#{r.order_id}</td>
                <td>{r.customers_name} ({r.customers_email})</td>
                <td>{r.invoice_no}</td>
                <td>{formatINR(r.due_amount)}</td>
                <td>{r.qty}</td>
                <td>{r.order_date}</td>
                <td>{r.order_status} / {r.payment_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { showToast } = useStore();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ admin_name: '', admin_email: '', admin_pass: '', admin_country: 'India', admin_contact: '', admin_job: '' });

  const load = () => apiFetch('/admin/users', { auth: 'admin' }).then(setUsers);
  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await apiFetch('/admin/users', { method: 'POST', auth: 'admin', body: form });
    showToast('Admin user created');
    setForm({ admin_name: '', admin_email: '', admin_pass: '', admin_country: 'India', admin_contact: '', admin_job: '' });
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this admin?')) return;
    await apiFetch(`/admin/users/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Admin deleted');
    load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Admin Users</h1>
      <form onSubmit={handleAdd} className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div className="form-group">
            <label>Name</label>
            <input className="form-control" required value={form.admin_name} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="form-control" type="email" required value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <PasswordInput required value={form.admin_pass} onChange={(e) => setForm({ ...form, admin_pass: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Job</label>
            <input className="form-control" value={form.admin_job} onChange={(e) => setForm({ ...form, admin_job: e.target.value })} />
          </div>
        </div>
        <button className="btn btn-primary btn-sm" type="submit"><Plus size={14} /> Add Admin</button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Job</th>
              <th>Contact</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.admin_id}>
                <td>{u.admin_id}</td>
                <td>{u.admin_name}</td>
                <td>{u.admin_email}</td>
                <td>{u.admin_job}</td>
                <td>{u.admin_contact}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(u.admin_id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
