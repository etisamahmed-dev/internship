import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../context/ToastContext.jsx';
import DashboardShell, { useView } from '../components/DashboardShell.jsx';
import { Badge, Empty, Stat } from '../components/ui.jsx';
import { formatDate, formatTime, money } from '../utils';

const NAV = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'providers', label: 'Providers', icon: '🏢' },
  { key: 'users', label: 'Customers', icon: '👥' },
  { key: 'bookings', label: 'Bookings', icon: '📋' },
  { key: 'categories', label: 'Categories', icon: '🏷' }
];

export default function AdminDashboard() {
  const toast = useToast();
  const [view, setView] = useView(NAV.map((n) => n.key));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [summary, users, businesses, bookings, categories] = await Promise.all([
      api.get('/admin/reports/summary'), api.get('/admin/users'), api.get('/admin/businesses'),
      api.get('/admin/bookings'), api.get('/categories')
    ]);
    setData({
      summary: summary.summary, users: users.users, businesses: businesses.businesses,
      bookings: bookings.bookings, categories: categories.categories
    });
  }, []);

  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  // Runs an admin action, then refreshes everything.
  const act = async (fn, okMsg) => {
    try { await fn(); toast(okMsg, 'ok'); await load(); }
    catch (e) { toast(e.message, 'bad'); }
  };

  const setBiz = (b, status) => {
    if (status === 'suspended' && !window.confirm('Suspend this provider? They will be hidden from customers.')) return;
    act(() => api.patch(`/admin/businesses/${b._id}/${status === 'active' ? 'approve' : 'suspend'}`),
      'Provider ' + (status === 'active' ? 'approved' : 'suspended'));
  };
  const setUser = (u, status) => {
    if (status === 'suspended' && !window.confirm('Suspend this customer? They will not be able to log in.')) return;
    act(() => api.patch(`/admin/users/${u._id}/status`, { status }), 'Customer updated');
  };

  if (error) return <div className="empty">{error}</div>;
  if (!data) return <div className="empty">Loading…</div>;

  return (
    <DashboardShell brand="Admin" subtitle="Administrator" items={NAV} view={view} onView={setView}>
      {view === 'overview' && <Overview data={data} onBiz={setBiz} />}
      {view === 'providers' && <Providers data={data} onBiz={setBiz} />}
      {view === 'users' && <Users data={data} onUser={setUser} />}
      {view === 'bookings' && <Bookings data={data} />}
      {view === 'categories' && <Categories data={data} act={act} />}
    </DashboardShell>
  );
}

