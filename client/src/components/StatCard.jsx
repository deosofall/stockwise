import { Link } from 'react-router-dom';

const DOT_BY_TONE = { warn: 'dot-warn', danger: 'dot-danger' };

/** A single dashboard number. Pass `to` to make the card a link. */
export default function StatCard({ label, value, tone = 'default', to, hint }) {
  const content = (
    <>
      <span className="stat-label">
        {DOT_BY_TONE[tone] && <span className={`dot ${DOT_BY_TONE[tone]}`} aria-hidden="true" />}
        {label}
      </span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );

  return to ? (
    <Link to={to} className="stat-card stat-link">
      {content}
    </Link>
  ) : (
    <div className="stat-card">{content}</div>
  );
}
