const CLASS_BY_STATUS = {
  'In Stock': 'badge-ok',
  'Low Stock': 'badge-warn',
  'Out of Stock': 'badge-danger',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${CLASS_BY_STATUS[status] || ''}`}>{status}</span>;
}
