import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';

interface AutoSaveToastProps {
  status: 'idle' | 'saving' | 'saved' | 'error';
  lastSavedAt: string | null;
}

export const AutoSaveToast: React.FC<AutoSaveToastProps> = ({ status, lastSavedAt }) => {
  const [visible, setVisible] = useState(false);
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    if (status === 'saving') {
      setDisplayText('Menyimpan perubahan...');
      setVisible(true);
    } else if (status === 'saved') {
      setDisplayText('Tersimpan Otomatis');
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
      }, 2800);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [status, lastSavedAt]);

  if (!visible) return null;

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 animate-in fade-in slide-in-from-top-3">
      <div className="glass-pill px-4 py-2 rounded-full border border-white/90 text-xs font-semibold text-slate-800 shadow-xl flex items-center gap-2 backdrop-blur-xl">
        {status === 'saving' ? (
          <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
        ) : (
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        )}
        <span>{displayText}</span>
      </div>
    </div>
  );
};
