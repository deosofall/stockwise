import { useState } from 'react';

/**
 * Frame for every dashboard chart: title, optional subtitle and legend,
 * and a Chart/Table switch so the numbers are always readable without
 * relying on colour.
 */
export default function ChartCard({ title, subtitle, legend, table, children, className = '' }) {
  const [view, setView] = useState('chart');

  return (
    <section className={`card chart-card ${className}`}>
      <div className="chart-header">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted small chart-subtitle">{subtitle}</p>}
        </div>
        {table && (
          <div className="segmented" role="group" aria-label={`${title} view`}>
            <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>
              Chart
            </button>
            <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
              Table
            </button>
          </div>
        )}
      </div>
      {view === 'chart' ? (
        <>
          {children}
          {legend && <div className="chart-legend">{legend}</div>}
        </>
      ) : (
        <div className="chart-table-wrap">{table}</div>
      )}
    </section>
  );
}

/** One legend entry: a colour key (dot, swatch or tick) plus text. */
export function LegendItem({ kind = 'dot', color, children }) {
  return (
    <span className="legend-item">
      <span className={`legend-key legend-${kind}`} style={{ background: color }} aria-hidden="true" />
      {children}
    </span>
  );
}
