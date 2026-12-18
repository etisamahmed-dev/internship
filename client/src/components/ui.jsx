import { money } from '../utils';

export function Stars({ value }) {
  const n = Math.round(value || 0);
  return <span className="stars">{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
}

// "4.8 (2)" / "New" line used on provider cards
export function RatingLine({ biz, long = false }) {
  const count = biz.reviewCount || 0;
  return (
    <>
      {biz.city} · <Stars value={biz.rating} /> {biz.rating || 'New'}{' '}
      {count ? `(${count}${long ? ' reviews' : ''})` : ''}
    </>
  );
}

const BADGES = {
  pending: ['b-warn', 'Pending'], confirmed: ['b-info', 'Confirmed'], done: ['b-ok', 'Completed'],
  cancelled: ['b-bad', 'Cancelled'], active: ['b-ok', 'Active'], suspended: ['b-bad', 'Suspended'],
  declined: ['b-bad', 'Declined']
};
export function Badge({ status }) {
  const [cls, label] = BADGES[status] || ['b-gray', status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export const Stat = ({ value, label }) => (
  <div className="card stat"><b>{value}</b><span>{label}</span></div>
);

export function BookingFilters({ value, onChange }) {
  return (
    <div className="row wrap mb">
      {[['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['done', 'Completed'], ['cancelled', 'Cancelled']].map(([k, l]) => (
        <button key={k} className={'btn btn-sm ' + (value === k ? 'btn-primary' : '')} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  );
}

export const Price = ({ value }) => <b>{money(value)}</b>;
