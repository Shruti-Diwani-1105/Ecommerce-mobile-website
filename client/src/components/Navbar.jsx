import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, Search, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function Navbar() {
  const { customer, cart } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('q') || '');

  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(search.trim() ? `/shop?q=${encodeURIComponent(search.trim())}` : '/shop');
  };

  return (
    <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand">
            <img src="/uploads/site/logo.jpg" alt="Smart Cart" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <span>Smart Cart</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/shop">Shop</NavLink>
            <NavLink to={customer ? '/account' : '/checkout'}>My Account</NavLink>
            <NavLink to="/cart">Shopping Cart</NavLink>
            <NavLink to="/contact">Contact Us</NavLink>
          </nav>

          <div className="nav-actions">
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="text"
                placeholder="Search mobiles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" aria-label="Search">
                <Search size={16} />
              </button>
            </form>

            <Link to="/cart" className="cart-btn">
              <ShoppingCart size={16} />
              <span>{cart.count} Items</span>
            </Link>
            {customer && (
              <Link to="/account" className="btn btn-outline btn-sm" title="My Account">
                <User size={16} />
              </Link>
            )}
          </div>
        </div>
      </header>
  );
}
