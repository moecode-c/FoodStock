import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Price, Stepper } from './ui/index.jsx';
import { FadeImg } from './Motion.jsx';
import { img } from '../lib/img.js';
import { addToCart, setCartQty } from '../store/actions.js';
import { useCart } from '../store/selectors.js';
import { useToast } from './Toasts.jsx';

export function StockNote({ product }) {
  if (product.stock <= 0) return <span className="stock stock--out">Out of stock</span>;
  if (product.stock <= product.lowStockThreshold) return <span className="stock stock--low">Only {product.stock} left</span>;
  return <span className="stock">In stock</span>;
}

export default function ProductCard({ product }) {
  const { key, lines } = useCart();
  const toast = useToast();
  const line = lines.find((l) => l.productId === product.id);
  const out = product.stock <= 0;

  const add = () => {
    try {
      addToCart(key, product.id, 1);
      toast(`${product.name} added to your basket`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <article className={`card ${out ? 'card--out' : ''}`}>
      <Link to={`/product/${product.id}`} className="card__media">
        <FadeImg src={img(product.image, 520, 420)} alt={product.name} loading="lazy" />
        {out && <span className="card__flag">Sold out</span>}
      </Link>
      <div className="card__body">
        <Link to={`/product/${product.id}`} className="card__name">{product.name}</Link>
        <span className="card__unit mono">{product.unit}</span>
        <div className="card__foot">
          <Price value={product.price} className="card__price" />
          {line ? (
            <Stepper value={line.qty} max={product.stock} onChange={(q) => setCartQty(key, product.id, q)} />
          ) : (
            <button className="card__add" onClick={add} disabled={out} aria-label={`Add ${product.name} to basket`}>
              <Plus size={16} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
