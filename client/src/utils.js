export const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-PK');

// Dates come from the API as ISO strings (stored at UTC midnight for date-only input).
export const formatDate = (d) => {
  const x = new Date(d);
  return isNaN(x) ? String(d ?? '') : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

// Accepts "14:30" (24h, from <input type="time">) or "11:00 AM" (already formatted).
export const formatTime = (t) => {
  if (!t) return '';
  if (/[ap]m/i.test(t)) return t;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h)) return t;
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const todayStr = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const dashboardPath = (role) => ({ user: '/dashboard', business: '/business', admin: '/admin' }[role] || '/');

export const BOOKING_FILTERS = [
  ['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['done', 'Completed'], ['cancelled', 'Cancelled']
];
