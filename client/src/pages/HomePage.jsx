import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [data, setData] = useState({ slides: [], boxes: [], products: [] });
  const [slideIdx, setSlideIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/store/home')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (data.slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % data.slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [data.slides.length]);

  const currentSlide = data.slides[slideIdx];

  return (
    <div className="container">
      {currentSlide && (
        <div className="hero-slider">
          <div className="hero-content">
            <h1>{currentSlide.slide_name}</h1>
            <p style={{ margin: '0 0 20px', maxWidth: 440, color: '#cbd5e1' }}>
              Explore the latest flagship and budget smartphones at Shruti Enterprise.
            </p>
            <div>
              <Link to={currentSlide.slide_url?.startsWith('/') ? currentSlide.slide_url : '/shop'} className="btn btn-primary">
                Shop Now
              </Link>
            </div>
          </div>
          <div className="hero-media">
            <img
              className="hero-slide-img"
              src={`/uploads/sliders/${currentSlide.slide_image}`}
              alt={currentSlide.slide_name}
            />
          </div>
          <div className="hero-dots">
            {data.slides.map((s, idx) => (
              <button
                key={s.slide_id}
                className={`hero-dot ${idx === slideIdx ? 'active' : ''}`}
                onClick={() => setSlideIdx(idx)}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      <div className="section-header">
        <h2>Our Latest Products</h2>
        <Link to="/shop" className="btn btn-outline btn-sm">View All</Link>
      </div>

      {loading ? (
        <p>Loading products...</p>
      ) : (
        <div className="products-grid">
          {data.products.map((p) => (
            <ProductCard key={p.product_id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
