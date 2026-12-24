import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../api';
import { useStore } from '../context/StoreContext';

export function RegisterPage() {
  const { setCustomer, showToast } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    country: 'India',
    city: '',
    contact: '',
    address: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/register', { method: 'POST', body: form });
      localStorage.setItem('customer_token', res.token);
      setCustomer(res.customer);
      showToast('Account registered successfully!');
      navigate('/account');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container" style={{ maxWidth: 540, paddingTop: 30 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Register A New Account</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Customer Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="form-control" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input className="form-control" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label>Country</label>
              <input className="form-control" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
            <div className="form-group">
              <label>City</label>
              <input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Contact Number</label>
            <input className="form-control" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea className="form-control" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} type="submit">Register</button>
        </form>
        <p style={{ marginTop: 14, fontSize: 14, textAlign: 'center' }}>
          Already have an account? <Link to="/checkout" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>Login</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [verified, setVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: verified ? { email, newPassword } : { email },
      });
      if (!verified && res.verified) {
        setVerified(true);
        showToast(res.message);
      } else {
        showToast(res.message);
        navigate('/checkout');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container" style={{ maxWidth: 440, paddingTop: 36 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Reset Password</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Registered Email</label>
            <input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={verified} />
          </div>
          {verified && (
            <div className="form-group">
              <label>New Password</label>
              <input className="form-control" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
          )}
          <button className="btn btn-primary" style={{ width: '100%' }} type="submit">
            {verified ? 'Update Password' : 'Verify Email'}
          </button>
        </form>
      </div>
    </div>
  );
}
