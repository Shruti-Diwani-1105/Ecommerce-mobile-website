import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { col, getNextId, asyncHandler } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.join(__dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const allowed = ['products', 'sliders', 'manufacturers', 'customers', 'admins', 'categories'];
    const folder = allowed.includes(req.params.folder) ? req.params.folder : 'products';
    const dir = path.join(uploadsRoot, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  },
});
const upload = multer({ storage });

const router = Router();
router.use(requireAdmin);

// Upload image
router.post('/upload/:folder', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ filename: req.file.filename, url: `/uploads/${req.params.folder}/${req.file.filename}` });
});

// Dashboard stats
router.get('/dashboard', asyncHandler(async (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);
  const currentYear = today.slice(0, 4);

  const [products, customers, categories, pendingOrders, allPayments, recentRaw] = await Promise.all([
    col('products').countDocuments(),
    col('customers').countDocuments(),
    col('categories').countDocuments(),
    col('pending_orders').countDocuments(),
    col('payments').find({}, { projection: { _id: 0, amount: 1, payment_date: 1 } }).toArray(),
    col('pending_orders').find({}, { projection: { _id: 0 } }).sort({ order_id: -1 }).limit(6).toArray(),
  ]);

  let dailySales = 0;
  let monthlySales = 0;
  let yearlySales = 0;
  let totalSales = 0;
  for (const p of allPayments) {
    const amt = Number(p.amount) || 0;
    const d = String(p.payment_date || '');
    totalSales += amt;
    if (d === today) dailySales += amt;
    if (d.startsWith(currentMonth)) monthlySales += amt;
    if (d.startsWith(currentYear)) yearlySales += amt;
  }

  const custIds = [...new Set(recentRaw.map((r) => r.customers_id).filter(Boolean))];
  const prodIds = [...new Set(recentRaw.map((r) => Number(r.product_id)).filter(Boolean))];

  const [custRows, prodRows] = await Promise.all([
    custIds.length ? col('customers').find({ customers_id: { $in: custIds } }, { projection: { _id: 0, customers_id: 1, customers_email: 1 } }).toArray() : [],
    prodIds.length ? col('products').find({ product_id: { $in: prodIds } }, { projection: { _id: 0, product_id: 1, product_title: 1 } }).toArray() : [],
  ]);

  const custMap = new Map(custRows.map((c) => [c.customers_id, c.customers_email]));
  const prodMap = new Map(prodRows.map((p) => [p.product_id, p.product_title]));

  const recentOrders = recentRaw.map((po) => ({
    ...po,
    customers_email: custMap.get(po.customers_id) ?? null,
    product_title: prodMap.get(Number(po.product_id)) ?? null,
  }));

  res.json({
    counts: { products, customers, categories, pendingOrders },
    sales: { dailySales, monthlySales, yearlySales, totalSales },
    recentOrders,
  });
}));

// Report
router.get('/report', asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const filter = {};
  if (from && to) {
    filter.order_date = { $gte: String(from), $lte: String(to) };
  }

  const orders = await col('customer_orders').find(filter, { projection: { _id: 0 } }).sort({ order_id: -1 }).toArray();
  const custIds = [...new Set(orders.map((o) => o.customers_id).filter(Boolean))];
  const custRows = custIds.length
    ? await col('customers').find({ customers_id: { $in: custIds } }, { projection: { _id: 0, customers_id: 1, customers_name: 1, customers_email: 1 } }).toArray()
    : [];
  const custMap = new Map(custRows.map((c) => [c.customers_id, c]));

  const rows = orders.map((co) => {
    const c = custMap.get(co.customers_id);
    return {
      order_id: co.order_id,
      invoice_no: co.invoice_no,
      due_amount: co.due_amount,
      qty: co.qty,
      order_date: co.order_date,
      order_status: co.order_status,
      payment_status: co.payment_status,
      customers_name: c?.customers_name ?? null,
      customers_email: c?.customers_email ?? null,
    };
  });

  const totalRevenue = rows.reduce((s, r) => s + Number(r.due_amount), 0);
  res.json({ rows, totalRevenue });
}));

