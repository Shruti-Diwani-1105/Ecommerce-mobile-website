import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { col, getNextId, asyncHandler } from '../db.js';
import { requireCustomer } from '../middleware/auth.js';

const router = Router();
router.use(requireCustomer);

function getClientKey(req) {
  return req.headers['x-cart-session'] || req.ip || 'guest';
}

// Get customer orders
router.get('/orders', asyncHandler(async (req, res) => {
  const customerOrders = await col('customer_orders')
    .find({ customers_id: req.user.id }, { projection: { _id: 0 } })
    .sort({ order_id: -1 })
    .toArray();

  if (!customerOrders.length) return res.json([]);

  const invoices = [...new Set(customerOrders.map((o) => o.invoice_no))];
  const pendingOrders = await col('pending_orders')
    .find({ customers_id: req.user.id, invoice_no: { $in: invoices } }, { projection: { _id: 0 } })
    .toArray();

  const productIds = [...new Set(pendingOrders.map((po) => Number(po.product_id)).filter(Boolean))];
  const products = productIds.length
    ? await col('products').find({ product_id: { $in: productIds } }, { projection: { _id: 0 } }).toArray()
    : [];

  const pendingByInvoice = new Map(pendingOrders.map((po) => [po.invoice_no, po]));
  const prodMap = new Map(products.map((p) => [p.product_id, p]));

  const orders = customerOrders.map((co) => {
    const po = pendingByInvoice.get(co.invoice_no);
    const prod = po ? prodMap.get(Number(po.product_id)) : null;
    return {
      ...co,
      product_id: po?.product_id ?? null,
      product_title: prod?.product_title ?? null,
      product_img1: prod?.product_img1 ?? null,
      product_url: prod?.product_url ?? null,
    };
  });

  res.json(orders);
}));

// Place order from cart (COD or Online / Razorpay)
router.post('/orders', asyncHandler(async (req, res) => {
  const key = getClientKey(req);
  const { payment_type = 'cod' } = req.body;
  const cartItems = await col('cart').find({ ip_add: key }, { projection: { _id: 0 } }).toArray();
  if (!cartItems.length) {
    return res.status(400).json({ error: 'Your cart is empty' });
  }

  const isOnline = payment_type === 'online';
  const paymentStatus = isOnline ? 'Completed' : 'Pending';
  const paymentMode = isOnline ? 'Razor pay' : 'COD';
  const orderStatus = 'pending';
  const invoiceNo = Math.floor(100000000 + Math.random() * 900000000);
  const today = new Date().toISOString().slice(0, 10);

  const customerOrderDocs = [];
  const pendingOrderDocs = [];
  const paymentDocs = [];

  for (const item of cartItems) {
    const orderId = await getNextId('orders');
    const paymentId = await getNextId('payments');
    const subTotal = Number(item.p_price) * Number(item.qty);

    customerOrderDocs.push({
      order_id: orderId,
      customers_id: req.user.id,
      due_amount: subTotal,
      invoice_no: invoiceNo,
      qty: item.qty,
      size: item.size || '',
      order_date: today,
      order_status: orderStatus,
      payment_status: paymentStatus,
    });
    pendingOrderDocs.push({
      order_id: orderId,
      customers_id: req.user.id,
      invoice_no: invoiceNo,
      product_id: String(item.p_id),
      qty: item.qty,
      size: item.size || '',
      order_status: orderStatus,
      payment_status: paymentStatus,
    });
    paymentDocs.push({
      payment_id: paymentId,
      invoice_no: invoiceNo,
      amount: subTotal,
      payment_mode: paymentMode,
      payment_date: today,
    });
  }

  await Promise.all([
    col('customer_orders').insertMany(customerOrderDocs),
    col('pending_orders').insertMany(pendingOrderDocs),
    col('payments').insertMany(paymentDocs),
    col('cart').deleteMany({ ip_add: key }),
  ]);

  res.status(201).json({ message: 'Your order has been submitted', invoice_no: invoiceNo });
}));

// Confirm payment for an order
router.post('/orders/:orderId/confirm', asyncHandler(async (req, res) => {
  const { invoice_no, amount, payment_mode, payment_date } = req.body;
  const order = await col('customer_orders').findOne(
    { order_id: Number(req.params.orderId), customers_id: req.user.id },
    { projection: { _id: 0 } }
  );
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const payment_id = await getNextId('payments');
  await Promise.all([
    col('payments').insertOne({
      payment_id,
      invoice_no: Number(invoice_no || order.invoice_no),
      amount: Number(amount || order.due_amount),
      payment_mode: payment_mode || 'Bank Transfer',
      payment_date: payment_date || new Date().toISOString().slice(0, 10),
    }),
    col('customer_orders').updateOne(
      { order_id: order.order_id },
      { $set: { order_status: 'Complete', payment_status: 'Completed' } }
    ),
    col('pending_orders').updateMany(
      { invoice_no: order.invoice_no },
      { $set: { order_status: 'Complete', payment_status: 'Completed' } }
    ),
  ]);

  res.json({ message: 'Your payment has been confirmed' });
}));

// Update profile
router.put('/profile', asyncHandler(async (req, res) => {
  const { name, email, country, city, contact, address, image } = req.body;
  const updateFields = {
    customers_name: name,
    customers_email: email,
    customers_country: country || '',
    customers_city: city || '',
    customers_contact: contact || '',
    customers_address: address || '',
  };
  if (image) {
    updateFields.customers_image = image;
  }

  await col('customers').updateOne({ customers_id: req.user.id }, { $set: updateFields });
  const customer = await col('customers').findOne(
    { customers_id: req.user.id },
    { projection: { _id: 0, customers_pass: 0 } }
  );
  res.json({ customer, message: 'Profile updated successfully' });
}));

// Change password
router.put('/change-password', asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const customer = await col('customers').findOne({ customers_id: req.user.id }, { projection: { _id: 0 } });
  if (!customer) return res.status(404).json({ error: 'Customer not found' });

  const valid = customer.customers_pass.startsWith('$2')
    ? bcrypt.compareSync(oldPassword, customer.customers_pass)
    : customer.customers_pass === oldPassword;

  if (!valid) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  await col('customers').updateOne({ customers_id: req.user.id }, { $set: { customers_pass: hash } });
  res.json({ message: 'Password changed successfully' });
}));

// Delete account
router.delete('/account', asyncHandler(async (req, res) => {
  await col('customers').deleteOne({ customers_id: req.user.id });
  res.json({ message: 'Account deleted' });
}));

export default router;
