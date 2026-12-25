import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { col, getNextId, asyncHandler } from '../db.js';
import { signToken, requireCustomer, requireAdmin } from '../middleware/auth.js';

const router = Router();

const CUSTOMER_PUBLIC_PROJECTION = { _id: 0, customers_pass: 0 };
const ADMIN_PUBLIC_PROJECTION = { _id: 0, admin_pass: 0 };

// Customer registration
router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, country = '', city = '', contact = '', address = '', image = '' } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const trimmedEmail = email.trim();
  const existing = await col('customers').findOne({ customers_email: trimmedEmail }, { projection: { customers_id: 1 } });
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const customers_id = await getNextId('customers');
  const hash = bcrypt.hashSync(password, 10);
  const newCustomer = {
    customers_id,
    customers_name: name.trim(),
    customers_email: trimmedEmail,
    customers_pass: hash,
    customers_country: country,
    customers_city: city,
    customers_contact: contact,
    customers_address: address,
    customers_image: image,
    customers_ip: req.ip || '127.0.0.1',
  };

  await col('customers').insertOne(newCustomer);
  const { customers_pass: _, customers_ip: __, ...customer } = newCustomer;
  const token = signToken({ id: customer.customers_id, email: customer.customers_email, role: 'customer' });

  res.status(201).json({ token, customer });
}));

// Customer login
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const customer = await col('customers').findOne({ customers_email: email.trim() }, { projection: { _id: 0 } });
  if (!customer) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = customer.customers_pass.startsWith('$2')
    ? bcrypt.compareSync(password, customer.customers_pass)
    : customer.customers_pass === password;

  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { customers_pass: _, ...safeCustomer } = customer;
  const token = signToken({ id: customer.customers_id, email: customer.customers_email, role: 'customer' });
  res.json({ token, customer: safeCustomer });
}));

// Customer profile check
router.get('/me', requireCustomer, asyncHandler(async (req, res) => {
  const customer = await col('customers').findOne(
    { customers_id: req.user.id },
    { projection: CUSTOMER_PUBLIC_PROJECTION }
  );
  if (!customer) return res.status(404).json({ error: 'Customer not found' });
  res.json({ customer });
}));

// Forgot password (demo reset)
router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email, newPassword } = req.body;
  const trimmedEmail = String(email || '').trim();
  const customer = trimmedEmail
    ? await col('customers').findOne({ customers_email: trimmedEmail }, { projection: { customers_id: 1 } })
    : await col('customers').findOne({}, { sort: { customers_id: 1 }, projection: { customers_id: 1 } });
  if (!customer) {
    return res.status(404).json({ error: 'No account found with that email' });
  }
  if (!newPassword) {
    return res.json({ message: 'Account verified. Enter a new password to reset.', verified: true });
  }
  const hash = bcrypt.hashSync(newPassword, 10);
  await col('customers').updateOne({ customers_id: customer.customers_id }, { $set: { customers_pass: hash } });
  res.json({ message: 'Password updated successfully' });
}));

// Admin login
router.post('/admin/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const admin = await col('admins').findOne({ admin_email: email.trim() }, { projection: { _id: 0 } });
  if (!admin) {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }

  const valid = admin.admin_pass.startsWith('$2')
    ? bcrypt.compareSync(password, admin.admin_pass)
    : admin.admin_pass === password;

  if (!valid) {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }

  const { admin_pass: _, ...safeAdmin } = admin;
  const token = signToken({ id: admin.admin_id, email: admin.admin_email, role: 'admin' });
  res.json({ token, admin: safeAdmin });
}));

router.get('/admin/me', requireAdmin, asyncHandler(async (req, res) => {
  const admin = await col('admins').findOne(
    { admin_id: req.admin.id },
    { projection: ADMIN_PUBLIC_PROJECTION }
  );
  if (!admin) return res.status(404).json({ error: 'Admin not found' });
  res.json({ admin });
}));

export default router;
