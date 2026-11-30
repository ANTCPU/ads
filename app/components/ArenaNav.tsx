'use client';

// app/components/ArenaNav.tsx
// ─── Arena Navigation ─────────────────────────────────────────────────────────
// Self-hydrating — reads arena_user from localStorage when props not passed.
// Props are optional overrides — existing call sites work unchanged.
// New pages can drop <ArenaNav /> with zero props.
//
// v4 (Nov 2026):
//   — challenger session bridge — reads antcpu_session as fallback
//   — Office → menu item for challengers
//   — no arena_user writes — display only
//
// v3 (Sep 2026):
//   — LanguageSwitcher + ThemeSwitcher replaced by NavIsland
//   — NavIsland sits in nav bar right side — brightness + language unified
//
// v2 (Sep 2026):
//   — role made optional — defaults to localStorage then 'user'
//   — self-hydrates name, email, brand, role from arena_user in localStorage
//   — effectiveRole/Name/Email/Brand resolved values used throughout render
//   — all existing call sites unchanged — props still win over localStorage
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { useRouter }                         from 'next/navigation';
import { clearSessionCookie }                from '../lib/session';
import { createClient }                      from '@supabase/supabase-js';
import NavIsland                             from './NavIsland';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = 'super' | 'admin' | 'team' | 'user' | 'mod';

type Notification = {
  id: string; type: string; title: string;
  message: string; created_at: string;
};

type Brand = {
  slug:          string;
  label:         string;
  icon:          string;
  color:         string;
  dashboard_url: string | null;
  arena_url:     string | null;
};

type MenuItem = {
  label: string; icon: string; color?: string; action: () => void;
};

type ArenaNavProps = {
  role?:         Role;
  userName?:     string;
  userEmail?:    string;
  userBrand?:    string;
  trialStatus?:  'team' | 'trial' | 'pending';
  onLogout?:     () => void;
  onDrawerOpen?: () => void;
};

// ─── Membership tier display ──────────────────────────────────────────────────

const TIER_DISPLAY: Record<string, { label: string; color: string }> = {
  trial:      { label: '🌱 Trial',    color: '#555'    },
  member:     { label: '⚡ Member',   color: '#0070f3' },
  rising:     { label: '🚀 Rising',   color: '#7928ca' },
  veteran:    { label: '🏅 Veteran',  color: '#ff0080' },
  champion:   { label: '🏆 Champion', color: '#D4AF37' },
  subscriber: { label: '💎 Pro',      color: '#f0883e' },
  team:       { label: '🔵 Team',     color: '#7928ca' },
};

