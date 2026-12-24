import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { apiFetch } from '../../api';
import { useStore } from '../../context/StoreContext';

function SimpleCrud({ title, endpoint, idField, fields, defaultForm }) {
  const { showToast } = useStore();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(defaultForm);

  const load = () => apiFetch(endpoint, { auth: 'admin' }).then(setRows);
  useEffect(() => { load(); }, [endpoint]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(endpoint, { method: 'POST', auth: 'admin', body: form });
      showToast(`${title} added`);
      setForm(defaultForm);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete this item?`)) return;
    await apiFetch(`${endpoint}/${id}`, { method: 'DELETE', auth: 'admin' });
    showToast('Deleted');
    load();
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>{title}</h1>
      <form onSubmit={handleAdd} className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {fields.map((f) => (
            <div className="form-group" key={f.key}>
              <label>{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea className="form-control" required={f.required} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : (
                <input className="form-control" type={f.type || 'text'} required={f.required} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              )}
            </div>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" type="submit"><Plus size={14} /> Add</button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              {fields.map((f) => <th key={f.key}>{f.label}</th>)}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[idField]}>
                <td>{r[idField]}</td>
                {fields.map((f) => <td key={f.key}>{r[f.key]}</td>)}
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r[idField])}>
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

export function AdminCategoriesPage() {
  return (
    <SimpleCrud
      title="Categories (Brands)"
      endpoint="/admin/categories"
      idField="cat_id"
      defaultForm={{ cat_title: '' }}
      fields={[{ key: 'cat_title', label: 'Category Title', required: true }]}
    />
  );
}

export function AdminProductCategoriesPage() {
  return (
    <SimpleCrud
      title="Product Categories"
      endpoint="/admin/product-categories"
      idField="p_cat_id"
      defaultForm={{ p_cat_title: '', p_cat_top: 'no', p_cat_image: '' }}
      fields={[
        { key: 'p_cat_title', label: 'Title', required: true },
        { key: 'p_cat_top', label: 'Top (yes/no)' },
        { key: 'p_cat_image', label: 'Image Filename' },
      ]}
    />
  );
}

export function AdminManufacturersPage() {
  return (
    <SimpleCrud
      title="Manufacturers"
      endpoint="/admin/manufacturers"
      idField="manufacturer_id"
      defaultForm={{ manufacturer_title: '', manufacturer_top: 'no', manufacturer_image: '' }}
      fields={[
        { key: 'manufacturer_title', label: 'Title', required: true },
        { key: 'manufacturer_top', label: 'Top (yes/no)' },
        { key: 'manufacturer_image', label: 'Image Filename' },
      ]}
    />
  );
}

export function AdminCouponsPage() {
  return (
    <SimpleCrud
      title="Coupons"
      endpoint="/admin/coupons"
      idField="coupon_id"
      defaultForm={{ product_id: 1, coupon_title: '', coupon_price: '', coupon_code: '', coupon_limit: 10 }}
      fields={[
        { key: 'product_id', label: 'Product ID', type: 'number', required: true },
        { key: 'coupon_title', label: 'Title', required: true },
        { key: 'coupon_price', label: 'Discounted Price', required: true },
        { key: 'coupon_code', label: 'Code', required: true },
        { key: 'coupon_limit', label: 'Limit', type: 'number' },
      ]}
    />
  );
}

export function AdminSlidesPage() {
  return (
    <SimpleCrud
      title="Homepage Slides"
      endpoint="/admin/slides"
      idField="slide_id"
      defaultForm={{ slide_name: '', slide_image: '', slide_url: '/shop' }}
      fields={[
        { key: 'slide_name', label: 'Slide Name', required: true },
        { key: 'slide_image', label: 'Image Filename', required: true },
        { key: 'slide_url', label: 'Target URL' },
      ]}
    />
  );
}

export function AdminBoxesPage() {
  return (
    <SimpleCrud
      title="Info Boxes"
      endpoint="/admin/boxes"
      idField="box_id"
      defaultForm={{ box_title: '', box_desc: '' }}
      fields={[
        { key: 'box_title', label: 'Box Title', required: true },
        { key: 'box_desc', label: 'Description', type: 'textarea', required: true },
      ]}
    />
  );
}

export function AdminTermsPage() {
  return (
    <SimpleCrud
      title="Terms & Policies"
      endpoint="/admin/terms"
      idField="term_id"
      defaultForm={{ term_title: '', term_link: '', term_desc: '' }}
      fields={[
        { key: 'term_title', label: 'Title', required: true },
        { key: 'term_link', label: 'Link Key' },
        { key: 'term_desc', label: 'Description', type: 'textarea', required: true },
      ]}
    />
  );
}
