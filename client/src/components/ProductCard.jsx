import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { formatINR } from '../api';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { addToCart } = useStore();
  const isSale = product.product_label === 'sale' && Number(product.product_sale) > 0;

  return (
    <div className="product-card">
      {product.product_label && (
        <span className={`product-badge ${product.product_label}`}>
          {product.product_label}
        </span>
      )}

      <Link to={`/product/${product.product_url || product.product_id}`} className="product-img-wrap">
        <img
          src={`/uploads/products/${product.product_img1}`}
          alt={product.product_title}
          onError={(e) => { e.currentTarget.src = '/uploads/site/logo.jpg'; }}
        />
      </Link>

      <div className="product-body">
        {product.cat_title && <span className="product-cat">{product.cat_title}</span>}
        <h3 className="product-title">
          <Link to={`/product/${product.product_url || product.product_id}`}>
            {product.product_title}
          </Link>
        </h3>

        <div className="product-price">
          {isSale ? (
            <>
              <del>{formatINR(product.product_price)}</del>
              <span>{formatINR(product.product_sale)}</span>
            </>
          ) : (
            <span>{formatINR(product.product_price)}</span>
          )}
        </div>

        <div className="product-actions">
          <Link
            to={`/product/${product.product_url || product.product_id}`}
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
          >
            View Details
          </Link>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => addToCart(product.product_id, 1)}
            style={{ flex: 1 }}
          >
            <ShoppingCart size={15} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