// Products CRUD
router.get('/products', asyncHandler(async (_req, res) => {
  const [products, categories] = await Promise.all([
    col('products').find({}, { projection: { _id: 0 } }).sort({ product_id: -1 }).toArray(),
    col('categories').find({}, { projection: { _id: 0 } }).toArray(),
  ]);
  const catMap = new Map(categories.map((c) => [c.cat_id, c.cat_title]));
  res.json(products.map((p) => ({ ...p, cat_title: catMap.get(p.cat_id) ?? null })));
}));

router.post('/products', asyncHandler(async (req, res) => {
  const { cat_id, p_cat_id = 0, manufacturer_id = 0, product_title, product_url, product_img1 = '', product_img2 = '', product_img3 = '', product_price, product_keywords = '', product_desc = '', product_features = '', product_label = 'new', product_sale = 0 } = req.body;
  const product_id = await getNextId('products');
  await col('products').insertOne({
    product_id,
    cat_id: Number(cat_id),
    p_cat_id: Number(p_cat_id),
    manufacturer_id: Number(manufacturer_id),
    date: new Date().toISOString().replace('T', ' ').slice(0, 19),
    product_title,
    product_url,
    product_img1,
    product_img2,
    product_img3,
    product_price: Number(product_price),
    product_keywords,
    product_desc,
    product_features,
    product_label,
    product_sale: Number(product_sale),
  });
  res.status(201).json({ product_id });
}));

router.put('/products/:id', asyncHandler(async (req, res) => {
  const { cat_id, p_cat_id = 0, manufacturer_id = 0, product_title, product_url, product_img1, product_img2, product_img3, product_price, product_keywords = '', product_desc = '', product_features = '', product_label = '', product_sale = 0 } = req.body;
  await col('products').updateOne(
    { product_id: Number(req.params.id) },
    {
      $set: {
        cat_id: Number(cat_id),
        p_cat_id: Number(p_cat_id),
        manufacturer_id: Number(manufacturer_id),
        product_title,
        product_url,
        product_img1: product_img1 || '',
        product_img2: product_img2 || '',
        product_img3: product_img3 || '',
        product_price: Number(product_price),
        product_keywords,
        product_desc,
        product_features,
        product_label,
        product_sale: Number(product_sale),
      },
    }
  );
  res.json({ message: 'Product updated' });
}));

router.delete('/products/:id', asyncHandler(async (req, res) => {
  await col('products').deleteOne({ product_id: Number(req.params.id) });
  res.json({ message: 'Product deleted' });
}));

// Categories CRUD
router.get('/categories', asyncHandler(async (_req, res) => {
  res.json(await col('categories').find({}, { projection: { _id: 0 } }).sort({ cat_id: -1 }).toArray());
}));
router.post('/categories', asyncHandler(async (req, res) => {
  const cat_id = await getNextId('categories');
  await col('categories').insertOne({ cat_id, cat_title: req.body.cat_title });
  res.status(201).json({ cat_id });
}));
router.put('/categories/:id', asyncHandler(async (req, res) => {
  await col('categories').updateOne({ cat_id: Number(req.params.id) }, { $set: { cat_title: req.body.cat_title } });
  res.json({ message: 'Category updated' });
}));
router.delete('/categories/:id', asyncHandler(async (req, res) => {
  await col('categories').deleteOne({ cat_id: Number(req.params.id) });
  res.json({ message: 'Category deleted' });
}));

// Product Categories CRUD
router.get('/product-categories', asyncHandler(async (_req, res) => {
  res.json(await col('product_categories').find({}, { projection: { _id: 0 } }).sort({ p_cat_id: -1 }).toArray());
}));
router.post('/product-categories', asyncHandler(async (req, res) => {
  const { p_cat_title, p_cat_top = 'no', p_cat_image = '' } = req.body;
  const p_cat_id = await getNextId('product_categories');
  await col('product_categories').insertOne({ p_cat_id, p_cat_title, p_cat_top, p_cat_image });
  res.status(201).json({ p_cat_id });
}));
router.put('/product-categories/:id', asyncHandler(async (req, res) => {
  const { p_cat_title, p_cat_top = 'no', p_cat_image = '' } = req.body;
  await col('product_categories').updateOne({ p_cat_id: Number(req.params.id) }, { $set: { p_cat_title, p_cat_top, p_cat_image } });
  res.json({ message: 'Product category updated' });
}));
router.delete('/product-categories/:id', asyncHandler(async (req, res) => {
  await col('product_categories').deleteOne({ p_cat_id: Number(req.params.id) });
  res.json({ message: 'Product category deleted' });
}));

