// app/lib/agentProfiles.ts
// ─── Agent Registry ───────────────────────────────────────────────────────────
// Source of truth for agent identity, role, capabilities, and form config.
// Used by /agents directory + /agents/[slug] profile pages.
//
// Categories:
//   core      — Mac, Aria, Herald
//   analytics — Scout, Ledger, Radar, Tower
//   content   — ANT-01 through ANT-10
//
// Status:
//   active       — live and running
//   beta         — live, limited access
//   idle         — built, not running
//   coming-soon  — planned, not built
//
// v2 (Dec 2026):
//   — Scout deduplicated — one entry, correct endpoint
//   — Radar added — competitive intelligence
//   — Tower added — strategic forecasting
//   — Mac updated — ANTCPU Agent core identity
//   — All ANT pod fields normalised
// ─────────────────────────────────────────────────────────────────────────────

export type AgentStatus = 'active' | 'beta' | 'idle' | 'coming-soon';

export type AgentCategory = 'core' | 'content' | 'review' | 'analytics';

export type AgentFormField = {
  key:         string;
  label:       string;
  placeholder: string;
  type:        'text' | 'textarea' | 'url' | 'select';
  options?:    string[];
  required:    boolean;
};

export type Agent = {
  slug:        string;
  name:        string;
  icon:        string;
  role:        string;
  tagline:     string;
  description: string;
  status:      AgentStatus;
  color:       string;
  category:    AgentCategory;
  powers:      string[];
  form: {
    title:       string;
    description: string;
    submitLabel: string;
    fields:      AgentFormField[];
    endpoint:    string;
  };
};

// ─── Shared ANT pod fields ────────────────────────────────────────────────────
// All content pods take the same 4 inputs. Defined once, referenced everywhere.

