import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { arch, platform } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { evaluateEntry, matchCourses } from './src/catalogue.mjs';

const project = dirname(fileURLToPath(import.meta.url));
const registerDate = new Date('2026-11-27T12:00:00Z');
const startingProfile = {
  district: 'Nalanda', education: 10, interest: 'tailoring', minutes: 30, experience: null,
};

// Expected centre IDs, order and academic-route decisions are hand-labelled.
// The date fixes the register snapshot so these cases can be rerun after records expire.
function scenario(label, changes, expected) {
  return { label, profile: { ...startingProfile, ...changes }, expected };
}

export const decisionCases = [
  scenario('Class 10 learner with half an hour for tailoring', {}, ['gulmohar:meets']),
  scenario('Exactly 20 minutes to the tailoring centre', { minutes: 20 }, ['gulmohar:meets']),
  scenario('One minute short of the nearest tailoring centre', { minutes: 19 }, []),
  scenario('Both tailoring centres fit, closer one first', { minutes: 40 }, ['gulmohar:meets', 'palash:meets']),
  scenario('The farther course is one minute beyond the limit', { minutes: 39 }, ['gulmohar:meets']),
  scenario('Exactly 15 minutes for smartphone repair', { interest: 'repair', minutes: 15 }, ['neem:meets']),
  scenario('The mobile repair journey is too long', { interest: 'repair', minutes: 14 }, []),
  scenario('Different district with the same interests', { district: 'Patna' }, []),
  scenario('Nalanda written in Hindi', { district: 'नालंदा' }, ['gulmohar:meets']),
  scenario('District not yet supplied', { district: null }, []),
  scenario('Travel limit not yet supplied', { minutes: null }, []),
  scenario('Unlisted training interest', { interest: 'farming' }, []),
  scenario('17-year-old can consider sportswear but is too young for Tailor', { age: 17, minutes: 40 }, ['palash:meets']),
  scenario('At the minimum age for sportswear', { age: 15, minutes: 40 }, ['palash:meets']),
  scenario('Below minimum age for smartphone repair', { age: 16, interest: 'repair' }, []),
  scenario('At the minimum age for smartphone repair', { age: 17, interest: 'repair' }, ['neem:meets']),
  scenario('Class 8, repair experience unknown', { education: 8, interest: 'repair' }, ['neem:check']),
  scenario('Class 8, zero repair experience', { education: 8, interest: 'repair', experience: 0 }, []),
  scenario('Class 8, three years of repair experience', { education: 8, interest: 'repair', experience: 3 }, ['neem:meets']),
  scenario('Prior relevant Level 2 and 18 months in repair', {
    education: 5, interest: 'repair', previousNsqfLevel: 2, experience: 1.5,
  }, ['neem:meets']),
  scenario('Prior qualification unknown with 18 months in repair', {
    education: 5, interest: 'repair', experience: 1.5,
  }, ['neem:check']),
  scenario('Class 8 with 18 months of tailoring experience', { education: 8, experience: 1.5 }, ['gulmohar:meets']),
  scenario('Sportswear sources disagree for Class 9 and one year', {
    education: 9, experience: 1, minutes: 40,
  }, ['gulmohar:meets', 'palash:check']),
  scenario('Literacy and seven and a half years of tailoring', {
    education: 0, literate: true, experience: 7.5,
  }, ['gulmohar:meets']),
];

export function checkDecision(item) {
  const result = matchCourses(item.profile, registerDate);
  assert.deepEqual(result.map(course => course.id + ':' + evaluateEntry(course, item.profile)), item.expected, item.label);
}

function javascriptFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return javascriptFiles(path);
    return /\.(?:js|mjs|cjs)$/i.test(entry.name) ? [path] : [];
  });
}

function measureJavascript() {
  const dist = join(project, 'dist');
  const built = existsSync(join(dist, 'index.html'));
  const paths = javascriptFiles(built ? dist : join(project, 'src'));
  const serviceWorker = join(project, 'sw.js');
  if (!built && existsSync(serviceWorker)) paths.push(serviceWorker);
  const files = paths.sort().map(path => ({
    file: relative(project, path).replaceAll('\\', '/'), bytes: readFileSync(path).length,
  }));
  const languagePacks = files.filter(item => item.file.includes('/locales/'));
  const onDemandBytes = languagePacks.reduce((sum, item) => sum + item.bytes, 0);
  const bytes = files.reduce((sum, item) => sum + item.bytes, 0);
  return {
    measured: built ? 'Local JavaScript files in dist' : 'Local app modules and service worker; build output unavailable',
    bytes,
    coreJavascriptBytes: bytes - onDemandBytes,
    onDemandLanguageBytes: onDemandBytes,
    languagePackCount: languagePacks.length,
    files,
  };
}

function benchmark() {
  decisionCases.forEach(checkDecision);
  const warmupCycles = 250;
  const measuredBatches = 31;
  const cyclesPerBatch = 1000;
  const perBatch = decisionCases.length * cyclesPerBatch;
  // Keep a checksum so the benchmark uses each lookup result.
  function lookupCycles(cycles) {
    let count = 0;
    for (let cycle = 0; cycle < cycles; cycle++) {
      for (const item of decisionCases) count += matchCourses(item.profile, registerDate).length;
    }
    return count;
  }

  lookupCycles(warmupCycles);
  const elapsedMicroseconds = [];
  let checksum = 0;
  const startCpu = process.cpuUsage();
  for (let batch = 0; batch < measuredBatches; batch++) {
    const start = performance.now();
    checksum += lookupCycles(cyclesPerBatch);
    elapsedMicroseconds.push((performance.now() - start) * 1000 / perBatch);
  }
  const cpu = process.cpuUsage(startCpu);
  const decisions = measuredBatches * perBatch;
  const sorted = elapsedMicroseconds.sort((a, b) => a - b);
  const rounded = value => Number(value.toFixed(3));
  const expectedCourses = decisionCases.reduce((sum, item) => sum + item.expected.length, 0);
  assert.equal(checksum, expectedCourses * measuredBatches * cyclesPerBatch);
  const labels = decisionCases.flatMap(item => item.expected);
  return {
    runtime: process.version + ' / ' + platform() + ' / ' + arch(),
    snapshot: registerDate.toISOString().slice(0, 10),
    labelledScenariosPassed: decisionCases.length,
    expected: {
      scenariosWithNoResults: decisionCases.filter(item => !item.expected.length).length,
      confirmedEducationExperienceRoutes: labels.filter(label => label.endsWith(':meets')).length,
      routesRequiringConfirmation: labels.filter(label => label.endsWith(':check')).length,
    },
    timing: {
      warmupDecisions: decisionCases.length * warmupCycles, measuredBatches, perBatch, measuredDecisions: decisions,
      meanProcessCpuMicrosecondsPerLookup: rounded((cpu.user + cpu.system) / decisions),
      medianBatchMeanElapsedMicrosecondsPerLookup: rounded(sorted[Math.floor(sorted.length / 2)]),
      p95BatchMeanElapsedMicrosecondsPerLookup: rounded(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    },
    javascript: measureJavascript(),
    scope: 'Timings cover local matchCourses lookups on three sample centres. Byte counts cover uncompressed local JS assets. Speech recognition, playback, network transfer, phone energy and learner outcomes are unmeasured.',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(JSON.stringify(benchmark(), null, 2));
}
