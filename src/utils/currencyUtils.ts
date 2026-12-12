// Real-time currency exchange rates with live API synchronization support
import { useState, useEffect } from 'react';

export interface CurrencyConfig {
  rateFromIdr: number;
  symbol: string;
  name: string;
  decimals: number;
  code: string;
}

// Default base exchange rates (USD updated to ~18,000 IDR as specified in PRD)
export const DEFAULT_EXCHANGE_RATES: Record<string, CurrencyConfig> = {
  Rp: { rateFromIdr: 1, symbol: 'Rp', name: 'Indonesian Rupiah (IDR)', decimals: 0, code: 'IDR' },
  $: { rateFromIdr: 1 / 18000, symbol: '$', name: 'US Dollar (USD)', decimals: 2, code: 'USD' },
  '€': { rateFromIdr: 1 / 19200, symbol: '€', name: 'Euro (EUR)', decimals: 2, code: 'EUR' },
  '₴': { rateFromIdr: 1 / 435, symbol: '₴', name: 'Ukrainian Hryvnia (UAH)', decimals: 2, code: 'UAH' },
};

// Mutable live rates cache
let marketRates: Record<string, CurrencyConfig> = { ...DEFAULT_EXCHANGE_RATES };
let activeRates: Record<string, CurrencyConfig> = { ...DEFAULT_EXCHANGE_RATES };
let lastSyncTimestamp: Date = new Date();
let isLiveApiSynced = false;
let reportingOverride: { symbol: string; idrPerUnit: number } | null = null;

export function displaySymbol(code: string): string {
  const key = code.trim().toUpperCase();
  if (key === '$' || key === 'USD') return '$';
  if (key === '€' || key === 'EUR') return '€';
  if (key === '₴' || key === 'UAH') return '₴';
  return 'Rp';
}

function applyReportingOverride() {
  activeRates = { ...marketRates };
  if (!reportingOverride) return;
  const current = activeRates[reportingOverride.symbol];
  if (!current) return;
  activeRates = {
    ...activeRates,
    [reportingOverride.symbol]: {
      ...current,
      rateFromIdr: 1 / Math.max(1, reportingOverride.idrPerUnit),
    },
  };
}

/** Buku tetap IDR. Kurs ini hanya mengubah angka yang tampil. */
export function setDisplayRate(code: string, idrPerUnit: number) {
  const symbol = displaySymbol(code);
  if (symbol === 'Rp') {
    reportingOverride = null;
  } else {
    reportingOverride = { symbol, idrPerUnit: Math.max(1, idrPerUnit) };
  }
  applyReportingOverride();
  notifyListeners();
}

type RateChangeListener = (rates: Record<string, CurrencyConfig>) => void;
const listeners: Set<RateChangeListener> = new Set();

