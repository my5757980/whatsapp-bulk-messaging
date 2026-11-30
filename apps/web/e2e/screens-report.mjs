// Feature 012 (T087): the screen check's findings for every screen, as annotations on the CI
// run, so the list of what is left shows on the run page. GitHub shows at most 10 warnings per step, so
// the areas are grouped into nine warnings plus one summary notice. Run from apps/web.
import { existsSync, readFileSync } from 'node:fs';

const FILE = 'screens/problems.ndjson';
const escape = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

if (!existsSync(FILE)) {
  console.log('::notice title=Screen check::No problems on any screen.');
  process.exit(0);
}

// One row per screen: a retried screen appends its findings again, and the last attempt counts.
const rows = [
  ...new Map(
    readFileSync(FILE, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .map((row) => [row.path, row]),
  ).values(),
];
const byArea = new Map();
for (const row of rows) byArea.set(row.area, [...(byArea.get(row.area) ?? []), row]);
const areas = [...byArea.keys()].sort();
console.log(`::notice title=Screen check::${escape(`${rows.length} screens have problems, in ${areas.length} areas: ${areas.join(', ')}`)}`);

const groups = Array.from({ length: Math.min(9, areas.length) }, () => []);
areas.forEach((area, i) => groups[i % groups.length].push(area));
for (const group of groups) {
  const text = group
    .flatMap((area) => byArea.get(area).map((row) => `${row.path} [${row.pattern}] (${row.problems.length}): ${row.problems.slice(0, 12).join(' | ')}`))
    .join('\n');
  console.log(`::warning title=Screens: ${group.join(', ')}::${escape(text.slice(0, 7000))}`);
}
