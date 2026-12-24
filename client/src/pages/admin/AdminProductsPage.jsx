import { useEffect, useState } from 'react';
import { Trash2, Edit, Plus } from 'lucide-react';
import { apiFetch, formatINR } from '../../api';
import { useStore } from '../../context/StoreContext';

const emptyProduct = {
  product_title: '',
  product_url: '',
  cat_id: 1,
  product_price: '',
  product_sale: 0,
  product_label: 'new',
  product_keywords: '',
  product_desc: '',
  product_features: '',
  product_img1: '',
  product_img2: '',
  product_img3: '',
};

export default function AdminProductsPage() {
  const { showToast } = useStore();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);

  const load = () => {
    apiFetch('/admin/products', { auth: 'admin' }).then(setProducts);
    apiFetch('/admin/categories', { auth: 'admin' }).then(setCategories);
  };

  useEffect(load, []);

  const uploadImg = async (field, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiFetch('/admin/upload/products', { method: 'POST', auth: 'admin', body: fd });
      setForm((prev) => ({ ...prev, [field]: res.filename }));
      showToast('Image uploaded');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing === 'new') {
        await apiFetch('/admin/products', { method: 'POST', auth: 'admin', body: form });
        showToast('Product created');
      } else {
        await apiFetch(`/admin/products/${editing}`, { method: 'PUT', auth: 'admin', body: form });
        showToast('Product updated');
      }
      setEditing(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await apiFetch(`/admin/products/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Product deleted');
    load();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ margin: 0 }}>Products</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ ...emptyProduct, cat_id: categories[0]?.cat_id || 1 }); setEditing('new'); }}>
          <Plus size={16} /> Insert Product
        </button>
      </div>

      {editing !== null && (
        <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'Insert New Product' : 'Edit Product'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label>Title</label>
              <input className="form-control" required value={form.product_title} onChange={(e) => setForm({ ...form, product_title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>URL Slug</label>
              <input className="form-control" required value={form.product_url} onChange={(e) => setForm({ ...form, product_url: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select className="form-control" value={form.cat_id} onChange={(e) => setForm({ ...form, cat_id: Number(e.target.value) })}>
                {categories.map((c) => <option key={c.cat_id} value={c.cat_id}>{c.cat_title}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Price (₹)</label>
              <input className="form-control" type="number" required value={form.product_price} onChange={(e) => setForm({ ...form, product_price: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Sale Price (₹)</label>
              <input className="form-control" type="number" value={form.product_sale} onChange={(e) => setForm({ ...form, product_sale: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Label</label>
              <select className="form-control" value={form.product_label} onChange={(e) => setForm({ ...form, product_label: e.target.value })}>
                <option value="new">new</option>
                <option value="sale">sale</option>
                <option value="">none</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {['product_img1', 'product_img2', 'product_img3'].map((f, idx) => (
              <div className="form-group" key={f}>
                <label>Image {idx + 1} ({form[f] || 'none'})</label>
                <input type="file" accept="image/*" className="form-control" onChange={(e) => uploadImg(f, e.target.files[0])} />
              </div>
            ))}
          </div>

          <div className="form-group">
            <label>Keywords</label>
            <input className="form-control" value={form.product_keywords} onChange={(e) => setForm({ ...form, product_keywords: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Description (HTML allowed)</label>
            <textarea className="form-control" rows={3} value={form.product_desc} onChange={(e) => setForm({ ...form, product_desc: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Features (HTML allowed)</label>
            <textarea className="form-control" rows={3} value={form.product_features} onChange={(e) => setForm({ ...form, product_features: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" type="submit">Save Product</button>
            <button className="btn btn-outline" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Image</th>
              <th>Title</th>
              <th>Category</th>
              <th>Price</th>
              <th>Sale</th>
              <th>Label</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.product_id}>
                <td>{p.product_id}</td>
                <td>
                  <img src={`/uploads/products/${p.product_img1}`} alt="" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                </td>
                <td>{p.product_title}</td>
                <td>{p.cat_title}</td>
                <td>{formatINR(p.product_price)}</td>
                <td>{formatINR(p.product_sale)}</td>
                <td>{p.product_label}</td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => { setForm(p); setEditing(p.product_id); }}>
                    <Edit size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.product_id)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
