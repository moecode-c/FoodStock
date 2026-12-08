import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import ProductCard from '../../components/ProductCard.jsx';
import { useDb } from '../../store/store.js';
import { img } from '../../lib/img.js';
import { money } from '../../lib/format.js';

const HERO = 'https://images.unsplash.com/photo-1488459716781-31db52582fe9';
const PICKS = ['p101', 'p123', 'p132', 'p143', 'p118', 'p125', 'p152', 'p139'];

function weekNumber(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 86400e3 + 1) / 7);
}

export default function Home() {
  const { products, categories, zones } = useDb();
  const active = products.filter((p) => p.active);
  const picks = PICKS.map((id) => active.find((p) => p.id === id)).filter(Boolean);
  const inStock = active.filter((p) => p.stock > 0).length;

  return (
    <>
      <section className="hero">
        <div className="shell hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">Week {weekNumber()} · Obour warehouse</p>
            <h1>The weekly shop, packed by people who check the dates.</h1>
            <p className="hero__lede">
              Fresh produce, dairy, bakery and pantry staples from a single Cairo warehouse. Order before 6 pm and pay
              the driver in cash when it arrives.
            </p>
            <div className="hero__cta">
              <Link to="/shop" className="btn btn--olive btn--lg">Start shopping <ArrowRight size={17} /></Link>
              <a href="#how" className="btn btn--link">How delivery works</a>
            </div>
            <dl className="hero__facts">
              <div><dt className="eyebrow">On the shelves</dt><dd className="mono">{inStock} lines</dd></div>
              <div><dt className="eyebrow">Delivery from</dt><dd className="mono">EGP {Math.min(...zones.map((z) => z.fee))}</dd></div>
              <div><dt className="eyebrow">Payment</dt><dd className="mono">Cash on delivery</dd></div>
            </dl>
          </div>
          <figure className="hero__figure">
            <img src={img(HERO, 1100, 1250)} alt="Crates of fresh vegetables at market" />
            <figcaption className="mono">Cold room · 4°C · checked 07:00</figcaption>
          </figure>
        </div>
      </section>

      <section className="shell section">
        <div className="section__head">
          <h2>Aisles</h2>
          <Link to="/shop" className="btn btn--link">Browse everything</Link>
        </div>
        <ol className="aisles">
          {categories.map((c, i) => {
            const items = active.filter((p) => p.categoryId === c.id);
            const cover = items.find((p) => p.stock > 0) || items[0];
            return (
              <li key={c.id}>
                <Link to={`/shop?cat=${c.id}`} className="aisle">
                  <span className="aisle__no mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="aisle__name">{c.name}</span>
                  <span className="aisle__blurb">{c.blurb}</span>
                  <span className="aisle__count mono">{items.length} items</span>
                  {cover && <img className="aisle__thumb" src={img(cover.image, 160, 160)} alt="" loading="lazy" />}
                  <ArrowUpRight className="aisle__arrow" size={18} />
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="shell section">
        <div className="section__head">
          <h2>This week’s picks</h2>
          <p className="muted">Chosen by the warehouse team from what came in fresh.</p>
        </div>
        <div className="grid">
          {picks.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="how" id="how">
        <div className="shell">
          <h2>How it works</h2>
          <ol className="how__steps">
            <li>
              <span className="mono">01</span>
              <h3>You order</h3>
              <p>Fill your basket and give us an address in one of our Cairo zones. Stock is checked the moment you confirm.</p>
            </li>
            <li>
              <span className="mono">02</span>
              <h3>We pick & pack</h3>
              <p>Someone in the warehouse picks every line by hand, checks the dates and packs cold things cold.</p>
            </li>
            <li>
              <span className="mono">03</span>
              <h3>You pay at the door</h3>
              <p>A FoodStock agent brings it over. Pay in cash when it arrives. Track every step from your orders page.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="shell section zones">
        <div>
          <h2>Where we deliver</h2>
          <p className="muted">One warehouse, six zones. The fee is added at checkout.</p>
        </div>
        <table className="zones__table">
          <tbody>
            {zones.map((z) => (
              <tr key={z.id}>
                <td>{z.name}</td>
                <td className="mono">EGP {money(z.fee)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