const NOTIF_COLOR: Record<string, string> = {
  aria:     '#f0883e',
  approved: '#22c55e',
  rejected: '#ef4444',
  points:   '#D4AF37',
  rank:     '#7928ca',
  nudge:    '#0070f3',
  info:     '#555',
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ArenaNav({
  role,
  userName     = '',
  userEmail    = '',
  userBrand    = '',
  trialStatus  = 'trial',
  onLogout,
  onDrawerOpen,
}: ArenaNavProps) {
  const router = useRouter();

  const [open,         setOpen]         = useState(false);
  const [brandsOpen,   setBrandsOpen]   = useState(false);
  const [notifOpen,    setNotifOpen]    = useState(false);
  const [brandSearch,  setBrandSearch]  = useState('');
  const [searchOpen,   setSearchOpen]   = useState(false);
  const [searchQ,      setSearchQ]      = useState('');
  const [searchRes,    setSearchRes]    = useState<any[]>([]);
  const [searching,    setSearching]    = useState(false);
  const [lastVisited,  setLastVisited]  = useState<string[]>([]);
  const [isPrevAdmin,  setIsPrevAdmin]  = useState(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread,        setUnread]        = useState(0);
  const [markingRead,   setMarkingRead]   = useState(false);

  const [membershipTier, setMembershipTier] = useState('trial');
  const [streakDays,     setStreakDays]     = useState(0);

  const [localRole,  setLocalRole]  = useState<Role>('user');
  const [localName,  setLocalName]  = useState('');
  const [localEmail, setLocalEmail] = useState('');
  const [localBrand, setLocalBrand] = useState('');

  const [brands,           setBrands]           = useState<Brand[]>([]);
  const [brandsLoaded,     setBrandsLoaded]     = useState(false);
  const [challengerHandle, setChallengerHandle] = useState('');

  // ── Load brands ───────────────────────────────────────────────────────────
  const loadBrands = useCallback(async () => {
    if (brandsLoaded) return;
    try {
      const res  = await fetch('/api/brands');
      const json = await res.json();
      if (json.brands) {
        setBrands(json.brands.map((b: any) => ({
          slug:          b.slug,
          label:         b.label || b.name,
          icon:          b.icon  || '🏷',
          color:         b.color || '#555',
          dashboard_url: b.dashboard_url || null,
          arena_url:     b.arena_url     || `/arena/${b.slug}`,
        })));
      }
    } catch {}
    setBrandsLoaded(true);
  }, [brandsLoaded]);

  // ── Global search ────────────────────────────────────────────────────────
  const runSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchRes([]); return; }
    setSearching(true);
    try {
      const res  = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=12`);
      const data = await res.json();
      setSearchRes(data.results || []);
    } catch {}
    setSearching(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(searchQ), 300);
    return () => clearTimeout(t);
  }, [searchQ, runSearch]);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    setIsPrevAdmin(localStorage.getItem('arena_prev_admin') === 'true');

    try {
      const lv = JSON.parse(localStorage.getItem('arena_last_visited') || '[]');
      setLastVisited(Array.isArray(lv) ? lv : []);
    } catch {}

    try {
      const stored = localStorage.getItem('arena_user');
      if (stored) {
        const u = JSON.parse(stored);
        if (u.membershipTier)         setMembershipTier(u.membershipTier);
        if (u.streakDays)             setStreakDays(u.streakDays);
        if (u.trialStatus === 'team') setMembershipTier('team');
        if (u.role)                   setLocalRole(u.role as Role);
        if (u.name)                   setLocalName(u.name);
        if (u.email)                  setLocalEmail(u.email);
        if (u.brand)                  setLocalBrand(u.brand);
      } else {
        // ── Challenger session bridge ──────────────────────────────────────
        // antcpu_session is written by the internship platform (antcpu.io).
        // If no arena_user exists, synthesize display-only identity from it.
        // No writes to arena_user — display only, no role escalation.
        try {
          const cs = JSON.parse(localStorage.getItem('antcpu_session') || '{}');
          const handle = cs?.handle || localStorage.getItem('intern_handle') || '';
          if (handle) {
            setChallengerHandle(handle);
            setLocalName(handle);
            setLocalBrand(handle);
            // challenger tier pill — show as internship member
            setMembershipTier('member');
          }
        } catch {}
      }
    } catch {}
  }, []);

  // ── Notifications ─────────────────────────────────────────────────────────
  useEffect(() => {
    const email = userEmail || localEmail;
    if (!email) return;
    supabase
      .from('notifications')
      .select('id, type, title, message, created_at')
      .eq('email', email.trim().toLowerCase())
      .eq('read', false)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setNotifications(data || []);
        setUnread((data || []).length);
      });
  }, [userEmail, localEmail]);

  // ── Load brands when panel opens ──────────────────────────────────────────
  useEffect(() => {
    if (brandsOpen) loadBrands();
  }, [brandsOpen, loadBrands]);

  // ── Resolved values ───────────────────────────────────────────────────────
  const effectiveRole  = role      || localRole;
  const effectiveName  = userName  || localName;
  const effectiveEmail = userEmail || localEmail;
  const effectiveBrand = userBrand || localBrand;

  function visitBrand(slug: string) {
    const updated = [slug, ...lastVisited.filter(s => s !== slug)].slice(0, 3);
    setLastVisited(updated);
    localStorage.setItem('arena_last_visited', JSON.stringify(updated));
    setBrandsOpen(false);
    setOpen(false);
    router.push(`/arena/${slug}`);
  }

  function handleLogout() {
    localStorage.removeItem('arena_user');
    clearSessionCookie();
    if (onLogout) onLogout();
    router.push('/');
  }

  async function markAllRead() {
    if (!effectiveEmail || markingRead || notifications.length === 0) return;
    setMarkingRead(true);
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('email', effectiveEmail.trim().toLowerCase())
      .eq('read', false);
    setNotifications([]);
    setUnread(0);
    setMarkingRead(false);
  }

  const filteredBrands = brands.filter(b =>
    b.label.toLowerCase().includes(brandSearch.toLowerCase()) ||
    b.slug.toLowerCase().includes(brandSearch.toLowerCase())
  );

  const recentBrands = lastVisited
    .map(s => brands.find(b => b.slug === s))
    .filter(Boolean) as Brand[];

  const effectiveTier = trialStatus === 'team' ? 'team' : membershipTier;
  const tierDef       = TIER_DISPLAY[effectiveTier] || TIER_DISPLAY.trial;

  // ── Menu items by role ────────────────────────────────────────────────────
  const menuItems: MenuItem[] = [];

  if (effectiveRole === 'super') {
    menuItems.push(
      { label: 'Dashboard',    icon: '⚡', action: () => router.push('/dashboard/antcpu') },
      { label: 'The Arena',    icon: '🏟', action: () => router.push('/arena') },
      { label: 'Brands',       icon: '🏷', action: () => { setBrandsOpen(true); setOpen(false); } },
      { label: 'Review Queue', icon: '🦋', action: () => router.push('/dashboard/antcpu') },
      { label: 'Users',        icon: '👥', action: () => router.push('/dashboard/users') },
      { label: 'Ad Builder',   icon: '📢', action: () => router.push('/create-ad') },
      { label: 'Profile',      icon: '👤', action: () => router.push(`/profile/${encodeURIComponent(effectiveEmail)}`) },
      { label: 'Agents',        icon: '🤖', action: () => router.push('/agents') },
    );
  }

  if (effectiveRole === 'admin') {
    menuItems.push(
      { label: 'Dashboard',    icon: '⚡', action: () => router.push('/dashboard/user') },
      { label: 'The Arena',    icon: '🏟', action: () => router.push('/arena') },
      { label: 'Brands',       icon: '🏷', action: () => { setBrandsOpen(true); setOpen(false); } },
      { label: 'Ad Builder',   icon: '📢', action: () => router.push('/create-ad') },
      { label: 'Users',        icon: '👥', action: () => router.push('/dashboard/users') },
      { label: 'Leaderboard',  icon: '🏆', action: () => router.push('/dashboard/leaderboard') },
      { label: 'Agents',       icon: '🤖', action: () => router.push('/agents') },
      { label: 'Profile',      icon: '👤', action: () => router.push('/profile') },
    );
  }

  if (effectiveRole === 'team') {
    menuItems.push(
      { label: 'Dashboard',   icon: '⚡', action: () => router.push('/dashboard/user') },
      { label: 'The Arena',   icon: '🏟', action: () => router.push('/arena') },
      { label: 'Ad Builder',  icon: '📢', action: () => router.push('/create-ad') },
      { label: 'Leaderboard', icon: '🏆', action: () => router.push('/dashboard/leaderboard') },
      { label: 'Profile',     icon: '👤', action: () => router.push(`/profile/${encodeURIComponent(effectiveEmail)}`) },
      { label: 'Agents',       icon: '🤖', action: () => router.push('/agents') },
    );
    const slug    = effectiveBrand?.toLowerCase().trim();
    const matched = brands.find(b => b.slug === slug || b.label.toLowerCase() === slug);
    if (matched?.dashboard_url) {
      menuItems.push({ label: matched.label, icon: matched.icon, action: () => router.push(matched.dashboard_url!) });
    }
  }

  if (effectiveRole === 'user' || effectiveRole === 'mod') {
    // Challenger office link — shown when internship session detected
    if (challengerHandle) {
      menuItems.push(
        { label: 'My Office',   icon: '🏢', color: '#00e5ff', action: () => router.push(`/office/${challengerHandle}`) },
        { label: 'The Arena',   icon: '🏟', action: () => router.push('/arena') },
        { label: 'Challenge',   icon: '⚡', action: () => window.open('https://antcpu.io/challenge/', '_blank') },
        { label: 'Ad Builder',  icon: '📢', action: () => router.push('/create-ad') },
        { label: 'Leaderboard', icon: '🏆', action: () => router.push('/dashboard/leaderboard') },
        { label: 'Agents',      icon: '🤖', action: () => router.push('/agents') },
      );
    } else {
      menuItems.push(
        { label: 'Dashboard',   icon: '⚡', action: () => router.push('/dashboard/user') },
        { label: 'The Arena',   icon: '🏟', action: () => router.push('/arena') },
        { label: 'Ad Builder',  icon: '📢', action: () => router.push('/create-ad') },
        { label: 'Leaderboard', icon: '🏆', action: () => router.push('/dashboard/leaderboard') },
        { label: 'Agents',      icon: '🤖', action: () => router.push('/agents') },
        { label: 'Profile',     icon: '👤', action: () => router.push(`/profile/${encodeURIComponent(effectiveEmail)}`) },
      );
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>

      {/* ── NOTIFICATION DRAWER ── */}
      {notifOpen && (
        <div
          onClick={() => setNotifOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
            zIndex: 1100, backdropFilter: 'blur(4px)' }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ position: 'fixed', top: 0, right: 0, width: '320px',
              height: '100vh', background: '#111', borderLeft: '1px solid #222',
              zIndex: 1101, overflowY: 'auto', padding: '1.5rem 1rem',
              display: 'flex', flexDirection: 'column', gap: '0' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff' }}>
                ✉️ Messages {unread > 0 && (
                  <span style={{ fontSize: '0.7rem', color: '#f0883e',
                    marginLeft: '0.4rem' }}>{unread} unread</span>
                )}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {unread > 0 && (
                  <button onClick={markAllRead} style={{ background: 'none',
                    border: '1px solid #333', color: '#555', cursor: 'pointer',
                    fontSize: '0.68rem', borderRadius: '6px', padding: '0.2rem 0.5rem' }}>
                    {markingRead ? '...' : 'Mark all read'}
                  </button>
                )}
                <button onClick={() => setNotifOpen(false)} style={{ background: 'none',
                  border: 'none', color: '#555', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <div style={{ color: '#444', fontSize: '0.82rem',
                textAlign: 'center', marginTop: '3rem', lineHeight: 1.6 }}>
                ✉️<br />No messages yet.<br />
                <span style={{ fontSize: '0.72rem', color: '#333' }}>
                  We'll notify you when your ad moves.
                </span>
              </div>
            ) : (
              notifications.map(n => (
                <div key={n.id} style={{ background: '#0a0a0a',
                  border: '1px solid #222',
                  borderLeft: `3px solid ${NOTIF_COLOR[n.type] || '#555'}`,
                  borderRadius: '10px', padding: '0.85rem',
                  marginBottom: '0.65rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem',
                    color: '#fff', marginBottom: '0.3rem' }}>{n.title}</div>
                  {n.message && (
                    <div style={{ fontSize: '0.75rem', color: '#888', lineHeight: 1.5 }}>
                      {n.message}
                    </div>
                  )}
                  <div style={{ fontSize: '0.65rem', color: '#333', marginTop: '0.5rem' }}>
                    {new Date(n.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── GLOBAL SEARCH OVERLAY ── */}
      {searchOpen && (
        <div
          onClick={() => { setSearchOpen(false); setSearchQ(''); setSearchRes([]); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
            zIndex: 1200, backdropFilter: 'blur(6px)' }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ position: 'fixed', top: '5vh', left: '50%', transform: 'translateX(-50%)',
              width: '560px', maxWidth: '95vw', background: '#111',
              border: '1px solid #222', borderRadius: '16px',
              padding: '1.25rem', zIndex: 1201,
              boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }}
          >
            {/* Search input */}
            <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <input
                autoFocus
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="Search ads, brands, challengers…"
                style={{ width: '100%', boxSizing: 'border-box',
                  background: '#0a0a0a', border: '1px solid #333',
                  borderRadius: '10px', padding: '0.75rem 2.5rem 0.75rem 1rem',
                  color: '#fff', fontSize: '0.95rem', outline: 'none',
                  fontFamily: 'system-ui, sans-serif' }}
              />
              {searchQ ? (
                <button onClick={() => { setSearchQ(''); setSearchRes([]); }}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%',
                    transform: 'translateY(-50%)', background: 'none', border: 'none',
                    color: '#555', cursor: 'pointer', fontSize: '1rem' }}>✕</button>
              ) : (
                <span style={{ position: 'absolute', right: '0.85rem', top: '50%',
                  transform: 'translateY(-50%)', color: '#444', fontSize: '0.9rem',
                  pointerEvents: 'none' }}>🔍</span>
              )}
            </div>

            {/* Results */}
            <div style={{ maxHeight: '55vh', overflowY: 'auto' }}>
              {searching && (
                <div style={{ color: '#444', fontSize: '0.82rem',
                  padding: '1rem', textAlign: 'center' }}>Searching…</div>
              )}
              {!searching && searchQ.length >= 2 && searchRes.length === 0 && (
                <div style={{ color: '#444', fontSize: '0.82rem',
                  padding: '1rem', textAlign: 'center' }}>
                  No results for "{searchQ}"
                  {(effectiveRole === 'super' || effectiveRole === 'admin') && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <button
                        onClick={async () => {
                          await fetch('/api/search/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-key': 'antcpu-agent-2026' },
                            body: JSON.stringify({ scope: 'all' }),
                          });
                          runSearch(searchQ);
                        }}
                        style={{ fontSize: '0.72rem', color: '#f0883e',
                          background: 'none', border: '1px solid #f0883e40',
                          borderRadius: '6px', padding: '0.3rem 0.75rem',
                          cursor: 'pointer', marginTop: '0.5rem' }}>
                        ↻ Resync search index
                      </button>
                    </div>
                  )}
                </div>
              )}
              {!searching && searchRes.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {searchRes.map((r: any) => (
                    <div key={r.id}
                      onClick={() => { router.push(r.url); setSearchOpen(false); setSearchQ(''); setSearchRes([]); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.75rem',
                        padding: '0.65rem 0.85rem', borderRadius: '10px',
                        background: '#0a0a0a', border: '1px solid #1a1a1a',
                        cursor: 'pointer', transition: 'border-color 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = '#f0883e40')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = '#1a1a1a')}
                    >
                      <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>
                        {r.type === 'ad' ? '📢' : r.type === 'challenger' ? '⚡' : '🏷'}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem',
                          color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap' }}>{r.title}</div>
                        <div style={{ fontSize: '0.7rem', color: '#555',
                          overflow: 'hidden', textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap' }}>{r.subtitle}</div>
                      </div>
                      <span style={{ fontSize: '0.65rem', color: '#333',
                        flexShrink: 0, textTransform: 'uppercase',
                        letterSpacing: '0.08em' }}>{r.type}</span>
                    </div>
                  ))}
                </div>
              )}
              {!searching && searchQ.length < 2 && (
                <div style={{ color: '#333', fontSize: '0.78rem',
                  padding: '0.75rem', textAlign: 'center' }}>
                  Type to search ads, brands, and challengers
                  {(effectiveRole === 'super' || effectiveRole === 'admin') && (
                    <div style={{ marginTop: '0.75rem' }}>
                      <button
                        onClick={async () => {
                          const res = await fetch('/api/search/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-key': 'antcpu-agent-2026' },
                            body: JSON.stringify({ scope: 'all' }),
                          });
                          const d = await res.json();
                          alert(`Synced: ${JSON.stringify(d.results)}`);
                        }}
                        style={{ fontSize: '0.72rem', color: '#f0883e',
                          background: 'none', border: '1px solid #f0883e40',
                          borderRadius: '6px', padding: '0.3rem 0.75rem',
                          cursor: 'pointer' }}>
                        ↻ Resync search index
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem',
              borderTop: '1px solid #1a1a1a', display: 'flex',
              justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.68rem', color: '#333' }}>
                {searchRes.length > 0 ? `${searchRes.length} result${searchRes.length !== 1 ? 's' : ''}` : 'Search the Arena'}
              </span>
              <button onClick={() => { setSearchOpen(false); setSearchQ(''); setSearchRes([]); }}
                style={{ fontSize: '0.68rem', color: '#444', background: 'none',
                  border: 'none', cursor: 'pointer' }}>esc to close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── BRANDS PANEL ── */}
      {brandsOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 200,
            background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'flex-end' }}
          onClick={() => setBrandsOpen(false)}
        >
          <div
            style={{ width: '320px', maxWidth: '90vw', background: '#111',
              borderLeft: '1px solid #1a1a1a', height: '100%', overflowY: 'auto',
              padding: '1.5rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: '#fff' }}>🏷 Brands</div>
              <button onClick={() => setBrandsOpen(false)}
                style={{ background: 'none', border: 'none', color: '#555',
                  cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>

            <input
              autoFocus
              placeholder="Search brands..."
              value={brandSearch}
              onChange={e => setBrandSearch(e.target.value)}
              style={{ width: '100%', background: '#0a0a0a', border: '1px solid #222',
                borderRadius: '8px', padding: '0.7rem 1rem', color: '#fff',
                fontSize: '0.9rem', boxSizing: 'border-box', outline: 'none' }}
            />

            {recentBrands.length > 0 && brandSearch === '' && (
              <div>
                <div style={{ fontSize: '0.68rem', color: '#444', letterSpacing: '0.1em',
                  textTransform: 'uppercase', marginBottom: '0.5rem' }}>Recently Visited</div>
                {recentBrands.map(b => (
                  <BrandRow key={b.slug} b={b} onVisit={visitBrand}
                    onDash={b.dashboard_url
                      ? () => { setBrandsOpen(false); router.push(b.dashboard_url!); }
                      : undefined
                    } />
                ))}
                <div style={{ height: '1px', background: '#1a1a1a', margin: '0.75rem 0' }} />
              </div>
            )}

            <div>
              <div style={{ fontSize: '0.68rem', color: '#444', letterSpacing: '0.1em',
                textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                {brandSearch ? `Results (${filteredBrands.length})` : 'All Brands'}
              </div>
              {!brandsLoaded && (
                <div style={{ color: '#444', fontSize: '0.82rem', padding: '0.5rem 0' }}>
                  Loading brands...
                </div>
              )}
              {brandsLoaded && filteredBrands.length === 0 && (
                <div style={{ color: '#444', fontSize: '0.85rem', padding: '1rem 0' }}>
                  No brands found{brandSearch ? ` for "${brandSearch}"` : ''}.
                </div>
              )}
              {filteredBrands.map(b => (
                <BrandRow key={b.slug} b={b} onVisit={visitBrand}
                  onDash={b.dashboard_url
                    ? () => { setBrandsOpen(false); router.push(b.dashboard_url!); }
                    : undefined
                  } />
              ))}
            </div>

            <div style={{ marginTop: 'auto', fontSize: '0.72rem',
              color: '#333', textAlign: 'center' }}>
              {brands.length} brand{brands.length !== 1 ? 's' : ''} in the Arena
            </div>
          </div>
        </div>
      )}

      {/* ── NAV BAR ── */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '1.2rem 2rem', borderBottom: '1px solid #1a1a1a',
        background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 50 }}>

        {/* LEFT — logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {onDrawerOpen && (
            <button onClick={onDrawerOpen} style={{ background: 'none', border: 'none',
              cursor: 'pointer', color: '#555', fontSize: '1.1rem', padding: '0.25rem' }}
              aria-label="Open drawer">☰</button>
          )}
          <span
            onClick={() => effectiveRole === 'super' || effectiveRole === 'admin'
              ? router.push('/dashboard/antcpu')
              : router.push('/dashboard/user')}
            style={{ fontWeight: 800, fontSize: '1.1rem', color: '#f0883e',
              letterSpacing: '0.05em', cursor: 'pointer' }}
          >
            ⚡ ANTCPU ADS
          </span>
          {effectiveRole === 'super' && (
            <span style={{ fontSize: '0.6rem', background: '#f0883e15',
              border: '1px solid #f0883e30', color: '#f0883e',
              borderRadius: '999px', padding: '0.15rem 0.5rem',
              letterSpacing: '0.1em' }}>SUPER</span>
          )}
          {effectiveRole === 'admin' && (
            <span style={{ fontSize: '0.6rem', background: '#f0883e15',
              border: '1px solid #f0883e30', color: '#f0883e',
              borderRadius: '999px', padding: '0.15rem 0.5rem',
              letterSpacing: '0.1em' }}>ADMIN</span>
          )}
          {effectiveRole === 'team' && (
            <span style={{ fontSize: '0.6rem', background: '#7928ca15',
              border: '1px solid #7928ca30', color: '#b388ff',
              borderRadius: '999px', padding: '0.15rem 0.5rem',
              letterSpacing: '0.1em' }}>TEAM</span>
          )}
        </div>

        {/* RIGHT — tier pill + NavIsland + envelope + hamburger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>

          {(effectiveRole === 'user' || effectiveRole === 'team') && (
            <span style={{
              fontSize:     '0.7rem',
              background:   `${tierDef.color}15`,
              border:       `1px solid ${tierDef.color}40`,
              color:        tierDef.color,
              borderRadius: '999px',
              padding:      '0.25rem 0.85rem',
              fontWeight:   600,
              display:      'flex',
              alignItems:   'center',
              gap:          '0.3rem',
            }}>
              {tierDef.label}
              {streakDays >= 3 && (
                <span style={{ fontSize: '0.65rem', color: '#f0883e' }}>
                  🔥{streakDays}d
                </span>
              )}
            </span>
          )}

          {/* Search button */}
          <button
            onClick={() => setSearchOpen(true)}
            title="Search"
            style={{ background: 'none', border: '1px solid #1a1a1a',
              borderRadius: '8px', color: '#555', cursor: 'pointer',
              fontSize: '0.78rem', padding: '0.35rem 0.65rem',
              display: 'flex', alignItems: 'center', gap: '0.3rem',
              transition: 'border-color 0.15s, color 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#f0883e40'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.color = '#555'; }}
          >
            🔍 <span style={{ fontSize: '0.72rem' }}>Search</span>
          </button>

          <NavIsland />

          {effectiveEmail && (
            <button
              onClick={() => setNotifOpen(true)}
              title={unread > 0 ? `${unread} unread` : 'Messages'}
              style={{ position: 'relative', background: 'none', border: 'none',
                cursor: 'pointer', fontSize: '1.05rem', padding: '0.4rem',
                color: unread > 0 ? '#fff' : '#444', lineHeight: 1 }}
            >
              ✉️
              {unread > 0 && (
                <span style={{ position: 'absolute', top: '3px', right: '3px',
                  width: '7px', height: '7px', borderRadius: '50%',
                  background: '#f0883e', display: 'block',
                  boxShadow: '0 0 4px #f0883e80' }} />
              )}
            </button>
          )}

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setOpen(o => !o)}
              style={{ background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', gap: '5px', padding: '4px' }}
              aria-label="Menu"
            >
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: '22px', height: '2px',
                  background: open ? '#f0883e' : '#fff', borderRadius: '2px',
                  transition: 'background 0.2s' }} />
              ))}
            </button>

            {open && (
              <div style={{ position: 'absolute', top: 'calc(100% + 0.5rem)', right: 0,
                background: '#111', border: '1px solid #1a1a1a', borderRadius: '14px',
                padding: '0.5rem', minWidth: '210px', zIndex: 100,
                boxShadow: '0 8px 32px #00000080' }}>

                <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #1a1a1a',
                  marginBottom: '0.3rem' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff' }}>
                    {effectiveName || effectiveBrand}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#555', marginTop: '0.1rem' }}>
                    {challengerHandle
                      ? `⚡ antcpu challenger · ${challengerHandle}`
                      : effectiveEmail}
                  </div>
                  {(effectiveRole === 'user' || effectiveRole === 'team') && (
                    <div style={{ fontSize: '0.65rem', color: tierDef.color,
                      marginTop: '0.3rem', fontWeight: 600 }}>
                      {tierDef.label}
                      {streakDays >= 3 && (
                        <span style={{ marginLeft: '0.4rem', color: '#f0883e' }}>
                          🔥 {streakDays}d streak
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {menuItems.map(item => (
                  <button key={item.label}
                    onClick={() => { setOpen(false); item.action(); }}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.6rem',
                      width: '100%', padding: '0.7rem 1rem', color: item.color || '#fff',
                      background: 'none', border: 'none', borderRadius: '8px',
                      cursor: 'pointer', fontSize: '0.88rem', textAlign: 'left' }}>
                    <span style={{ fontSize: '1rem', minWidth: '1.2rem' }}>{item.icon}</span>
                    {item.label}
                  </button>
                ))}

                <div style={{ borderTop: '1px solid #1a1a1a', margin: '0.3rem 0' }} />

                {isPrevAdmin && (
                  <button
                    onClick={() => { setOpen(false); localStorage.removeItem('arena_prev_admin'); router.push('/dashboard/antcpu'); }}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.6rem',
                      width: '100%', padding: '0.7rem 1rem', color: '#00ffcc',
                      background: '#00ffcc08', border: 'none', borderRadius: '8px',
                      cursor: 'pointer', fontSize: '0.88rem', textAlign: 'left',
                      marginBottom: '0.2rem' }}>
                    <span>←</span> Back to Admin
                  </button>
                )}

                <button
                  onClick={() => { setOpen(false); handleLogout(); }}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.6rem',
                    width: '100%', padding: '0.7rem 1rem', color: '#ef4444',
                    background: 'none', border: 'none', borderRadius: '8px',
                    cursor: 'pointer', fontSize: '0.88rem', textAlign: 'left' }}>
                  <span>←</span> Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

    </>
  );
}

// ─── BrandRow sub-component ───────────────────────────────────────────────────

function BrandRow({ b, onVisit, onDash }: {
  b:        Brand;
  onVisit:  (slug: string) => void;
  onDash?:  () => void;
}) {
  return (
    <div
      onClick={() => onVisit(b.slug)}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: '10px',
        padding: '0.75rem 1rem', marginBottom: '0.5rem', cursor: 'pointer',
        transition: 'border-color 0.15s' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = b.color || '#333')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = '#1a1a1a')}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span style={{ fontSize: '1.1rem' }}>{b.icon}</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#fff' }}>{b.label}</div>
          <div style={{ fontSize: '0.72rem', color: '#555' }}>arena/{b.slug}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.4rem' }}>
        {onDash && (
          <button
            onClick={e => { e.stopPropagation(); onDash(); }}
            style={{ background: '#0070f320', border: '1px solid #0070f340',
              color: '#0070f3', borderRadius: '6px', padding: '0.25rem 0.6rem',
              fontSize: '0.7rem', cursor: 'pointer', fontWeight: 600 }}>
            Dash
          </button>
        )}
        <button
          onClick={e => { e.stopPropagation(); onVisit(b.slug); }}
          style={{ background: '#ffffff10', border: '1px solid #333',
            color: '#aaa', borderRadius: '6px', padding: '0.25rem 0.6rem',
            fontSize: '0.7rem', cursor: 'pointer' }}>
          Arena
        </button>
      </div>
    </div>
  );
}
        
