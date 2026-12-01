'use client';

/**
 * React hooks for data fetching from the Frag Naija API.
 * All hooks return { data, loading, error } and re-fetch when filters change.
 */

import { useState, useEffect, useCallback } from 'react';
import { WALLET_UPDATED_EVENT } from '@/lib/wallet-events';
import { useAuth } from '@/context/AuthContext';

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

function useFetch(url, deps = [], options = {}) {
  const {
    retries = 0,
    onRetryError,
    cache = 'default',
  } = options;
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const refetch = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    
    let lastError = null;
    for (let attempt = 0; attempt <= Math.min(retries, MAX_RETRIES); attempt++) {
      try {
        const res = await fetch(url, {
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          cache,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        const json = await res.json();
        setData(json);
        lastError = null;
        break;
      } catch (e) {
        lastError = e.message;
        if (attempt < Math.min(retries, MAX_RETRIES)) {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * (attempt + 1)));
        }
      }
    }
    
    if (lastError) {
      setError(lastError);
      if (onRetryError) {
        onRetryError(lastError);
      }
    }
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps, retries, onRetryError, cache]);

  useEffect(() => { refetch(); }, [refetch]);

  return { data, loading, error, refetch };
}

// ─── Athletes ───────────────────────────────────────────────────────────────────────

export function useAthletes(filters = {}) {
  const params = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  ).toString();
  return useFetch(`/api/athletes${params ? `?${params}` : ''}`);
}

export function useAthlete(id) {
  return useFetch(id ? `/api/athletes/${id}` : null);
}

// ─── Teams ──────────────────────────────────────────────────────────────────────────

export function useTeams() {
  return useFetch('/api/teams');
}

export function useTeam(id) {
  return useFetch(id ? `/api/teams/${id}` : null);
}

// ─── Transfers ────────────────────────────────────────────────────────────────────

export function useTransfers(filters = {}) {
  const params = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  ).toString();
  return useFetch(`/api/transfers${params ? `?${params}` : ''}`);
}

// ─── Tournaments ─────────────────────────────────────────────────────────────────

export function useTournaments(filters = {}) {
  const params = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  ).toString();
  return useFetch(`/api/tournaments${params ? `?${params}` : ''}`);
}

// ─── Wagers ────────────────────────────────────────────────────────────────────────

export function useActiveWagers() {
  return useFetch('/api/wagers/active', [], { cache: 'no-store' });
}

export function useWager(id) {
  return useFetch(id ? `/api/wagers/${id}` : null, [], { cache: 'no-store' });
}

export function useMyWagers() {
  return useFetch('/api/wagers/me', [], { cache: 'no-store' });
}

export function useWalletTransactions(limit = 10) {
  return useFetch(`/api/wallet/transactions?limit=${limit}`, [limit], { cache: 'no-store' });
}


export function useHighlights(filters = {}) {
  const params = new URLSearchParams(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
  ).toString();
  return useFetch(`/api/highlights${params ? `?${params}` : ''}`);
}

// ─── Auth ──────────────────────────────────────────────────────────────────────────

export function useMe() {
  const { user, loading, refresh } = useAuth();

  useEffect(() => {
    const handleWalletUpdate = () => { void refresh(); };
    window.addEventListener(WALLET_UPDATED_EVENT, handleWalletUpdate);
    return () => window.removeEventListener(WALLET_UPDATED_EVENT, handleWalletUpdate);
  }, [refresh]);

  return { data: user ?? null, loading, error: null, refetch: refresh };
}

export function useBanks() {
  return useFetch('/api/wallet/banks');
}

export function useWithdraw() {
  const [loading, setLoading] = useState(false);
  const [error,   setError  ] = useState(null);

  async function withdraw(body) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Withdrawal failed');
      return data;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }

  return { withdraw, loading, error };
}

// ─── Wager actions ───────────────────────────────────────────────────────────

/**
 * Returns a function to call the Paystack payment initializer.
 * Usage:
 *   const { placeWager, loading, error } = usePlaceWager();
 *   const { authorization_url } = await placeWager({ wager_id, selection, amount, email });
 */
export function usePlaceWager() {
  const [loading, setLoading] = useState(false);
  const [error,   setError  ] = useState(null);

  async function placeWager(body) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/wager/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment failed');
      return data;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }

  return { placeWager, loading, error };
}

// ─── News / Predictors / Featured ────────────────────────────────────────────

export function useNews() {
  return useFetch('/api/news');
}

export function usePredictors() {
  return useFetch('/api/predictors', [], { cache: 'no-store' });
}

export function useFeatured() {
  return useFetch('/api/featured', [], { cache: 'no-store' });
}
