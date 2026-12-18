import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useConversations from '../hooks/useConversations.js';
import DashboardShell, { useView } from '../components/DashboardShell.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import Modal from '../components/Modal.jsx';
import { Badge, BookingFilters, Empty, Stat } from '../components/ui.jsx';
import { formatDate, formatTime, money } from '../utils';

const NAV = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'bookings', label: 'Bookings', icon: '📋' },
  { key: 'services', label: 'My services', icon: '🛠' },
  { key: 'messages', label: 'Messages', icon: '💬' },
  { key: 'profile', label: 'Business profile', icon: '🏢' }
];

export default function BusinessDashboard() {
  const toast = useToast();
  const [view, setView] = useView(NAV.map((n) => n.key));
  const chat = useConversations('business');

  const [biz, setBiz] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  const loadBiz = useCallback(async () => setBiz((await api.get('/businesses/me')).business), []);
  const loadBookings = useCallback(async () => setBookings((await api.get('/bookings/business-me')).bookings), []);
  const loadServices = useCallback(async () => setServices((await api.get('/services/me')).services), []);

  useEffect(() => {
    Promise.all([loadBiz(), loadBookings(), loadServices(), api.get('/categories').then((r) => setCategories(r.categories))])
      .catch((e) => setError(e.message));
  }, [loadBiz, loadBookings, loadServices]);

  const setStatus = async (id, status) => {
    if (status === 'cancelled' && !window.confirm('Are you sure?')) return;
    if (biz.status !== 'active') return toast('Your business must be approved first.', 'bad');
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast(status === 'confirmed' ? 'Booking accepted' : status === 'done' ? 'Marked as completed' : 'Booking updated', 'ok');
      loadBookings();
    } catch (e) { toast(e.message, 'bad'); }
  };

  if (error) return <div className="empty">{error}</div>;
  if (!biz) return <div className="empty">Loading…</div>;

  return (
    <DashboardShell subtitle={biz.name} items={NAV} view={view} onView={setView}>
      <StatusBanner status={biz.status} />
      {view === 'overview' && <Overview biz={biz} bookings={bookings} onStatus={setStatus} />}
      {view === 'bookings' && <Bookings bookings={bookings} onStatus={setStatus} />}
      {view === 'services' && <Services services={services} onChanged={loadServices} />}
      {view === 'messages' && (
        <>
          <h1>Messages</h1>
          <ChatPanel role="business" chat={chat} placeholder="Type a reply…" emptyList="No customer messages yet." />
        </>
      )}
      {view === 'profile' && <ProfileForm biz={biz} categories={categories} onSaved={loadBiz} />}
    </DashboardShell>
  );
}

function StatusBanner({ status }) {
  const msg = {
    pending: ['warn', '⏳ Your business is awaiting admin approval. Customers can’t see or book you yet.'],
    suspended: ['bad', '⛔ Your business has been suspended. Contact support.']
  }[status];
  if (!msg) return null;
  return <div className="card card-pad mb" style={{ background: `var(--${msg[0]}-soft)`, borderColor: 'transparent' }}>{msg[1]}</div>;
}

