import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiFetch, formatINR } from '../api';
import { useStore } from '../context/StoreContext';

export default function CustomerAccountPage() {
  const { customer, setCustomer, authLoading, logoutCustomer, showToast } = useStore();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [confirmOrder, setConfirmOrder] = useState(null);
  const [paymentMode, setPaymentMode] = useState('Cash On Delivery');
  const [profile, setProfile] = useState({ name: '', email: '', country: '', city: '', contact: '', address: '' });
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '' });
  const navigate = useNavigate();

  const loadOrders = () => {
    apiFetch('/customer/orders', { auth: 'customer' }).then(setOrders).catch(() => {});
  };

  useEffect(() => {
    if (customer) {
      loadOrders();
      setProfile({
        name: customer.customers_name || '',
        email: customer.customers_email || '',
        country: customer.customers_country || '',
        city: customer.customers_city || '',
        contact: customer.customers_contact || '',
        address: customer.customers_address || '',
      });
    }
  }, [customer]);

  if (authLoading) return <div className="container" style={{ paddingTop: 24 }}>Loading...</div>;
  if (!customer) return <Navigate to="/checkout" replace />;

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/customer/orders/${confirmOrder.order_id}/confirm`, {
        method: 'POST',
        auth: 'customer',
        body: {
          invoice_no: confirmOrder.invoice_no,
          amount: confirmOrder.due_amount,
          payment_mode: paymentMode,
        },
      });
      showToast('Payment confirmed!');
      setConfirmOrder(null);
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/customer/profile', {
        method: 'PUT',
        auth: 'customer',
        body: profile,
      });
      setCustomer(res.customer);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/customer/change-password', {
        method: 'PUT',
        auth: 'customer',
        body: passwords,
      });
      showToast(res.message);
      setPasswords({ oldPassword: '', newPassword: '' });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account?')) return;
    await apiFetch('/customer/account', { method: 'DELETE', auth: 'customer' });
    logoutCustomer();
    navigate('/');
  };

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <div className="shop-layout">
        <aside>
          <div className="filter-card" style={{ textAlign: 'center' }}>
            {customer.customers_image && (
              <img
                src={`/uploads/customers/${customer.customers_image}`}
                alt={customer.customers_name}
                style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', marginBottom: 10 }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            )}
            <h3 style={{ border: 'none', marginBottom: 4 }}>{customer.customers_name}</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--muted)' }}>{customer.customers_email}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button className={`btn btn-sm ${tab === 'orders' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('orders')}>My Orders</button>
              <button className={`btn btn-sm ${tab === 'edit' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('edit')}>Edit Account</button>
              <button className={`btn btn-sm ${tab === 'password' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('password')}>Change Password</button>
              <button className="btn btn-sm btn-danger" onClick={handleDeleteAccount}>Delete Account</button>
            </div>
          </div>
        </aside>

        <main className="card">
          {tab === 'orders' && (
            <>
              <h2 style={{ marginTop: 0 }}>My Orders</h2>
              {confirmOrder && (
                <form onSubmit={handleConfirmPayment} className="card" style={{ marginBottom: 20, background: '#f8fafc' }}>
                  <h4 style={{ marginTop: 0 }}>Confirm Payment for Invoice #{confirmOrder.invoice_no}</h4>
                  <p>Amount Due: <strong>{formatINR(confirmOrder.due_amount)}</strong></p>
                  <div className="form-group">
                    <label>Payment Mode</label>
                    <select className="form-control" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                      <option value="Cash On Delivery">Cash On Delivery</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary btn-sm" type="submit">Confirm Payment</button>
                    <button className="btn btn-outline btn-sm" type="button" onClick={() => setConfirmOrder(null)}>Cancel</button>
                  </div>
                </form>
              )}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Product</th>
                      <th>Invoice</th>
                      <th>Amount</th>
                      <th>Qty</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o, idx) => (
                      <tr key={o.order_id}>
                        <td>{idx + 1}</td>
                        <td>{o.product_title || `Order #${o.order_id}`}</td>
                        <td>{o.invoice_no}</td>
                        <td>{formatINR(o.due_amount)}</td>
                        <td>{o.qty}</td>
                        <td>{o.order_date}</td>
                        <td>
                          <span className={`badge ${o.payment_status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>
                            {o.order_status} / {o.payment_status}
                          </span>
                        </td>
                        <td>
                          {o.payment_status !== 'Completed' ? (
                            <button className="btn btn-primary btn-sm" onClick={() => setConfirmOrder(o)}>
                              Confirm Paid
                            </button>
                          ) : (
                            <span style={{ color: 'var(--success)', fontWeight: 600 }}>Paid</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'edit' && (
            <form onSubmit={handleSaveProfile}>
              <h2 style={{ marginTop: 0 }}>Edit Your Account</h2>
              <div className="form-group">
                <label>Name</label>
                <input className="form-control" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input className="form-control" type="email" required value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Country</label>
                  <input className="form-control" value={profile.country} onChange={(e) => setProfile({ ...profile, country: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input className="form-control" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Contact</label>
                <input className="form-control" value={profile.contact} onChange={(e) => setProfile({ ...profile, contact: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input className="form-control" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
              </div>
              <button className="btn btn-primary" type="submit">Update Profile</button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} style={{ maxWidth: 420 }}>
              <h2 style={{ marginTop: 0 }}>Change Password</h2>
              <div className="form-group">
                <label>Current Password</label>
                <input className="form-control" type="password" required value={passwords.oldPassword} onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })} />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input className="form-control" type="password" required value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
              </div>
              <button className="btn btn-primary" type="submit">Update Password</button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
