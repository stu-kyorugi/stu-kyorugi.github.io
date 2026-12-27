#!/usr/bin/env node
/**
 * Uppdaterar Events/2027/events-2027.json dagligen mot SimplyCompete via Firecrawl API.
 * Kräver miljövariabeln FIRECRAWL_API_KEY.
 *
 * Körning:
 *   FIRECRAWL_API_KEY=... node scripts/update_events_2027.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.FIRECRAWL_API_KEY;
if (!API_KEY) {
  console.error('Saknar FIRECRAWL_API_KEY – avbryter utan ändringar.');
  process.exit(1);
}

const DATA_PATH = path.resolve(process.cwd(), 'Events/2027/events-2027.json');
const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

// Samla unika SimplyCompete eventId:n
const eventIds = new Set();
for (const ch of data.championships || []) {
  for (const ev of ch.events || []) {
    if (ev.simplyCompeteId) eventIds.add(ev.simplyCompeteId);
  }
}

const jsScript = `
  (async () => {
    const targetIds = ${JSON.stringify(Array.from(eventIds))};
    const evList = [];
    for (let p = 1; p <= 5; p++) {
      const r = await fetch('/events/eventList?da=true&eventType=All&invitationStatus=all&isArchived=false&itemsPerPage=200&pageNumber=' + p);
      if (!r.ok) break;
      const j = await r.json();
      const rows = j?.data?.event || [];
      evList.push(...rows);
      if (evList.length >= (j?.data?.eventCount || 0) || rows.length === 0) break;
    }
    const byId = new Map(evList.map(e => [e.eventId || e.id, e]));
    const result = {};
    for (const id of targetIds) {
      const meta = byId.get(id);
      if (!meta) {
        result[id] = { found: false };
        continue;
      }
      const name = String(meta.eventName || meta.name || '');
      const athleteCount = Number(meta.athleteCount || 0);
      const postponed = /postponed/i.test(name);
      const entry = {
        found: true,
        name,
        athleteCount,
        postponed,
        counts: { cadet: 0, junior: 0, senior: 0, coach: 0 },
        swe: []
      };
      if (athleteCount > 0) {
        const seen = new Set();
        let lastStatus = null;
        let lastErr = null;
        let expectedTotal = athleteCount;
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        for (let p = 0; p <= 40; p++) {
          const url = 'https://worldtkd.simplycompete.com/events/getEventParticipant?eventId=' + encodeURIComponent(id) + '&isHideUnpaidEntries=false&pageNo=' + p;
          let r = null;
          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              r = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
              lastStatus = r.status;
              if (r.ok) {
                lastErr = null;
                break;
              }
              lastErr = 'HTTP ' + r.status;
              if ((r.status === 403 || r.status === 429 || r.status >= 500) && attempt < 2) {
                await sleep(1000 * (attempt + 1));
                continue;
              }
              break;
            } catch (e) {
              lastErr = 'Fetch error: ' + String(e);
              if (attempt < 2) {
                await sleep(1000 * (attempt + 1));
                continue;
              }
              break;
            }
          }
          if (!r || !r.ok) break;
          let j;
          try {
            j = await r.json();
          } catch (e) {
            lastErr = 'JSON parse error: ' + String(e);
            break;
          }
          const d = j?.data?.data || {};
          if (typeof d.participantTotalCount === 'number' && d.participantTotalCount > 0) {
            expectedTotal = d.participantTotalCount;
          }
          const rows = d.participantList || [];
          if (p > 0 && rows.length === 0) break;
          for (const x of rows) {
            const key = (x.userId || '') + '|' + (x.divisionId || '') + '|' + (x.subeventId || '');
            if (seen.has(key)) continue;
            seen.add(key);
            const se = String(x.subeventName || '');
            let cls = 'coach';
            if (/cadet/i.test(se)) cls = 'cadet';
            else if (/junior/i.test(se)) cls = 'junior';
            else if (/senior/i.test(se)) cls = 'senior';
            entry.counts[cls] = (entry.counts[cls] || 0) + 1;
            const lic = String(x.wtfLicenseId || '');
            const cty = String(x.country || '');
            if (lic.toUpperCase().startsWith('SWE-') || /^sweden$/i.test(cty)) {
              entry.swe.push({
                name: ((x.preferredFirstName || '') + ' ' + (x.preferredLastName || '')).trim(),
                license: lic,
                club: x.teamName || x.clubName || '',
                division: x.divisionName || '',
                cls
              });
            }
          }
          if (seen.size >= expectedTotal) break;
          await sleep(300);
        }
        entry.expectedTotal = expectedTotal;
        entry.fetchedTotal = seen.size;
        entry.lastStatus = lastStatus;
        entry.lastErr = lastErr;
        entry.complete = !lastErr && seen.size >= expectedTotal;
        if (entry.complete && seen.size > 0) entry.athleteCount = seen.size;
      } else {
        entry.expectedTotal = 0;
        entry.fetchedTotal = 0;
        entry.complete = true;
      }
      result[id] = entry;
    }
    return JSON.stringify(result);
  })()
`;

async function run() {
  console.log(`Hämtar SimplyCompete-data för ${eventIds.size} tävlingar via Firecrawl…`);
  const resp = await fetch('https://api.firecrawl.dev/v2/scrape', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      url: 'https://worldtkd.simplycompete.com/events?eventType=All&invitationStatus=all&da&isArchived=false&pageNumber=1&itemsPerPage=12',
      formats: ['html'],
      actions: [
        { type: 'wait', milliseconds: 4000 },
        { type: 'executeJavascript', script: jsScript }
      ]
    })
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Firecrawl API fel (${resp.status}): ${txt.slice(0, 400)}`);
  }

  const payload = await resp.json();
  const jsResults = payload?.data?.actions?.javascriptReturns || [];
  const raw = jsResults.length ? jsResults[jsResults.length - 1].value : null;
  if (!raw) {
    throw new Error('Inget resultat från executeJavascript i Firecrawl-svaret.');
  }

  const fetched = typeof raw === 'string' ? JSON.parse(raw) : raw;
  console.log('Sammanfattning från SimplyCompete:', JSON.stringify(
    Object.fromEntries(Object.entries(fetched).filter(([, v]) => v.athleteCount > 0 || v.postponed)),
    null,
    2
  ));

  for (const ch of data.championships || []) {
    const age = ch.ageClass; // cadet | junior | senior | u21
    for (const ev of ch.events || []) {
      if (!ev.simplyCompeteId) continue;
      const info = fetched[ev.simplyCompeteId];
      if (!info || !info.found) continue;

      if (info.postponed) {
        ev.status = 'Uppskjuten (POSTPONED)';
        ev.statusType = 'postponed';
      } else if (info.athleteCount > 0) {
        ev.status = 'Anmälan öppen';
        ev.statusType = 'open';
      } else {
        ev.status = 'Upplagd (0 anmälda)';
        ev.statusType = 'pending';
      }

      // Strikt skydd: skriv INTE över befintliga siffror eller SWE-listor vid ofullständig hämtning (t.ex. HTTP 403 mitt i paginering)
      if (!info.complete) {
        console.warn(`Varning: ofullständig hämtning för ${ev.name} (fetched=${info.fetchedTotal}/${info.expectedTotal}, err=${info.lastErr || info.lastStatus}). Behåller tidigare verifierad data.`);
        continue;
      }

      ev.registeredTotal = info.athleteCount;

      if (age === 'cadet') {
        ev.registeredInClass = info.counts.cadet || 0;
        ev.swedishInClass = info.swe
          .filter(s => s.cls === 'cadet')
          .map(({ cls, ...rest }) => rest);
      } else if (age === 'junior') {
        ev.registeredInClass = info.counts.junior || 0;
        ev.swedishInClass = info.swe
          .filter(s => s.cls === 'junior')
          .map(({ cls, ...rest }) => rest);
      } else if (age === 'senior') {
        ev.registeredInClass = info.counts.senior || 0;
        ev.swedishInClass = info.swe
          .filter(s => s.cls === 'senior')
          .map(({ cls, ...rest }) => rest);
      } else if (age === 'u21') {
        ev.registeredInClass = (info.counts.senior || 0) + (info.counts.junior || 0);
        ev.swedishInClass = info.swe
          .filter(s => s.cls === 'senior' || s.cls === 'junior')
          .map(({ cls, ...rest }) => ({
            ...rest,
            division: `${cls === 'senior' ? 'Senior' : 'Junior'} ${rest.division}`.trim()
          }));
      }
    }
  }

  data.lastVerified = new Date().toISOString();
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Klart! Uppdaterade ${DATA_PATH} (${data.lastVerified}).`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
