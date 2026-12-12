import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { ChannelMessage, WaGroup } from '../../auth/access';

interface ChannelDockProps {
  showEmail: boolean;
  division: string;
  groups: WaGroup[];
  messages: ChannelMessage[];
  onRead: (id: string) => void;
  open: 'wa' | 'email' | null;
  onOpen: (next: 'wa' | 'email' | null) => void;
}

export const ChannelDock: React.FC<ChannelDockProps> = ({ showEmail, division, groups, messages, onRead, open, onOpen }) => {
  const waRef = useRef<HTMLButtonElement>(null);
  const mailRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 72, right: 16 });
  const waUnread = messages.filter((item) => item.channel === 'wa' && !item.read && item.toDivision === division).length;
  const mailUnread = messages.filter((item) => item.channel === 'email' && !item.read && item.toDivision === division).length;

  const place = (target: HTMLButtonElement | null) => {
    const rect = target?.getBoundingClientRect();
    if (!rect) return;
    const panelWidth = Math.min(340, window.innerWidth - 24);
    const rawRight = Math.max(12, window.innerWidth - rect.right);
    const maxRight = Math.max(12, window.innerWidth - panelWidth - 12);
    setPos({ top: rect.bottom + 8, right: Math.min(rawRight, maxRight) });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpen(null);
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || waRef.current?.contains(target) || mailRef.current?.contains(target)) return;
      onOpen(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointer);
    };
  }, [open, onOpen]);

  const panel = open && createPortal(
    <div
      ref={panelRef}
      style={{ position: 'fixed', top: pos.top, right: pos.right, zIndex: 85 }}
      className="fixed z-[85] w-[min(340px,calc(100vw-1.5rem))] rounded-3xl glass-apple-card shadow-2xl p-3 text-xs text-slate-800 space-y-2"
    >
      <p className="font-black text-slate-900">{open === 'wa' ? 'WhatsApp divisi' : 'Email'}</p>
      {open === 'wa' && groups.map((group) => (
        <a
          key={group.id}
          href={`https://wa.me/${group.phone}?text=${encodeURIComponent(`Halo ${group.name}, saya dari divisi ${division}.`)}`}
          target="_blank"
          rel="noreferrer"
          className="block rounded-xl bg-white/70 px-3 py-2 hover:bg-emerald-50"
        >
          <span className="font-bold block">{group.name}</span>
          <span className="text-[11px] text-slate-500">Buka percakapan WhatsApp</span>
        </a>
      ))}
      {messages.filter((item) => item.channel === open && item.toDivision === division).map((item) => (
        <button key={item.id} type="button" onClick={() => onRead(item.id)} className="w-full text-left rounded-xl bg-white/70 px-3 py-2 cursor-pointer">
          <span className="font-bold block">{item.subject}</span>
          <span className="text-[11px] text-slate-600 block">{item.fromDivision}: {item.body}</span>
          {!item.read && <span className="text-[10px] font-bold text-emerald-700">Belum dibaca</span>}
        </button>
      ))}
      {open === 'email' && (
        <a className="inline-block font-bold text-emerald-800" href={`mailto:?subject=${encodeURIComponent('Korespondensi finance')}`}>Tulis email</a>
      )}
    </div>,
    document.body,
  );

  return (
    <>
      <button ref={waRef} type="button" aria-label="WhatsApp divisi" onClick={() => { place(waRef.current); onOpen(open === 'wa' ? null : 'wa'); }} className="relative p-2.5 rounded-2xl glass-pill text-slate-700 cursor-pointer" title="WhatsApp divisi">
        <MessageCircle className="w-4 h-4" />
        {waUnread > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">{waUnread}</span>}
      </button>
      {showEmail && (
        <button ref={mailRef} type="button" aria-label="Email" onClick={() => { place(mailRef.current); onOpen(open === 'email' ? null : 'email'); }} className="relative p-2.5 rounded-2xl glass-pill text-slate-700 cursor-pointer" title="Email">
          <Mail className="w-4 h-4" />
          {mailUnread > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-sky-600 text-white text-[9px] font-bold flex items-center justify-center">{mailUnread}</span>}
        </button>
      )}
      {panel}
    </>
  );
};
