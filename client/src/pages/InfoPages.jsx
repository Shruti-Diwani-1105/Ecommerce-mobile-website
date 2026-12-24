import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { useStore } from '../context/StoreContext';

export function ContactPage() {
  const { showToast } = useStore();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/store/contact', { method: 'POST', body: form });
      showToast(res.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="container" style={{ maxWidth: 680, paddingTop: 28 }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Contact Us</h1>
        <p style={{ color: 'var(--muted)' }}>
          If you have any questions, please feel free to contact us. Our customer service center works 24/7.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="form-control" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Subject</label>
            <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Message</label>
            <textarea className="form-control" rows={4} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button className="btn btn-primary" type="submit">Send Message</button>
        </form>
      </div>
    </div>
  );
}

export function TermsPage() {
  const [terms, setTerms] = useState([]);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    apiFetch('/store/terms').then((data) => {
      setTerms(data);
      if (data.length) setActiveId(data[0].term_id);
    });
  }, []);

  const current = terms.find((t) => t.term_id === activeId);

  return (
    <div className="container" style={{ paddingTop: 28 }}>
      <div className="shop-layout">
        <aside>
          <div className="filter-card">
            <h3>Policies &amp; Terms</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {terms.map((t) => (
                <button
                  key={t.term_id}
                  className={`btn btn-sm ${t.term_id === activeId ? 'btn-primary' : 'btn-outline'}`}
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => setActiveId(t.term_id)}
                >
                  {t.term_title}
                </button>
              ))}
            </div>
          </div>
        </aside>
        <main className="card">
          {current ? (
            <>
              <h1 style={{ marginTop: 0 }}>{current.term_title}</h1>
              <p style={{ whiteSpace: 'pre-line', color: 'var(--text)' }}>{current.term_desc}</p>
            </>
          ) : (
            <p>Loading terms...</p>
          )}
        </main>
      </div>
    </div>
  );
}