// Manufacturers CRUD
router.get('/manufacturers', asyncHandler(async (_req, res) => {
  res.json(await col('manufacturers').find({}, { projection: { _id: 0 } }).sort({ manufacturer_id: -1 }).toArray());
}));
router.post('/manufacturers', asyncHandler(async (req, res) => {
  const { manufacturer_title, manufacturer_top = 'no', manufacturer_image = '' } = req.body;
  const manufacturer_id = await getNextId('manufacturers');
  await col('manufacturers').insertOne({ manufacturer_id, manufacturer_title, manufacturer_top, manufacturer_image });
  res.status(201).json({ manufacturer_id });
}));
router.put('/manufacturers/:id', asyncHandler(async (req, res) => {
  const { manufacturer_title, manufacturer_top = 'no', manufacturer_image = '' } = req.body;
  await col('manufacturers').updateOne(
    { manufacturer_id: Number(req.params.id) },
    { $set: { manufacturer_title, manufacturer_top, manufacturer_image } }
  );
  res.json({ message: 'Manufacturer updated' });
}));
router.delete('/manufacturers/:id', asyncHandler(async (req, res) => {
  await col('manufacturers').deleteOne({ manufacturer_id: Number(req.params.id) });
  res.json({ message: 'Manufacturer deleted' });
}));

// Coupons CRUD
router.get('/coupons', asyncHandler(async (_req, res) => {
  const [coupons, products] = await Promise.all([
    col('coupons').find({}, { projection: { _id: 0 } }).sort({ coupon_id: -1 }).toArray(),
    col('products').find({}, { projection: { _id: 0, product_id: 1, product_title: 1 } }).toArray(),
  ]);
  const prodMap = new Map(products.map((p) => [p.product_id, p.product_title]));
  res.json(coupons.map((c) => ({ ...c, product_title: prodMap.get(c.product_id) ?? null })));
}));
router.post('/coupons', asyncHandler(async (req, res) => {
  const { product_id, coupon_title, coupon_price, coupon_code, coupon_limit = 10 } = req.body;
  const coupon_id = await getNextId('coupons');
  await col('coupons').insertOne({
    coupon_id,
    product_id: Number(product_id),
    coupon_title,
    coupon_price: String(coupon_price),
    coupon_code,
    coupon_limit: Number(coupon_limit),
    coupon_used: 0,
  });
  res.status(201).json({ coupon_id });
}));
router.put('/coupons/:id', asyncHandler(async (req, res) => {
  const { product_id, coupon_title, coupon_price, coupon_code, coupon_limit = 10 } = req.body;
  await col('coupons').updateOne(
    { coupon_id: Number(req.params.id) },
    { $set: { product_id: Number(product_id), coupon_title, coupon_price: String(coupon_price), coupon_code, coupon_limit: Number(coupon_limit) } }
  );
  res.json({ message: 'Coupon updated' });
}));
router.delete('/coupons/:id', asyncHandler(async (req, res) => {
  await col('coupons').deleteOne({ coupon_id: Number(req.params.id) });
  res.json({ message: 'Coupon deleted' });
}));