function Overview({ data, onBiz }) {
  const { summary, businesses } = data;
  const pending = businesses.filter((b) => b.status === 'pending');
  return (
    <section>
      <h1>Overview</h1>
      <div className="grid g4 mb">
        <Stat value={summary.userCount} label="Customers" />
        <Stat value={summary.activeBusinessCount} label="Active providers" />
        <Stat value={summary.bookingCount} label="Total bookings" />
        <Stat value={money(summary.gmv)} label="Completed job value" />
      </div>
      <div className="card">
        <div className="card-head"><h3>Providers awaiting approval</h3></div>
        {pending.length === 0 && <Empty>No providers waiting.</Empty>}
        {pending.map((b) => (
          <div key={b._id} className="booking" style={{ borderTop: '1px solid var(--line)' }}>
            <div><b>{b.name}</b><div className="small muted">{b.owner?.name} · {b.city}</div></div>
            <div className="actions">
              <button className="btn btn-sm btn-primary" onClick={() => onBiz(b, 'active')}>Approve</button>
              <button className="btn btn-sm btn-danger" onClick={() => onBiz(b, 'suspended')}>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Providers({ data, onBiz }) {
  const icon = (b) => data.categories.find((c) => c._id === b.category?._id)?.icon;
  return (
    <section>
      <h1>Providers</h1>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Business</th><th>Owner</th><th>Category</th><th>Rating</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {data.businesses.length === 0 && <tr><td colSpan="6"><Empty>No providers yet.</Empty></td></tr>}
          {data.businesses.map((b) => (
            <tr key={b._id}>
              <td><b>{b.name}</b><div className="small muted">{b.city}</div></td>
              <td>{b.owner?.name || '—'}<div className="small muted">{b.owner?.email || ''}</div></td>
              <td>{b.category ? `${icon(b) || ''} ${b.category.name}` : '—'}</td>
              <td>{b.reviewCount ? `${b.rating} ★ (${b.reviewCount})` : '—'}</td>
              <td><Badge status={b.status} /></td>
              <td><div className="actions">
                {b.status === 'pending' && <>
                  <button className="btn btn-sm btn-primary" onClick={() => onBiz(b, 'active')}>Approve</button>
                  <button className="btn btn-sm btn-danger" onClick={() => onBiz(b, 'suspended')}>Reject</button></>}
                {b.status === 'active' && <button className="btn btn-sm btn-danger" onClick={() => onBiz(b, 'suspended')}>Suspend</button>}
                {b.status === 'suspended' && <button className="btn btn-sm" onClick={() => onBiz(b, 'active')}>Reactivate</button>}
              </div></td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}

function Users({ data, onUser }) {
  return (
    <section>
      <h1>Customers</h1>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {data.users.length === 0 && <tr><td colSpan="6"><Empty>No customers yet.</Empty></td></tr>}
          {data.users.map((u) => (
            <tr key={u._id}>
              <td><b>{u.name}</b></td><td>{u.email}</td><td>{u.phone || '—'}</td>
              <td>{data.bookings.filter((b) => b.user?._id === u._id).length}</td>
              <td><Badge status={u.status} /></td>
              <td>{u.status === 'active'
                ? <button className="btn btn-sm btn-danger" onClick={() => onUser(u, 'suspended')}>Suspend</button>
                : <button className="btn btn-sm" onClick={() => onUser(u, 'active')}>Reactivate</button>}</td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}

function Bookings({ data }) {
  return (
    <section>
      <h1>All bookings</h1>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Job</th><th>Customer</th><th>Provider</th><th>When</th><th>Price</th><th>Status</th></tr></thead>
        <tbody>
          {data.bookings.length === 0 && <tr><td colSpan="6"><Empty>No bookings yet.</Empty></td></tr>}
          {data.bookings.map((b) => (
            <tr key={b._id}>
              <td><b>{b.serviceNameSnapshot}</b><div className="small muted">{b.ticketNumber}</div></td>
              <td>{b.user?.name || '—'}</td><td>{b.business?.name || '—'}</td>
              <td>{formatDate(b.scheduledDate)}<div className="small muted">{formatTime(b.scheduledTime)}</div></td>
              <td>{money(b.priceSnapshot)}</td><td><Badge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}

function Categories({ data, act }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');

  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return toast('Enter a category name', 'bad');
    act(async () => {
      await api.post('/admin/categories', { name: name.trim(), icon: icon.trim() || '🛠' });
      setName(''); setIcon('');
    }, 'Category added');
  };
  const remove = (c) => {
    if (!window.confirm('Delete this category?')) return;
    act(() => api.del(`/admin/categories/${c._id}`), 'Category removed');
  };

  return (
    <section>
      <h1>Categories</h1>
      <div className="card card-pad mb">
        <form className="row wrap" onSubmit={add}>
          <input style={{ width: 70 }} placeholder="🔧" maxLength={4} aria-label="Icon" value={icon} onChange={(e) => setIcon(e.target.value)} />
          <input style={{ flex: 1, minWidth: 180 }} placeholder="New category name" aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn-primary">Add category</button>
        </form>
      </div>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Category</th><th>Providers</th><th></th></tr></thead>
        <tbody>
          {data.categories.map((c) => {
            const n = data.businesses.filter((b) => b.category?._id === c._id).length;
            return (
              <tr key={c._id}>
                <td>{c.icon} <b>{c.name}</b></td><td>{n}</td>
                <td><button className="btn btn-sm btn-danger" disabled={!!n} title={n ? 'In use by providers' : ''} onClick={() => remove(c)}>Delete</button></td>
              </tr>
            );
          })}
        </tbody>
      </table></div></div>
    </section>
  );
}