export function subscribeToRates(listener: RateChangeListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyListeners() {
  listeners.forEach((l) => l({ ...activeRates }));
}

/**
 * Attempts to fetch live exchange rates from public financial API.
 * Uses primary open.er-api.com with fallback to exchangerate-api.
 */
export async function syncLiveExchangeRates(): Promise<boolean> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/IDR', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error('Primary API error');
    const data = await res.json();
    if (data && data.rates) {
      // Exchange rate from IDR to target currency:
      const usdRate = data.rates.USD || 1 / 18000;
      const eurRate = data.rates.EUR || 1 / 19200;
      const uahRate = data.rates.UAH || 1 / 435;

      marketRates = {
        Rp: { rateFromIdr: 1, symbol: 'Rp', name: 'Indonesian Rupiah (IDR)', decimals: 0, code: 'IDR' },
        $: { rateFromIdr: usdRate, symbol: '$', name: 'US Dollar (USD)', decimals: 2, code: 'USD' },
        '€': { rateFromIdr: eurRate, symbol: '€', name: 'Euro (EUR)', decimals: 2, code: 'EUR' },
        '₴': { rateFromIdr: uahRate, symbol: '₴', name: 'Ukrainian Hryvnia (UAH)', decimals: 2, code: 'UAH' },
      };
      lastSyncTimestamp = new Date();
      isLiveApiSynced = true;
      applyReportingOverride();
      notifyListeners();
      return true;
    }
  } catch (_e) {
    // Secondary fallback attempt
    try {
      const resFallback = await fetch('https://api.exchangerate-api.com/v4/latest/IDR');
      if (resFallback.ok) {
        const data = await resFallback.json();
        if (data && data.rates) {
          marketRates = {
            Rp: { rateFromIdr: 1, symbol: 'Rp', name: 'Indonesian Rupiah (IDR)', decimals: 0, code: 'IDR' },
            $: { rateFromIdr: data.rates.USD || 1 / 18000, symbol: '$', name: 'US Dollar (USD)', decimals: 2, code: 'USD' },
            '€': { rateFromIdr: data.rates.EUR || 1 / 19200, symbol: '€', name: 'Euro (EUR)', decimals: 2, code: 'EUR' },
            '₴': { rateFromIdr: data.rates.UAH || 1 / 435, symbol: '₴', name: 'Ukrainian Hryvnia (UAH)', decimals: 2, code: 'UAH' },
          };
          lastSyncTimestamp = new Date();
          isLiveApiSynced = true;
          applyReportingOverride();
          notifyListeners();
          return true;
        }
      }
    } catch {
      // Offline fallback: keep reliable calibrated 18,000 IDR rate
    }
  }
  return false;
}

// Initial auto-sync in browser
if (typeof window !== 'undefined') {
  syncLiveExchangeRates();
}

export function getActiveExchangeRates(): Record<string, CurrencyConfig> {
  return activeRates;
}

export function getLastSyncTime(): { time: Date; isLive: boolean } {
  return { time: lastSyncTimestamp, isLive: isLiveApiSynced };
}

/**
 * Converts a base IDR amount to target currency.
 */
export function convertFromIdr(amountInIdr: number, targetCurrency: string = 'Rp'): number {
  const symbol = displaySymbol(targetCurrency);
  const config = activeRates[symbol] || activeRates['Rp'] || DEFAULT_EXCHANGE_RATES['Rp'];
  return amountInIdr * config.rateFromIdr;
}

/**
 * Formats a base IDR amount into localized target currency string.
 */
export function formatMoneyRealtime(amountInIdr: number, targetCurrency: string = 'Rp'): string {
  const symbol = displaySymbol(targetCurrency);
  const config = activeRates[symbol] || activeRates['Rp'] || DEFAULT_EXCHANGE_RATES['Rp'];
  const converted = convertFromIdr(amountInIdr, symbol);

  const formattedNumber = converted.toLocaleString(targetCurrency === 'Rp' ? 'id-ID' : 'en-US', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });

  return `${config.symbol} ${formattedNumber}`;
}

/**
 * React Hook that subscribes to realtime forex rates and schedules an hourly refresh.
 */
export function useForexExchangeRates() {
  const [rates, setRates] = useState(activeRates);
  const [lastSync, setLastSync] = useState(lastSyncTimestamp);
  const [isLive, setIsLive] = useState(isLiveApiSynced);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // Initial fetch on mount
    syncLiveExchangeRates();

    const unsub = subscribeToRates((newRates) => {
      setRates(newRates);
      setLastSync(lastSyncTimestamp);
      setIsLive(isLiveApiSynced);
    });

    // 1-Hour recurring interval hook as requested
    const oneHourMs = 60 * 60 * 1000;
    const timer = setInterval(() => {
      syncLiveExchangeRates();
    }, oneHourMs);

    return () => {
      unsub();
      clearInterval(timer);
    };
  }, []);

  const manualSync = async () => {
    setIsSyncing(true);
    const ok = await syncLiveExchangeRates();
    setIsSyncing(false);
    return ok;
  };

  return {
    rates,
    lastSync,
    isLive,
    isSyncing,
    manualSync,
  };
}
