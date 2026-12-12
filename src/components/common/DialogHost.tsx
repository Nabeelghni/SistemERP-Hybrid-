import React, { useEffect, useRef, useState } from 'react';

// In-app replacement for window.confirm/prompt: browsers inside sandboxed frames
// (artifact preview, embedded portals) refuse those, which made the buttons look dead.

type Request = {
  message: string;
  confirmLabel: string;
  danger: boolean;
  input?: string;
  resolve: (value: string | null) => void;
};

let push: ((req: Request) => void) | null = null;

const open = (req: Omit<Request, 'resolve'>) =>
  new Promise<string | null>((resolve) => {
    if (!push) return resolve(null);
    push({ ...req, resolve });
  });

export const askConfirm = async (message: string, opts: { confirmLabel?: string; danger?: boolean } = {}) =>
  (await open({ message, confirmLabel: opts.confirmLabel ?? 'Ya, lanjutkan', danger: opts.danger ?? true })) !== null;

export const askText = (message: string, initial = '') =>
  open({ message, confirmLabel: 'Simpan', danger: false, input: initial });

export const DialogHost: React.FC = () => {
  const [req, setReq] = useState<Request | null>(null);
  const [text, setText] = useState('');
  const okRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    push = (next) => {
      setText(next.input ?? '');
      setReq(next);
    };
    return () => { push = null; };
  }, []);

  useEffect(() => {
    if (!req) return;
    (req.input !== undefined ? inputRef.current : okRef.current)?.focus();
  }, [req]);

  if (!req) return null;
  const close = (value: string | null) => {
    req.resolve(value);
    setReq(null);
  };
  const submit = () => {
    if (req.input !== undefined && !text.trim()) return;
    close(req.input !== undefined ? text.trim() : 'ok');
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="presentation">
      <button type="button" aria-label="Batal" className="absolute inset-0 bg-black/35 cursor-default" onClick={() => close(null)} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-msg"
        className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-zinc-200"
        onKeyDown={(e) => {
          if (e.key === 'Escape') close(null);
          if (e.key === 'Enter' && req.input !== undefined) submit();
        }}
      >
        <p id="dialog-msg" className="text-sm font-semibold text-zinc-900 leading-relaxed">{req.message}</p>
        {req.input !== undefined && (
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-3 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
          />
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => close(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer">
            Batal
          </button>
          <button
            ref={okRef}
            type="button"
            onClick={submit}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer ${req.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[var(--brand,#059669)] hover:opacity-90'}`}
          >
            {req.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
