import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api';
import { useStore } from '../context/StoreContext';

export default function Footer() {
  const { customer, showToast } = useStore();
  const [categories, setCategories] = useState([]);
  const [email, setEmail] = useState('');

  useEffect(() => {
    apiFetch('/store/filters')
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast('Subscribed to Smart Cart updates!');
    setEmail('');
  };

  return (
    <>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <h4>Pages</h4>
            <ul>
              <li><Link to="/cart">Shopping Cart</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/shop">Shop</Link></li>
              <li><Link to={customer ? '/account' : '/checkout'}>My Account</Link></li>
            </ul>
          </div>

          <div>
            <h4>User Section</h4>
            <ul>
              <li><Link to={customer ? '/account' : '/checkout'}>{customer ? 'My Account' : 'Login'}</Link></li>
              <li><Link to="/register">Register</Link></li>
              <li><Link to="/terms">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4>Top Brands</h4>
            <ul>
              {categories.map((c) => (
                <li key={c.cat_id}>
                  <Link to={`/shop?cat=${c.cat_id}`}>{c.cat_title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Get The News</h4>
            <p style={{ fontSize: 14, color: 'var(--muted)' }}>
              Don&apos;t miss our latest smartphone launches &amp; offers.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: 6 }}>
              <input
                type="email"
                className="form-control"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">Subscribe</button>
            </form>
          </div>
        </div>
      </footer>
      <div className="copyright">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span>&copy; {new Date().getFullYear()} Smart Cart - Shruti Enterprise. All rights reserved.</span>
        </div>
      </div>
    </>
  );
}
