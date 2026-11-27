import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, getCourse, evaluateEntry, entryNeedsExperience, matchCourses } from '../src/catalogue.mjs';

const checked = new Date('2026-11-27T12:00:00Z');
const base = { district: 'Nalanda', education: 10, interest: 'tailoring', minutes: 45, experience: null };
const tailor = getCourse('gulmohar');
const sportswear = getCourse('palash');
const repair = getCourse('neem');
const ids = list => list.map(course => course.id);

test('the three demo records link to distinct government qualifications', () => {
  assert.equal(courses.length, 3);
  assert.equal(new Set(courses.map(course => course.sourceUrl)).size, 3);
  assert.equal(getCourse('unknown'), undefined);
  for (const course of courses) {
    assert.ok(course.isDemoCentre);
    assert.match(course.sourceUrl, /^https:\/\/nqr\.gov\.in\/qualifications\/\d+$/);
    assert.ok(course.entryRoutes.length && course.minimumAge && course.officialTitle);
    assert.ok(course.centre.hi && course.title.hi && course.description.hi);
  }
});

test('results filter district, interest, travel time and register validity', () => {
  assert.deepEqual(ids(matchCourses(base, checked)), ['gulmohar', 'palash']);
  assert.deepEqual(ids(matchCourses({ ...base, district: ' नालंदा ', minutes: 20 }, checked)), ['gulmohar']);
  assert.deepEqual(ids(matchCourses({ ...base, interest: 'repair', minutes: 15 }, checked)), ['neem']);
  for (const overrides of [{ district: 'Patna' }, { minutes: 14 }, { minutes: null }, { interest: 'unlisted' }]) {
    assert.deepEqual(matchCourses({ ...base, ...overrides }, checked), []);
  }
  assert.deepEqual(ids(matchCourses({ ...base, minutes: Infinity }, checked)), ['gulmohar', 'palash']);
  const phoneProfile = { ...base, interest: 'repair' };
  assert.deepEqual(ids(matchCourses(phoneProfile, new Date('2027-05-30T12:00Z'))), ['neem']);
  assert.deepEqual(matchCourses(phoneProfile, new Date('2027-05-31T12:00Z')), []);
});

test('school completion alone can satisfy a listed route without work experience', () => {
  for (const course of courses) {
    assert.equal(evaluateEntry(course, base), 'meets');
    assert.equal(entryNeedsExperience(course, base), false);
    assert.equal(evaluateEntry(course, { ...base, age: course.minimumAge - 1 }), 'unmatched');
  }
});

test('tailoring preserves fractional experience, literacy and earlier skill qualifications', () => {
  const eighth = { education: 8, experience: null };
  assert.equal(entryNeedsExperience(tailor, eighth), true);
  assert.equal(evaluateEntry(tailor, eighth), 'check');
  assert.equal(evaluateEntry(tailor, { ...eighth, experience: 1.5 }), 'meets');
  assert.equal(evaluateEntry(tailor, { education: 5, experience: 6 }), 'meets');
  assert.equal(evaluateEntry(tailor, { education: 0, literate: true, experience: 7.5 }), 'meets');
  assert.equal(evaluateEntry(tailor, { education: 0, previousNsqfLevel: 2, experience: 0.5 }), 'meets');
  assert.equal(evaluateEntry(tailor, { education: 0, experience: 0 }), 'unmatched');
  assert.equal(evaluateEntry(tailor, { education: 0, experience: 0.5 }), 'check');
});

test('conflicting sportswear routes require confirmation even when the file threshold is met', () => {
  for (const [education, fileYears, recordYears] of [[5, 5, 7.5], [8, 2, 3], [9, 1, 1.5]]) {
    assert.equal(evaluateEntry(sportswear, { education, experience: fileYears }), 'check');
    assert.equal(evaluateEntry(sportswear, { education, experience: recordYears }), 'meets');
  }
  assert.equal(evaluateEntry(sportswear, { education: 8, experience: 0, twoYearNtcOrNacAfterClass8: true }), 'check');
  assert.equal(evaluateEntry(sportswear, { education: 0, previousNsqfLevel: 2.5, experience: 1.5 }), 'meets');
});

test('mobile repair alternatives preserve unknown qualifications and distinguish zero experience', () => {
  const eighth = { ...base, education: 8, interest: 'repair' };
  assert.equal(entryNeedsExperience(repair, eighth), true);
  assert.deepEqual(ids(matchCourses(eighth, checked)), ['neem']);
  assert.equal(evaluateEntry(repair, { ...eighth, experience: 3 }), 'meets');
  assert.equal(evaluateEntry(repair, { education: 5, experience: 1.5 }), 'check');
  assert.equal(evaluateEntry(repair, { education: 5, experience: 1.5, previousNsqfLevel: 2 }), 'meets');
  assert.deepEqual(matchCourses({ ...eighth, experience: 0 }, checked), []);
});
