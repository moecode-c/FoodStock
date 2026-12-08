import { useState } from 'react';

// Small hand-drawn SVG charts that use the app's own type and colours.

const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
const short = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : String(Math.round(v)));

export function BarChart({ data, height = 220, format = short, label = (d) => d.label, highlightLast }) {
  const [hover, setHover] = useState(null);
  const W = 720;
  const H = height;
  const pad = { t: 16, r: 8, b: 28, l: 44 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const bw = iw / data.length;
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => f * max);
  const every = Math.ceil(data.length / 10);

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => {
          const y = pad.t + ih - (t / max) * ih;
          return (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} className="chart__grid" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" className="chart__tick">{format(t)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.value / max) * ih;
          const x = pad.l + i * bw + bw * 0.18;
          const on = hover === i || (hover === null && highlightLast && i === data.length - 1);
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={ih} fill="transparent" />
              <rect x={x} y={pad.t + ih - h} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 1 : 0)} rx="2" className={on ? 'chart__bar chart__bar--on' : 'chart__bar'} />
              {(i % every === 0 || i === data.length - 1) && (
                <text x={pad.l + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="chart__tick">{label(d)}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="chart__tip" style={{ left: `${((pad.l + hover * bw + bw / 2) / W) * 100}%` }}>
          <span>{data[hover].tip || label(data[hover])}</span>
          <strong className="mono">{data[hover].display || format(data[hover].value)}</strong>
        </div>
      )}
    </div>
  );
}

export function HBars({ data, format = (v) => v }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="hbars">
      {data.map((d) => (
        <li key={d.label}>
          <span className="hbars__label">{d.label}</span>
          <span className="hbars__track"><span style={{ width: `${(d.value / max) * 100}%` }} /></span>
          <span className="hbars__value mono">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

// One horizontal bar split into segments, with a legend.
export function Stack({ data }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  return (
    <div className="stack">
      <div className="stack__bar">
        {data.filter((d) => d.value > 0).map((d) => (
          <span key={d.label} style={{ width: `${(d.value / total) * 100}%`, background: d.color }} title={`${d.label}: ${d.value}`} />
        ))}
      </div>
      <ul className="stack__legend">
        {data.map((d) => (
          <li key={d.label}>
            <i style={{ background: d.color }} />
            {d.label} <span className="mono">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
