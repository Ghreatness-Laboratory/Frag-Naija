'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, User, UserPlus, Gamepad2, CalendarDays, Gift } from 'lucide-react';
import { GAMES, type Game } from '@/lib/games';
import OptimizedImage from '@/components/common/OptimizedImage';
import SocialAuthButtons from '@/components/auth/SocialAuthButtons';

function GamePickCard({ game, selected, onSelect }: { game: Game; selected: boolean; onSelect: () => void }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <button
      type="button"
      onClick={() => game.available && onSelect()}
      disabled={!game.available}
      aria-label={game.name}
      className={`relative flex flex-col items-center gap-1.5 rounded-sm border p-2.5 transition-all duration-200 ${
        game.available ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'
      }`}
      style={selected
        ? { borderColor: game.colors.border, background: game.colors.cardBg, boxShadow: `0 0 12px ${game.colors.glow}` }
        : { borderColor: 'rgb(var(--fn-gborder))', background: 'rgb(var(--fn-card))' }}
    >
      {/* Coming Soon badge for gated games */}
      {!game.available && (
        <span className="absolute -top-px left-1.5 px-1.5 py-0.5 text-[6px] font-black uppercase tracking-widest bg-[#3d5c3d] text-[#040904]">
          Coming Soon
        </span>
      )}
      {/* Logo */}
      {imgErr ? (
        <div
          className="h-8 w-8 flex items-center justify-center rounded-sm text-[9px] font-black"
          style={{ background: game.colors.cardBg, color: game.colors.primary }}
        >
          {game.shortName.slice(0, 3)}
        </div>
      ) : (
        <OptimizedImage
          src={game.logo}
          alt={game.name}
          width={32} height={32}
          className="h-8 w-8 object-contain"
          style={selected ? { filter: `drop-shadow(0 0 6px ${game.colors.primary})` } : {}}
          onError={() => setImgErr(true)}
        />
      )}
      <span
        className="text-[8px] font-bold uppercase tracking-wider leading-tight text-center"
        style={{ color: selected ? game.colors.primary : '#4a5a4a' }}
      >
        {game.shortName}
      </span>
      {selected && (
        <span
          className="absolute -top-px -right-px flex h-3.5 w-3.5 items-center justify-center rounded-bl-sm text-[7px] font-black"
          style={{ background: game.colors.primary, color: 'rgb(var(--fn-black))' }}
        >
          ✓
        </span>
      )}
    </button>
  );
}

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  return value;
}

