import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useConversations from '../hooks/useConversations.js';
import DashboardShell, { useView } from '../components/DashboardShell.jsx';
import ChatPanel from '../components/ChatPanel.jsx';
import Modal from '../components/Modal.jsx';
import { Badge, BookingFilters, Empty, RatingLine, Stars } from '../components/ui.jsx';
import { formatDate, formatTime, money, todayStr } from '../utils';

const NAV = [
  { key: 'browse', label: 'Find services', icon: '🔍' },
  { key: 'bookings', label: 'My bookings', icon: '📋' },
  { key: 'messages', label: 'Messages', icon: '💬' },
  { key: 'profile', label: 'Profile', icon: '👤' }
];

export default function UserDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [view, setView] = useView(NAV.map((n) => n.key));
  const chat = useConversations('user');

  const [categories, setCategories] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [openBizId, setOpenBizId] = useState(params.get('biz'));
  const [bookService, setBookService] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);

  const loadCatalog = useCallback(async () => {
    const [c, b, s] = await Promise.all([api.get('/categories'), api.get('/businesses'), api.get('/services')]);
    setCategories(c.categories); setBusinesses(b.businesses); setServices(s.services);
  }, []);
  const loadBookings = useCallback(async () => {
    setBookings((await api.get('/bookings/me')).bookings);
  }, []);

  useEffect(() => {
    Promise.all([loadCatalog(), loadBookings()]).catch((e) => toast(e.message, 'bad'));
  }, [loadCatalog, loadBookings, toast]);

  const openBiz = businesses.find((b) => b._id === openBizId);

  const startChat = async (businessId) => {
    try {
      await chat.start(businessId);
      setOpenBizId(null);
      setView('messages');
    } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <DashboardShell subtitle="Customer" items={NAV} view={view} onView={setView}>
      {view === 'browse' && (
        <Browse categories={categories} businesses={businesses} services={services}
          initialQ={params.get('q') || ''} initialCat={params.get('cat') || ''} onOpen={setOpenBizId} />
      )}
      {view === 'bookings' && (
        <MyBookings bookings={bookings} onChanged={loadBookings} onReview={setReviewBooking} onMessage={startChat} />
      )}
      {view === 'messages' && (
        <>
          <h1>Messages</h1>
          <ChatPanel role="user" chat={chat} placeholder="Type a message…"
            emptyList={<>No conversations yet.<br />Open a provider and tap “Message”.</>} />
        </>
      )}
      {view === 'profile' && <Profile />}

      {openBiz && (
        <BizModal biz={openBiz} services={services.filter((s) => s.business?._id === openBiz._id)}
          onClose={() => setOpenBizId(null)}
          onBook={(s) => { setOpenBizId(null); setBookService(s); }}
          onMessage={() => startChat(openBiz._id)} />
      )}
      {bookService && (
        <BookModal service={bookService} onClose={() => setBookService(null)}
          onBooked={async () => { setBookService(null); await loadBookings(); setView('bookings'); }} />
      )}
      {reviewBooking && (
        <ReviewModal booking={reviewBooking} onClose={() => setReviewBooking(null)}
          onSaved={async () => { setReviewBooking(null); await Promise.all([loadBookings(), loadCatalog()]); }} />
      )}
    </DashboardShell>
  );
}

