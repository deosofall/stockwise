import { Link } from 'react-router-dom';

/** A single dashboard number. Pass `to` to make the card a link. */
export default function StatCard({ label, value, tone = 'default', to, hint }) {
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );

  return to ? (
    <Link to={to} className={`stat-card stat-${tone} stat-link`}>
      {content}
    </Link>
  ) : (
    <div className={`stat-card stat-${tone}`}>{content}</div>
  );
}
