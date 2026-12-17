import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { EmptyState, ErrorState, Loader } from '../components/States.jsx';
import { getStats } from '../services/productService';
import { formatCurrency, formatNumber } from '../utils/format';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await getStats());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loader label="Loading dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const maxCategoryValue = Math.max(1, ...stats.byCategory.map((c) => c.value));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">A live overview of your inventory.</p>
        </div>
        <Link to="/products" className="btn btn-primary">
          Manage products
        </Link>
      </div>

      <section className="stats-grid">
        <StatCard label="Total products" value={formatNumber(stats.totalProducts)} to="/products" />
        <StatCard label="Units in stock" value={formatNumber(stats.totalUnits)} />
        <StatCard label="Inventory value" value={formatCurrency(stats.inventoryValue)} tone="accent" />
        <StatCard
          label="Low stock"
          value={formatNumber(stats.lowStock)}
          tone="warn"
          to="/products?status=low-stock"
          hint="At or below minimum"
        />
        <StatCard
          label="Out of stock"
          value={formatNumber(stats.outOfStock)}
          tone="danger"
          to="/products?status=out-of-stock"
          hint="Quantity is zero"
        />
      </section>

      {stats.totalProducts === 0 ? (
        <div className="card">
          <EmptyState
            title="Your inventory is empty"
            message="Add your first product to see stock levels here."
            action={
              <Link to="/products" className="btn btn-primary">
                Add a product
              </Link>
            }
          />
        </div>
      ) : (
        <div className="dashboard-grid">
          <section className="card">
            <div className="card-header">
              <h2>Needs restocking</h2>
              <span className="muted small">{stats.needsRestock.length} shown</span>
            </div>
            {stats.needsRestock.length === 0 ? (
              <EmptyState title="All good" message="Every product is above its minimum stock." />
            ) : (
              <ul className="restock-list">
                {stats.needsRestock.map((p) => (
                  <li key={p.id}>
                    <div>
                      <div className="product-name">{p.name}</div>
                      <div className="muted small">
                        {p.quantity} left · minimum {p.minimumStock}
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Stock value by category</h2>
            </div>
            <ul className="category-bars">
              {stats.byCategory.map((c) => (
                <li key={c.category}>
                  <div className="category-row">
                    <Link to={`/products?category=${encodeURIComponent(c.category)}`}>{c.category}</Link>
                    <span className="muted small">
                      {c.products} {c.products === 1 ? 'product' : 'products'} · {formatNumber(c.units)}{' '}
                      {c.units === 1 ? 'unit' : 'units'}
                    </span>
                    <strong>{formatCurrency(c.value)}</strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(c.value / maxCategoryValue) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
