import { useEffect, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import { Empty } from './ui.jsx';

export default function ChatPanel({ role, chat, placeholder, emptyList }) {
  const { conversations, activeId, setActiveId, send } = chat;
  const toast = useToast();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const msgsRef = useRef(null);

  const nameOf = (c) => (role === 'user' ? c.business?.name || 'Provider' : c.user?.name || 'Customer');
  const active = conversations.find((c) => c._id === activeId);

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight;
  }, [active?.messages?.length, activeId]);

  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || !active) return;
    setSending(true);
    try { await send(t); setText(''); }
    catch (err) { toast(err.message, 'bad'); }
    finally { setSending(false); }
  };

  return (
    <div className="card chat">
      <div className="chat-list">
        {conversations.length === 0 ? <Empty>{emptyList}</Empty> : conversations.map((c) => {
          const last = c.messages[c.messages.length - 1];
          return (
            <div key={c._id} className={'chat-item ' + (c._id === activeId ? 'on' : '')} onClick={() => setActiveId(c._id)}>
              <b>{nameOf(c)}</b>
              <div className="small muted">{last ? last.text.slice(0, 40) : 'No messages yet'}</div>
            </div>
          );
        })}
      </div>
      <div className="chat-pane">
        <div className="chat-msgs" ref={msgsRef}>
          {active && (active.messages.length === 0
            ? <div className="muted small">Say hello 👋</div>
            : active.messages.map((m, i) => (
                <div key={m._id || i} className={'msg ' + (m.senderRole === role ? 'me' : '')}>{m.text}</div>
              )))}
        </div>
        <form className="chat-form" onSubmit={submit}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} autoComplete="off" disabled={!active} maxLength={2000} />
          <button className="btn btn-primary" disabled={!active || sending}>Send</button>
        </form>
      </div>
    </div>
  );
}
