'use client';

// ─── Imports ──────────────────────────────────────────────────────────────────
import { useState, useEffect } from 'react';
import VaultModal              from './components/VaultModal';
import NavIsland               from './components/NavIsland';
import { Locale, t, isRTL }    from './lib/i18n/index';
import { getStoredLocale }     from './lib/locale';

// ─── Tokens ───────────────────────────────────────────────────────────────────
const C = {
  bg:     '#0a0a0a',
  card:   '#111',
  border: '#1a1a1a',
  border2:'#222',
  orange: '#f0883e',
  purple: '#7928ca',
  teal:   '#00ffcc',
  white:  '#fff',
  muted:  '#888',
  muted2: '#555',
  green:  '#22c55e',
};

// ─── Stat fallbacks — always visible, script upgrades them ───────────────────
const FALLBACK = {
  ads:       116,
  brands:    35,
  countries: 17,
  points:    4796,
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function SplashPage({ locale = 'en' }: { locale?: Locale }) {

  const [scrolled,         setScrolled]        = useState(false);
  const [vaultOpen,        setVaultOpen]        = useState(false);
  const [vaultDefaultMode, setVaultDefaultMode] = useState<'signin' | 'signup'>('signin');
  const [activeLocale,     setActiveLocale]     = useState<Locale>(locale);

  // Stats — start from fallback, upgrade live if API responds
  const [liveAds,       setLiveAds]       = useState(FALLBACK.ads);
  const [liveBrands,    setLiveBrands]    = useState(FALLBACK.brands);
  const [liveCountries, setLiveCountries] = useState(FALLBACK.countries);
  const [livePoints,    setLivePoints]    = useState(FALLBACK.points);

  useEffect(() => {
    if (locale === 'en') {
      const stored = getStoredLocale();
      if (stored !== 'en') setActiveLocale(stored);
    }

    fetch('/api/stats', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.liveAds)       setLiveAds(d.liveAds);
        if (d.liveBrands)    setLiveBrands(d.liveBrands);
        if (d.liveCountries) setLiveCountries(d.liveCountries);
        if (d.livePoints)    setLivePoints(d.livePoints);
      }).catch(() => {});

    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [locale]);

  function openSignup() { setVaultDefaultMode('signup'); setVaultOpen(true); }
  function openSignin() { setVaultDefaultMode('signin'); setVaultOpen(true); }

  const rtl = isRTL(activeLocale);

  // ─── Style helpers ──────────────────────────────────────────────────────────
  const sec = {
    maxWidth: '1100px',
    margin:   '0 auto',
    padding:  '0 clamp(16px,5vw,48px)',
  };

  const pad = { padding: 'clamp(60px,8vw,100px) 0' };

  const tag = {
    fontSize:      '11px',
    fontWeight:    700,
    letterSpacing: '3px',
    textTransform: 'uppercase' as const,
    color:         C.muted2,
    marginBottom:  '14px',
  };

  const h2style = {
    fontSize:      'clamp(26px,4vw,40px)',
    fontWeight:    800,
    letterSpacing: '-1px',
    color:         C.white,
    lineHeight:    1.1,
    marginBottom:  '14px',
  };

  const btn = (bg: string, color = '#000') => ({
    background:     bg,
    color,
    border:         'none',
    borderRadius:   '10px',
    padding:        '13px 28px',
    fontWeight:     800,
    fontSize:       '15px',
    textDecoration: 'none',
    cursor:         'pointer',
    display:        'inline-block',
    transition:     'opacity 0.2s, transform 0.2s',
  });

  const ghostBtn = {
    background:     'transparent',
    border:         `1px solid ${C.border2}`,
    color:          C.white,
    borderRadius:   '10px',
    padding:        '13px 28px',
    fontWeight:     700,
    fontSize:       '15px',
    textDecoration: 'none',
    display:        'inline-block',
  };

  const css = `
    @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
    @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:0.4} }
    .hero-in          { animation: fadeUp 0.7s ease forwards; }
    a.cta:hover, button.cta:hover { opacity:0.85; transform:translateY(-1px); }
    a.ghost:hover     { background:#ffffff10 !important; }
    .card-hover:hover { border-color:#333 !important; transform:translateY(-3px); }
    .nav-a:hover      { color:#ccc !important; }
  `;

  // ─── Steps ──────────────────────────────────────────────────────────────────
  const STEPS = [
    { n: '01', title: 'Name your brand',    desc: 'Enter your name, brand, and email. Takes 30 seconds.' },
    { n: '02', title: 'Describe your ad',   desc: 'Title, URL, one line about what you do. Aria reviews it.' },
    { n: '03', title: 'Go live same day',   desc: 'Your ad enters the Arena immediately. Points start counting.' },
  ];

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ background: C.bg, color: C.white,
        fontFamily: 'system-ui,sans-serif', overflowX: 'hidden' }}
    >
      <style>{css}</style>

      {/* ── NAV ── */}
      <nav style={{
        position:       'fixed',
        top:            0, left: 0, right: 0,
        zIndex:         100,
        height:         60,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'space-between',
        padding:        '0 clamp(16px,5vw,48px)',
        background:     scrolled ? 'rgba(10,10,10,0.92)' : C.bg,
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        borderBottom:   `1px solid ${C.border}`,
        transition:     'background 0.3s',
      }}>
        <span style={{ fontWeight: 900, fontSize: '15px', color: C.orange }}>
          ⚡ ANTCPU ADS
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <NavIsland />
          <a href="/arena" className="nav-a"
            style={{ fontSize: '13px', color: C.muted2, textDecoration: 'none' }}>
            The Arena
          </a>
          <button onClick={openSignin} className="nav-a"
            style={{ background: 'none', border: 'none', color: C.muted2,
              cursor: 'pointer', fontSize: '13px' }}>
            {t(activeLocale, 'nav_signin')}
          </button>
          <button onClick={openSignup} className="cta"
            style={{ ...btn(C.orange), padding: '8px 18px', fontSize: '13px' }}>
            {t(activeLocale, 'nav_start')}
          </button>
        </div>
      </nav>

      <div style={{ paddingTop: 60 }}>

        {/* ── HERO ── */}
        <section style={{
          position:   'relative',
          minHeight:  '88vh',
          display:    'flex',
          alignItems: 'center',
          overflow:   'hidden',
        }}>
          {/* Grid lines */}
          {[15,30,50,70,85].map((p, i) => (
            <div key={i} style={{
              position:   'absolute', top: 0, bottom: 0, left: `${p}%`,
              width:      1,
              background: 'linear-gradient(to bottom,transparent,#ffffff06,transparent)',
            }} />
          ))}
          {/* Glow */}
          <div style={{
            position:  'absolute', top: '30%', left: '50%',
            transform: 'translate(-50%,-50%)',
            width: 700, height: 700, pointerEvents: 'none',
            background: 'radial-gradient(circle,#0070f310 0%,transparent 70%)',
          }} />

          <div className="hero-in" style={{ ...sec, width: '100%' }}>

            {/* Live badge — hardcoded fallback, never blank */}
            <div style={{
              display:      'inline-flex',
              alignItems:   'center',
              gap:          8,
              background:   `${C.teal}10`,
              border:       `1px solid ${C.teal}25`,
              borderRadius: 999,
              padding:      '6px 16px',
              fontSize:     12,
              color:        C.teal,
              fontWeight:   600,
              marginBottom: 28,
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: C.teal, animation: 'pulse 2s infinite',
                display: 'inline-block',
              }} />
              {liveAds} ads live · {liveBrands} brands · {liveCountries} countries
            </div>

            {/* Headline */}
            <h1 style={{
              fontSize:      'clamp(38px,6.5vw,76px)',
              fontWeight:    900,
              letterSpacing: '-2px',
              lineHeight:    1.05,
              marginBottom:  24,
              maxWidth:      820,
            }}>
              Your ad.<br />
              <span style={{ color: C.orange }}>Live today.</span>{' '}
              <span style={{ color: C.teal }}>Free.</span>
            </h1>

            {/* Sub */}
            <p style={{
              fontSize:     'clamp(15px,1.8vw,19px)',
              color:        C.muted,
              maxWidth:     500,
              lineHeight:   1.7,
              marginBottom: 32,
            }}>
              Name, brand, description.{' '}
              <strong style={{ color: C.white }}>Aria takes it from there.</strong>
              {' '}Your ad is live the same day. No agency. No card required.
            </p>

            {/* CTAs */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <button onClick={openSignup} className="cta" style={btn(C.orange)}>
                ⚡ Create Your Ad — Free →
              </button>
              <a href="/arena" className="ghost" style={ghostBtn}>
                See the Arena →
              </a>
            </div>

            <p style={{ fontSize: 12, color: C.muted2 }}>
              Free to join. No card required.
            </p>

          </div>
        </section>

        {/* ── STAT BAR — hardcoded fallbacks, script upgrades ── */}
        <section style={{
          borderTop:    `1px solid ${C.border}`,
          borderBottom: `1px solid ${C.border}`,
          background:   '#0d0d0d',
        }}>
          <div style={{
            ...sec,
            display:             'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))',
            gap:                 1,
          }}>
            {[
              { v: String(liveAds),                  l: 'Live Ads',  c: '#0070f3' },
              { v: String(liveBrands),               l: 'Brands',    c: C.orange  },
              { v: String(liveCountries),            l: 'Countries', c: '#D4AF37' },
              { v: livePoints.toLocaleString(),      l: 'Points',    c: C.teal    },
            ].map(s => (
              <div key={s.l} style={{
                textAlign:   'center',
                padding:     '28px 16px',
                borderRight: `1px solid ${C.border}`,
              }}>
                <div style={{
                  fontSize:      'clamp(24px,3.5vw,40px)',
                  fontWeight:    900,
                  color:         s.c,
                  letterSpacing: '-1px',
                }}>
                  {s.v}
                </div>
                <div style={{ fontSize: 11, color: C.muted2, marginTop: 4, letterSpacing: '0.06em' }}>
                  {s.l}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── HOW IT WORKS — 3 steps ── */}
        <section style={{ ...pad, borderBottom: `1px solid ${C.border}` }}>
          <div style={sec}>
            <div style={tag}>How it works</div>
            <h2 style={h2style}>Live in minutes.</h2>

            <div style={{
              display:             'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
              gap:                 16,
              marginBottom:        32,
            }}>
              {STEPS.map((s, i) => (
                <div key={i} className="card-hover" style={{
                  background:   C.card,
                  border:       `1px solid ${C.border}`,
                  borderRadius: 14,
                  padding:      '24px 20px',
                  transition:   'all 0.2s',
                }}>
                  <div style={{
                    fontSize: 11, color: C.muted2,
                    fontWeight: 700, letterSpacing: '0.1em', marginBottom: 12,
                  }}>
                    {s.n}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: C.white, marginBottom: 8 }}>
                    {s.title}
                  </div>
                  <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.6 }}>
                    {s.desc}
                  </div>
                </div>
              ))}
            </div>

            {/* Inline nudge */}
            <div style={{
              display:      'flex',
              alignItems:   'center',
              gap:          16,
              flexWrap:     'wrap',
              padding:      '20px 24px',
              background:   `${C.orange}08`,
              border:       `1px solid ${C.orange}20`,
              borderRadius: 14,
            }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.white, marginBottom: 4 }}>
                  Ready in 2 minutes.
                </div>
                <div style={{ fontSize: 13, color: C.muted }}>
                  Name, brand, ad. Aria reviews it. You go live same day.
                </div>
              </div>
              <button onClick={openSignup} className="cta"
                style={{ ...btn(C.orange), padding: '10px 22px', fontSize: 13, flexShrink: 0 }}>
                Create Your Ad →
              </button>
            </div>
          </div>
        </section>

        {/* ── BRAND AI BRIDGE ── */}
        <section style={{
          borderTop:    `1px solid ${C.border}`,
          borderBottom: `1px solid ${C.border}`,
          background:   '#0d0d0d',
          padding:      'clamp(32px,4vw,48px) 0',
        }}>
          <div style={{ ...sec, display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <div style={{ ...tag, marginBottom: 8 }}>
                Building from scratch?
              </div>
              <div style={{ fontWeight: 800, fontSize: 18, color: C.white, marginBottom: 6 }}>
                Brand AI builds the full picture.
              </div>
              <div style={{ fontSize: 13, color: C.muted, maxWidth: 420, lineHeight: 1.65 }}>
                Connections, identity, AI infrastructure — ChatGPT, Zapier,
                TikTok, Instagram. Build your brand first, then bring it here
                and run it in the Arena.
              </div>
            </div>
            <a
              href="https://antcpu-ai.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="cta"
              style={{
                background:     C.purple,
                color:          '#fff',
                border:         'none',
                borderRadius:   '10px',
                padding:        '13px 28px',
                fontWeight:     800,
                fontSize:       '15px',
                textDecoration: 'none',
                display:        'inline-block',
                flexShrink:     0,
              }}>
              Build your brand first → Brand AI
            </a>
          </div>
        </section>

        {/* ── FINAL CTA ── */}
        <section style={{ ...pad }}>
          <div style={{ ...sec, textAlign: 'center' }}>
            <div style={tag}>Get started</div>
            <h2 style={{
              ...h2style,
              textAlign: 'center',
              fontSize:  'clamp(28px,5vw,52px)',
            }}>
              Your brand belongs here.
            </h2>
            <p style={{
              color:      C.muted,
              fontSize:   15,
              lineHeight: 1.7,
              maxWidth:   440,
              margin:     '0 auto 36px',
            }}>
              {liveAds} ads live. {liveBrands} brands competing. Join them.
            </p>
            <div style={{
              display:        'flex',
              gap:            12,
              flexWrap:       'wrap',
              justifyContent: 'center',
              marginBottom:   20,
            }}>
              <button onClick={openSignup} className="cta"
                style={{ ...btn(C.orange), fontSize: 16, padding: '14px 36px' }}>
                ⚡ Create Your Ad — Free →
              </button>
              <a href="/arena" className="cta"
                style={{ ...btn('#D4AF37'), fontSize: 16, padding: '14px 36px' }}>
                See the Arena →
              </a>
            </div>
            <button onClick={openSignin}
              style={{
                background: 'none', border: 'none',
                color: C.muted2, cursor: 'pointer', fontSize: 13,
              }}>
              {t(activeLocale, 'final_signin')}
            </button>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer style={{
          borderTop:      `1px solid ${C.border}`,
          padding:        '28px clamp(16px,5vw,48px)',
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          flexWrap:       'wrap',
          gap:            12,
        }}>
          <span style={{ fontWeight: 800, fontSize: 13, color: C.orange }}>
            ⚡ ANTCPU ADS
          </span>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              ['Arena',     '/arena'    ],
              ['Guide',     '/guide'    ],
              ['Champions', '/champions'],
              ['About',     '/about'    ],
            ].map(([l, h]) => (
              <a key={l} href={h} className="nav-a"
                style={{ fontSize: 13, color: C.muted2, textDecoration: 'none' }}>
                {l}
              </a>
            ))}
            <a
              href="https://antcpu-ai.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-a"
              style={{ fontSize: 13, color: C.purple, textDecoration: 'none', fontWeight: 700 }}>
              Brand AI →
            </a>
            <button onClick={openSignup} className="cta"
              style={{ ...btn(C.orange), padding: '7px 16px', fontSize: 12 }}>
              Join Free →
            </button>
          </div>
          <span style={{ fontSize: 12, color: C.muted2 }}>
            {t(activeLocale, 'footer_copy')}
          </span>
        </footer>

      </div>

      {/* ── VAULT MODAL ── */}
      <VaultModal
        open={vaultOpen}
        onClose={() => setVaultOpen(false)}
        onSuccess={() => {}}
        defaultMode={vaultDefaultMode}
      />

    </div>
  );
}
