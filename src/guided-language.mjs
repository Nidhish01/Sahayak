import { getCourse, courses } from './catalogue.mjs';
import { courseText, firstAlias, format } from './languages.mjs';

const canonical = {
  tailor: 'tailoring', repair: 'phone repair', districtName: 'Nalanda', classWord: 'class',
  minute: 'minutes', hour: 'hours', half: '30 minutes', yes: 'yes', no: 'no',
  next: 'next', repeat: 'repeat', compare: 'compare', choose: 'choose', end: 'end',
  restart: 'restart', skip: 'skip', none: 'none',
};
const lexicons = new WeakMap();
const numberBlocks = [0x0660,0x06f0,0x0966,0x09e6,0x0a66,0x0ae6,0x0b66,0x0be6,
  0x0c66,0x0ce6,0x0d66,0x1c50,0xabf0];
function standardDigits(text) {
  return text.replace(/\p{Nd}/gu, digit => {
    const value = digit.codePointAt(0);
    const zero = numberBlocks.find(base => value >= base && value <= base + 9);
    return zero === undefined ? digit : String(value - zero);
  });
}
function clean(text) {
  return standardDigits(text.normalize('NFKC')).toLowerCase()
    .replace(/[\u0640\u064b-\u065f\u0670\u200c\u200d]/g, '').trim();
}
function dictionary(pack) {
  if (lexicons.has(pack)) return lexicons.get(pack);
  const words = new Map();
  function add(aliases, value) {
    for (const alias of aliases.split('|')) {
      const word = clean(alias);
      if (word && !words.has(word)) words.set(word, value);
    }
  }
  for (const [key, value] of Object.entries(canonical)) add(pack.terms[key], value);
  for (const [index, id] of ['gulmohar', 'palash', 'neem'].entries()) add(pack.courses[index][0], id);
  for (const [number, aliases] of Object.entries(pack.numbers)) add(aliases, number);
  add(pack.ui.years, 'years');
  add(pack.ui.age, 'age');
  add(pack.ui.experience, 'experience');
  if (pack.incompleteSchool) add(pack.incompleteSchool, 'did not finish class');
  const escaped = [...words.keys()].sort((a,b) => b.length - a.length).map(word =>
    [...word].map(c => /[\^$.*+?()\[\]{}|\\]/.test(c) ? '\\' + c : c).join(''));
  const re = new RegExp('(?<![\\p{L}\\p{M}])(?:' + escaped.join('|') + ')(?![\\p{L}\\p{M}])', 'gu');
  const lexicon = { words, re };
  lexicons.set(pack, lexicon);
  return lexicon;
}

// The transcript stays in its own script in history. Only recognised terms
// are canonicalised for the shared eligibility and intent engine.
export function parseRegional(text, pack, pending, code) {
  const { words, re } = dictionary(pack);
  let normalized = clean(text).replace(re, word => ' ' + words.get(word) + ' ')
    .replace(/(\d{1,2})[\p{L}\p{M}]{1,8}\s+class/gu, '$1 class')
    .replace(/\s+/g, ' ').trim()
    .replace(/\b(tailoring|phone repair) no\b/g, '$1 नहीं')
    .replace(/\bno (?=tailoring|phone repair)/g, 'not ');
  // In Manipuri the unit often comes before its number, as in ꯃꯤꯅꯤꯠ ꯲꯰.
  if (code === 'mni' && /\p{Script=Meetei_Mayek}/u.test(text)) {
    normalized = normalized.replace(/\b(minutes|hours|years)\s+(\d+(?:\.\d+)?)\b/g, '$2 $1');
  }
  if (pending === 'education' && normalized === 'none') return 'no schooling';
  if (pending === 'experience' && /^(?:no|none)$/.test(normalized)) return 'no experience';
  if (normalized === 'choose') return 'choose this one';
  return normalized;
}

const fieldPrompt = {interest:'askSkill',district:'askDistrict','district-check':'askDistrict',education:'askSchool',minutes:'askMinutes',experience:'askExperience'};
export function regionalReply(s, pack, intent) {
  const {talk, ui, terms} = pack;
  const p = s.profile;
  function line(id) {
    const course = getCourse(id);
    const data = courseText(course, s.lang);
    return data.centre + ' · ' + data.title + ' · ' + course.minutes + ' ' + ui.minutes + '. ' + data.description;
  }
  if (intent === 'repeat') return s.lastReply;
  if (intent === 'batch') return talk.batch;
  if (intent === 'correct') return talk.correct;
  if (intent === 'kept') return talk.kept;
  if (intent === 'pick') return talk.pick;
  if (s.stage === 'ended') return talk.ended;
  if (s.stage === 'selected') return format(talk.selected, { course: line(s.selectedId) }) + ' ' +
    format(talk.ageMin, { age: getCourse(s.selectedId).minimumAge }) + ' ' + talk.batch;
  if (s.stage === 'intake') {
    const question = talk[fieldPrompt[s.pending] || 'askSkill'];
    if (s.pending === 'district-check') return (p.district || '') + '? ' + talk.otherDistrict + ' ' + talk.askDistrict;
    return (intent === 'welcome' ? talk.welcome + ' ' : intent === 'unclear' ? talk.unclear + ' ' : '') + question;
  }
  if (s.stage === 'confirm') {
    const profile = [firstAlias(terms.districtName), ui.schooling + ' ' + p.education,
      firstAlias(terms[p.interest === 'repair' ? 'repair' : 'tailor']), ui.limit + ' ' + p.minutes + ' ' + ui.minutes];
    if (p.experience != null) profile.push(ui.experience + ' ' + p.experience + ' ' + ui.years);
    if (p.age != null) profile.push(ui.age + ' ' + p.age);
    return format(talk.confirm, { profile: profile.join(', ') });
  }
  if (s.stage === 'results') {
    if (s.pending === 'candidate-selection') return s.matches.map(line).join(' ') + ' ' + talk.pick;
    return format(talk.found, { count: s.matches.length }) + ' ' + line(s.activeId) + ' ' +
      (s.matches.length > 1 ? talk.compare + ' ' : '') + talk.pick;
  }
  if (s.stage === 'no-match') {
    if (p.district !== 'Nalanda') return talk.otherDistrict + ' ' + talk.askDistrict;
    if (s.previewId) {
      const c = getCourse(s.previewId);
      return talk.none + ' ' + line(c.id) + ' ' + format(talk.widen, { minutes: c.minutes });
    }
    const min = Math.min(...courses.filter(c => c.interest === p.interest).map(c => c.minimumAge));
    return talk.none + ' ' + (p.age != null && p.age < min ? format(talk.ageMin, { age: min }) : talk.checkEntry);
  }
  return talk.welcome;
}
