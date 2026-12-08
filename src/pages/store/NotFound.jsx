import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="shell notfound">
      <p className="eyebrow">404</p>
      <h1>We couldn’t find that shelf.</h1>
      <p className="muted">The page may have moved, or the product is no longer stocked.</p>
      <Link to="/shop" className="btn btn--olive">Back to the shop</Link>
    </div>
  );
}