// Slides CRUD
router.get('/slides', asyncHandler(async (_req, res) => {
  res.json(await col('slider').find({}, { projection: { _id: 0 } }).sort({ slide_id: -1 }).toArray());
}));
router.post('/slides', asyncHandler(async (req, res) => {
  const { slide_name, slide_image, slide_url = '' } = req.body;
  const slide_id = await getNextId('slider');
  await col('slider').insertOne({ slide_id, slide_name, slide_image, slide_url });
  res.status(201).json({ slide_id });
}));
router.put('/slides/:id', asyncHandler(async (req, res) => {
  const { slide_name, slide_image, slide_url = '' } = req.body;
  await col('slider').updateOne({ slide_id: Number(req.params.id) }, { $set: { slide_name, slide_image, slide_url } });
  res.json({ message: 'Slide updated' });
}));
router.delete('/slides/:id', asyncHandler(async (req, res) => {
  await col('slider').deleteOne({ slide_id: Number(req.params.id) });
  res.json({ message: 'Slide deleted' });
}));

// Boxes CRUD
router.get('/boxes', asyncHandler(async (_req, res) => {
  res.json(await col('boxes_section').find({}, { projection: { _id: 0 } }).sort({ box_id: -1 }).toArray());
}));
router.post('/boxes', asyncHandler(async (req, res) => {
  const box_id = await getNextId('boxes_section');
  await col('boxes_section').insertOne({ box_id, box_title: req.body.box_title, box_desc: req.body.box_desc });
  res.status(201).json({ box_id });
}));
router.put('/boxes/:id', asyncHandler(async (req, res) => {
  await col('boxes_section').updateOne({ box_id: Number(req.params.id) }, { $set: { box_title: req.body.box_title, box_desc: req.body.box_desc } });
  res.json({ message: 'Box updated' });
}));
router.delete('/boxes/:id', asyncHandler(async (req, res) => {
  await col('boxes_section').deleteOne({ box_id: Number(req.params.id) });
  res.json({ message: 'Box deleted' });
}));

// Terms CRUD
router.get('/terms', asyncHandler(async (_req, res) => {
  res.json(await col('terms').find({}, { projection: { _id: 0 } }).sort({ term_id: -1 }).toArray());
}));
router.post('/terms', asyncHandler(async (req, res) => {
  const term_id = await getNextId('terms');
  await col('terms').insertOne({ term_id, term_title: req.body.term_title, term_link: req.body.term_link || '', term_desc: req.body.term_desc });
  res.status(201).json({ term_id });
}));
router.put('/terms/:id', asyncHandler(async (req, res) => {
  await col('terms').updateOne(
    { term_id: Number(req.params.id) },
    { $set: { term_title: req.body.term_title, term_link: req.body.term_link || '', term_desc: req.body.term_desc } }
  );
  res.json({ message: 'Term updated' });
}));
router.delete('/terms/:id', asyncHandler(async (req, res) => {
  await col('terms').deleteOne({ term_id: Number(req.params.id) });
  res.json({ message: 'Term deleted' });
}));

// Customers list / delete
router.get('/customers', asyncHandler(async (_req, res) => {
  res.json(await col('customers').find({}, { projection: { _id: 0, customers_pass: 0, customers_ip: 0 } }).sort({ customers_id: -1 }).toArray());
}));
router.delete('/customers/:id', asyncHandler(async (req, res) => {
  await col('customers').deleteOne({ customers_id: Number(req.params.id) });
  res.json({ message: 'Customer deleted' });
}));

// Orders list / update / delete
router.get('/orders', asyncHandler(async (_req, res) => {
  const pendingOrders = await col('pending_orders').find({}, { projection: { _id: 0 } }).sort({ order_id: -1 }).toArray();
  const custIds = [...new Set(pendingOrders.map((po) => po.customers_id).filter(Boolean))];
  const prodIds = [...new Set(pendingOrders.map((po) => Number(po.product_id)).filter(Boolean))];
  const invoices = [...new Set(pendingOrders.map((po) => po.invoice_no).filter(Boolean))];

  const [custRows, prodRows, coRows] = await Promise.all([
    custIds.length ? col('customers').find({ customers_id: { $in: custIds } }, { projection: { _id: 0, customers_id: 1, customers_email: 1, customers_name: 1 } }).toArray() : [],
    prodIds.length ? col('products').find({ product_id: { $in: prodIds } }, { projection: { _id: 0, product_id: 1, product_title: 1 } }).toArray() : [],
    invoices.length ? col('customer_orders').find({ invoice_no: { $in: invoices } }, { projection: { _id: 0, invoice_no: 1, customers_id: 1, order_date: 1, due_amount: 1 } }).toArray() : [],
  ]);

  const custMap = new Map(custRows.map((c) => [c.customers_id, c]));
  const prodMap = new Map(prodRows.map((p) => [p.product_id, p.product_title]));
  const coMap = new Map(coRows.map((co) => [`${co.invoice_no}:${co.customers_id}`, co]));

  const rows = pendingOrders.map((po) => {
    const c = custMap.get(po.customers_id);
    const co = coMap.get(`${po.invoice_no}:${po.customers_id}`);
    return {
      ...po,
      customers_email: c?.customers_email ?? null,
      customers_name: c?.customers_name ?? null,
      product_title: prodMap.get(Number(po.product_id)) ?? null,
      order_date: co?.order_date ?? null,
      due_amount: co?.due_amount ?? null,
    };
  });

  res.json(rows);
}));

