// app/lib/discord.ts
// ─── Discord — structured embeds, event routing ───────────────────────────────
//
// Webhook routing:
//   intern_registered  |
//   intern_closed      |
//   intern_early_access|
//   intern_gate        |
//   intern_submission  |
//   intern_message     |
//   intern_badge       |
//   intern_digest      |
//   intern_visit       |
//   internship (deprecated)                  → DISCORD_INTERN
//   intern_dm                                → DISCORD_INTERN_DMS ?? DISCORD_INTERN
//   office_general                           → DISCORD_INTERN_GENERAL ?? DISCORD_INTERN
//   office_dev                               → DISCORD_INTERN_DEV ?? DISCORD_INTERN
//   office_marketing                         → DISCORD_INTERN_MARKETING ?? DISCORD_INTERN
//   office_standups                          → DISCORD_INTERN_STANDUPS ?? DISCORD_INTERN
//   office_mentors                           → DISCORD_INTERN_MENTORS ?? DISCORD_INTERN
//   new_champion                             → DISCORD_WEBHOOK_CHAMPIONS
//   share | click_milestone                  → DISCORD_WEBHOOK_SHARES
//   new_signup | flag_toggle |
//   ad_approved | ad_rejected |
//   ad_archived | aria_review |
//   aria_auto_approved | aria_flagged |
//   new_brand | tix_event | general          → DISCORD_WEBHOOK_ADS
//   photo_lead | photo_booking               → DISCORD_WEBHOOK_MANDA_PHOTO
//   photo_error                              → DISCORD_WEBHOOK_MANDA_HOOKS
//   edu_nudge                                → DISCORD_WEBHOOK_EDU
//   community_post                           → DISCORD_WEBHOOK_COMMUNITY ?? DISCORD_INTERN
//
// Room webhooks fall back to DISCORD_INTERN if room-specific var not set.
// Add DISCORD_INTERN_DEV etc. to Vercel env when ready — zero code change needed.
//
// Usage — general:
//   await notifyDiscord("", "new_signup", embed);
//   await notifyDiscord("", "flag_toggle", embed);
//
// Usage — internship structured events (preferred):
//   await notifyInternship("intern_registered", {
//     title:  "🎯 New Challenger — Ritik K.",
//     color:  DC.intern,
//     url:    "https://antcpu.io/office/?h=ritik-k",
//     fields: [
//       { name: "Track",   value: "💻 Dev",  inline: true },
//       { name: "Country", value: "India",   inline: true },
//     ],
//     footer: "october-2026 · Day 7",
//   });
//
// Usage — office room events (preferred over raw notifyInternship):
//   await notifyOffice("dev", {
//     title:       "💬 Ritik K. · #dev",
//     description: "Just pushed the session ping fix",
//     color:       DC.blue,
//     fields:      [{ name: "Track", value: "dev", inline: true }],
//     footer:      "dev · 2026-12-28",
//     url:         "https://antcpu.io/dashboard/?room=dev",
//   });
//
// Usage — tix events:
//   await notifyTix("tix_event", {
//     title:  "🎫 ADS-0001 — Assigned",
//     color:  DC.purple,
//     fields: [
//       { name: "Ticket", value: "ADS-0001", inline: true },
//     ],
//     footer: "tix · december-2026",
//   });
//
// ⚠️  SERVER-ONLY — never import this file from a client component or page.
//     Webhook URLs are resolved lazily at call time, never at module load.
//
// v7 (Dec 2026):
//   — intern_visit added       → DISCORD_INTERN
//   — intern_dm added          → DISCORD_INTERN_DMS ?? DISCORD_INTERN
//   — office_general added     → DISCORD_INTERN_GENERAL ?? DISCORD_INTERN
//   — office_dev added         → DISCORD_INTERN_DEV ?? DISCORD_INTERN
//   — office_marketing added   → DISCORD_INTERN_MARKETING ?? DISCORD_INTERN
//   — office_standups added    → DISCORD_INTERN_STANDUPS ?? DISCORD_INTERN
//   — office_mentors added     → DISCORD_INTERN_MENTORS ?? DISCORD_INTERN
//   — community_post added     → DISCORD_WEBHOOK_COMMUNITY ?? DISCORD_INTERN
//   — intern_early_access fixed in getWebhook() (was falling to ADS default)
//   — notifyOffice() helper added
//   — discordPlatform removed — canonical home is app/lib/platforms/discord.ts
//
// v6 (Oct 2026):
//   — tix_event added
//   — notifyTix() helper added
//   — url + thumbnail fields added to DiscordEmbed
// ─────────────────────────────────────────────────────────────────────────────

import "server-only";

export type DiscordEvent =
  | "intern_visit"
  | "intern_registered"
  | "intern_closed"
  | "intern_early_access"
  | "intern_gate"
  | "intern_submission"
  | "intern_message"
  | "intern_badge"
  | "intern_digest"
  | "internship"
  | "intern_dm"
  | "office_general"
  | "office_dev"
  | "office_marketing"
  | "office_standups"
  | "office_mentors"
  | "community_post"
  | "new_champion"
  | "share"
  | "click_milestone"
  | "new_signup"
  | "flag_toggle"
  | "ad_approved"
  | "ad_rejected"
  | "ad_archived"
  | "aria_review"
  | "aria_auto_approved"
  | "aria_flagged"
  | "new_brand"
  | "tix_event"
  | "photo_lead"
  | "photo_booking"
  | "photo_error"
  | "edu_nudge"
  | "general";

