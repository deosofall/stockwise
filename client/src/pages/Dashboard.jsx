import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../components/StatCard.jsx';
import CategoryValueChart from '../components/charts/CategoryValueChart.jsx';
import StockHealthChart from '../components/charts/StockHealthChart.jsx';
import StockLevelChart from '../components/charts/StockLevelChart.jsx';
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
        <StatCard label="Inventory value" value={formatCurrency(stats.inventoryValue)} />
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
            message="Add your first product to see charts here."
            action={
              <Link to="/products" className="btn btn-primary">
                Add a product
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <StockHealthChart stats={stats} />
          <div className="charts-grid">
            <CategoryValueChart categories={stats.byCategory} />
            <StockLevelChart products={stats.stockLevels} />
          </div>
        </>
      )}
    </>
  );
}
