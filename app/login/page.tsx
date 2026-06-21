'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push('/');
      router.refresh();
    } else {
      setError('Wrong password. Try again.');
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 pitch-bg" style={{ background: '#0a1a0a' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">⚽</div>
          <h1 className="text-2xl font-bold text-white">Mundial 2026 Analyst</h1>
          <p className="text-green-500 text-sm mt-1">Private — invitation only</p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-2xl p-6 space-y-4 border border-green-900"
          style={{ background: '#0d2610' }}
        >
          <div>
            <label className="block text-green-400 text-xs font-medium mb-2 uppercase tracking-wider">
              Access Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoFocus
              className="w-full border border-green-900 focus:border-green-600 focus:outline-none rounded-xl px-4 py-3 text-sm text-white placeholder:text-green-900"
              style={{ background: '#0a1a0a' }}
            />
          </div>

          {error && <p className="text-red-400 text-xs">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="w-full font-semibold rounded-xl py-3 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: '#f59e0b', color: '#000' }}
          >
            {loading ? 'Checking…' : 'Enter'}
          </button>
        </form>

        <p className="text-center text-green-900 text-xs mt-4">
          Powered by gpt-5.4-mini · Live WC 2026 data
        </p>
      </div>
    </main>
  );
}