/* ---------- Overview ---------- */
function Overview({ biz, bookings, onStatus }) {
  const earned = bookings.filter((b) => b.status === 'done').reduce((s, b) => s + b.priceSnapshot, 0);
  const pending = bookings.filter((b) => b.status === 'pending');
  return (
    <section>
      <h1>Overview</h1>
      <div className="grid g4 mb">
        <Stat value={pending.length} label="New requests" />
        <Stat value={bookings.filter((b) => b.status === 'confirmed').length} label="Upcoming jobs" />
        <Stat value={money(earned)} label="Total earned" />
        <Stat value={biz.rating ? biz.rating + ' ★' : '—'} label={`Rating (${biz.reviewCount || 0} reviews)`} />
      </div>
      <div className="card">
        <div className="card-head"><h3>Needs your attention</h3></div>
        {pending.length === 0 && <Empty>You’re all caught up 🎉</Empty>}
        {pending.map((b) => (
          <div key={b._id} className="booking" style={{ borderTop: '1px solid var(--line)' }}>
            <div><b>{b.serviceNameSnapshot}</b>
              <div className="small muted">{b.user?.name || 'Customer'} · {formatDate(b.scheduledDate)} at {formatTime(b.scheduledTime)}</div></div>
            <div className="actions">
              <button className="btn btn-sm btn-primary" onClick={() => onStatus(b._id, 'confirmed')}>Accept</button>
              <button className="btn btn-sm btn-danger" onClick={() => onStatus(b._id, 'cancelled')}>Decline</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Bookings ---------- */
function Bookings({ bookings, onStatus }) {
  const [filter, setFilter] = useState('all');
  const list = bookings.filter((b) => filter === 'all' || b.status === filter);
  return (
    <section>
      <h1>Bookings</h1>
      <BookingFilters value={filter} onChange={setFilter} />
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Job</th><th>Customer</th><th>When</th><th>Price</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan="6"><Empty>No bookings in this view.</Empty></td></tr>}
          {list.map((b) => (
            <tr key={b._id}>
              <td><b>{b.serviceNameSnapshot}</b><div className="small muted">{b.ticketNumber}</div></td>
              <td>{b.user?.name || '—'}<div className="small muted">{b.user?.phone || ''}</div></td>
              <td>{formatDate(b.scheduledDate)}<div className="small muted">{formatTime(b.scheduledTime)} · {b.address}</div></td>
              <td>{money(b.priceSnapshot)}</td>
              <td><Badge status={b.status} /></td>
              <td><div className="actions">
                {b.status === 'pending' && <>
                  <button className="btn btn-sm btn-primary" onClick={() => onStatus(b._id, 'confirmed')}>Accept</button>
                  <button className="btn btn-sm btn-danger" onClick={() => onStatus(b._id, 'cancelled')}>Decline</button></>}
                {b.status === 'confirmed' && <>
                  <button className="btn btn-sm btn-primary" onClick={() => onStatus(b._id, 'done')}>Mark done</button>
                  <button className="btn btn-sm btn-danger" onClick={() => onStatus(b._id, 'cancelled')}>Cancel</button></>}
              </div></td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </section>
  );
}

/* ---------- Services ---------- */
function Services({ services, onChanged }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | service object

  const remove = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    try { await api.del(`/services/${id}`); toast('Service deleted'); onChanged(); }
    catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <section>
      <div className="row between mb">
        <h1 style={{ margin: 0 }}>My services</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>+ Add service</button>
      </div>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Service</th><th>Duration</th><th>Price</th><th></th></tr></thead>
        <tbody>
          {services.length === 0 && <tr><td colSpan="4"><Empty>No services yet. Add your first one!</Empty></td></tr>}
          {services.map((s) => (
            <tr key={s._id}>
              <td><b>{s.name}</b></td><td>{s.durationMinutes} min</td><td>{money(s.price)}</td>
              <td><div className="actions">
                <button className="btn btn-sm" onClick={() => setEditing(s)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => remove(s._id)}>Delete</button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table></div></div>

      {editing && (
        <ServiceModal service={editing === 'new' ? null : editing} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); onChanged(); }} />
      )}
    </section>
  );
}

function ServiceModal({ service, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(service?.name || '');
  const [price, setPrice] = useState(service ? String(service.price) : '');
  const [duration, setDuration] = useState(String(service?.durationMinutes || 60));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const dur = parseInt(duration, 10);
    if (!name.trim()) return setErr('Enter a service name.');
    if (price === '' || Number(price) < 0) return setErr('Enter a valid price.');
    if (!dur || dur < 10) return setErr('Duration must be at least 10 minutes.');
    const body = { name: name.trim(), price: Number(price), durationMinutes: dur };
    setBusy(true); setErr('');
    try {
      if (service) await api.put(`/services/${service._id}`, body);
      else await api.post('/services', body);
      toast('Service saved', 'ok');
      onSaved();
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <Modal title={service ? 'Edit service' : 'Add service'} onClose={onClose}>
      <div className="field"><label>Service name</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="grid g2">
        <div className="field"><label>Price (Rs)</label><input type="number" min="0" step="50" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
        <div className="field"><label>Duration (minutes)</label><input type="number" min="10" step="5" value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
      </div>
      <div className="err">{err}</div>
      <button className="btn btn-primary btn-block" onClick={save} disabled={busy}>Save service</button>
    </Modal>
  );
}

/* ---------- Profile ---------- */
function ProfileForm({ biz, categories, onSaved }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({
    name: biz.name, category: biz.category?._id || '', city: biz.city,
    description: biz.description || '', phone: user.phone || ''
  });
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  const save = async () => {
    if (!f.name.trim() || !f.city.trim()) return toast('Name and city are required', 'bad');
    try {
      await api.put('/businesses/me', { name: f.name.trim(), category: f.category, city: f.city.trim(), description: f.description.trim() });
      const r = await api.put('/users/me', { phone: f.phone.trim() });
      updateUser(r.user);
      await onSaved();
      toast('Profile saved', 'ok');
    } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <section>
      <h1>Business profile</h1>
      <div className="card card-pad" style={{ maxWidth: 560 }}>
        <div className="field"><label>Business name</label><input value={f.name} onChange={set('name')} /></div>
        <div className="grid g2">
          <div className="field"><label>Category</label>
            <select value={f.category} onChange={set('category')}>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select></div>
          <div className="field"><label>City</label><input value={f.city} onChange={set('city')} /></div>
        </div>
        <div className="field"><label>About your business</label>
          <textarea value={f.description} onChange={set('description')} placeholder="Tell customers what you do" /></div>
        <div className="field"><label>Your phone</label><input value={f.phone} onChange={set('phone')} /></div>
        <button className="btn btn-primary" onClick={save}>Save changes</button>
      </div>
    </section>
  );
}
