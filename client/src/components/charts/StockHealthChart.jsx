import ChartCard, { LegendItem } from './ChartCard.jsx';
import useTooltip from './useTooltip.jsx';

// Status colours were checked with a colour-vision-deficiency validator;
// each part also has a text label, so colour is never the only cue.
const PARTS = [
  { key: 'inStock', label: 'In stock', color: 'var(--status-ok)', text: '#ffffff' },
  { key: 'lowStock', label: 'Low stock', color: 'var(--status-warn)', text: '#18181b' },
  { key: 'outOfStock', label: 'Out of stock', color: 'var(--status-danger)', text: '#ffffff' },
];

const percent = (value, total) => (total ? Math.round((value / total) * 100) : 0);

/** One bar split into In / Low / Out of stock, sized by product count. */
export default function StockHealthChart({ stats }) {
  const { containerRef, bind, tooltip } = useTooltip();
  const total = stats.totalProducts;
  const parts = PARTS.map((p) => ({ ...p, value: stats[p.key], share: percent(stats[p.key], total) }));

  const table = (
    <table className="mini-table">
      <thead>
        <tr>
          <th>Status</th>
          <th className="num">Products</th>
          <th className="num">Share</th>
        </tr>
      </thead>
      <tbody>
        {parts.map((p) => (
          <tr key={p.key}>
            <td>{p.label}</td>
            <td className="num">{p.value}</td>
            <td className="num">{p.share}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartCard
      title="Stock health"
      subtitle={`${total} ${total === 1 ? 'product' : 'products'} by stock status`}
      table={table}
      legend={parts.map((p) => (
        <LegendItem key={p.key} color={p.color}>
          {p.label} <span className="muted">· {p.value}</span>
        </LegendItem>
      ))}
    >
      <div
        ref={containerRef}
        className="chart-area segmented-bar"
        role="img"
        aria-label={parts.map((p) => `${p.label}: ${p.value} (${p.share}%)`).join(', ')}
      >
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <div
              key={p.key}
              className="segment"
              style={{ flexGrow: p.value, background: p.color, color: p.text }}
              {...bind(
                <>
                  <strong>{p.label}</strong>
                  <span>
                    {p.value} {p.value === 1 ? 'product' : 'products'} · {p.share}%
                  </span>
                </>
              )}
            >
              {/* Only print the share when the block is wide enough for it. */}
              {p.share >= 8 && <span className="segment-label">{p.share}%</span>}
            </div>
          ))}
        {tooltip}
      </div>
    </ChartCard>
  );
}
