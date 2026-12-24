import { Router } from 'express';
import { col, getNextId, asyncHandler } from '../db.js';

const router = Router();

function getClientKey(req) {
  return req.headers['x-cart-session'] || req.ip || 'guest';
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function attachCategoryTitles(products) {
  if (!products.length) return products;
  const categories = await col('categories').find({}, { projection: { _id: 0 } }).toArray();
  const catMap = new Map(categories.map((c) => [c.cat_id, c.cat_title]));
  return products.map((p) => ({
    ...p,
    cat_title: catMap.get(p.cat_id) ?? null,
  }));
}

// Home / Storefront bootstrap
router.get('/home', asyncHandler(async (_req, res) => {
  const [slides, boxes, rawProducts, categories] = await Promise.all([
    col('slider').find({}, { projection: { _id: 0 } }).sort({ slide_id: 1 }).toArray(),
    col('boxes_section').find({}, { projection: { _id: 0 } }).sort({ box_id: 1 }).toArray(),
    col('products').find({}, { projection: { _id: 0 } }).sort({ product_id: -1 }).limit(20).toArray(),
    col('categories').find({}, { projection: { _id: 0 } }).sort({ cat_id: 1 }).toArray(),
  ]);
  const products = await attachCategoryTitles(rawProducts);
  res.json({ slides, boxes, products, categories });
}));

// Shop listing with filters, search, pagination
router.get('/products', asyncHandler(async (req, res) => {
  const { cat, p_cat, man, q, label, page = 1, limit = 6 } = req.query;
  const filter = {};

  if (cat) {
    const cats = String(cat).split(',').map(Number).filter(Boolean);
    if (cats.length) filter.cat_id = { $in: cats };
  }
  if (p_cat) {
    const pCats = String(p_cat).split(',').map(Number).filter(Boolean);
    if (pCats.length) filter.p_cat_id = { $in: pCats };
  }
  if (man) {
    const mans = String(man).split(',').map(Number).filter(Boolean);
    if (mans.length) filter.manufacturer_id = { $in: mans };
  }
  if (label) {
    filter.product_label = String(label);
  }
  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    const matchingCats = await col('categories')
      .find({ cat_title: regex }, { projection: { _id: 0, cat_id: 1 } })
      .toArray();
    const matchingCatIds = matchingCats.map((c) => c.cat_id);

    filter.$or = [
      { product_title: regex },
      { product_keywords: regex },
      { product_desc: regex },
      ...(matchingCatIds.length ? [{ cat_id: { $in: matchingCatIds } }] : []),
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.max(1, Math.min(48, Number(limit) || 6));
  const skip = (pageNum - 1) * perPage;

  const [total, rawItems] = await Promise.all([
    col('products').countDocuments(filter),
    col('products').find(filter, { projection: { _id: 0 } }).sort({ product_id: -1 }).skip(skip).limit(perPage).toArray(),
  ]);

  const items = await attachCategoryTitles(rawItems);
  res.json({
    items,
    total,
    page: pageNum,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}));

// Product details by slug or ID
router.get('/products/:slugOrId', asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const numericId = Number(slugOrId);
  const query = Number.isFinite(numericId) && String(numericId) === slugOrId
    ? { $or: [{ product_url: slugOrId }, { product_id: numericId }] }
    : { product_url: slugOrId };

  const rawProduct = await col('products').findOne(query, { projection: { _id: 0 } });
  if (!rawProduct) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const [product] = await attachCategoryTitles([rawProduct]);
  const related = await col('products')
    .find({ cat_id: product.cat_id, product_id: { $ne: product.product_id } }, { projection: { _id: 0 } })
    .sort({ product_id: -1 })
    .limit(3)
    .toArray();

  res.json({ product, related });
}));

// Filters metadata
router.get('/filters', asyncHandler(async (_req, res) => {
  const [categories, productCategories, manufacturers] = await Promise.all([
    col('categories').find({}, { projection: { _id: 0 } }).sort({ cat_id: 1 }).toArray(),
    col('product_categories').find({}, { projection: { _id: 0 } }).sort({ p_cat_id: 1 }).toArray(),
    col('manufacturers').find({}, { projection: { _id: 0 } }).sort({ manufacturer_id: 1 }).toArray(),
  ]);
  res.json({ categories, productCategories, manufacturers });
}));

// Terms
router.get('/terms', asyncHandler(async (_req, res) => {
  const terms = await col('terms').find({}, { projection: { _id: 0 } }).sort({ term_id: 1 }).toArray();
  res.json(terms);
}));

// Cart endpoints
router.get('/cart', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  const cartRows = await col('cart').find({ ip_add: key }, { projection: { _id: 0 } }).sort({ id: -1 }).toArray();
  const productIds = [...new Set(cartRows.map((c) => c.p_id))];
  const products = productIds.length
    ? await col('products').find({ product_id: { $in: productIds } }, { projection: { _id: 0 } }).toArray()
    : [];
  const prodMap = new Map(products.map((p) => [p.product_id, p]));

  const items = cartRows
    .map((c) => {
      const p = prodMap.get(c.p_id);
      if (!p) return null;
      return {
        id: c.id,
        p_id: c.p_id,
        qty: c.qty,
        p_price: c.p_price,
        size: c.size,
        product_title: p.product_title,
        product_url: p.product_url,
        product_img1: p.product_img1,
        product_price: p.product_price,
        product_sale: p.product_sale,
        product_label: p.product_label,
      };
    })
    .filter(Boolean);

  const subtotal = items.reduce((sum, item) => sum + Number(item.p_price) * Number(item.qty), 0);
  const count = items.reduce((sum, item) => sum + Number(item.qty), 0);
  res.json({ items, subtotal, count });
}));

