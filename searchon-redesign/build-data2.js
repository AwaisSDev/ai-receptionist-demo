// Builds data.js from scraped searchon.me listings (jobs.json, data.json, more.json in the scratch dir)
const fs = require('fs'), S = process.argv[2];
const jobsRaw = JSON.parse(fs.readFileSync(S + '/jobs.json'));
const d = JSON.parse(fs.readFileSync(S + '/data.json'));
const more = JSON.parse(fs.readFileSync(S + '/more.json'));
const SNAP = Date.parse('2026-11-28T00:00:00Z'), DAY = 864e5;
const iso = t => new Date(t).toISOString().slice(0, 10);
function parse(c) {
  let t = [...c.t]; const r = { href: c.href, slug: c.href.split('/').pop().slice(0, 80), isNew: false, due: null };
  t = t.filter(s => {
    if (s === 'New') { r.isNew = true; return false; }
    if (/^Deadline /.test(s)) { r.due = iso(Date.parse(s.replace('Deadline ', '') + ' UTC')); return false; }
    if (/^Closes in/.test(s)) { r.due = iso(SNAP + parseInt(s.replace(/\D+/g, ''), 10) * DAY); return false; }
    return s !== 'Details' && !/^Rolling/.test(s) && !/^\d{1,2} \w{3} \d{4}$/.test(s);
  });
  const ti = t.findIndex(s => /^(Job|Internship|Scholarship|Fellowship \/ Exchange|Competition \/ Hackathon|Call for Papers|Certification)$/.test(s));
  if (ti > 0) t = t.slice(ti);
  const type = t[0];
  r.kind = /Internship/.test(type) ? 'Internship' : /Scholarship/.test(type) ? 'Scholarship' : /Fellowship/.test(type) ? 'Fellowship'
    : /Hackathon|Competition/.test(type) ? 'Hackathon' : /Paper/.test(type) ? 'Paper' : /Certification|Training/.test(type) ? 'Certification' : /Job/.test(type) ? 'Job' : 'Other';
  r.title = t[1]; const m = (t[2] || '').split(' · ');
  r.org = m[0]; r.mode = m.find(x => /^(On-site|Hybrid|Remote)$/.test(x)) || '';
  let loc = m.slice(1).filter(x => !/^(On-site|Hybrid|Remote)$/.test(x));
  if (loc.length > 1 && /^(United States|United Kingdom|Canada|China|Pakistan)$/.test(loc[loc.length - 1]) && loc[0].includes(',')) loc = loc.slice(0, -1);
  r.loc = loc.join(', ').replace(/, USA$/, '').replace(/, US$/, '');
  r.country = /United Kingdom|UK\b/.test(t[2]) ? 'United Kingdom' : /Canada|Ontario|Toronto/.test(t[2]) ? 'Canada' : /China/.test(t[2]) ? 'China' : /Saudi/.test(t[2]) ? 'Saudi Arabia' : /Pakistan/.test(t[2]) ? 'Pakistan' : 'United States';
  if (!r.mode && /remote|online/i.test(r.loc)) r.mode = 'Remote';
  r.desc = t[3] || '';
  r.salary = (r.desc.match(/\$[\d,]+(?:\s*(?:to|-)\s*\$[\d,]+)?(?:\/hour| per hour)?/) || [])[0] || null;
  const T = r.title;
  if (r.kind === 'Job') r.field = /Software|Backend|Security|QA|Aerospace Software/i.test(T) ? 'Software' : /Sales|Account|Product Manager|Capital|Retail/i.test(T) ? 'Business' : /Engineer/i.test(T) ? 'Engineering' : 'Business';
  return r;
}
const seen = new Map();
const add = arr => arr.forEach(c => { const r = parse(c); if (r.title && !seen.has(r.href)) seen.set(r.href, r); });
add(jobsRaw); ['internships', 'scholarships', 'fellowships', 'hackathons', 'papers', 'certs'].forEach(k => add(more[k] || []));
// keep the "new this week" ordering for anything in data.json first
const ITEMS = [...seen.values()];
ITEMS.forEach((it, i) => it.order = i);
const GUIDES = more.guides.map(g => ({ href: g.href, slug: g.href.split('/').pop(), cat: g.t[0], title: g.t[1], summary: g.t[2] || '', read: g.t.find(x => /^\d+ min read$/.test(x)) || '6 min read' }));
const FYP = more.fyp.map(f => ({ href: f.href, slug: f.href.split('/').pop(), field: f.t[0], level: f.t[1], title: f.t[2], summary: f.t[3] || '' }));
fs.writeFileSync('data.js', 'const ITEMS = ' + JSON.stringify(ITEMS) + ';\nconst GUIDES = ' + JSON.stringify(GUIDES) + ';\nconst FYP = ' + JSON.stringify(FYP) + ';\n');
const c = {}; ITEMS.forEach(i => c[i.kind] = (c[i.kind] || 0) + 1);
console.log(ITEMS.length, c, 'guides', GUIDES.length, 'fyp', FYP.length, (fs.statSync('data.js').size / 1024 | 0) + 'KB');
console.log(GUIDES.map(g => g.cat + ' | ' + g.read + ' | ' + g.title).join('\n'));
console.log([...new Set(ITEMS.map(i => i.org))].filter(o => !JSON.parse(fs.readFileSync('logos/domains.json'))[o]).join('\n'));