router.put('/orders/:id', asyncHandler(async (req, res) => {
  const { order_status, payment_status } = req.body;
  const po = await col('pending_orders').findOne({ order_id: Number(req.params.id) }, { projection: { _id: 0 } });
  if (!po) return res.status(404).json({ error: 'Order not found' });

  const nextPaymentStatus = payment_status || po.payment_status;
  await Promise.all([
    col('pending_orders').updateOne({ order_id: po.order_id }, { $set: { order_status, payment_status: nextPaymentStatus } }),
    col('customer_orders').updateMany({ invoice_no: po.invoice_no }, { $set: { order_status, payment_status: nextPaymentStatus } }),
  ]);
  res.json({ message: 'Order updated' });
}));

router.delete('/orders/:id', asyncHandler(async (req, res) => {
  const po = await col('pending_orders').findOne({ order_id: Number(req.params.id) }, { projection: { _id: 0 } });
  if (po) {
    await col('customer_orders').deleteMany({ invoice_no: po.invoice_no });
  }
  await col('pending_orders').deleteOne({ order_id: Number(req.params.id) });
  res.json({ message: 'Order deleted' });
}));

// Payments list / delete
router.get('/payments', asyncHandler(async (_req, res) => {
  res.json(await col('payments').find({}, { projection: { _id: 0 } }).sort({ payment_id: -1 }).toArray());
}));
router.delete('/payments/:id', asyncHandler(async (req, res) => {
  await col('payments').deleteOne({ payment_id: Number(req.params.id) });
  res.json({ message: 'Payment deleted' });
}));

// Admin Users CRUD
router.get('/users', asyncHandler(async (_req, res) => {
  res.json(await col('admins').find({}, { projection: { _id: 0, admin_pass: 0 } }).sort({ admin_id: -1 }).toArray());
}));
router.post('/users', asyncHandler(async (req, res) => {
  const { admin_name, admin_email, admin_pass, admin_country = '', admin_about = '', admin_contact = '', admin_job = '', admin_image = '' } = req.body;
  const admin_id = await getNextId('admins');
  const hash = bcrypt.hashSync(admin_pass, 10);
  await col('admins').insertOne({
    admin_id,
    admin_name,
    admin_email,
    admin_pass: hash,
    admin_image,
    admin_country,
    admin_about,
    admin_contact,
    admin_job,
  });
  res.status(201).json({ admin_id });
}));
router.put('/users/:id', asyncHandler(async (req, res) => {
  const { admin_name, admin_email, admin_country = '', admin_about = '', admin_contact = '', admin_job = '', admin_image = '' } = req.body;
  const updateFields = {
    admin_name,
    admin_email,
    admin_country,
    admin_about,
    admin_contact,
    admin_job,
  };
  if (admin_image) {
    updateFields.admin_image = admin_image;
  }
  await col('admins').updateOne({ admin_id: Number(req.params.id) }, { $set: updateFields });
  res.json({ message: 'Admin profile updated' });
}));
router.delete('/users/:id', asyncHandler(async (req, res) => {
  await col('admins').deleteOne({ admin_id: Number(req.params.id) });
  res.json({ message: 'Admin deleted' });
}));

export default router;
