import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import { RegisterPage, ForgotPasswordPage } from './pages/AuthPages';
import { ContactPage, TermsPage } from './pages/InfoPages';
import CustomerAccountPage from './pages/CustomerAccountPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import {
  AdminCategoriesPage,
  AdminProductCategoriesPage,
  AdminManufacturersPage,
  AdminCouponsPage,
  AdminSlidesPage,
  AdminBoxesPage,
  AdminTermsPage,
} from './pages/admin/AdminCatalogPages';
import {
  AdminOrdersPage,
  AdminPaymentsPage,
  AdminCustomersPage,
  AdminReportPage,
  AdminUsersPage,
} from './pages/admin/AdminOperationsPages';

function StorefrontLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/account" element={<CustomerAccountPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="product-categories" element={<AdminProductCategoriesPage />} />
            <Route path="manufacturers" element={<AdminManufacturersPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="slides" element={<AdminSlidesPage />} />
            <Route path="boxes" element={<AdminBoxesPage />} />
            <Route path="terms" element={<AdminTermsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="report" element={<AdminReportPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
