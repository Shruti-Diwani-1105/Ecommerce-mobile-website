import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../../api';
import { useStore } from '../../context/StoreContext';
import PasswordInput from '../../components/PasswordInput';

export default function AdminLoginPage() {
  const { setAdmin, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/admin/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('admin_token', res.token);
      setAdmin(res.admin);
      showToast(`Welcome back, ${res.admin.admin_name}`);
      navigate('/admin');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--dark-2)', padding: 16 }}>
      <div className="card" style={{ width: '100%', maxWidth: 420 }}>
        <h2 style={{ marginTop: 0 }}>Admin Login</h2>
        <p style={{ color: 'var(--muted)', fontSize: 13 }}>
          Demo: <code>mcaumang007@gmail.com</code> / <code>007</code>
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Admin Email</label>
            <input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }} type="submit">Log In</button>
        </form>
        <div style={{ marginTop: 14, textAlign: 'center', fontSize: 13 }}>
          <Link to="/" style={{ color: 'var(--primary-dark)' }}>Back to Storefront</Link>
        </div>
      </div>
    </div>
  );
}
