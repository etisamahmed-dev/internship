import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath } from '../utils';

const DEMO = {
  customer: ['customer@demo.com', 'demo123'],
  provider: ['provider@demo.com', 'demo123'],
  admin: ['admin@dispatch.io', 'admin123']
};

export default function Auth() {
  const { user, login, register } = useAuth();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') === 'signup' ? 'signup' : 'login');
  const [categories, setCategories] = useState([]);
  const [busy, setBusy] = useState(false);

  const [lEmail, setLEmail] = useState('');
  const [lPass, setLPass] = useState('');
  const [lErr, setLErr] = useState('');

  const [s, setS] = useState({ role: 'user', name: '', email: '', phone: '', password: '', businessName: '', category: '', city: '' });
  const [sErr, setSErr] = useState('');
  const setField = (k) => (e) => setS((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    api.get('/categories').then((r) => {
      setCategories(r.categories);
      setS((v) => (v.category ? v : { ...v, category: r.categories[0]?._id || '' }));
    }).catch(() => {});
  }, []);

  // Already logged in (or just logged in): go to the right dashboard, keeping ?cat=/q=/biz= for customers.
  if (user) {
    const pass = new URLSearchParams(params);
    pass.delete('tab');
    const extra = user.role === 'user' && [...pass.keys()].length ? '?' + pass.toString() : '';
    return <Navigate to={dashboardPath(user.role) + extra} replace />;
  }

  const onLogin = async (e) => {
    e.preventDefault();
    if (!lEmail.trim() || !lPass) return setLErr('Enter your email and password.');
    setBusy(true); setLErr('');
    try { await login(lEmail, lPass); }
    catch (err) { setLErr(err.message); }
    finally { setBusy(false); }
  };

  const onSignup = async (e) => {
    e.preventDefault();
    const v = (k) => s[k].trim();
    if (!v('name')) return setSErr('Please enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(v('email'))) return setSErr('Enter a valid email address.');
    if (s.password.length < 6) return setSErr('Password must be at least 6 characters.');
    if (s.role === 'business' && (!v('businessName') || !v('city'))) return setSErr('Enter your business name and city.');
    setBusy(true); setSErr('');
    try {
      await register({
        name: v('name'), email: v('email'), phone: v('phone'), password: s.password, role: s.role,
        ...(s.role === 'business' ? { businessName: v('businessName'), category: s.category, city: v('city') } : {})
      });
    } catch (err) { setSErr(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap"><div className="card auth-card">
      <Link to="/" className="brand"><span className="brand-mark">D</span>Dispatch</Link>
      <div className="tabs">
        <button type="button" className={tab === 'login' ? 'on' : ''} onClick={() => setTab('login')}>Log in</button>
        <button type="button" className={tab === 'signup' ? 'on' : ''} onClick={() => setTab('signup')}>Sign up</button>
      </div>

      {tab === 'login' ? (
        <form onSubmit={onLogin} noValidate>
          <div className="field"><label htmlFor="l-email">Email</label>
            <input id="l-email" type="email" autoComplete="username" placeholder="you@example.com" value={lEmail} onChange={(e) => setLEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="l-pass">Password</label>
            <input id="l-pass" type="password" autoComplete="current-password" value={lPass} onChange={(e) => setLPass(e.target.value)} /></div>
          <div className="err">{lErr}</div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
          <div className="hint"><b>Demo accounts</b> (run <code>npm run seed</code> on the server, click to fill)<br />
            {Object.entries(DEMO).map(([label, [email, pass]]) => (
              <a key={label} href="#" onClick={(e) => { e.preventDefault(); setLEmail(email); setLPass(pass); }}>
                <code style={{ textTransform: 'capitalize' }}>{label}</code>{' '}
              </a>
            ))}
          </div>
        </form>
      ) : (
        <form onSubmit={onSignup} noValidate>
          <div className="field"><label>I want to</label>
            <select value={s.role} onChange={setField('role')}>
              <option value="user">Book services (customer)</option>
              <option value="business">Offer services (provider)</option>
            </select></div>
          <div className="field"><label htmlFor="s-name">Full name</label><input id="s-name" autoComplete="name" value={s.name} onChange={setField('name')} /></div>
          <div className="field"><label htmlFor="s-email">Email</label><input id="s-email" type="email" autoComplete="email" value={s.email} onChange={setField('email')} /></div>
          <div className="field"><label htmlFor="s-phone">Phone</label><input id="s-phone" type="tel" placeholder="03XX-XXXXXXX" value={s.phone} onChange={setField('phone')} /></div>
          {s.role === 'business' && (
            <div>
              <div className="field"><label htmlFor="s-biz">Business name</label><input id="s-biz" value={s.businessName} onChange={setField('businessName')} /></div>
              <div className="grid g2">
                <div className="field"><label htmlFor="s-cat">Category</label>
                  <select id="s-cat" value={s.category} onChange={setField('category')}>
                    {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select></div>
                <div className="field"><label htmlFor="s-city">City</label><input id="s-city" value={s.city} onChange={setField('city')} /></div>
              </div>
            </div>
          )}
          <div className="field"><label htmlFor="s-pass">Password</label>
            <input id="s-pass" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={s.password} onChange={setField('password')} /></div>
          <div className="err">{sErr}</div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
      )}
    </div></div>
  );
}