export type DiscordField = {
  name:    string;
  value:   string;
  inline?: boolean;
};

export type DiscordEmbed = {
  title:        string;
  description?: string;
  url?:         string;
  color:        number;
  fields?:      DiscordField[];
  footer?:      string;
  timestamp?:   boolean;
  thumbnail?:   { url: string };
};

export const DC = {
  green:  0x2E7D32,
  gold:   0xD4AF37,
  blue:   0x0070F3,
  orange: 0xF0883E,
  red:    0xEF4444,
  purple: 0x7928CA,
  grey:   0x555555,
  intern: 0x2563EB,
  edu:    0x22C55E,
  teal:   0x0D9488,
  yellow: 0xEAB308,
  dark:   0x1E293B,
};

function getWebhook(event?: DiscordEvent): string | undefined {
  switch (event) {
    case "intern_visit":
      return process.env.DISCORD_INTERN;
    case "intern_registered":
    case "intern_closed":
    case "intern_early_access":
    case "intern_gate":
    case "intern_submission":
    case "intern_message":
    case "intern_badge":
    case "intern_digest":
    case "internship":
      return process.env.DISCORD_INTERN;
    case "intern_dm":
      return process.env.DISCORD_INTERN_DMS ?? process.env.DISCORD_INTERN;
    case "office_general":
      return process.env.DISCORD_INTERN_GENERAL   ?? process.env.DISCORD_INTERN;
    case "office_dev":
      return process.env.DISCORD_INTERN_DEV       ?? process.env.DISCORD_INTERN;
    case "office_marketing":
      return process.env.DISCORD_INTERN_MARKETING ?? process.env.DISCORD_INTERN;
    case "office_standups":
      return process.env.DISCORD_INTERN_STANDUPS  ?? process.env.DISCORD_INTERN;
    case "office_mentors":
      return process.env.DISCORD_INTERN_MENTORS   ?? process.env.DISCORD_INTERN;
    case "community_post":
      return process.env.DISCORD_WEBHOOK_COMMUNITY ?? process.env.DISCORD_INTERN;
    case "new_champion":
      return process.env.DISCORD_WEBHOOK_CHAMPIONS;
    case "share":
    case "click_milestone":
      return process.env.DISCORD_WEBHOOK_SHARES;
    case "photo_lead":
    case "photo_booking":
      return process.env.DISCORD_WEBHOOK_MANDA_PHOTO;
    case "photo_error":
      return process.env.DISCORD_WEBHOOK_MANDA_HOOKS;
    case "edu_nudge":
      return process.env.DISCORD_WEBHOOK_EDU;
    case "tix_event":
      return process.env.DISCORD_WEBHOOK_TIX ?? process.env.DISCORD_WEBHOOK_ADS;
    case "new_brand":
    case "new_signup":
    case "flag_toggle":
    default:
      return process.env.DISCORD_WEBHOOK_ADS;
  }
}

export async function notifyDiscord(
  content:  string,
  event?:   DiscordEvent,
  embed?:   DiscordEmbed,
): Promise<void> {
  try {
    const webhook = getWebhook(event);
    if (!webhook) {
      console.warn("[discord] webhook not configured for event: " + (event ?? "general"));
      return;
    }
    const body: Record<string, unknown> = { content };
    if (embed) {
      body.embeds = [{
        title:       embed.title,
        url:         embed.url,
        description: embed.description,
        color:       embed.color,
        fields:      embed.fields ?? [],
        footer:      embed.footer ? { text: embed.footer } : undefined,
        timestamp:   embed.timestamp ? new Date().toISOString() : undefined,
        thumbnail:   embed.thumbnail ?? undefined,
      }];
    }
    const res = await fetch(webhook, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    });
    if (!res.ok) {
      console.warn("[discord] delivery failed — event: " + (event ?? "general") + ", status: " + res.status);
    }
  } catch (err) {
    console.warn("[discord] unexpected error — event: " + (event ?? "general"), err);
  }
}

export async function notifyInternship(
  event: DiscordEvent,
  embed: DiscordEmbed,
): Promise<void> {
  return notifyDiscord("", event, { ...embed, timestamp: true });
}

const ROOM_EVENT: Record<string, DiscordEvent> = {
  general:   "office_general",
  dev:       "office_dev",
  marketing: "office_marketing",
  standups:  "office_standups",
  mentors:   "office_mentors",
};

export async function notifyOffice(
  room:  string,
  embed: DiscordEmbed,
): Promise<void> {
  const event = ROOM_EVENT[room] ?? "office_general";
  return notifyInternship(event, embed);
}

export async function notifyTix(
  event: DiscordEvent,
  embed: DiscordEmbed,
): Promise<void> {
  return notifyDiscord("", event, { ...embed, timestamp: true });
}

// ============================================================
// EOF META
// ============================================================
// File    : app/lib/discord.ts
// Version : v7
// Updated : 2026-12-28
//
// EXPORTS:
//   notifyDiscord, notifyInternship, notifyOffice, notifyTix
//   DiscordEvent, DiscordEmbed, DiscordField, DC
//
// NOT EXPORTED (removed v7):
//   discordPlatform — canonical home: app/lib/platforms/discord.ts
//
// AGENTS:
//   Discord — this file (v7)
// ============================================================
