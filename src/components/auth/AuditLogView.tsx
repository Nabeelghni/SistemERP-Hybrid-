import React from 'react';
import { AuditEvent } from '../../store/hybridErpStore';

const ACTION_LABEL: Record<AuditEvent['action'], string> = {
  CREATE: 'Buat',
  UPDATE: 'Ubah',
  DELETE: 'Hapus',
};

export const AuditLogView: React.FC<{ events: AuditEvent[] }> = ({ events }) => (
  <section className="rounded-3xl glass-apple-card p-5 space-y-4">
    <div>
      <h2 className="text-sm font-black text-slate-900">Log aktivitas</h2>
      <p className="text-xs text-slate-500 mt-1">
        Pencatatan buat, ubah, dan hapus oleh staf serta admin. Aktivitas Super Admin dan Developer tidak dicatat pada log ini.
      </p>
    </div>
    {events.length === 0 && <p className="text-xs text-slate-500">Belum ada aktivitas yang dicatat.</p>}
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs text-slate-800">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-slate-500">
            <th className="py-2 pr-3 font-bold">Waktu</th>
            <th className="py-2 pr-3 font-bold">Pengguna</th>
            <th className="py-2 pr-3 font-bold">Aksi</th>
            <th className="py-2 pr-3 font-bold">Objek</th>
            <th className="py-2 font-bold">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-t border-slate-200/70">
              <td className="py-2 pr-3 whitespace-nowrap">{new Date(event.at).toLocaleString('id-ID')}</td>
              <td className="py-2 pr-3">{event.name}<span className="block text-[10px] text-slate-500">{event.username}</span></td>
              <td className="py-2 pr-3 font-bold">{ACTION_LABEL[event.action]}</td>
              <td className="py-2 pr-3">{event.entity}</td>
              <td className="py-2">{event.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
