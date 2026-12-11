// Standalone validator for topic JSON files — mirrors src/content.config.ts constraints
// Run: bun run scripts/validate-topics.mjs
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const GRADES = new Set(['year-4', 'year-5', 'year-6']);
const SUBJECTS = new Set([
  'mathematics', 'basic-science', 'english-studies',
  'national-values', 'quantitative-aptitude', 'verbal-aptitude',
]);
const P1 = new Set(['mathematics', 'basic-science', 'english-studies', 'national-values']);
const P2 = new Set(['quantitative-aptitude', 'verbal-aptitude']);
const TERMS = new Set(['term-1', 'term-2', 'term-3']);

function walk(dir) {
  let out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (f.endsWith('.json')) out.push(p);
  }
  return out;
}

const files = walk('src/content/topics');
const errors = [];
const bySubject = {};

for (const path of files) {
  const rel = path.replace(/\\/g, '/');
  const name = rel.split('/').pop();
  let j;
  try {
    j = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    errors.push(`${rel}: INVALID JSON — ${e.message}`);
    continue;
  }
  const E = (m) => errors.push(`${rel}: ${m}`);

  if (name !== `${j.slug}.json`) E(`slug "${j.slug}" does not match filename "${name}"`);
  if (!GRADES.has(j.grade)) E(`bad grade: ${j.grade}`);
  if (!SUBJECTS.has(j.subject)) E(`bad subject: ${j.subject}`);
  if (!TERMS.has(j.term)) E(`bad term: ${j.term}`);
  const correctPaper = P1.has(j.subject) ? 'paper-1' : 'paper-2';
  if (j.paper !== correctPaper) E(`expected ${correctPaper} for ${j.subject}, got ${j.paper}`);
  if (j.paper === 'paper-1' && P2.has(j.subject)) E(`paper-1 not allowed for ${j.subject}`);

  const ids = new Set();
  if (!Array.isArray(j.flashcards) || j.flashcards.length < 1) E('flashcards must have >= 1');
  for (const c of j.flashcards ?? []) {
    if (!c.id || !c.front || !c.back || !c.tag) E(`flashcard missing field: ${JSON.stringify(c).slice(0, 80)}`);
    if (c.id && ids.has(c.id)) E(`duplicate id: ${c.id}`);
    ids.add(c.id);
  }
  if (!Array.isArray(j.questions) || j.questions.length < 1) E('questions must have >= 1');
  for (const q of j.questions ?? []) {
    if (!q.id || !q.prompt || !q.explanation) E(`question missing field: ${q.id ?? '?'}`);
    if (!Array.isArray(q.options) || q.options.length !== 4) E(`${q.id ?? '?'}: options must have exactly 4`);
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) E(`${q.id ?? '?'}: correctIndex must be 0-3`);
    if (q.id && ids.has(q.id)) E(`duplicate id: ${q.id}`);
    ids.add(q.id);
  }

  (bySubject[j.subject] ??= { files: 0, questions: 0 });
  bySubject[j.subject].files++;
  bySubject[j.subject].questions += j.questions.length;
}

console.log(`Checked ${files.length} topic files.\n`);
console.log('Per-subject question counts:');
let allMet = true;
for (const [s, { files: n, questions: q }] of Object.entries(bySubject).sort()) {
  const met = q >= 100 ? '✅' : '⏳';
  if (q < 100) allMet = false;
  console.log(`  ${met} ${s}: ${q} questions in ${n} topics`);
}
console.log('');
if (errors.length) {
  console.log(`SCHEMA/INTEGRITY ERRORS (${errors.length}):`);
  for (const e of errors) console.log('  ❌ ' + e);
  process.exit(1);
} else {
  console.log('✅ No schema or integrity errors.');
  if (!allMet) console.log('⏳ Some subjects still below 100 questions (agents still writing).');
}
