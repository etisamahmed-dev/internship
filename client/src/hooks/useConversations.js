import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api, SOCKET_URL, tokens } from '../api';

// Loads a user's (or provider's) conversations and keeps them live via Socket.io.
// Messages are sent through REST; the server broadcasts them to the conversation
// room, and every connected participant reloads the list on 'chat:message'.
export default function useConversations(role) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);
  const listPath = role === 'business' ? '/chat/business-me' : '/chat/me';

  const reload = useCallback(async () => {
    const r = await api.get(listPath);
    setConversations(r.conversations);
    setActiveId((cur) => (cur && r.conversations.some((c) => c._id === cur) ? cur : r.conversations[0]?._id ?? null));
    return r.conversations;
  }, [listPath]);

  useEffect(() => {
    let alive = true;
    reload().catch(() => {}).finally(() => alive && setLoading(false));

    const socket = io(SOCKET_URL, { auth: { token: tokens.access } });
    socketRef.current = socket;
    socket.on('chat:message', () => { reload().catch(() => {}); });
    return () => { alive = false; socket.disconnect(); };
  }, [reload]);

  // Join the socket room of every conversation (and re-join after reconnects).
  const ids = conversations.map((c) => c._id).join(',');
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !ids) return;
    const join = () => ids.split(',').forEach((id) => socket.emit('conversation:join', id));
    join();
    socket.on('connect', join);
    return () => socket.off('connect', join);
  }, [ids]);

  const send = useCallback(async (text) => {
    if (!activeId) return;
    await api.post(`/chat/${activeId}/messages`, { text });
    await reload();
  }, [activeId, reload]);

  // Customers: open (or create) a conversation with a provider and select it.
  const start = useCallback(async (businessId) => {
    const r = await api.post('/chat/start', { businessId });
    await reload();
    setActiveId(r.conversation._id);
  }, [reload]);

  return { conversations, activeId, setActiveId, loading, send, start, reload };
}
