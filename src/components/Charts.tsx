import { useState } from 'react';

/** Single-series column chart: one hue, 4px rounded data-ends on the baseline, hover tooltip, selective labels. */
export function Columns({ data, highlightLast, label }: { data: { label: string; value: number; tip: string }[]; highlightLast?: boolean; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const maxIdx = data.findIndex((d) => d.value === max);
  return (
    <div>
      <div className="cols" role="img" aria-label={label}>
        {data.map((d, i) => {
          const showVal = i === hover || i === maxIdx || (highlightLast && i === data.length - 1);
          return (
            <div key={i} className="col" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={d.tip}>
              <span className="val" style={{ visibility: showVal ? 'visible' : 'hidden' }}>{d.value}</span>
              <div className={`c${highlightLast && i === data.length - 1 ? ' today' : ''}${hover === i ? ' hot' : ''}`} style={{ height: `${(d.value / max) * 100}%` }} />
              <span className="lbl">{d.label}</span>
              {hover === i && <span className="chart-tip" role="tooltip">{d.tip}</span>}
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <tbody>{data.map((d, i) => <tr key={i}><th>{d.label}</th><td>{d.value}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** Single-series horizontal bars with hover tooltip; value label at the end (text ink, not series color). */
export function HBars({ data }: { data: { label: string; value: number; display: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars">
      {data.map((d) => (
        <div key={d.label} className="bar-row" title={`${d.label}: ${d.display}`}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          <span className="num small" style={{ fontWeight: 650 }}>{d.display}</span>
        </div>
      ))}
    </div>
  );
}
