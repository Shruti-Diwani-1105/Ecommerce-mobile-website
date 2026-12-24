import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiFetch } from '../api';
import ProductCard from '../components/ProductCard';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({ categories: [], productCategories: [], manufacturers: [] });
  const [selectedCats, setSelectedCats] = useState(() => {
    const c = searchParams.get('cat');
    return c ? c.split(',').map(Number).filter(Boolean) : [];
  });
  const [selectedPCats, setSelectedPCats] = useState([]);
  const [selectedMans, setSelectedMans] = useState([]);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const query = searchParams.get('q') || '';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    apiFetch('/store/filters').then(setFilters).catch(() => {});
  }, []);

  useEffect(() => {
    const c = searchParams.get('cat');
    setSelectedCats(c ? c.split(',').map(Number).filter(Boolean) : []);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCats.length) params.set('cat', selectedCats.join(','));
    if (selectedPCats.length) params.set('p_cat', selectedPCats.join(','));
    if (selectedMans.length) params.set('man', selectedMans.join(','));
    if (query) params.set('q', query);
    params.set('page', String(page));
    params.set('limit', '6');

    apiFetch(`/store/products?${params.toString()}`)
      .then(setResult)
      .finally(() => setLoading(false));
  }, [selectedCats, selectedPCats, selectedMans, query, page]);

  const toggleCategory = (id) => {
    const nextCats = selectedCats.includes(id)
      ? selectedCats.filter((x) => x !== id)
      : [...selectedCats, id];
    setSelectedCats(nextCats);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextCats.length) next.set('cat', nextCats.join(','));
      else next.delete('cat');
      next.set('page', '1');
      return next;
    });
  };

  const toggle = (list, setList, id) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', '1');
      return next;
    });
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <div className="container">
      <div style={{ margin: '18px 0 6px', fontSize: 14, color: 'var(--muted)' }}>
        <Link to="/">Home</Link> / <span>Shop</span>
      </div>

      <div className="shop-layout">
        <aside>
          <div className="filter-card">
            <h3>Categories (Brands)</h3>
            <ul className="filter-list">
              {filters.categories.map((c) => (
                <li key={c.cat_id}>
                  <label className="filter-item">
                    <input
                      type="checkbox"
                      checked={selectedCats.includes(c.cat_id)}
                      onChange={() => toggleCategory(c.cat_id)}
                    />
                    <span>{c.cat_title}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          {filters.productCategories.length > 0 && (
            <div className="filter-card">
              <h3>Product Categories</h3>
              <ul className="filter-list">
                {filters.productCategories.map((pc) => (
                  <li key={pc.p_cat_id}>
                    <label className="filter-item">
                      <input
                        type="checkbox"
                        checked={selectedPCats.includes(pc.p_cat_id)}
                        onChange={() => toggle(selectedPCats, setSelectedPCats, pc.p_cat_id)}
                      />
                      <span>{pc.p_cat_title}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

        </aside>

        <main>
          <div className="card" style={{ marginBottom: 20 }}>
            <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Shop</h1>
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              {query ? `Showing results for "${query}"` : 'Our shop offers multi-category smartphones.'} ({result.total} items)
            </p>
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : result.items.length === 0 ? (
            <div className="card">No products match your filters.</div>
          ) : (
            <div className="products-grid">
              {result.items.map((p) => (
                <ProductCard key={p.product_id} product={p} />
              ))}
            </div>
          )}

          {result.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
              {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  className={`btn btn-sm ${pNum === result.page ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.set('page', String(pNum));
                    setSearchParams(next);
                  }}
                >
                  {pNum}
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
