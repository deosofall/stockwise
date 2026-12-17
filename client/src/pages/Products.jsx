import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import ProductForm from '../components/ProductForm.jsx';
import ProductTable from '../components/ProductTable.jsx';
import { EmptyState, ErrorState, Loader } from '../components/States.jsx';
import { useToast } from '../components/Toast.jsx';
import useDebounce from '../hooks/useDebounce';
import {
  adjustStock,
  createProduct,
  deleteProduct,
  getCategories,
  getProducts,
  updateProduct,
} from '../services/productService';
import { buildCsv, downloadCsv } from '../utils/exportCsv';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'in-stock', label: 'In stock' },
  { value: 'low-stock', label: 'Low stock' },
  { value: 'out-of-stock', label: 'Out of stock' },
];

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'quantity', label: 'Quantity (low → high)' },
  { value: '-quantity', label: 'Quantity (high → low)' },
  { value: '-price', label: 'Price (high → low)' },
];

export default function Products() {
  const toast = useToast();
  // Filters live in the URL, so dashboard links like ?status=low-stock work
  // and a refresh keeps the current view.
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const status = searchParams.get('status') || '';
  const sort = searchParams.get('sort') || '-createdAt';

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search.trim(), 300);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [editing, setEditing] = useState(null); // null = closed, {} = new, product = edit
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Ignore responses from older requests if the filters changed meanwhile.
  const requestId = useRef(0);

  const loadProducts = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const [list, cats] = await Promise.all([
        getProducts({ search: debouncedSearch, category, status, sort }),
        getCategories(),
      ]);
      if (id !== requestId.current) return;
      setProducts(list);
      setCategories(cats);
    } catch (err) {
      if (id === requestId.current) setError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedSearch, category, status, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Keep the debounced search text in the URL too.
  useEffect(() => {
    setSearchParams(
      (params) => {
        if (debouncedSearch) params.set('search', debouncedSearch);
        else params.delete('search');
        return params;
      },
      { replace: true }
    );
  }, [debouncedSearch, setSearchParams]);

  const setFilter = (key, value) => {
    setSearchParams(
      (params) => {
        if (value) params.set(key, value);
        else params.delete(key);
        return params;
      },
      { replace: true }
    );
  };

  const clearFilters = () => {
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  const handleSave = async (payload) => {
    if (editing?.id) {
      await updateProduct(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      await createProduct(payload);
      toast.success(`Added "${payload.name}"`);
    }
    setEditing(null);
    loadProducts();
  };

  const handleAdjust = async (product, change) => {
    setBusyId(product.id);
    try {
      const { data } = await adjustStock(product.id, change);
      setProducts((list) => list.map((p) => (p.id === data.id ? data : p)));
    } catch (err) {
      toast.error(err.message);
      // Someone else may have deleted it: refresh so the list is accurate.
      if (err.status === 404) loadProducts();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    try {
      await deleteProduct(deleting.id);
      toast.success(`Deleted "${deleting.name}"`);
      setDeleting(null);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
      if (err.status === 404) {
        setDeleting(null);
        loadProducts();
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  // Exports exactly the rows on screen, so search and filters apply.
  const handleExportCsv = () => {
    downloadCsv(buildCsv(products), 'products.csv');
    toast.success(`Exported ${products.length} product${products.length === 1 ? '' : 's'}`);
  };

  const hasFilters = Boolean(search || category || status);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p className="muted">Add, update and track every item you stock.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
            disabled={loading || Boolean(error) || products.length === 0}
          >
            Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
            Add product
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by name or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
          />
          <select value={category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setFilter('sort', e.target.value)} aria-label="Sort products">
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className="btn btn-link" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {error ? (
          <ErrorState message={error} onRetry={loadProducts} />
        ) : loading && products.length === 0 ? (
          <Loader label="Loading products…" />
        ) : products.length === 0 ? (
          hasFilters ? (
            <EmptyState title="No matching products" message="Try a different search or clear the filters." />
          ) : (
            <EmptyState
              title="No products yet"
              message="Add your first product to start tracking stock."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
                  Add product
                </button>
              }
            />
          )
        ) : (
          <>
            <ProductTable
              products={products}
              busyId={busyId}
              onEdit={setEditing}
              onDelete={setDeleting}
              onAdjust={handleAdjust}
            />
            <p className="muted small table-footer">
              Showing {products.length} product{products.length === 1 ? '' : 's'}
              {loading ? ' · refreshing…' : ''}
            </p>
          </>
        )}
      </div>

      {editing && (
        <Modal title={editing.id ? `Edit ${editing.name}` : 'Add product'} onClose={() => setEditing(null)}>
          <ProductForm
            product={editing.id ? editing : null}
            categories={categories}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${deleting.name}" (${deleting.sku}) will be permanently removed from your inventory.`}
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