router.post('/cart', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  const { product_id, qty = 1, size = '' } = req.body;
  const product = await col('products').findOne({ product_id: Number(product_id) }, { projection: { _id: 0 } });
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const unitPrice = product.product_label === 'sale' && product.product_sale > 0
    ? product.product_sale
    : product.product_price;

  const existing = await col('cart').findOne({ p_id: product.product_id, ip_add: key });
  if (existing) {
    await col('cart').updateOne(
      { id: existing.id },
      {
        $inc: { qty: Math.max(1, Number(qty)) },
        $set: { size: String(size || existing.size), p_price: String(unitPrice) },
      }
    );
  } else {
    const id = await getNextId('cart');
    await col('cart').insertOne({
      id,
      p_id: product.product_id,
      ip_add: key,
      qty: Math.max(1, Number(qty)),
      p_price: String(unitPrice),
      size: String(size),
    });
  }

  res.status(201).json({ message: 'Added to cart' });
}));

router.patch('/cart/:id', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  const qty = Math.max(1, Number(req.body.qty) || 1);
  await col('cart').updateOne({ id: Number(req.params.id), ip_add: key }, { $set: { qty } });
  res.json({ message: 'Cart updated' });
}));

router.delete('/cart/:id', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  await col('cart').deleteOne({ id: Number(req.params.id), ip_add: key });
  res.json({ message: 'Item removed' });
}));

// Apply coupon
router.post('/coupons/apply', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Coupon code is required' });

  const coupon = await col('coupons').findOne({ coupon_code: String(code).trim() }, { projection: { _id: 0 } });
  if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' });
  if (coupon.coupon_used >= coupon.coupon_limit) {
    return res.status(400).json({ error: 'Coupon usage limit reached' });
  }

  const cartItem = await col('cart').findOne({ p_id: coupon.product_id, ip_add: key });
  if (!cartItem) {
    return res.status(400).json({ error: 'This coupon is not valid for items in your cart' });
  }

  await Promise.all([
    col('cart').updateOne({ id: cartItem.id }, { $set: { p_price: String(coupon.coupon_price) } }),
    col('coupons').updateOne({ coupon_id: coupon.coupon_id }, { $inc: { coupon_used: 1 } }),
  ]);
  res.json({ message: 'Coupon applied successfully', coupon });
}));

// Contact form
router.post('/contact', (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required' });
  }
  res.json({ message: `Thank you ${name}, your message (${subject || 'Inquiry'}) has been received.` });
});

export default router;
