import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env');

if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Ignore if already loaded or unreadable
  }
}

let client;
let db;

export async function initDb() {
  if (db) return db;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to server/.env before starting the server.');
  }

  client = new MongoClient(uri);
  await client.connect();
  db = client.db();

  await Promise.all([
    db.collection('admins').createIndex({ admin_email: 1 }, { unique: true }),
    db.collection('customers').createIndex({ customers_email: 1 }, { unique: true }),
    db.collection('products').createIndex({ product_id: 1 }, { unique: true }),
    db.collection('products').createIndex({ product_url: 1 }),
    db.collection('categories').createIndex({ cat_id: 1 }, { unique: true }),
    db.collection('cart').createIndex({ ip_add: 1, p_id: 1 }),
  ]);

  const adminCount = await db.collection('admins').countDocuments();
  if (adminCount === 0) {
    await seedDatabase();
  }

  return db;
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db;
}

export function col(name) {
  return getDb().collection(name);
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export async function getNextId(name) {
  const result = await col('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return result.seq;
}

async function seedDatabase() {
  const adminPassHash = bcrypt.hashSync('007', 10);
  const newAdminPassHash = bcrypt.hashSync('2026', 10);
  await col('admins').insertMany([
    {
      admin_id: 10,
      admin_name: 'Umang',
      admin_email: 'mcaumang007@gmail.com',
      admin_pass: adminPassHash,
      admin_image: '',
      admin_country: 'India',
      admin_about: "I'm Passionate About Node.js, React, And Like to do Database Work.",
      admin_contact: '9664899906',
      admin_job: 'Full Stack Developer',
    },
    {
      admin_id: 11,
      admin_name: 'Admin',
      admin_email: 'admin@gmail.com',
      admin_pass: newAdminPassHash,
      admin_image: '',
      admin_country: 'India',
      admin_about: 'Store Administrator',
      admin_contact: '',
      admin_job: 'Administrator',
    },
  ]);

  await col('boxes_section').insertMany([
    { box_id: 4, box_title: 'Best Cart', box_desc: 'Smart Cart offers curated smartphones with transparent pricing and fast checkout.' },
    { box_id: 5, box_title: 'Genuine Products', box_desc: 'All devices come with official manufacturer warranty and verified quality checks.' },
    { box_id: 6, box_title: 'Fast Service', box_desc: 'Quick delivery across India with 7-day easy return policy and dedicated support.' },
  ]);

  await col('categories').insertMany([
    { cat_id: 1, cat_title: 'Vivo' },
    { cat_id: 2, cat_title: 'Apple' },
    { cat_id: 3, cat_title: 'Oppo' },
    { cat_id: 4, cat_title: 'Samsung' },
    { cat_id: 6, cat_title: 'Realme' },
  ]);

  const customerPassHash = bcrypt.hashSync('123', 10);
  await col('customers').insertOne({
    customers_id: 2,
    customers_name: 'Umang',
    customers_email: 'mcaumang007@gmail.com',
    customers_pass: customerPassHash,
    customers_country: 'India',
    customers_city: 'Amreli',
    customers_contact: '9664899906',
    customers_address: 'Amreli',
    customers_image: 'download.jpeg',
    customers_ip: '::1',
  });

  await col('customer_orders').insertMany([
    { order_id: 39, customers_id: 2, due_amount: 34999, invoice_no: 535391784, qty: 1, size: '', order_date: '2024-12-02', order_status: 'Delivered', payment_status: 'Completed' },
    { order_id: 40, customers_id: 2, due_amount: 79900, invoice_no: 669100976, qty: 1, size: '', order_date: '2024-12-04', order_status: 'Delivered', payment_status: 'Completed' },
    { order_id: 41, customers_id: 2, due_amount: 49999, invoice_no: 1276606415, qty: 1, size: '', order_date: '2024-12-25', order_status: 'Delivered', payment_status: 'Completed' },
  ]);

  await col('pending_orders').insertMany([
    { order_id: 39, customers_id: 2, invoice_no: 535391784, product_id: '17', qty: 1, size: '', order_status: 'Delivered', payment_status: 'Completed' },
    { order_id: 40, customers_id: 2, invoice_no: 669100976, product_id: '8', qty: 1, size: '', order_status: 'Delivered', payment_status: 'Completed' },
    { order_id: 41, customers_id: 2, invoice_no: 1276606415, product_id: '3', qty: 1, size: '', order_status: 'Delivered', payment_status: 'Completed' },
  ]);

  await col('payments').insertMany([
    { payment_id: 14, invoice_no: 535391784, amount: 34999, payment_mode: 'Razor pay', payment_date: '2024-12-02' },
    { payment_id: 15, invoice_no: 669100976, amount: 79900, payment_mode: 'COD', payment_date: '2024-12-04' },
    { payment_id: 16, invoice_no: 1276606415, amount: 49999, payment_mode: 'Razor pay', payment_date: '2024-12-25' },
  ]);

  await col('manufacturers').insertMany([
    { manufacturer_id: 1, manufacturer_title: 'J.k.thummar', manufacturer_top: 'yes', manufacturer_image: 'man_2.jpg' },
    { manufacturer_id: 2, manufacturer_title: 'A.A.Aasodariya', manufacturer_top: 'no', manufacturer_image: 'man_3.jpg' },
    { manufacturer_id: 3, manufacturer_title: 'K.J.skharelya', manufacturer_top: 'yes', manufacturer_image: 'man_1.jpg' },
    { manufacturer_id: 4, manufacturer_title: 'Sahil.Patel', manufacturer_top: 'no', manufacturer_image: 'man_4.jpg' },
    { manufacturer_id: 5, manufacturer_title: 'Miss.patel', manufacturer_top: 'yes', manufacturer_image: 'man_6.jpg' },
  ]);

  const rawProducts = [
    [1, 4, '2024-10-25 05:06:40', 'SAMSUNG Galaxy S23 FE 5G', 'S23-FE', 's23fe_1.jpg', 's23fe_2.jpg', 's23fe_3.jpg', 80000, 's23', '<ul><li>8 GB RAM | 256 GB ROM</li><li>16.26 cm (6.4 inch) Full HD+ Display</li><li>50MP + 12MP | 10MP Front Camera</li><li>4500 mAh Battery</li><li>Samsung Exynos 2200 Processor</li></ul>', '<ul><li>8 GB RAM | 256 GB ROM</li><li>Samsung Exynos 2200 Processor</li></ul>', 'sale', 50000],
    [2, 2, '2024-10-25 05:13:26', 'Apple iPhone 15 Pro Max', '15-pro-max', '15promax1.jpg', '15promax2.jpg', '15promax3.jpg', 159999, '15-pro-max', '<p>iPhone 15 Pro Max is the first iPhone to feature an aerospace-grade titanium design, making these our lightest Pro Max models ever.</p>', '<ul><li>256 GB ROM</li><li>17.02 cm (6.7 inch) Super Retina XDR Display</li><li>48MP + 12MP + 12MP | 12MP Front Camera</li><li>A17 Pro Chip, 6 Core Processor</li></ul>', 'new', 123999],
    [3, 3, '2024-10-25 05:28:59', 'Oppo Find N3 Flip', 'oppo-flip-n3', 'oppoflip1.jpg', 'oppoflip2.jpg', 'oppoflip3.jpg', 99999, 'oppo-flip-n3', '<p>The OPPO Find N3 Flip smartphone features a compact foldable structure for slick and sophisticated performance wherever you go.</p>', '<ul><li>8 GB RAM | 256 GB ROM</li><li>17.27 cm (6.8 inch) Full HD+ Display</li><li>50MP + 8MP | 32MP Front Camera</li><li>4300 mAh Battery</li><li>Mediatek Dimensity 9000+ Processor</li></ul>', 'sale', 49999],
    [4, 6, '2024-10-25 05:34:10', 'realme 12x 5G', 'realme-12x', 'realme12x1.jpg', 'realme12x2.jpg', 'realme12x3.jpg', 18999, 'real-12x', '<p>Indulge in swift charging with 45W SUPERVOOC Charge, accompanied by a robust 5000mAh battery for prolonged usage.</p>', '<ul><li>8 GB RAM | 128 GB ROM | Expandable Upto 2 TB</li><li>17.07 cm (6.72 inch) Full HD+ Display</li><li>50MP + 2MP | 8MP Front Camera</li><li>5000 mAh Battery</li><li>Dimensity 6100+ Processor</li></ul>', 'new', 12499],
    [5, 2, '2024-10-25 13:39:09', 'Iphone 13', 'iphone-13', '13_1.jpg', '13_2.jpg', '13_3.jpg', 69900, 'iphone-13', '<p>iPhone 13 boasts an advanced dual-camera system and lightning-fast A15 Bionic chip for seamless multitasking.</p>', '<ul><li>128 GB ROM</li><li>15.49 cm (6.1 inch) Super Retina XDR Display</li><li>12MP + 12MP | 12MP Front Camera</li><li>A15 Bionic Chip Processor</li></ul>', 'new', 42999],
    [6, 2, '2024-10-25 13:41:17', 'Iphone 14 Plus', '14-plus', '14plus1.jpg', '14plus2.jpg', '14plus3.jpg', 69900, '14-plus', '<p>The iPhone 14 Plus display has rounded corners that follow a beautiful curved design with a 6.68 inch Super Retina XDR Display.</p>', '<ul><li>128 GB ROM</li><li>17.02 cm (6.7 inch) Super Retina XDR Display</li><li>12MP + 12MP | 12MP Front Camera</li><li>A15 Bionic Chip, 6 Core Processor</li></ul>', 'new', 56999],
    [7, 2, '2024-10-25 13:43:54', 'Iphone 15 mini', '15-mini', '15mini1.jpg', '15mini2.jpg', '15mini3.jpg', 79600, '15-mini', '<p>Enjoy video content in superb contrast and high resolution with Super Retina XDR Display and Ceramic Shield protection.</p>', '<ul><li>256 GB ROM</li><li>13.72 cm (5.4 inch) Super Retina XDR Display</li><li>12MP + 12MP | 12MP Front Camera</li><li>IP68 Water Resistance</li></ul>', 'new', 66900],
    [8, 2, '2024-10-25 13:47:42', 'Iphone 16', 'iphone-16', '16_1.jpg', '16_2.jpg', '16_3.jpg', 85000, 'iphone-16', '<p>iPhone 16. Built for Apple Intelligence. Featuring Camera Control, 48 MP Fusion camera, and A18 chip.</p>', '<ul><li>128 GB ROM</li><li>15.49 cm (6.1 inch) Super Retina XDR Display</li><li>48MP + 12MP | 12MP Front Camera</li><li>A18 Chip, 6 Core Processor</li></ul>', 'sale', 79900],
    [9, 4, '2024-10-25 13:53:09', 'Samsung Galaxy S24 Ultra 5G', 's24', 's24_1.jpg', 's24_2.jpg', 's24_3.jpg', 134999, 's24', '<p>Search like never before, get real-time interpretation on a call, and effortlessly edit your photos with Galaxy AI.</p>', '<ul><li>12 GB RAM | 256 GB ROM</li><li>17.27 cm (6.8 inch) Quad HD+ Display</li><li>200MP + 50MP + 12MP + 10MP | 12MP Front Camera</li><li>5000 mAh Battery</li><li>Snapdragon 8 Gen 3 Processor</li></ul>', 'new', 114999],
    [10, 4, '2024-10-25 13:58:56', 'Samsung Galaxy A14 5G', 'a-14', 'A14_1.jpg', 'A14_2.jpg', 'A14_3.jpg', 17499, 'a-14', '<p>1 Year Manufacturer Warranty for Device and 6 Months Manufacturer Warranty for In-Box Accessories.</p>', '<ul><li>6 GB RAM | 128 GB ROM | Expandable Upto 1 TB</li><li>16.76 cm (6.6 inch) Full HD+ Display</li><li>50MP + 2MP + 2MP | 13MP Front Camera</li><li>5000 mAh Battery</li><li>Exynos 1330 Processor</li></ul>', 'new', 10977],
    [11, 4, '2024-10-25 14:04:24', 'Samsung Galaxy M05', 'm-05', 'M05_1.jpg', 'M05_2.jpg', 'M05_3.jpg', 9999, 'm-05', '<p>6.5 Inch Display with 50MP Main Camera, 6000 mAh Battery, and MediaTek Dimensity 6100+ Processor.</p>', '<ul><li>6 GB RAM | 128 GB ROM</li><li>16.51 cm (6.5 inch) Display</li><li>50MP Rear Camera</li><li>6000 mAh Battery</li></ul>', 'sale', 6499],
    [12, 4, '2024-10-25 14:06:58', 'Samsung Galaxy M55s 5G', 'm-55', 'M55_1.jpg', 'M55_2.jpg', 'M55_3.jpg', 28999, 'm-55', '<p>6.7 Inch Super AMOLED Plus 120Hz Display, 50MP Rear + 50MP Front Camera with 4K video recording.</p>', '<ul><li>12 GB RAM | 256 GB ROM</li><li>17.02 cm (6.7 inch) Display</li><li>50MP Rear Camera</li><li>5000 mAh Battery</li></ul>', 'sale', 17999],
    [13, 3, '2024-10-25 14:12:07', 'OPPO A3X 4G', 'oppo-a3', 'oppoa3_1.jpg', 'oppoa3_2.jpg', 'oppoa3_3.jpg', 12999, 'oppo-a3', '<p>Reliable everyday smartphone with 5100 mAh battery and 6.67 inch HD+ Display.</p>', '<ul><li>4 GB RAM | 64 GB ROM | Expandable Upto 1 TB</li><li>16.94 cm (6.67 inch) HD+ Display</li><li>50MP + 8MP | 5MP Front Camera</li><li>5100 mAh Battery</li></ul>', 'new', 8999],
    [14, 6, '2024-10-25 14:17:33', 'realme narzo', 'narzo-1', 'narjo_1.jpg', 'narzo_2.jpg', 'narzo_3.jpg', 18999, 'Narzo-1', '<p>6.72-inch FHD+ display, 5000mAh battery, Super VOOC fast charging, and Dimensity 6100+ 5G Chipset.</p>', '<ul><li>6 GB RAM | 128 GB ROM</li><li>17.07 cm (6.72 inch) Display</li><li>50MP Rear Camera | 8MP Front Camera</li><li>5000 mAh Battery</li></ul>', 'sale', 12474],
    [15, 6, '2024-10-25 14:21:08', 'realme NARZO N61', 'narzo-61', 'narz61_1.jpg', 'narz61_2.jpg', 'narz61_3.jpg', 10999, 'narzo-61', '<p>Sleek budget smartphone with 6.74 inch display and 5000 mAh battery.</p>', '<ul><li>4 GB RAM | 64 GB ROM</li><li>17.12 cm (6.74 inch) Display</li><li>32MP Rear Camera</li><li>5000 mAh Battery</li></ul>', 'new', 8498],
    [16, 1, '2024-10-25 14:25:12', 'Vivo V40e 5G AI Smartphone', 'v40e', 'vivo40_1.jpg', 'vivo40_2.jpg', 'vivo40_3.jpg', 33999, 'v40e', '<p>Made By Vivo. Powered by Dimensity 7300 Processor with 50MP front & rear cameras and 5500 mAh battery.</p>', '<ul><li>8 GB RAM | 256 GB ROM</li><li>17.2 cm (6.77 inch) Display</li><li>50MP + 8MP | 50MP Front Camera</li><li>5500 mAh Battery</li><li>Dimensity 7300 Processor</li></ul>', 'new', 26400],
    [17, 1, '2024-10-25 14:29:33', 'Vivo V30e 5G', 'v30e', 'v30_1.jpg', 'v30_2.jpg', 'v30_3.jpg', 34999, 'v30e', '<p>Slim 5G smartphone with 6.78 inch Full HD+ Display, 5500 mAh battery, and Snapdragon 6 Gen 1 Processor.</p>', '<ul><li>8 GB RAM | 128 GB ROM</li><li>17.22 cm (6.78 inch) Full HD+ Display</li><li>50MP + 8MP | 50MP Front Camera</li><li>5500 mAh Battery</li><li>6 Gen 1 Processor</li></ul>', 'new', 25221],
    [38, 1, '2024-10-25 01:50:50', 'Vivo T1-X', 't1-x', 'vivo4.jpeg', 'vivo3.jpeg', 'vivo2.jpeg', 17999, 't1-x', '<p>The Vivo T1x smartphone is powered by a Snapdragon 680 octa-core processor up to 2.4 GHz for blazing-fast performance.</p>', '<ul><li>4 GB RAM | 128 GB ROM</li><li>16.71 cm (6.58 inch) Full HD+ Display</li><li>50MP + 2MP | 8MP Front Camera</li><li>5000 mAh Battery</li><li>Qualcomm Snapdragon 680 Processor</li></ul>', 'new', 14999],
  ];

  await col('products').insertMany(
    rawProducts.map((p) => ({
      product_id: p[0],
      cat_id: p[1],
      p_cat_id: 0,
      manufacturer_id: 0,
      date: p[2],
      product_title: p[3],
      product_url: p[4],
      product_img1: p[5],
      product_img2: p[6],
      product_img3: p[7],
      product_price: p[8],
      product_keywords: p[9],
      product_desc: p[10],
      product_features: p[11],
      product_label: p[12],
      product_sale: p[13],
    }))
  );

  await col('slider').insertMany([
    { slide_id: 3, slide_name: 'Oppo Find N3 Flip', slide_image: 'oppoflip2.jpg', slide_url: '/shop' },
    { slide_id: 4, slide_name: 'Realme 12x 5G', slide_image: 'realme12x2.jpg', slide_url: '/register' },
    { slide_id: 6, slide_name: 'Samsung Galaxy S23 FE', slide_image: 's23fe_3.jpg', slide_url: '/product/S23-FE' },
    { slide_id: 8, slide_name: 'Samsung S23 FE Offer', slide_image: 's23fe_2.jpg', slide_url: '/shop' },
  ]);

  await col('terms').insertMany([
    { term_id: 1, term_title: 'Terms & Conditions', term_link: 'termLink', term_desc: 'By using our mobile shopping platform, you agree to abide by these Terms and Conditions, along with our Privacy Policy. If you do not agree, please do not use our services.\n\nYou must be at least 18 years old to use our services.\n\nBy registering an account, you confirm that the information provided is accurate and complete.' },
    { term_id: 2, term_title: 'Refund Policy', term_link: 'refundLink', term_desc: 'We have 7 days easy return policy.\n\nAt least 1 Year warranty on all product' },
    { term_id: 3, term_title: 'Promo & Other Conditions', term_link: 'promoTermConditions', term_desc: 'Each promotion is valid only during the period mentioned in the promotional material.\n\nDiscounts or promo codes are non-transferable and cannot be redeemed for cash.' },
  ]);

  await col('counters').insertMany([
    { _id: 'admins', seq: 11 },
    { _id: 'boxes_section', seq: 6 },
    { _id: 'cart', seq: 0 },
    { _id: 'categories', seq: 6 },
    { _id: 'coupons', seq: 0 },
    { _id: 'customers', seq: 2 },
    { _id: 'orders', seq: 41 },
    { _id: 'manufacturers', seq: 5 },
    { _id: 'payments', seq: 16 },
    { _id: 'products', seq: 38 },
    { _id: 'product_categories', seq: 0 },
    { _id: 'slider', seq: 8 },
    { _id: 'terms', seq: 3 },
  ]);
}
