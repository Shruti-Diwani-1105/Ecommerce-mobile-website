import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowRight } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useStore } from '../context/StoreContext';

export default function CartPage() {
  const { cart, refreshCart, showToast } = useStore();
  const [couponCode, setCouponCode] = useState('');

  const updateQty = async (id, qty) => {
    await apiFetch(`/store/cart/${id}`, { method: 'PATCH', body: { qty } });
    refreshCart();
  };

  const removeItem = async (id) => {
    await apiFetch(`/store/cart/${id}`, { method: 'DELETE' });
    refreshCart();
    showToast('Item removed from cart');
  };

  const applyCoupon = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/store/coupons/apply', { method: 'POST', body: { code: couponCode } });
      showToast(res.message);
      setCouponCode('');
      refreshCart();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <div style={{ marginBottom: 16, fontSize: 14, color: 'var(--muted)' }}>
        <Link to="/">Home</Link> / <span>Shopping Cart</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Shopping Cart</h1>
          <p style={{ margin: '0 0 18px', color: 'var(--muted)' }}>
            You currently have {cart.count} item(s) in your cart.
          </p>

          {cart.items.length === 0 ? (
            <div style={{ padding: '24px 0' }}>
              <p>Your cart is empty.</p>
              <Link to="/shop" className="btn btn-primary">Continue Shopping</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Sub-Total</th>
                    <th>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img
                          src={`/uploads/products/${item.product_img1}`}
                          alt={item.product_title}
                          style={{ width: 48, height: 48, objectFit: 'contain', borderRadius: 6, border: '1px solid var(--border)' }}
                        />
                        <Link to={`/product/${item.product_url}`} style={{ fontWeight: 600 }}>
                          {item.product_title}
                        </Link>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          className="form-control"
                          style={{ width: 76 }}
                          value={item.qty}
                          onChange={(e) => updateQty(item.id, Math.max(1, Number(e.target.value)))}
                        />
                      </td>
                      <td>{formatINR(item.p_price)}</td>
                      <td style={{ fontWeight: 700 }}>{formatINR(Number(item.p_price) * Number(item.qty))}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => removeItem(item.id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form onSubmit={applyCoupon} style={{ display: 'flex', gap: 10, marginTop: 20, maxWidth: 380 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Coupon Code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <button type="submit" className="btn btn-outline">Apply Coupon</button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Order Summary</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <span>Order Subtotal</span>
            <strong>{formatINR(cart.subtotal)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <span>Shipping &amp; Handling</span>
            <span>Free</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0', fontSize: 18 }}>
            <strong>Total</strong>
            <strong style={{ color: 'var(--primary-dark)' }}>{formatINR(cart.subtotal)}</strong>
          </div>
          {cart.items.length > 0 && (
            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%' }}>
              Proceed to Checkout <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
