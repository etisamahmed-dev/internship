import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath, money } from '../utils';
import { Empty, RatingLine } from '../components/ui.jsx';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cats, setCats] = useState([]);
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  // Customers go straight to their dashboard; everyone else is sent to log in first.
  const target = (qs) => (user?.role === 'user' ? `/dashboard?${qs}` : `/auth?${qs}`);

  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/categories'), api.get('/businesses?sort=rating'), api.get('/services')])
      .then(([c, b, s]) => {
        if (!alive) return;
        setCats(c.categories);
        setProviders(b.businesses.slice(0, 3).map((biz) => {
          const prices = s.services.filter((x) => x.business?._id === biz._id).map((x) => x.price);
          return { ...biz, from: prices.length ? Math.min(...prices) : null };
        }));
      })
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    navigate(target('q=' + encodeURIComponent(q.trim())));
  };

  return (
    <>
      <header className="nav"><div className="container">
        <Link to="/" className="brand"><span className="brand-mark">D</span>Dispatch</Link>
        <div className="nav-links">
          {user
            ? <Link className="btn btn-primary" to={dashboardPath(user.role)}>My dashboard</Link>
            : <><Link className="btn" to="/auth">Log in</Link><Link className="btn btn-primary" to="/auth?tab=signup">Sign up</Link></>}
        </div>
      </div></header>

      <section className="hero"><div className="container">
        <h1>Book trusted local services in minutes</h1>
        <p>Plumbers, electricians, cleaners and more. Compare providers, book a time, and track your job.</p>
        <form className="search" onSubmit={onSearch}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need? e.g. leak repair" aria-label="Search services" />
          <button className="btn btn-primary">Search</button>
        </form>
      </div></section>

      {error && <section className="section"><div className="container"><div className="err">{error}</div></div></section>}

      <section className="section"><div className="container">
        <h2>Browse by category</h2>
        <div className="cat-grid mt">
          {cats.map((c) => (
            <Link key={c._id} className="card cat" to={target('cat=' + c._id)}>
              <span className="ico">{c.icon}</span><b>{c.name}</b>
            </Link>
          ))}
        </div>
      </div></section>

      <section className="section" style={{ paddingTop: 0 }}><div className="container">
        <h2>Top-rated providers</h2>
        <div className="grid g3 mt">
          {providers && providers.length === 0 && <Empty>No providers yet.</Empty>}
          {(providers || []).map((b) => (
            <Link key={b._id} className="card card-pad" to={target('biz=' + b._id)}>
              <span className="badge b-gray">{b.category ? `${b.category.icon} ${b.category.name}` : ''}</span>
              <h3 className="mt" style={{ marginBottom: 4 }}>{b.name}</h3>
              <div className="small muted"><RatingLine biz={b} /></div>
              <p className="small muted mt">{b.description}</p>
              {b.from != null && <b>From {money(b.from)}</b>}
            </Link>
          ))}
        </div>
      </div></section>

      <section className="section" style={{ background: '#fff', borderTop: '1px solid var(--line)' }}><div className="container">
        <h2>How it works</h2>
        <div className="grid g3 mt">
          <div><b>1. Find a service</b><p className="muted">Search or browse categories and compare providers by rating and price.</p></div>
          <div><b>2. Book a time</b><p className="muted">Pick a date, add your address and send the request.</p></div>
          <div><b>3. Get it done</b><p className="muted">Chat with the provider, track the status and leave a review.</p></div>
        </div>
      </div></section>

      <footer className="section muted small"><div className="container">© Dispatch — a demo service booking project.</div></footer>
    </>
  );
}
