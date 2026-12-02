#!/usr/bin/env node
/**
 * Seeds polished, international showcase demo events (with unlimited generations)
 * and optionally removes legacy local test events.
 *
 * Usage:
 *   node scripts/seed-demos.mjs                   # local .data/db.json (+ Supabase if configured)
 *   node scripts/seed-demos.mjs --target local    # local .data/db.json only
 *   node scripts/seed-demos.mjs --target supabase # Supabase only
 *   node scripts/seed-demos.mjs --keep-tests      # keep legacy test slugs
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProxyAgent, setGlobalDispatcher } from 'undici';

const proxyUrl =
  process.env.HTTPS_PROXY ||
  process.env.https_proxy ||
  process.env.HTTP_PROXY ||
  process.env.http_proxy;
if (proxyUrl) setGlobalDispatcher(new ProxyAgent(proxyUrl));

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(HERE, '..');
const ENV_PATH = resolve(APP_ROOT, '.env.local');
const DATA_DIR = resolve(APP_ROOT, '.data');
const DB_FILE = resolve(DATA_DIR, 'db.json');
const TOKEN_FILE = resolve(APP_ROOT, '.supabase-token');

const LEGACY_TEST_SLUGS = ['spring-brand-2026', 'browser-test-1118'];

const NOW = new Date().toISOString();

const DEMO_EVENTS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    slug: 'product-hunt-launch',
    name: 'Product Hunt Launch Day',
    subtitle: 'Create your maker badge avatar in seconds — unlimited HD PNG exports.',
    description: 'Official launch showcase for AvatarFlow. Pick a commercial-safe CC0 style, fine-tune traits, and export a 1024px branded avatar.',
    status: 'active',
    startsAt: null,
    endsAt: null,
    generationLimit: null,
    createdAt: NOW,
    updatedAt: NOW,
    theme: {
      logoUrl: null,
      primaryColor: '#16181D',
      secondaryColor: '#C8F056',
      backgroundColor: '#F7F8F5',
      avatarBackground: '#F4F7EA',
      borderEnabled: true,
      borderColor: '#16181D',
      borderWidth: 10,
      stickerEnabled: true,
      stickerText: 'LAUNCH DAY 2026',
      instructions: 'Pick a style, randomize or fine-tune your look, then download a 1024px PNG ready for X, Product Hunt, or Slack.',
      contact: '',
    },
    styles: [
      { styleName: 'notionists', styleOptions: {}, sortOrder: 0 },
      { styleName: 'lorelei', styleOptions: {}, sortOrder: 1 },
      { styleName: 'open-peeps', styleOptions: {}, sortOrder: 2 },
      { styleName: 'pixel-art', styleOptions: {}, sortOrder: 3 },
      { styleName: 'thumbs', styleOptions: {}, sortOrder: 4 },
      { styleName: 'cats', styleOptions: {}, sortOrder: 5 },
    ],
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    slug: 'devconf-global-2026',
    name: 'DevConf Global 2026',
    subtitle: 'Developer conference attendee avatar booth with pixel & vector styles.',
    description: 'Demo campaign tailored for developer conferences, hackathons, and open-source summits.',
    status: 'active',
    startsAt: null,
    endsAt: null,
    generationLimit: null,
    createdAt: NOW,
    updatedAt: NOW,
    theme: {
      logoUrl: null,
      primaryColor: '#1E3A8A',
      secondaryColor: '#38BDF8',
      backgroundColor: '#F0F6FF',
      avatarBackground: '#EFF6FF',
      borderEnabled: true,
      borderColor: '#1E3A8A',
      borderWidth: 10,
      stickerEnabled: true,
      stickerText: 'DEVCONF 2026',
      instructions: 'Generate your DevConf attendee avatar for GitHub, Discord, and conference badges.',
      contact: '',
    },
    styles: [
      { styleName: 'pixel-art', styleOptions: {}, sortOrder: 0 },
      { styleName: 'pixel-art-neutral', styleOptions: {}, sortOrder: 1 },
      { styleName: 'notionists', styleOptions: {}, sortOrder: 2 },
      { styleName: 'shapes', styleOptions: {}, sortOrder: 3 },
      { styleName: 'gaze', styleOptions: {}, sortOrder: 4 },
      { styleName: 'glass', styleOptions: {}, sortOrder: 5 },
    ],
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    slug: 'acme-team-offsite',
    name: 'Acme Brand Offsite',
    subtitle: 'Warm, cohesive avatars for team onboarding, Slack workspaces, and annual offsites.',
    description: 'Demo campaign showing how brand marketing and people teams give every teammate a matching avatar in minutes.',
    status: 'active',
    startsAt: null,
    endsAt: null,
    generationLimit: null,
    createdAt: NOW,
    updatedAt: NOW,
    theme: {
      logoUrl: null,
      primaryColor: '#C2410C',
      secondaryColor: '#FDBA74',
      backgroundColor: '#FFFBF5',
      avatarBackground: '#FFF7ED',
      borderEnabled: true,
      borderColor: '#C2410C',
      borderWidth: 10,
      stickerEnabled: true,
      stickerText: 'ACME TEAM',
      instructions: 'Mint your on-brand team avatar for Slack, Notion, and our annual offsite directory.',
      contact: '',
    },
    styles: [
      { styleName: 'open-peeps', styleOptions: {}, sortOrder: 0 },
      { styleName: 'lorelei', styleOptions: {}, sortOrder: 1 },
      { styleName: 'clay', styleOptions: {}, sortOrder: 2 },
      { styleName: 'dogs', styleOptions: {}, sortOrder: 3 },
      { styleName: 'cats', styleOptions: {}, sortOrder: 4 },
      { styleName: 'critters', styleOptions: {}, sortOrder: 5 },
    ],
  },
];

function parseArgs(argv) {
  const out = { target: 'all', keepTests: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--target' && argv[i + 1]) out.target = argv[++i];
    else if (argv[i] === '--keep-tests') out.keepTests = true;
  }
  return out;
}

function parseEnv(filePath) {
  const out = {};
  if (!existsSync(filePath)) return out;
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx < 1) continue;
    out[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return out;
}

function seedLocal(keepTests) {
  let db = { events: [], analytics: [], generations: [], dedupe: {} };
  if (existsSync(DB_FILE)) {
    try {
      db = JSON.parse(readFileSync(DB_FILE, 'utf8'));
    } catch {
      db = { events: [], analytics: [], generations: [], dedupe: {} };
    }
  }
  const removedIds = new Set();
  if (!keepTests) {
    db.events = (db.events || []).filter((e) => {
      if (LEGACY_TEST_SLUGS.includes(e.slug)) {
        removedIds.add(e.id);
        return false;
      }
      return true;
    });
    db.analytics = (db.analytics || []).filter((a) => !removedIds.has(a.eventId));
    db.generations = (db.generations || []).filter((g) => !removedIds.has(g.eventId));
  }

  for (const demo of DEMO_EVENTS) {
    const idx = db.events.findIndex((e) => e.slug === demo.slug);
    if (idx >= 0) {
      db.events[idx] = { ...demo, id: db.events[idx].id, createdAt: db.events[idx].createdAt, updatedAt: NOW };
    } else {
      db.events.push(demo);
    }
  }

  mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${randomUUID()}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  renameSync(tmp, DB_FILE);
  console.log(`[seed-demos] Local DB updated: ${DEMO_EVENTS.length} demo events ready (removed ${removedIds.size} test events).`);
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function seedSupabaseViaRest(url, serviceKey, keepTests) {
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  if (!keepTests) {
    for (const slug of LEGACY_TEST_SLUGS) {
      const del = await fetch(`${url}/rest/v1/events?slug=eq.${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers,
      });
      if (!del.ok) throw new Error(`DELETE ${slug}: HTTP ${del.status}`);
    }
  }

  for (const demo of DEMO_EVENTS) {
    const res = await fetch(`${url}/rest/v1/events?on_conflict=slug`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        slug: demo.slug,
        name: demo.name,
        subtitle: demo.subtitle,
        description: demo.description,
        status: demo.status,
        starts_at: demo.startsAt,
        ends_at: demo.endsAt,
        generation_limit: demo.generationLimit,
        theme: demo.theme,
        styles: demo.styles,
        updated_at: NOW,
      }),
    });
    if (!res.ok) throw new Error(`UPSERT ${demo.slug}: HTTP ${res.status} ${(await res.text()).slice(0, 160)}`);
  }
  console.log(`[seed-demos] Supabase REST updated: ${DEMO_EVENTS.length} demo events ready.`);
}

async function seedSupabaseViaMgmtApi(projectRef, token, keepTests) {
  const statements = [];
  if (!keepTests) {
    const list = LEGACY_TEST_SLUGS.map(sqlLiteral).join(', ');
    statements.push(`DELETE FROM public.events WHERE slug IN (${list});`);
  }
  for (const demo of DEMO_EVENTS) {
    statements.push(`
      INSERT INTO public.events (slug, name, subtitle, description, status, starts_at, ends_at, generation_limit, theme, styles, updated_at)
      VALUES (
        ${sqlLiteral(demo.slug)},
        ${sqlLiteral(demo.name)},
        ${sqlLiteral(demo.subtitle)},
        ${sqlLiteral(demo.description)},
        ${sqlLiteral(demo.status)},
        NULL,
        NULL,
        NULL,
        ${sqlLiteral(JSON.stringify(demo.theme))}::jsonb,
        ${sqlLiteral(JSON.stringify(demo.styles))}::jsonb,
        now()
      )
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        subtitle = EXCLUDED.subtitle,
        description = EXCLUDED.description,
        status = EXCLUDED.status,
        starts_at = NULL,
        ends_at = NULL,
        generation_limit = NULL,
        theme = EXCLUDED.theme,
        styles = EXCLUDED.styles,
        updated_at = now();
    `);
  }

  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: statements.join('\n') }),
  });
  if (!res.ok) {
    throw new Error(`Management API SQL HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  console.log(`[seed-demos] Supabase Management API updated: ${DEMO_EVENTS.length} demo events ready.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = { ...parseEnv(ENV_PATH), ...process.env };

  if (args.target === 'local' || args.target === 'all') {
    seedLocal(args.keepTests);
  }

  if (args.target === 'supabase' || args.target === 'all') {
    const url = env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    const projectRef = env.SUPABASE_PROJECT_REF;
    const token = (env.SUPABASE_ACCESS_TOKEN || (existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, 'utf8') : '')).trim();

    if (!url || !serviceKey) {
      if (args.target === 'supabase') {
        console.error('[seed-demos] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
        process.exit(1);
      }
      return;
    }

    try {
      await seedSupabaseViaRest(url, serviceKey, args.keepTests);
    } catch (restErr) {
      console.warn(`[seed-demos] Supabase REST failed (${restErr.message}); trying Management API...`);
      if (projectRef && token) {
        await seedSupabaseViaMgmtApi(projectRef, token, args.keepTests);
      } else if (args.target === 'supabase') {
        throw restErr;
      } else {
        console.warn('[seed-demos] Skipped Supabase sync (set SUPABASE_ACCESS_TOKEN or run from a network that reaches *.supabase.co).');
      }
    }
  }
}

main().catch((err) => {
  console.error('[seed-demos] ERROR:', err?.message || err);
  process.exit(1);
});
