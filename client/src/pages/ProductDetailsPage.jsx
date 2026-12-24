import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { apiFetch, formatINR } from '../api';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const { addToCart } = useStore();
  const [data, setData] = useState(null);
  const [activeImg, setActiveImg] = useState('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('desc');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/store/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        setData(res);
        setActiveImg(res.product.product_img1);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="container" style={{ padding: '40px 16px' }}>Loading product...</div>;
  if (!data) return <div className="container" style={{ padding: '40px 16px' }}>Product not found.</div>;

  const { product, related } = data;
  const images = [product.product_img1, product.product_img2, product.product_img3].filter(Boolean);
  const isSale = product.product_label === 'sale' && Number(product.product_sale) > 0;

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <div style={{ marginBottom: 16, fontSize: 14, color: 'var(--muted)' }}>
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <span>{product.product_title}</span>
      </div>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 28 }}>
        <div>
          <div style={{ height: 380, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)', borderRadius: 10, padding: 16, background: '#fff' }}>
            <img
              src={`/uploads/products/${activeImg || product.product_img1}`}
              alt={product.product_title}
              style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(img)}
                style={{
                  border: activeImg === img ? '2px solid var(--primary)' : '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 4,
                  background: '#fff',
                  cursor: 'pointer',
                  width: 72,
                  height: 72,
                }}
              >
                <img src={`/uploads/products/${img}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </button>
            ))}
          </div>
        </div>

        <div>
          {product.cat_title && <span className="product-cat">{product.cat_title}</span>}
          <h1 style={{ margin: '6px 0 12px', fontSize: 28 }}>{product.product_title}</h1>

          <div className="product-price" style={{ fontSize: 24, marginBottom: 18 }}>
            {isSale ? (
              <>
                <del style={{ fontSize: 18 }}>{formatINR(product.product_price)}</del>
                <span>{formatINR(product.product_sale)}</span>
              </>
            ) : (
              <span>{formatINR(product.product_price)}</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 24 }}>
            <label style={{ fontWeight: 600 }}>Quantity:</label>
            <select
              className="form-control"
              style={{ width: 90 }}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={() => addToCart(product.product_id, qty)}>
              <ShoppingCart size={18} /> Add to Cart
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button className={`btn btn-sm ${tab === 'desc' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('desc')}>
                Description
              </button>
              <button className={`btn btn-sm ${tab === 'features' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('features')}>
                Features
              </button>
            </div>
            <div
              style={{ fontSize: 14, color: 'var(--text)' }}
              dangerouslySetInnerHTML={{ __html: tab === 'desc' ? product.product_desc : product.product_features }}
            />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <>
          <div className="section-header">
            <h2>You May Also Like</h2>
          </div>
          <div className="products-grid">
            {related.map((p) => (
              <ProductCard key={p.product_id} product={p} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
