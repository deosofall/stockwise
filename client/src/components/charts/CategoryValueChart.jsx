import { Link } from 'react-router-dom';
import ChartCard from './ChartCard.jsx';
import useTooltip from './useTooltip.jsx';
import { formatCompactCurrency, formatCurrency, formatNumber } from '../../utils/format';

/** Horizontal bars: total stock value (quantity × price) per category. */
export default function CategoryValueChart({ categories }) {
  const { containerRef, bind, tooltip } = useTooltip();
  const rows = [...categories].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...rows.map((c) => c.value));
  const total = rows.reduce((sum, c) => sum + c.value, 0);
  const top = rows[0];
  const topShare = top && total ? Math.round((top.value / total) * 100) : 0;

  const table = (
    <table className="mini-table">
      <thead>
        <tr>
          <th>Category</th>
          <th className="num">Products</th>
          <th className="num">Units</th>
          <th className="num">Value</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.category}>
            <td>{c.category}</td>
            <td className="num">{c.products}</td>
            <td className="num">{formatNumber(c.units)}</td>
            <td className="num">{formatCurrency(c.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard
      title="Inventory value by category"
      subtitle="Quantity × unit price"
      table={table}
      legend={
        top && (
          <span>
            <strong className="legend-strong">{top.category}</strong> holds {topShare}% of total stock value (
            {formatCurrency(total)}).
          </span>
        )
      }
    >
      <div ref={containerRef} className="chart-area hbar-chart">
        {rows.map((c) => (
          <div
            key={c.category}
            className="hbar-row"
            aria-label={`${c.category}: ${formatCurrency(c.value)}`}
            {...bind(
              <>
                <strong>{c.category}</strong>
                <span>{formatCurrency(c.value)}</span>
                <span className="tooltip-muted">
                  {c.products} {c.products === 1 ? 'product' : 'products'} · {formatNumber(c.units)} units
                </span>
              </>
            )}
          >
            <Link to={`/products?category=${encodeURIComponent(c.category)}`} className="hbar-label" tabIndex={-1}>
              {c.category}
            </Link>
            <div className="hbar-track">
              <div className="hbar-fill" style={{ width: `${(c.value / max) * 100}%` }} />
              <span className="hbar-value" style={{ left: `calc(${(c.value / max) * 100}% + 8px)` }}>
                {formatCompactCurrency(c.value)}
              </span>
            </div>
          </div>
        ))}
        {tooltip}
      </div>
    </ChartCard>
  );
}