const ANT_FIELDS: AgentFormField[] = [
  { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true  },
  { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true  },
  { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true  },
  { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
];

export const AGENTS: Agent[] = [

  // ── Core ──────────────────────────────────────────────────────────────────

  {
    slug:        'mac',
    name:        'Mac',
    icon:        '🤖',
    role:        'ANTCPU Agent — Marketing AI Commander',
    tagline:     'Tell me what you need. I handle the rest.',
    description: 'Mac is the primary interface for any user task on the ANTCPU platform. Tell Mac your brand and goal — he builds the campaign, submits the ad, handles onboarding, and logs everything. No page navigation required.',
    status:      'active',
    color:       '#f0883e',
    category:    'core',
    powers: [
      'Onboards new challengers through W1D1 — mobile and desktop paths',
      'Builds Arena ads end to end — brief → image → live',
      'Generates platform copy for any channel from a brand brief',
      'Routes tasks to ANT content pods automatically',
      'Logs every session to Discord + Supabase for agent improvement',
    ],
    form: {
      title:       'Brief Mac',
      description: 'Tell Mac your brand and what you want to achieve. He\'ll build the campaign and get your ad live.',
      submitLabel: 'Brief Mac →',
      endpoint:    '/api/agents/mac',
      fields: [
        { key: 'brand',    label: 'Brand Name',      placeholder: 'e.g. Mama Ama\'s Kitchen',           type: 'text',     required: true  },
        { key: 'product',  label: 'What you offer',  placeholder: 'e.g. Homemade Nigerian food',        type: 'text',     required: true  },
        { key: 'audience', label: 'Target audience', placeholder: 'e.g. Pi Network users in Lagos',     type: 'text',     required: true  },
        { key: 'goal',     label: 'Campaign goal',   placeholder: 'e.g. Drive foot traffic to my shop', type: 'textarea', required: true  },
        { key: 'tone',     label: 'Tone',            placeholder: '',                                    type: 'select',   required: false,
          options: ['Casual & friendly', 'Professional', 'Bold & energetic', 'Community-focused', 'Inspirational'] },
      ],
    },
  },

  {
    slug:        'aria',
    name:        'Aria',
    icon:        '🦋',
    role:        'Ad Review Agent',
    tagline:     'Every ad gets a fair review.',
    description: 'Aria reviews every ad submission before it enters the Arena. She checks for quality, relevance, and community standards — then approves, flags, or rejects with a clear verdict. Subsequent ads from trusted brands are auto-approved.',
    status:      'active',
    color:       '#7928ca',
    category:    'review',
    powers: [
      'Reviews every ad submission within minutes',
      'Auto-approves subsequent ads from trusted brands',
      'Flags low-quality or policy-violating ads with specific reasons',
      'Runs sanitize layer scan on title + description',
      'Notifies advertisers of approval status instantly via /api/notify',
    ],
    form: {
      title:       'Ask Aria to Review',
      description: 'Submit your ad for an Aria pre-review before it goes live. Get instant feedback on quality and approval likelihood.',
      submitLabel: 'Get Aria\'s Verdict →',
      endpoint:    '/api/agents/aria',
      fields: [
        { key: 'title',       label: 'Ad Title',        placeholder: 'Your ad headline',      type: 'text',     required: true },
        { key: 'description', label: 'Ad Description',  placeholder: 'What your ad says',     type: 'textarea', required: true },
        { key: 'url',         label: 'Destination URL', placeholder: 'https://your-link.com', type: 'url',      required: true },
        { key: 'category',    label: 'Category',        placeholder: '',                       type: 'select',   required: true,
          options: ['Brand Awareness', 'Product Launch', 'Content Promotion', 'Service Offering', 'Event', 'Photography', 'Pi Commerce', 'Other'] },
      ],
    },
  },

  {
    slug:        'herald',
    name:        'Herald',
    icon:        '✉️',
    role:        'Notification & Nudge Agent',
    tagline:     'The right message at the right moment.',
    description: 'Herald monitors every challenger and advertiser in the Arena. When someone goes quiet, Herald fires a nudge. When a milestone is hit, Herald delivers the news. 10 nudge tiers. 48hr cooldown. Runs automatically via cron.',
    status:      'active',
    color:       '#22c55e',
    category:    'core',
    powers: [
      'Monitors 10 challenger nudge tiers — day 1 stall to finish line',
      'Fires in-app notifications via /api/notify',
      'Tracks nudge_sent_at — 48hr cooldown per challenger prevents spam',
      'Covers ADS advertisers: no ad, no shares, inactive 7 days',
      'Runs automatically via cron — no manual trigger needed',
    ],
    form: {
      title:       'Check Nudge Queue',
      description: 'See who Herald is watching right now — challenger tiers and advertiser lists.',
      submitLabel: 'Check Queue →',
      endpoint:    '/api/agents/herald',
      fields: [
        { key: 'view', label: 'View', placeholder: '', type: 'select', required: true,
          options: ['Challenger tiers', 'ADS advertisers — no ad', 'ADS advertisers — no shares', 'ADS advertisers — inactive'] },
      ],
    },
  },

  // ── Analytics ─────────────────────────────────────────────────────────────

  {
    slug:        'scout',
    name:        'Scout',
    icon:        '🔭',
    role:        'Points & Rank Engine',
    tagline:     'Every interaction scored. Every point earned.',
    description: 'Scout runs silently behind every Arena interaction — calculating points, updating ranks, detecting champions, and surfacing the ads that deserve more visibility. Scout never sleeps.',
    status:      'active',
    color:       '#0070f3',
    category:    'analytics',
    powers: [
      'Scores every click, share, like, boost, and reaction in real time',
      'Updates ad rank positions across the entire Arena',
      'Detects country champion candidates automatically',
      'Fires rank milestone notifications: #1, top 3, top 10',
      'Triggers membership tier upgrades when point thresholds are crossed',
    ],
    form: {
      title:       'Score My Ad',
      description: 'Get Scout\'s full breakdown — points, rank, momentum, and what to do next.',
      submitLabel: 'Run Scout Analysis →',
      endpoint:    '/api/agents/scout',
      fields: [
        { key: 'brand', label: 'Your Brand Name', placeholder: 'e.g. Map of Pi',              type: 'text', required: true },
        { key: 'email', label: 'Your Email',       placeholder: 'Email on your Arena account', type: 'text', required: true },
      ],
    },
  },

  {
    slug:        'ledger',
    name:        'Ledger',
    icon:        '📊',
    role:        'Analytics & Arena Intelligence',
    tagline:     'Numbers that tell the real story.',
    description: 'Ledger tracks everything — Arena-wide stats, brand performance, daily activity, membership breakdowns. He powers the command centre and the agent feed. Ask Ledger for a snapshot and he returns the full picture.',
    status:      'active',
    color:       '#7928ca',
    category:    'analytics',
    powers: [
      'Tracks total ads, brands, countries, points, clicks, shares, reactions',
      'Computes brand-level performance breakdowns',
      'Powers the /api/agents/feed Arena snapshot',
      'Surfaces top ad, top brand, and daily activity leaders',
      'Feeds the ANTCPU Command Centre header stats',
    ],
    form: {
      title:       'Get Arena Snapshot',
      description: 'Pull a live Ledger snapshot — Arena totals, top performers, today\'s activity.',
      submitLabel: 'Pull Snapshot →',
      endpoint:    '/api/agents/ledger',
      fields: [
        { key: 'scope', label: 'Scope', placeholder: '', type: 'select', required: true,
          options: ['Full Arena', 'Today only', 'Top 10 brands', 'Membership breakdown'] },
      ],
    },
  },

  {
    slug:        'radar',
    name:        'Radar',
    icon:        '📡',
    role:        'Competitive Intelligence',
    tagline:     'See what\'s moving before it hits your rank.',
    description: 'Radar watches the Arena from the outside. It monitors competitor activity, detects rising brands in your country, surfaces category trends, and flags champion threats — before they reach you.',
    status:      'coming-soon',
    color:       '#00ff88',
    category:    'analytics',
    powers: [
      'Detects brands closing in on your rank position',
      'Surfaces rising brands by country before they hit top 10',
      'Tracks category momentum — which ad types are gaining',
      'Flags country champion threats by points velocity',
      'Weekly competitive digest → Discord',
    ],
    form: {
      title:       'Radar — Coming Soon',
      description: 'Competitive intelligence for Arena brands. Radar launches with Arena II.',
      submitLabel: 'Notify Me →',
      endpoint:    '/api/notify',
      fields: [
        { key: 'email', label: 'Your Email', placeholder: 'Get notified when Radar launches', type: 'text', required: true },
      ],
    },
  },

  {
    slug:        'tower',
    name:        'Tower',
    icon:        '🗼',
    role:        'Strategic Forecasting',
    tagline:     'The long view. Built from real data.',
    description: 'Tower parses session logs from every agent, identifies what is working and what is stalling, and produces the strategic direction for the next build cycle. Monthly report. One source of truth.',
    status:      'coming-soon',
    color:       '#5BB8F5',
    category:    'analytics',
    powers: [
      'Forecasts Arena trajectory — points to Arena II with ETA',
      'Identifies build priorities from real session data',
      'Detects stalling patterns before they become problems',
      'Forecasts challenger graduation rates',
      'Monthly strategic report → repo + Discord',
    ],
    form: {
      title:       'Tower — Coming Soon',
      description: 'Strategic forecasting powered by Arena data. Tower launches with Arena II.',
      submitLabel: 'Notify Me →',
      endpoint:    '/api/notify',
      fields: [
        { key: 'email', label: 'Your Email', placeholder: 'Get notified when Tower launches', type: 'text', required: true },
      ],
    },
  },

  // ── ANT Content Pods ──────────────────────────────────────────────────────

  {
    slug: 'ant-01', name: 'ANT-01', icon: '📡', role: 'Brand Awareness Pod',
    tagline: 'Your brand story, told right.',
    description: 'ANT-01 writes brand positioning statements that cut through noise. Give it your brand context and it returns 3 sharp, audience-targeted statements ready to post.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Brand positioning statements', 'Audience-targeted messaging', 'First-impression copy for new users'],
    form: { title: 'Run ANT-01', description: 'Brand awareness copy for your shop or product.', submitLabel: 'Generate Copy →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-02', name: 'ANT-02', icon: '🔍', role: 'Google Ads Pod',
    tagline: 'Search-ready ad sets in seconds.',
    description: 'ANT-02 writes Google Search ad sets — headline + description pairs optimised for character limits and click intent.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Google Search ad headlines (30 chars)', 'Ad descriptions (90 chars)', 'Keyword-intent targeting'],
    form: { title: 'Run ANT-02', description: 'Google Search ad sets for your brand.', submitLabel: 'Generate Ads →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-03', name: 'ANT-03', icon: '📸', role: 'Instagram Pod',
    tagline: 'Captions that stop the scroll.',
    description: 'ANT-03 writes Instagram captions with CTAs and hashtags — optimised for engagement and Pi Network community reach.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Instagram captions (150 chars)', 'CTA writing', '5 targeted hashtags per post'],
    form: { title: 'Run ANT-03', description: 'Instagram post copy for your brand.', submitLabel: 'Generate Posts →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-04', name: 'ANT-04', icon: '🐦', role: 'X / Twitter Pod',
    tagline: '280 chars. Maximum impact.',
    description: 'ANT-04 writes 5 posts per run — stats-based, utility-focused, and community pride angles mixed for maximum reach.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['5 posts per run', 'Stats + utility + community angles', 'Local hashtag targeting'],
    form: { title: 'Run ANT-04', description: 'Post pack for your brand.', submitLabel: 'Generate Posts →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-05', name: 'ANT-05', icon: '👾', role: 'Reddit Pod',
    tagline: 'Community posts that don\'t feel like ads.',
    description: 'ANT-05 writes Reddit posts for r/PiNetwork — conversational, no marketing speak, ends with a question to drive replies.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Reddit post title + body', 'Community-native tone', 'Engagement-driving question endings'],
    form: { title: 'Run ANT-05', description: 'Reddit post for your brand.', submitLabel: 'Generate Post →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-06', name: 'ANT-06', icon: '🎬', role: 'YouTube Pod',
    tagline: '60 seconds. Full story.',
    description: 'ANT-06 writes 60-second YouTube Shorts scripts — scene by scene, with on-screen text cues and a real customer journey arc.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['60-second Shorts scripts', 'Scene breakdown with text cues', 'Customer journey storytelling'],
    form: { title: 'Run ANT-06', description: 'YouTube Shorts script for your brand.', submitLabel: 'Generate Script →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-07', name: 'ANT-07', icon: '🎵', role: 'TikTok Pod',
    tagline: 'Hook. Scene. CTA. Done.',
    description: 'ANT-07 writes TikTok concepts targeting crypto-curious Gen Z — hook in 3 seconds, 3-scene breakdown, strong CTA.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['TikTok hook (3-second opener)', '3-scene concept breakdown', 'Gen Z tone + Pi angle'],
    form: { title: 'Run ANT-07', description: 'TikTok concept for your brand.', submitLabel: 'Generate Concept →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-08', name: 'ANT-08', icon: '📝', role: 'SEO / Content Pod',
    tagline: 'Rank for the searches that matter.',
    description: 'ANT-08 writes SEO blog intros targeting Pi Network commerce keywords — 200 words, keyword-rich, ready to publish.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['200-word SEO blog intros', 'Pi Network keyword targeting', 'Local search optimisation'],
    form: { title: 'Run ANT-08', description: 'SEO blog intro for your brand.', submitLabel: 'Generate SEO Copy →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-09', name: 'ANT-09', icon: '💬', role: 'Discord / Community Pod',
    tagline: 'Community announcements that land.',
    description: 'ANT-09 writes Discord announcements for Pi Network community servers — max 150 words, ends with a question to drive replies.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Discord announcement copy', 'Community-native tone', 'Reply-driving question endings'],
    form: { title: 'Run ANT-09', description: 'Discord announcement for your brand.', submitLabel: 'Generate Announcement →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

  {
    slug: 'ant-10', name: 'ANT-10', icon: '📧', role: 'Email Campaign Pod',
    tagline: 'Welcome emails that convert.',
    description: 'ANT-10 writes welcome emails for new Arena brands — subject line + 3 paragraphs: welcome, ad live confirmation, what happens next.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Welcome email subject lines', '3-paragraph email body', 'Ad live confirmation + next steps'],
    form: { title: 'Run ANT-10', description: 'Welcome email for your brand.', submitLabel: 'Generate Email →', endpoint: '/api/agents/ant', fields: ANT_FIELDS },
  },

];

// ─── Lookups ──────────────────────────────────────────────────────────────────

export function getAgent(slug: string): Agent | undefined {
  return AGENTS.find(a => a.slug === slug);
}

export const CORE_AGENTS      = AGENTS.filter(a => a.category === 'core' || a.category === 'review');
export const ANALYTICS_AGENTS = AGENTS.filter(a => a.category === 'analytics');
export const CONTENT_AGENTS   = AGENTS.filter(a => a.category === 'content');
export const ACTIVE_AGENTS    = AGENTS.filter(a => a.status === 'active');
export const COMING_SOON_AGENTS = AGENTS.filter(a => a.status === 'coming-soon');
