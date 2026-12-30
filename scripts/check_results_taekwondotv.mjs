#!/usr/bin/env node
/**
 * Kontrollerar avgjorda uttagna tävlingar 2027 på taekwondo.tv via Firecrawl v2
 * och matchar mot svenskar som anmält sig i STU:s formulär (stu_landslag.anmalningar).
 * Resultaten sparas i stu_landslag.event_results (RLS: enbart Editor / Admin / SuperAdmin).
 *
 * Kräver miljövariabler:
 *   FIRECRAWL_API_KEY
 *   SUPABASE_SERVICE_ROLE_KEY
 * Valfria:
 *   SUPABASE_URL (default: https://herpjzolhsbeuirhyhqx.supabase.co)
 *   CHECK_EVENT_FILTER (substring för att bara kontrollera en specifik tävling)
 *   DRY_RUN=1 (skriver inte till Supabase)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVENTS_JSON = path.resolve(__dirname, '../Events/2027/events-2027.json');

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY || '';
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://herpjzolhsbeuirhyhqx.supabase.co').replace(/\/+$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const CHECK_EVENT_FILTER = (process.env.CHECK_EVENT_FILTER || '').trim().toLowerCase();
const DRY_RUN = process.env.DRY_RUN === '1';

if (!FIRECRAWL_API_KEY) {
  console.error('Saknar FIRECRAWL_API_KEY.');
  process.exit(1);
}
if (!SUPABASE_SERVICE_ROLE_KEY && !DRY_RUN) {
  console.error('Saknar SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const MONTHS = {
  jan: 0, januari: 0,
  feb: 1, februari: 1,
  mar: 2, mars: 2,
  apr: 3, april: 3,
  maj: 4, may: 4,
  jun: 5, juni: 5,
  jul: 6, juli: 6,
  aug: 7, augusti: 7,
  sep: 8, sept: 8, september: 8,
  okt: 9, oct: 9, oktober: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function normText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugKey(s) {
  return normText(s).replace(/\s+/g, '-').slice(0, 80);
}

function parseEndDate(dateStr, year = 2027) {
  if (!dateStr) return null;
  const s = String(dateStr).toLowerCase().replace(/[–—]/g, '-');
  // T.ex. "31 jan-1 feb", "19-21 feb", "5-7 mars", "25 sep"
  const m = s.match(/(?:\d+\s*[a-z]*\s*-\s*)?(\d{1,2})\s+([a-z]+)/);
  if (!m) return null;
  const day = Number(m[1]);
  const mon = MONTHS[m[2]];
  if (mon === undefined || !day) return null;
  return new Date(Date.UTC(year, mon, day, 23, 59, 59));
}

function athleteNameTokens(name) {
  return normText(name)
    .split(' ')
    .filter(t => t.length >= 2);
}

function athleteMatchesText(athleteName, text) {
  const toks = athleteNameTokens(athleteName);
  if (toks.length < 2) return false;
  const hay = normText(text);
  // Alla namn-tokens ska finnas i texten (hanterar både "Förnamn Efternamn" och "EFTERNAMN Förnamn")
  return toks.every(tok => hay.includes(tok));
}

async function firecrawlSearch(query) {
  const res = await fetch('https://api.firecrawl.dev/v2/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      limit: 5,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Firecrawl search HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  const list = data?.data?.web || data?.data || [];
  return Array.isArray(list) ? list : [];
}

async function firecrawlScrapeMarkdown(url) {
  const res = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url,
      formats: ['markdown'],
      waitFor: 2000,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Firecrawl scrape HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return data?.data?.markdown || '';
}

function parsePlacementFromContext(ctx) {
  const l = ctx.toLowerCase();
  if (/\b(1st|gold|1:a|place\s*1|#1\b|winner|guld)\b/.test(l)) return '1:a';
  if (/\b(2nd|silver|2:a|place\s*2|#2\b|finalist)\b/.test(l)) return '2:a';
  if (/\b(3rd|bronze|3:a|place\s*3|#3\b|brons)\b/.test(l)) return '3:a';
  if (/\bquarter[\s-]*final|kvartsfinal\b/.test(l)) return 'Kvartsfinal';
  if (/\bround of 16|åttondel\b/.test(l)) return 'Åttondel';
  if (/\bround of 32|sextondel\b/.test(l)) return 'Sextondel';
  return '';
}

function extractAthleteResultFromMarkdown(athleteName, markdown) {
  const lines = String(markdown || '').split('\n');
  const matchingLines = [];
  for (let i = 0; i < lines.length; i++) {
    if (athleteMatchesText(athleteName, lines[i])) {
      matchingLines.push({ idx: i, text: lines[i].trim() });
    }
  }
  if (matchingLines.length === 0) return null;

  let placement = '';
  let division = '';
  const matches = [];
  let wins = 0;

  // Försök extrahera division, placering och enkla matchrader runt varje träff
  for (const hit of matchingLines) {
    const ctxStart = Math.max(0, hit.idx - 4);
    const ctxEnd = Math.min(lines.length - 1, hit.idx + 2);
    const ctx = lines.slice(ctxStart, ctxEnd + 1).join(' | ');

    if (!placement) placement = parsePlacementFromContext(hit.text) || parsePlacementFromContext(ctx);

    // Leta närmaste rubrik ovanför för viktklass/division
    if (!division) {
      for (let j = hit.idx; j >= Math.max(0, hit.idx - 25); j--) {
        const divMatch = lines[j].match(/((?:cadet|junior|senior|u21|male|female|men|women|herrar|damer|boy|girl)[^|\n]{0,30}[+-]\d{2,3}\s*kg)/i);
        if (divMatch) {
          division = divMatch[1].trim();
          break;
        }
      }
    }

    // Matchrad med poäng t.ex. "2-0", "2:1", "W", "WIN"
    const scoreMatch = hit.text.match(/\b([0-2]\s*[-:]\s*[0-2])\b/);
    const isWinHint = /\b(win|won|w\b|seger|def\.|bt\.)/i.test(hit.text);
    const isLossHint = /\b(loss|lost|l\b|förlust)/i.test(hit.text);
    if (scoreMatch || isWinHint || isLossHint) {
      let won = null;
      if (isWinHint && !isLossHint) won = true;
      else if (isLossHint && !isWinHint) won = false;
      if (won === true) wins++;
      matches.push({
        round: '',
        opponent: '',
        score: scoreMatch ? scoreMatch[1].replace(/\s+/g, '') : '',
        won,
        raw: hit.text.slice(0, 180),
      });
    }
  }

  return {
    division,
    placement,
    wins,
    matches: matches.slice(0, 12),
    notes: `${matchingLines.length} träff(ar) på taekwondo.tv`,
  };
}

async function supabaseFetch(endpoint, options = {}) {
  const isJwt = SUPABASE_SERVICE_ROLE_KEY && !SUPABASE_SERVICE_ROLE_KEY.startsWith('sb_secret_');
  const authHeaders = isJwt
    ? { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
    : { apikey: SUPABASE_SERVICE_ROLE_KEY };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      ...authHeaders,
      'Accept-Profile': 'stu_landslag',
      'Content-Profile': 'stu_landslag',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Supabase ${endpoint} HTTP ${res.status}: ${txt.slice(0, 250)}`);
  }
  return res.status === 204 ? null : res.json();
}

async function loadRegisteredAthletes() {
  if (DRY_RUN && !SUPABASE_SERVICE_ROLE_KEY) return [];
  const rows = await supabaseFetch('anmalningar?select=form_slug,status,payload');
  const map = new Map();
  for (const r of rows || []) {
    const p = r.payload || {};
    const name = String(p.namn || '').trim();
    if (!name) continue;
    const key = normText(name);
    if (!map.has(key)) {
      map.set(key, {
        name,
        club: String(p.klubb || '').trim(),
        formSlugs: new Set(),
        selectedEvents: new Set(),
      });
    }
    const entry = map.get(key);
    if (r.form_slug) entry.formSlugs.add(r.form_slug);
    if (Array.isArray(p.tavlingar)) {
      p.tavlingar.forEach(ev => entry.selectedEvents.add(normText(ev)));
    }
  }
  return Array.from(map.values());
}

function loadPastEvents() {
  const data = JSON.parse(fs.readFileSync(EVENTS_JSON, 'utf8'));
  const today = new Date();
  const seen = new Map();
  for (const ch of data.championships || []) {
    for (const ev of ch.events || []) {
      const name = String(ev.name || '').trim();
      if (!name || ev.statusType === 'postponed') continue;
      if (CHECK_EVENT_FILTER && !normText(name).includes(normText(CHECK_EVENT_FILTER))) continue;
      const endDate = parseEndDate(ev.date, 2027);
      if (!CHECK_EVENT_FILTER && (!endDate || endDate >= today)) continue;
      const key = slugKey(name);
      if (!seen.has(key)) {
        seen.set(key, { key, name, date: ev.date || '', location: ev.location || '' });
      }
    }
  }
  return Array.from(seen.values());
}

async function upsertResults(rows) {
  if (!rows.length || DRY_RUN) return;
  await supabaseFetch('event_results?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  });
}

async function main() {
  const pastEvents = loadPastEvents();
  console.log(`Hittade ${pastEvents.length} avgjord(a) uttagna tävling(ar) att kontrollera.`);
  if (pastEvents.length === 0) {
    console.log('Inga uttagna tävlingar 2027 har genomförts ännu – inget att kontrollera på taekwondo.tv.');
    return;
  }

  const athletes = await loadRegisteredAthletes();
  console.log(`Läste ${athletes.length} unika anmälda utövare från stu_landslag.anmalningar.`);
  if (athletes.length === 0) {
    console.log('Inga anmälda utövare i formulären ännu.');
    return;
  }

  const resultsToSave = [];

  for (const ev of pastEvents) {
    console.log(`\n→ Kontrollerar: ${ev.name} (${ev.date})`);
    let searchHits = [];
    try {
      searchHits = await firecrawlSearch(`site:taekwondo.tv ${ev.name}`);
    } catch (err) {
      console.warn(`  Sökning misslyckades för ${ev.name}: ${err.message}`);
      continue;
    }

    const tvUrls = searchHits
      .map(h => h.url || '')
      .filter(u => u.includes('taekwondo.tv'))
      .slice(0, 3);

    if (tvUrls.length === 0) {
      console.log(`  Ingen sida hittades på taekwondo.tv för "${ev.name}".`);
      continue;
    }

    let combinedMd = '';
    let primaryUrl = tvUrls[0];
    for (const url of tvUrls) {
      try {
        console.log(`  Skrapar: ${url}`);
        const md = await firecrawlScrapeMarkdown(url);
        combinedMd += `\n\n--- SOURCE: ${url} ---\n` + md;
      } catch (err) {
        console.warn(`  Kunde inte skrapa ${url}: ${err.message}`);
      }
    }

    if (!combinedMd.trim()) {
      console.log(`  Tomt resultat från taekwondo.tv för ${ev.name}.`);
      continue;
    }

    let foundCount = 0;
    for (const a of athletes) {
      const parsed = extractAthleteResultFromMarkdown(a.name, combinedMd);
      if (parsed) {
        foundCount++;
        resultsToSave.push({
          id: `${ev.key}|${slugKey(a.name)}`,
          event_name: ev.name,
          event_date: ev.date,
          source_url: primaryUrl,
          athlete_name: a.name,
          form_slugs: Array.from(a.formSlugs),
          club: a.club,
          division: parsed.division,
          placement: parsed.placement,
          wins: parsed.wins,
          matches: parsed.matches,
          status: 'found',
          notes: parsed.notes,
          verified_at: new Date().toISOString(),
        });
      }
    }
    console.log(`  Matchade ${foundCount} anmäld(a) svensk(a) utövare på taekwondo.tv.`);
  }

  console.log(`\nSparar ${resultsToSave.length} resultatrad(er) till stu_landslag.event_results${DRY_RUN ? ' (DRY_RUN)' : ''}...`);
  await upsertResults(resultsToSave);
  console.log('Klar!');
}

main().catch(err => {
  console.error('Fel i check_results_taekwondotv.mjs:', err);
  process.exit(1);
});
