import ChartCard, { LegendItem } from './ChartCard.jsx';
import useTooltip from './useTooltip.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { formatNumber } from '../../utils/format';

/**
 * For the products closest to running out: a bar for units in stock and a
 * tick at the minimum level. A bar that stops before its tick is below minimum.
 */
export default function StockLevelChart({ products }) {
  const { containerRef, bind, tooltip } = useTooltip();
  // Shared scale with 10% headroom so the longest bar never touches the edge.
  const max = Math.max(1, ...products.flatMap((p) => [p.quantity, p.minimumStock])) * 1.1;
  const pct = (value) => `${(value / max) * 100}%`;

  const table = (
    <table className="mini-table">
      <thead>
        <tr>
          <th>Product</th>
          <th className="num">In stock</th>
          <th className="num">Minimum</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td className="num">{formatNumber(p.quantity)}</td>
            <td className="num">{formatNumber(p.minimumStock)}</td>
            <td>
              <StatusBadge status={p.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard
      title="Stock vs minimum level"
      subtitle="Products closest to running out"
      table={table}
      legend={
        <>
          <LegendItem kind="swatch" color="var(--series-1)">
            Units in stock
          </LegendItem>
          <LegendItem kind="tick" color="var(--text)">
            Minimum level
          </LegendItem>
          <span className="muted legend-note">Numbers: in stock / minimum</span>
        </>
      }
    >
      <div ref={containerRef} className="chart-area hbar-chart">
        {products.map((p) => (
          <div
            key={p.id}
            className="hbar-row hbar-row-tall"
            aria-label={`${p.name}: ${p.quantity} in stock, minimum ${p.minimumStock}, ${p.status}`}
            {...bind(
              <>
                <strong>{p.name}</strong>
                <span>
                  {formatNumber(p.quantity)} in stock · minimum {formatNumber(p.minimumStock)}
                </span>
                <span className="tooltip-muted">{p.status}</span>
              </>
            )}
          >
            <div className="hbar-label">
              <span className="hbar-name">{p.name}</span>
              <StatusBadge status={p.status} />
            </div>
            <div className="hbar-track">
              {p.quantity > 0 && <div className="hbar-fill" style={{ width: pct(p.quantity) }} />}
              {p.minimumStock > 0 && <span className="min-tick" style={{ left: pct(p.minimumStock) }} />}
            </div>
            {/* Numbers sit in their own column so they never collide with the tick. */}
            <span className="hbar-qty">
              {formatNumber(p.quantity)}
              <span className="muted"> / {formatNumber(p.minimumStock)}</span>
            </span>
          </div>
        ))}
        {tooltip}
      </div>
    </ChartCard>
  );
}
