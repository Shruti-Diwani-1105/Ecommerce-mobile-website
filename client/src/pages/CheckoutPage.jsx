import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useStore } from '../context/StoreContext';
import PasswordInput from '../components/PasswordInput';

export default function CheckoutPage() {
  const { customer, setCustomer, cart, refreshCart, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [placing, setPlacing] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('customer_token', res.token);
      setCustomer(res.customer);
      showToast('Logged in successfully');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const placeOrder = async (paymentType) => {
    setPlacing(true);
    try {
      const res = await apiFetch('/customer/orders', {
        method: 'POST',
        auth: 'customer',
        body: { payment_type: paymentType },
      });
      await refreshCart();
      showToast(`Order #${res.invoice_no} submitted!`);
      navigate('/account');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (!customer) {
    return (
      <div className="container" style={{ maxWidth: 460, paddingTop: 36 }}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Customer Login</h2>
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>
            Sign in to complete your order or manage your account.
            <br />
            <small>Demo: <code>mcaumang007@gmail.com</code> / <code>123</code></small>
          </p>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email</label>
              <input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} type="submit">Login</button>
          </form>
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <Link to="/register" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>New? Register Here</Link>
            <Link to="/forgot-password" state={{ email }} style={{ color: 'var(--muted)' }}>Forgot Password?</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 680, paddingTop: 36 }}>
      <div className="card" style={{ textAlign: 'center' }}>
        <h1 style={{ marginTop: 0 }}>Payment Options For You</h1>
        <p style={{ color: 'var(--muted)' }}>
          Order Total: <strong>{formatINR(cart.subtotal)}</strong> ({cart.count} items)
        </p>

        {cart.items.length === 0 ? (
          <div>
            <p>Your cart is empty.</p>
            <Link to="/shop" className="btn btn-primary">Go to Shop</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginTop: 24 }}>
            <button className="btn btn-primary" disabled={placing} onClick={() => placeOrder('cod')}>
              <Truck size={18} /> Cash On Delivery
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
