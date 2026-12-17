import StatusBadge from './StatusBadge.jsx';
import { formatCurrency, formatNumber } from '../utils/format';

/**
 * Inventory table. Purely presentational: every action is passed in
 * from the Products page, which owns the data.
 */
export default function ProductTable({ products, busyId, onEdit, onDelete, onAdjust }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th className="num">Quantity</th>
            <th className="num">Min.</th>
            <th className="num">Unit price</th>
            <th className="num">Stock value</th>
            <th>Status</th>
            <th className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const busy = busyId === p.id;
            return (
              <tr key={p.id} className={busy ? 'row-busy' : ''}>
                <td>
                  <div className="product-name">{p.name}</div>
                  <div className="muted small">
                    {p.sku}
                    {p.supplier ? ` · ${p.supplier}` : ''}
                  </div>
                </td>
                <td>{p.category}</td>
                <td className="num">
                  <div className="qty-control">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onAdjust(p, -1)}
                      disabled={busy || p.quantity <= 0}
                      aria-label={`Remove one ${p.name}`}
                    >
                      −
                    </button>
                    <span className="qty-value">{formatNumber(p.quantity)}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onAdjust(p, 1)}
                      disabled={busy}
                      aria-label={`Add one ${p.name}`}
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="num muted">{formatNumber(p.minimumStock)}</td>
                <td className="num">{formatCurrency(p.price)}</td>
                <td className="num">{formatCurrency(p.price * p.quantity)}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td className="actions-col">
                  <button type="button" className="btn btn-small btn-secondary" onClick={() => onEdit(p)} disabled={busy}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-small btn-danger-ghost" onClick={() => onDelete(p)} disabled={busy}>
                    Delete
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
