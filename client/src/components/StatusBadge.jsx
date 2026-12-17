const DOT_BY_STATUS = {
  'In Stock': 'dot-ok',
  'Low Stock': 'dot-warn',
  'Out of Stock': 'dot-danger',
};

/** Status shown as a small coloured dot plus plain text. */
export default function StatusBadge({ status }) {
  return (
    <span className="badge">
      <span className={`dot ${DOT_BY_STATUS[status] || ''}`} aria-hidden="true" />
      {status}
    </span>
  );
}
