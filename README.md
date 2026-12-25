# Smart Cart — Shruti Enterprise

Full-stack mobile e-commerce web application built with **React (Vite)**, **Node.js (Express)**, and **MongoDB Atlas**.

**Live Demo:** https://ecommerce-mobile-website-lime.vercel.app/

## Tech Stack
- **Frontend:** React 19, React Router, Lucide Icons, Vite (`client/`)
- **Backend:** Express.js, JWT Authentication, Bcrypt, Multer (`server/`)
- **Database:** MongoDB Atlas (`mongodb` driver)

## Project Structure
```text
├── client/          # React + Vite storefront & admin UI
├── server/          # Express API, MongoDB Atlas connection, uploads
│   ├── src/
│   │   ├── db.js    # MongoDB Atlas connection & initial data seeding
│   │   ├── index.js # Express server entry point
│   │   ├── middleware/
│   │   └── routes/  # store, auth, customer, admin routes
│   └── .env.example # Environment variable template
└── package.json     # Monorepo scripts
```

## Getting Started

### 1. Install dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables
Copy `server/.env.example` to `server/.env` and set your MongoDB Atlas connection string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<db_password>@cluster0.<cluster_id>.mongodb.net/smart_cart?retryWrites=true&w=majority
```
*(Optional)* Set `JWT_SECRET` in `server/.env` for production deployments.

### 3. Run the application
Starting the frontend automatically starts the backend server alongside it:
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Admin Panel:** `http://localhost:5173/admin/login`

### 4. Production build
```bash
npm run build:client
```

## Features
- **Storefront:** Hero slider, latest products, shop page with brand filters & search, product details, and shopping cart.
- **Checkout & Orders:** Cash On Delivery checkout, order history, payment confirmation, and customer account management.
- **Admin Panel:** Dashboard analytics, sales reports, and CRUD management for products, categories, manufacturers, coupons, slides, info boxes, terms, customers, orders, payments, and admin users.
