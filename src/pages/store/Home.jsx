import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import ProductCard from '../../components/ProductCard.jsx';
import { CountUp, Reveal } from '../../components/Motion.jsx';
import { useDb } from '../../store/store.js';
import { img } from '../../lib/img.js';
import { money } from '../../lib/format.js';

const HERO = 'https://images.unsplash.com/photo-1488459716781-31db52582fe9';
const PICKS = ['p101', 'p123', 'p132', 'p143', 'p118', 'p125', 'p152', 'p139'];
const HEADLINE = ['The weekly shop,', 'packed by people', 'who check the', 'dates.'];

function weekNumber(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 86400e3 + 1) / 7);
}

// Moves the hero photo a little slower than the page as you scroll.
function useParallax(ref, strength = 0.12) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.min(window.scrollY, window.innerHeight);
      el.style.setProperty('--py', `${(y * strength).toFixed(1)}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [ref, strength]);
}

function Ticker({ products }) {
  const items = products.filter((p) => p.stock > 0 && p.origin && !p.origin.startsWith('Our')).slice(0, 16);
  const group = (hidden) => (
    <div className="ticker__group" aria-hidden={hidden || undefined}>
      {items.map((p) => (
        <span key={p.id} className="ticker__item">
          <Link to={`/product/${p.id}`} tabIndex={hidden ? -1 : undefined}>{p.name}</Link>
          <span className="mono">{p.origin}</span>
          <span className="ticker__sep" aria-hidden="true">✺</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="ticker" aria-label="Fresh in this week">
      <div className="ticker__track">
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}

export default function Home() {
  const { products, categories, zones } = useDb();
  const figure = useRef(null);
  useParallax(figure);
  const active = products.filter((p) => p.active);
  const picks = PICKS.map((id) => active.find((p) => p.id === id)).filter(Boolean);
  const inStock = active.filter((p) => p.stock > 0).length;
  const minFee = Math.min(...zones.map((z) => z.fee));

  return (
    <>
      <section className="hero">
        <div className="shell hero__grid">
          <div className="hero__copy">
            <p className="eyebrow hero-in" style={{ '--d': '80ms' }}>Week {weekNumber()} · Obour warehouse</p>
            <h1 aria-label={HEADLINE.join(' ')}>
              {HEADLINE.map((line, i) => (
                <span key={line} className="hero__line" aria-hidden="true">
                  <span style={{ '--i': i }}>{line}</span>
                </span>
              ))}
            </h1>
            <p className="hero__lede hero-in" style={{ '--d': '650ms' }}>
              Fresh produce, dairy, bakery and pantry staples from a single Cairo warehouse. Order before 6 pm and pay
              the driver in cash when it arrives.
            </p>
            <div className="hero__cta hero-in" style={{ '--d': '780ms' }}>
              <Link to="/shop" className="btn btn--olive btn--lg">Start shopping <ArrowRight size={17} className="arrow-nudge" /></Link>
              <a href="#how" className="btn btn--link">How delivery works</a>
            </div>
            <dl className="hero__facts hero-in" style={{ '--d': '900ms' }}>
              <div><dt className="eyebrow">On the shelves</dt><dd className="mono"><CountUp to={inStock} /> lines</dd></div>
              <div><dt className="eyebrow">Delivery from</dt><dd className="mono">EGP <CountUp to={minFee} /></dd></div>
              <div><dt className="eyebrow">Payment</dt><dd className="mono">Cash on delivery</dd></div>
            </dl>
          </div>
          <figure className="hero__figure" ref={figure}>
            <img src={img(HERO, 1100, 1250)} alt="Crates of fresh vegetables at market" fetchPriority="high" />
            <figcaption className="mono">Cold room · 4°C · checked 07:00</figcaption>
          </figure>
        </div>
      </section>

      <Ticker products={active} />

      <Reveal as="section" className="shell section">
        <div className="section__head section__head--anim">
          <h2 className="rv">Aisles</h2>
          <Link to="/shop" className="btn btn--link rv" style={{ '--i': 1 }}>Browse everything</Link>
          <span className="section__rule rv-line" />
        </div>
        <ol className="aisles">
          {categories.map((c, i) => {
            const items = active.filter((p) => p.categoryId === c.id);
            const cover = items.find((p) => p.stock > 0) || items[0];
            return (
              <li key={c.id} className="rv" style={{ '--i': i + 1 }}>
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
      </Reveal>

      <Reveal as="section" className="shell section">
        <div className="section__head section__head--anim">
          <h2 className="rv">This week’s picks</h2>
          <p className="muted rv" style={{ '--i': 1 }}>Chosen by the warehouse team from what came in fresh.</p>
          <span className="section__rule rv-line" />
        </div>
        <div className="grid">
          {picks.map((p, i) => (
            <div key={p.id} className="rv" style={{ '--i': i + 1 }}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </Reveal>

      <section className="how" id="how">
        <Reveal className="shell">
          <h2 className="rv">How it works</h2>
          <div className="how__wrap">
          <span className="how__rule rv-line" style={{ '--d': '150ms' }} aria-hidden="true" />
          <ol className="how__steps">
            {[
              ['You order', 'Fill your basket and give us an address in one of our Cairo zones. Stock is checked the moment you confirm.'],
              ['We pick & pack', 'Someone in the warehouse picks every line by hand, checks the dates and packs cold things cold.'],
              ['You pay at the door', 'A FoodStock agent brings it over. Pay in cash when it arrives. Track every step from your orders page.'],
            ].map(([title, body], i) => (
              <li key={title} className="rv" style={{ '--i': i * 2 + 2 }}>
                <span className="mono" style={{ '--i': i }}>{String(i + 1).padStart(2, '0')}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
          </div>
        </Reveal>
      </section>

      <Reveal as="section" className="shell section zones">
        <div>
          <h2 className="rv">Where we deliver</h2>
          <p className="muted rv" style={{ '--i': 1 }}>One warehouse, six zones. The fee is added at checkout.</p>
        </div>
        <table className="zones__table">
          <tbody>
            {zones.map((z, i) => (
              <tr key={z.id} className="rv" style={{ '--i': i + 1 }}>
                <td>{z.name}</td>
                <td className="mono">EGP {money(z.fee)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Reveal>
    </>
  );
}
