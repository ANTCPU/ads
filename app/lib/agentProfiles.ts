// app/lib/agentProfiles.ts
// ─── Agent Registry — all named agents in the ANTCPU ADS platform ─────────────
// Source of truth for agent identity, role, capabilities, and form config.
// Used by /agents directory + /agents/[slug] profile pages.
// ─────────────────────────────────────────────────────────────────────────────

export type AgentStatus = 'active' | 'beta' | 'idle' | 'coming-soon';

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
  category:    'core' | 'content' | 'review' | 'analytics';
  powers:      string[];   // what it does behind the scenes
  form: {
    title:       string;
    description: string;
    submitLabel: string;
    fields:      AgentFormField[];
    endpoint:    string;
  };
};

export const AGENTS: Agent[] = [

  // ── Core agents ───────────────────────────────────────────────────────────

  {
    slug:        'mac',
    name:        'Mac',
    icon:        '🤖',
    role:        'Marketing AI Commander',
    tagline:     'Brief me. I build the campaign.',
    description: 'Mac is the central intelligence of the ANTCPU ADS platform. Give Mac your brand context and he generates full ad copy, platform strategies, and campaign briefs — then routes them to the right ANT pods for execution.',
    status:      'active',
    color:       '#f0883e',
    category:    'core',
    powers: [
      'Generates ad copy for any platform from a brand brief',
      'Routes tasks to ANT content pods automatically',
      'Monitors campaign performance and suggests optimisations',
      'Sends proactive nudges when your ad needs attention',
      'Writes challenger re-engagement messages',
    ],
    form: {
      title:       'Brief Mac',
      description: 'Tell Mac about your brand and what you want to achieve. He\'ll generate a full campaign brief and ad copy.',
      submitLabel: 'Generate Campaign →',
      endpoint:    '/api/agents/mac',
      fields: [
        { key: 'brand',    label: 'Brand Name',     placeholder: 'e.g. Mama Ama\'s Kitchen',          type: 'text',     required: true  },
        { key: 'product',  label: 'What you sell',  placeholder: 'e.g. Homemade Nigerian food',       type: 'text',     required: true  },
        { key: 'audience', label: 'Target audience',placeholder: 'e.g. Pi Network users in Lagos',    type: 'text',     required: true  },
        { key: 'goal',     label: 'Campaign goal',  placeholder: 'e.g. Drive foot traffic to my shop',type: 'textarea', required: true  },
        { key: 'tone',     label: 'Tone',           placeholder: '',                                   type: 'select',   required: false,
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
    description: 'Aria reviews every ad submission before it enters the Arena. She checks for quality, relevance, and community standards — then approves, flags, or rejects with a clear verdict. She also monitors live ads for performance drops.',
    status:      'active',
    color:       '#7928ca',
    category:    'review',
    powers: [
      'Reviews every ad submission within minutes',
      'Generates a verdict with reasoning for every decision',
      'Flags low-quality or policy-violating ads automatically',
      'Monitors live ads for sudden performance drops',
      'Notifies advertisers of approval status instantly',
    ],
    form: {
      title:       'Ask Aria to Review',
      description: 'Submit your ad for an Aria pre-review before it goes live. Get instant feedback on quality and approval likelihood.',
      submitLabel: 'Get Aria\'s Verdict →',
      endpoint:    '/api/agents/aria',
      fields: [
        { key: 'title',       label: 'Ad Title',       placeholder: 'Your ad headline',                  type: 'text',     required: true  },
        { key: 'description', label: 'Ad Description', placeholder: 'What your ad says',                 type: 'textarea', required: true  },
        { key: 'url',         label: 'Destination URL',placeholder: 'https://your-link.com',             type: 'url',      required: true  },
        { key: 'category',    label: 'Category',       placeholder: '',                                   type: 'select',   required: true,
          options: ['E-commerce', 'Services', 'Food & Drink', 'Tech', 'Education', 'Community', 'Finance', 'Health', 'Entertainment', 'Other'] },
      ],
    },
  },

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
      'Scores every click, share, like, boost, and reaction',
      'Updates ad rank positions in real time',
      'Detects country champion candidates automatically',
      'Surfaces high-momentum ads for featured placement',
      'Generates weekly performance reports per advertiser',
    ],
    form: {
      title:       'Score My Ad',
      description: 'Get Scout\'s full breakdown of your ad\'s current performance — points, rank, momentum, and what to do next.',
      submitLabel: 'Run Scout Analysis →',
      endpoint:    '/api/scout/score',
      fields: [
        { key: 'brand', label: 'Your Brand Name', placeholder: 'e.g. Map of Pi', type: 'text', required: true },
        { key: 'email', label: 'Your Email',       placeholder: 'The email on your Arena account', type: 'text', required: true },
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
    form: {
      title: 'Run ANT-01', description: 'Brand awareness copy for your shop or product.',
      submitLabel: 'Generate Copy →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text',     required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text',     required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text',     required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text',     required: false },
      ],
    },
  },

  {
    slug: 'ant-02', name: 'ANT-02', icon: '🔍', role: 'Google Ads Pod',
    tagline: 'Search-ready ad sets in seconds.',
    description: 'ANT-02 writes Google Search ad sets — headline + description pairs optimised for character limits and click intent.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Google Search ad headlines (30 chars)', 'Ad descriptions (90 chars)', 'Keyword-intent targeting'],
    form: {
      title: 'Run ANT-02', description: 'Google Search ad sets for your brand.',
      submitLabel: 'Generate Ads →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-03', name: 'ANT-03', icon: '📸', role: 'Instagram Pod',
    tagline: 'Captions that stop the scroll.',
    description: 'ANT-03 writes Instagram captions with CTAs and hashtags — optimised for engagement and Pi Network community reach.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Instagram captions (150 chars)', 'CTA writing', '5 targeted hashtags per post'],
    form: {
      title: 'Run ANT-03', description: 'Instagram post copy for your brand.',
      submitLabel: 'Generate Posts →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-04', name: 'ANT-04', icon: '🐦', role: 'Twitter / X Pod',
    tagline: '280 chars. Maximum impact.',
    description: 'ANT-04 writes 5 tweets per run — stats-based, utility-focused, and community pride angles mixed for maximum reach.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['5 tweets per run', 'Stats + utility + community angles', 'Local hashtag targeting'],
    form: {
      title: 'Run ANT-04', description: 'Tweet pack for your brand.',
      submitLabel: 'Generate Tweets →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-05', name: 'ANT-05', icon: '👾', role: 'Reddit Pod',
    tagline: 'Community posts that don\'t feel like ads.',
    description: 'ANT-05 writes Reddit posts for r/PiNetwork — conversational, no marketing speak, ends with a question to drive replies.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Reddit post title + body', 'Community-native tone', 'Engagement-driving question endings'],
    form: {
      title: 'Run ANT-05', description: 'Reddit post for your brand.',
      submitLabel: 'Generate Post →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-06', name: 'ANT-06', icon: '🎬', role: 'YouTube Pod',
    tagline: '60 seconds. Full story.',
    description: 'ANT-06 writes 60-second YouTube Shorts scripts — scene by scene, with on-screen text cues and a real customer journey arc.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['60-second Shorts scripts', 'Scene breakdown with text cues', 'Customer journey storytelling'],
    form: {
      title: 'Run ANT-06', description: 'YouTube Shorts script for your brand.',
      submitLabel: 'Generate Script →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-07', name: 'ANT-07', icon: '🎵', role: 'TikTok Pod',
    tagline: 'Hook. Scene. CTA. Done.',
    description: 'ANT-07 writes TikTok concepts targeting crypto-curious Gen Z — hook in 3 seconds, 3-scene breakdown, strong CTA.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['TikTok hook (3-second opener)', '3-scene concept breakdown', 'Gen Z tone + Pi angle'],
    form: {
      title: 'Run ANT-07', description: 'TikTok concept for your brand.',
      submitLabel: 'Generate Concept →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-08', name: 'ANT-08', icon: '📝', role: 'SEO / Content Pod',
    tagline: 'Rank for the searches that matter.',
    description: 'ANT-08 writes SEO blog intros targeting Pi Network commerce keywords — 200 words, keyword-rich, ready to publish.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['200-word SEO blog intros', 'Pi Network keyword targeting', 'Local search optimisation'],
    form: {
      title: 'Run ANT-08', description: 'SEO blog intro for your brand.',
      submitLabel: 'Generate SEO Copy →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug: 'ant-09', name: 'ANT-09', icon: '💬', role: 'Discord / Community Pod',
    tagline: 'Community announcements that land.',
    description: 'ANT-09 writes Discord announcements for Pi Network community servers — max 150 words, ends with a question to drive replies.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Discord announcement copy', 'Community-native tone', 'Reply-driving question endings'],
    form: {
      title: 'Run ANT-09', description: 'Discord announcement for your brand.',
      submitLabel: 'Generate Announcement →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },

  {
    slug:        'herald',
    name:        'Herald',
    icon:        '✉️',
    role:        'Notification & Nudge Agent',
    tagline:     'The right message at the right moment.',
    description: 'Herald monitors every challenger and advertiser in the Arena. When someone goes quiet, Herald fires a nudge. When a milestone is hit, Herald delivers the news. He runs 10 nudge tiers — from first-day stalls to finish-line pushes.',
    status:      'active',
    color:       '#22c55e',
    category:    'core',
    powers: [
      'Monitors 10 challenger nudge tiers — from day 1 stall to finish line',
      'Fires in-app notifications via /api/notify',
      'Tracks nudge_sent_at to prevent spam — 48hr cooldown per challenger',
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
      'Scores every click, share, like, boost, and reaction',
      'Updates ad rank positions across the entire Arena in real time',
      'Detects country champion candidates automatically',
      'Fires rank milestone notifications: #1, top 3, top 10',
      'Triggers membership tier upgrades when point thresholds are crossed',
    ],
    form: {
      title:       'Score My Ad',
      description: 'Get Scout\'s full breakdown of your ad\'s current performance — points, rank, momentum, and what to do next.',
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
    slug: 'ant-10', name: 'ANT-10', icon: '📧', role: 'Email Campaign Pod',
    tagline: 'Welcome emails that convert.',
    description: 'ANT-10 writes welcome emails for new Map of Pi sellers — subject line + 3 paragraphs: welcome, shop live confirmation, antbots working for you.',
    status: 'active', color: '#22c55e', category: 'content',
    powers: ['Welcome email subject lines', '3-paragraph email body', 'Antbot activity summary for new sellers'],
    form: {
      title: 'Run ANT-10', description: 'Welcome email for your brand.',
      submitLabel: 'Generate Email →', endpoint: '/api/agents/ant',
      fields: [
        { key: 'brand',   label: 'Brand / Shop Name', placeholder: 'e.g. Mama Ama\'s Kitchen', type: 'text', required: true },
        { key: 'type',    label: 'Shop Type',          placeholder: 'e.g. Food & Drink',        type: 'text', required: true },
        { key: 'country', label: 'Country',            placeholder: 'e.g. Nigeria',             type: 'text', required: true },
        { key: 'pod',     label: 'Pod',                placeholder: '',                          type: 'text', required: false },
      ],
    },
  },
];

export function getAgent(slug: string): Agent | undefined {
  return AGENTS.find(a => a.slug === slug);
}

export const CORE_AGENTS    = AGENTS.filter(a => a.category === 'core' || a.category === 'review' || a.category === 'analytics');
export const ANALYTICS_AGENTS = AGENTS.filter(a => a.category === 'analytics');
export const CONTENT_AGENTS = AGENTS.filter(a => a.category === 'content');
