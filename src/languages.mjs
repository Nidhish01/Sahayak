// The first two languages ship with the original conversation engine.
// Load other dictionaries only after a learner chooses that language.
export const languages = {
  en: ['English', 'English'], hi: ['हिन्दी', 'Hindi'], as: ['অসমীয়া', 'Assamese'],
  bn: ['বাংলা', 'Bengali'], bho: ['भोजपुरी', 'Bhojpuri'], brx: ['बड़ो', 'Bodo'],
  doi: ['डोगरी', 'Dogri'], gu: ['ગુજરાતી', 'Gujarati'], kn: ['ಕನ್ನಡ', 'Kannada'],
  ks: ['کٲشُر', 'Kashmiri'], kok: ['कोंकणी', 'Konkani'], mai: ['मैथिली', 'Maithili'],
  ml: ['മലയാളം', 'Malayalam'], mni: ['ꯃꯩꯇꯩꯂꯣꯟ', 'Manipuri'], mr: ['मराठी', 'Marathi'],
  ne: ['नेपाली', 'Nepali'], or: ['ଓଡ଼ିଆ', 'Odia'], pa: ['ਪੰਜਾਬੀ', 'Punjabi'],
  sa: ['संस्कृतम्', 'Sanskrit'], sat: ['ᱥᱟᱱᱛᱟᱲᱤ', 'Santali'], sd: ['سنڌي', 'Sindhi'],
  ta: ['தமிழ்', 'Tamil'], te: ['తెలుగు', 'Telugu'], ur: ['اردو', 'Urdu'],
};

const loaded = new Map();
export const villageNames = {
  as:'গাঁও', bn:'গ্রাম', bho:'गाँव', brx:'गामि', doi:'ग्रां', gu:'ગામ',
  kn:'ಹಳ್ಳಿ', ks:'گام', kok:'गांव', mai:'गाम', ml:'ഗ്രാമം', mni:'ꯈꯨꯟ',
  mr:'गाव', ne:'गाउँ', or:'ଗାଁ', pa:'ਪਿੰਡ', sa:'ग्रामः', sat:'ᱟᱛᱳ',
  sd:'ڳوٺ', ta:'கிராமம்', te:'గ్రామం', ur:'گاؤں',
};
export const hasLanguage = code => Object.hasOwn(languages, code);
export const packFor = code => loaded.get(code);
export const isRtl = code => ['ks', 'sd', 'ur'].includes(code);
const scripts = { ks:'Arab', mni:'Mtei', pa:'Guru', sat:'Olck', sd:'Arab' };
export const languageTag = code => [code, scripts[code], 'IN'].filter(Boolean).join('-');
export function selectVoice(voices, code) {
  const tag = languageTag(code).toLowerCase();
  const allowed = voices.filter(voice => {
    const [base, ...parts] = voice.lang.toLowerCase().replaceAll('_', '-').split('-');
    const script = parts.find(part => /^[a-z]{4}$/.test(part));
    return base === code && (!scripts[code] || !script || script === scripts[code].toLowerCase());
  });
  return allowed.find(voice => voice.lang.toLowerCase() === tag) || allowed[0];
}
export const firstAlias = field => field.split('|')[0].trim();
export function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}
export async function loadLanguage(code) {
  if (!hasLanguage(code)) throw new Error('Unknown language');
  if (code === 'en' || code === 'hi' || loaded.has(code)) return;
  const module = await import('./locales/' + code + '.mjs');
  loaded.set(code, module.default);
}

export function courseText(course, code) {
  const pack = packFor(code);
  if (pack) {
    const [centre, title, description, entryNote] = pack.courses[{ gulmohar: 0, palash: 1, neem: 2 }[course.id]];
    return { centre, title, description, entryNote };
  }
  return { centre: course.centre[code], title: course.title[code],
    description: course.description[code], entryNote: course.entryNote[code] };
}