export default function RegisterPage() {
  const router = useRouter();
  const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const nextPath = safeNextPath(params?.get('next') || null);
  const [form, setForm]       = useState({ email: '', username: '', first_name: '', middle_name: '', last_name: '', date_of_birth: '', referral_code: params?.get('ref') || '', password: '', confirm: '' });
  const [show, setShow]       = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pickedGame, setPickedGame] = useState<Game | null>(null);

  useEffect(() => {
    const rawError = new URLSearchParams(window.location.search).get('error');
    if (!rawError) return;
    setError(/supabase/i.test(rawError) ? 'Google sign-up failed. Please try again.' : 'Google sign-up could not be completed. Please try again.');
  }, []);

  function set(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (!form.date_of_birth) { setError('Date of birth is required'); return; }
    const dob = new Date(`${form.date_of_birth}T00:00:00Z`);
    const today = new Date();
    let age = today.getUTCFullYear() - dob.getUTCFullYear();
    if (today.getUTCMonth() < dob.getUTCMonth() || (today.getUTCMonth() === dob.getUTCMonth() && today.getUTCDate() < dob.getUTCDate())) age -= 1;
    if (!Number.isFinite(age) || age < 16) { setError('You must be at least 16 years old to create a FragNaija account.'); return; }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email:    form.email,
          password: form.password,
          username: form.username || undefined,
          first_name: form.first_name || undefined,
          middle_name: form.middle_name || undefined,
          last_name: form.last_name || undefined,
          date_of_birth: form.date_of_birth,
          referral_code: form.referral_code || undefined,
          preferred_game_slug: pickedGame?.slug || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      // Persist game selection so it's ready on first load
      if (pickedGame) {
        localStorage.setItem('fn-selected-game', pickedGame.slug);
        document.cookie = `fn-game=${pickedGame.slug}; path=/; max-age=${60 * 60 * 24 * 365}`;
      }

      setSuccess(true);
      setTimeout(() => router.push(`/login?next=${encodeURIComponent(nextPath)}`), 2000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-fn-black flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-1.5 mb-6">
            <span className="font-display text-2xl font-black text-fn-green tracking-widest glow-text">FRAG</span>
            <span className="font-display text-2xl font-black text-fn-text tracking-widest">NAIJA</span>
          </Link>
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-fn-green/10 border border-fn-green/30 mb-4">
            <UserPlus className="w-7 h-7 text-fn-green" />
          </div>
          <h1 className="text-2xl font-bold text-fn-text font-display tracking-widest uppercase">Join Up</h1>
          <p className="text-fn-muted text-sm mt-1">Create your Frag Naija account</p>
        </div>

        {/* Success */}
        {success ? (
          <div className="bg-fn-card border border-fn-green/40 rounded-lg p-6 text-center space-y-3">
            <div className="text-fn-green text-2xl">✓</div>
            <p className="text-fn-green font-bold text-sm uppercase tracking-widest">Account created!</p>
            {pickedGame && (
              <p className="text-fn-muted text-xs">
                Game set to <span style={{ color: pickedGame.colors.primary }}>{pickedGame.name}</span>
              </p>
            )}
            <p className="text-fn-muted text-xs">Redirecting to login...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-fn-card border border-fn-gborder rounded-lg p-6 space-y-4">
            <SocialAuthButtons nextPath={nextPath} />

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-fn-gborder" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-fn-card text-fn-muted uppercase tracking-widest">or</span>
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input
                  type="email" value={form.email} onChange={set('email')}
                  className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-4 py-2.5 text-fn-text text-sm focus:outline-none focus:border-fn-green transition-colors"
                  placeholder="your@email.com" required autoComplete="email"
                />
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">
                Username <span className="text-fn-muted/50 normal-case tracking-normal">(optional)</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input
                  type="text" value={form.username} onChange={set('username')}
                  className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-4 py-2.5 text-fn-text text-sm focus:outline-none focus:border-fn-green transition-colors"
                  placeholder="FragKing99" autoComplete="username"
                />
              </div>
            </div>

            {/* Name fields */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="mb-2 block text-xs uppercase tracking-widest text-fn-muted">First Name</label><input type="text" value={form.first_name} onChange={set('first_name')} className="w-full rounded border border-fn-gborder bg-fn-dark px-3 py-2.5 text-sm text-fn-text outline-none focus:border-fn-green" placeholder="First" autoComplete="given-name" /></div>
              <div><label className="mb-2 block text-xs uppercase tracking-widest text-fn-muted">Middle Name <span className="text-fn-muted/50 normal-case tracking-normal">(optional)</span></label><input type="text" value={form.middle_name} onChange={set('middle_name')} className="w-full rounded border border-fn-gborder bg-fn-dark px-3 py-2.5 text-sm text-fn-text outline-none focus:border-fn-green" placeholder="Middle" autoComplete="additional-name" /></div>
              <div><label className="mb-2 block text-xs uppercase tracking-widest text-fn-muted">Last Name</label><input type="text" value={form.last_name} onChange={set('last_name')} className="w-full rounded border border-fn-gborder bg-fn-dark px-3 py-2.5 text-sm text-fn-text outline-none focus:border-fn-green" placeholder="Last" autoComplete="family-name" /></div>
            </div>

            {/* Date of Birth */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">Date of Birth</label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input type="date" value={form.date_of_birth} onChange={set('date_of_birth')} className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-4 py-2.5 text-fn-text text-sm focus:outline-none focus:border-fn-green transition-colors" required />
              </div>
              <p className="mt-1 text-[10px] text-fn-muted">You must be 16+ to create an account and 18+ for wagering.</p>
            </div>

            {/* Referral Code */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">Referral Code <span className="text-fn-muted/50 normal-case tracking-normal">(optional)</span></label>
              <div className="relative">
                <Gift className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input type="text" value={form.referral_code} onChange={set('referral_code')} className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-4 py-2.5 text-fn-text text-sm uppercase focus:outline-none focus:border-fn-green transition-colors" placeholder="FRAGCODE" />
              </div>
            </div>

            {/* Game selection */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Gamepad2 size={10} /> Your Game{' '}
                <span className="text-fn-muted/50 normal-case tracking-normal">(optional)</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {GAMES.map((game) => (
                  <GamePickCard
                    key={game.id}
                    game={game}
                    selected={pickedGame?.id === game.id}
                    onSelect={() => setPickedGame(pickedGame?.id === game.id ? null : game)}
                  />
                ))}
              </div>
              {pickedGame && (
                <p className="text-[9px] mt-1.5 tracking-wider" style={{ color: pickedGame.colors.primary }}>
                  ● {pickedGame.name} selected
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input
                  type={show ? 'text' : 'password'} value={form.password} onChange={set('password')}
                  className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-10 py-2.5 text-fn-text text-sm focus:outline-none focus:border-fn-green transition-colors"
                  placeholder="Min. 6 characters" required autoComplete="new-password"
                />
                <button type="button" onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-fn-muted hover:text-fn-text" tabIndex={-1}>
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-fn-muted text-xs uppercase tracking-widest mb-2">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fn-muted" />
                <input
                  type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')}
                  className="w-full bg-fn-dark border border-fn-gborder rounded pl-10 pr-4 py-2.5 text-fn-text text-sm focus:outline-none focus:border-fn-green transition-colors"
                  placeholder="Repeat password" required autoComplete="new-password"
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="text-fn-red text-xs bg-fn-red/10 border border-fn-red/20 rounded px-3 py-2">{error}</p>
            )}

            {/* Submit */}
            <button
              type="submit" disabled={loading}
              className="w-full bg-fn-green text-fn-black font-bold py-2.5 rounded text-sm uppercase tracking-widest hover:bg-fn-gdim transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-fn-gborder" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-fn-card text-fn-muted uppercase tracking-widest">or</span>
              </div>
            </div>

            <p className="text-center text-fn-muted text-xs">
              Already have an account?{' '}
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="text-fn-green hover:text-fn-gdim transition-colors font-bold uppercase tracking-wider">
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