/* ---------- Browse ---------- */
function Browse({ categories, businesses, services, initialQ, initialCat, onOpen }) {
  const [q, setQ] = useState(initialQ);
  const [cat, setCat] = useState(initialCat);
  const [sort, setSort] = useState('rating');

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return businesses
      .map((b) => {
        const svcs = services.filter((s) => s.business?._id === b._id);
        return { b, svcs, from: svcs.length ? Math.min(...svcs.map((s) => s.price)) : Infinity };
      })
      .filter(({ b, svcs }) => {
        if (cat && b.category?._id !== cat) return false;
        if (!term) return true;
        return b.name.toLowerCase().includes(term) || b.city.toLowerCase().includes(term) || svcs.some((s) => s.name.toLowerCase().includes(term));
      })
      .sort((x, y) => (sort === 'price' ? x.from - y.from : (y.b.rating || 0) - (x.b.rating || 0)));
  }, [businesses, services, q, cat, sort]);

  return (
    <section>
      <h1>Find a service</h1>
      <div className="card card-pad mb"><div className="grid g3">
        <div className="field" style={{ margin: 0 }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services or providers" /></div>
        <div className="field" style={{ margin: 0 }}>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
          </select></div>
        <div className="field" style={{ margin: 0 }}>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rating">Top rated</option><option value="price">Lowest price</option>
          </select></div>
      </div></div>

      <div className="grid g3">
        {list.length === 0 && <div className="card" style={{ gridColumn: '1/-1' }}><Empty>No providers match your search.</Empty></div>}
        {list.map(({ b, from }) => (
          <div key={b._id} className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span><span className="badge b-gray">{b.category ? `${b.category.icon} ${b.category.name}` : ''}</span></span>
            <h3 style={{ margin: '6px 0 0' }}>{b.name}</h3>
            <div className="small muted"><RatingLine biz={b} /></div>
            <p className="small muted" style={{ flex: 1 }}>{b.description || '\u00a0'}</p>
            <div className="row between">
              <b>{isFinite(from) ? 'From ' + money(from) : 'No services yet'}</b>
              <button className="btn btn-primary btn-sm" onClick={() => onOpen(b._id)}>View &amp; book</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function BizModal({ biz, services, onClose, onBook, onMessage }) {
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    api.get(`/reviews/business/${biz._id}`).then((r) => setReviews(r.reviews.slice(0, 3))).catch(() => {});
  }, [biz._id]);

  return (
    <Modal title={biz.name} onClose={onClose} maxWidth={560}>
      <p className="muted small"><RatingLine biz={biz} long /></p>
      <p>{biz.description}</p>
      <h4 className="mt">Services</h4>
      {services.length === 0 && <Empty>No services listed yet.</Empty>}
      {services.map((s) => (
        <div key={s._id} className="row between" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}>
          <div><b>{s.name}</b><div className="small muted">{s.durationMinutes} min</div></div>
          <div className="row"><b>{money(s.price)}</b><button className="btn btn-primary btn-sm" onClick={() => onBook(s)}>Book</button></div>
        </div>
      ))}
      {reviews.length > 0 && (
        <>
          <h4 className="mt">Recent reviews</h4>
          {reviews.map((r) => (
            <div key={r._id} className="small" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <Stars value={r.rating} /> <span className="muted">{formatDate(r.createdAt)}</span><br />
              {r.text || <span className="muted">No comment</span>}
            </div>
          ))}
        </>
      )}
      <button className="btn btn-block mt" onClick={onMessage}>💬 Message provider</button>
    </Modal>
  );
}

/* ---------- Booking ---------- */
function BookModal({ service, onClose, onBooked }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [address, setAddress] = useState(user.address || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const addr = address.trim();
    if (!date || date < todayStr()) return setErr('Choose a date from today onwards.');
    if (!time) return setErr('Choose a time.');
    if (addr.length < 5) return setErr('Enter your full address.');
    setBusy(true); setErr('');
    try {
      await api.post('/bookings', { serviceId: service._id, scheduledDate: date, scheduledTime: time, address: addr });
      if (addr !== user.address) { // remember the address for next time (best effort)
        api.put('/users/me', { address: addr }).then((r) => updateUser(r.user)).catch(() => {});
      }
      toast('Booking request sent!', 'ok');
      onBooked();
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return (
    <Modal title="Book service" onClose={onClose}>
      <p><b>{service.name}</b><br />
        <span className="muted small">{service.business?.name} · {money(service.price)} · {service.durationMinutes} min</span></p>
      <div className="grid g2">
        <div className="field"><label>Date</label><input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="field"><label>Time</label><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
      </div>
      <div className="field"><label>Address</label><textarea placeholder="House no, street, area" value={address} onChange={(e) => setAddress(e.target.value)} /></div>
      <div className="err">{err}</div>
      <button className="btn btn-primary btn-block" onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Send booking request'}</button>
    </Modal>
  );
}

/* ---------- Bookings ---------- */
function MyBookings({ bookings, onChanged, onReview, onMessage }) {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const list = bookings.filter((b) => filter === 'all' || b.status === filter);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await api.patch(`/bookings/${id}/status`, { status: 'cancelled' });
      toast('Booking cancelled');
      onChanged();
    } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <section>
      <h1>My bookings</h1>
      <BookingFilters value={filter} onChange={setFilter} />
      {list.length === 0 && <div className="card"><Empty>No bookings here yet. Find a service to get started.</Empty></div>}
      {list.map((b) => (
        <div key={b._id} className="card booking">
          <div>
            <div className="row wrap"><b>{b.serviceNameSnapshot}</b><Badge status={b.status} /></div>
            <div className="small muted">{b.business?.name} · {formatDate(b.scheduledDate)} at {formatTime(b.scheduledTime)}</div>
            <div className="small muted">{b.address} · {b.ticketNumber}</div>
          </div>
          <div className="row wrap"><b>{money(b.priceSnapshot)}</b>
            <div className="actions">
              {(b.status === 'pending' || b.status === 'confirmed') && <button className="btn btn-sm btn-danger" onClick={() => cancel(b._id)}>Cancel</button>}
              {b.status === 'done' && !b.reviewed && <button className="btn btn-sm btn-primary" onClick={() => onReview(b)}>Review</button>}
              <button className="btn btn-sm" onClick={() => onMessage(b.business?._id)}>Message</button>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

function ReviewModal({ booking, onClose, onSaved }) {
  const toast = useToast();
  const [rating, setRating] = useState('5');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post('/reviews', { bookingId: booking._id, rating: Number(rating), text: text.trim() });
      toast('Thanks for your review!', 'ok');
      onSaved();
    } catch (e) { toast(e.message, 'bad'); setBusy(false); }
  };

  return (
    <Modal title="Leave a review" onClose={onClose}>
      <div className="field"><label>Rating</label>
        <select value={rating} onChange={(e) => setRating(e.target.value)}>
          <option value="5">★★★★★ Excellent</option><option value="4">★★★★ Good</option><option value="3">★★★ Okay</option>
          <option value="2">★★ Poor</option><option value="1">★ Terrible</option>
        </select></div>
      <div className="field"><label>Comment (optional)</label><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} /></div>
      <button className="btn btn-primary btn-block" onClick={submit} disabled={busy}>Submit review</button>
    </Modal>
  );
}

/* ---------- Profile ---------- */
function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', address: user.address || '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    if (!form.name.trim()) return toast('Name is required', 'bad');
    try {
      const r = await api.put('/users/me', { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() });
      updateUser(r.user);
      toast('Profile saved', 'ok');
    } catch (e) { toast(e.message, 'bad'); }
  };

  return (
    <section>
      <h1>Profile</h1>
      <div className="card card-pad" style={{ maxWidth: 520 }}>
        <div className="field"><label>Name</label><input value={form.name} onChange={set('name')} /></div>
        <div className="field"><label>Email</label><input value={user.email} disabled /></div>
        <div className="field"><label>Phone</label><input value={form.phone} onChange={set('phone')} /></div>
        <div className="field"><label>Default address</label><textarea value={form.address} onChange={set('address')} placeholder="Used to pre-fill bookings" /></div>
        <button className="btn btn-primary" onClick={save}>Save changes</button>
      </div>
    </section>
  );
}
