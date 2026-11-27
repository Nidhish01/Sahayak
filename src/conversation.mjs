import { courses, getCourse, matchCourses, evaluateEntry, entryNeedsExperience } from './catalogue.mjs';

import { hasLanguage, packFor } from './languages.mjs';
import { parseRegional, regionalReply } from './guided-language.mjs';

// Keep a turn serializable so a dropped connection or a page refresh can resume it.
export function createSession(lang = 'en') {
  return {
    lang: hasLanguage(lang) ? lang : 'en', stage: 'ready', pending: null,
    profile: { interest: null, district: null, education: null, minutes: null, experience: null },
    matches: [], activeId: null, selectedId: null, previewId: null,
    experienceSkipped: false, lastReply: '', messages: []
  };
}

const say = (s, en, hi) => s.lang === 'hi' ? hi : en;
const questions = {
  interest: ['Which skill would you like to learn? You could say “silai” or “phone repair”.', 'कौन-सा काम सीखना है? जैसे सिलाई या मोबाइल रिपेयर।'],
  district: ['Which district do you live in?', 'आप किस ज़िले में रहते हैं?'],
  education: ['Which class have you completed? If you did not attend school, you can say so.', 'आपने कौन-सी कक्षा पूरी की है? स्कूल नहीं गए तो वह भी बता सकते हैं।'],
  minutes: ['How many minutes could you travel from home to the centre, one way?', 'घर से सेंटर जाने में, एक तरफ़ कितना समय ठीक रहेगा?'],
  experience: ['Some courses have an entry route through work experience. How many years have you worked in this trade? You can say “none” or “skip”.', 'कुछ कोर्स में काम का अनुभव भी गिना जाता है। इस काम का कितने साल का अनुभव है? “कोई अनुभव नहीं” या “छोड़ें” भी कह सकते हैं।']
};

function reply(s, text, intent = 'state') {
  const pack = packFor(s.lang);
  if (pack) text = regionalReply(s, pack, intent);
  s.lastReply = text;
  s.messages.push({ role: 'assistant', text });
  return s;
}

function ask(s, field, intro = '', intent = 'state') {
  s.stage = 'intake';
  s.pending = field;
  return reply(s, [intro, say(s, ...questions[field])].filter(Boolean).join(' '), intent);
}

export function startSession(lang = 'en') {
  const s = createSession(lang);
  return ask(s, 'interest', say(s, 'Namaste! Let’s find a course you can travel to.', 'नमस्ते! चलिए, ऐसा कोर्स ढूँढ़ें जहाँ रोज़ जाना आपके लिए ठीक हो।'), 'welcome');
}

const wordNumbers = {
  '0': 'zero शून्य शून्यवाँ', '1': 'one first एक पहली पहला', '2': 'two second दो दूसरी दूसरा',
  '3': 'three third तीन तीसरी तीसरा', '4': 'four fourth चार चौथी चौथा', '5': 'five fifth पांच पाँच पांचवीं पाँचवीं',
  '6': 'six sixth छह छः छठी', '7': 'seven seventh सात सातवीं', '8': 'eight eighth आठ आठवीं',
  '9': 'nine ninth नौ नौवीं', '10': 'ten tenth दस दसवीं दसवी दसवां दसवाँ das dasvi dasvin',
  '11': 'eleven eleventh ग्यारह ग्यारहवीं', '12': 'twelve twelfth बारह बारहवीं बारहवी barah barahvi',
  '13': 'thirteen तेरह', '14': 'fourteen चौदह', '15': 'fifteen पंद्रह पन्द्रह pandrah',
  '16': 'sixteen सोलह', '17': 'seventeen सत्रह', '18': 'eighteen अठारह',
  '19': 'nineteen उन्नीस', '20': 'twenty बीस bees', '25': 'पच्चीस pachis',
  '30': 'thirty तीस tees', '35': 'पैंतीस', '40': 'forty चालीस chalis chaalis',
  '45': 'पैंतालीस पैंतालिस paintalis paintalees', '50': 'fifty पचास pachas', '60': 'sixty साठ',
  '90': 'ninety नब्बे', '1.5': 'डेढ़ डेढ dedh', '2.5': 'ढाई dhai', '0.5': 'आधा आधे आधी half aadha aadhe adha'
};
const numberMap = new Map();
for (const [value, words] of Object.entries(wordNumbers)) {
  for (const word of words.split(' ')) numberMap.set(word.normalize('NFKC'), value);
}

function normalise(raw) {
  return raw.normalize('NFKC').toLowerCase().replace(/[०-९]/g, c => String(c.charCodeAt(0) - 2406))
    .replace(/[’‘]/g, "'").replace(/[।,;!?–—-]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
}

function withNumbers(t) {
  return t.replace(/\b(?:one|1|an?) and a half hours?\b/g, '1.5 hours')
    .replace(/\bhalf\s+(?:an?\s+)?hour\b/g, '0.5 hour')
    .replace(/\b(?:three quarters?(?: of)? (?:an? )?hours?|(?:a |one )?quarter(?: of)? (?:an? )?hour)\b/g,
      fraction => fraction.startsWith('three') ? '0.75 hour' : '0.25 hour')
    .replace(/(?:पौन[ाे]?|pauna)\s+(?:घंट[ाे]|ghant[ae])/gu, '0.75 hour')
    .replace(/(?:सवा|sawa)\s+(?:घंट[ाे]|ghant[ae])/gu, '1.25 hours')
    .replace(/\b(twenty|thirty|forty|fifty)\s+(one|two|three|four|five|six|seven|eight|nine)\b/g,
      (_, a, b) => String(Number(numberMap.get(a)) + Number(numberMap.get(b))))
    .replace(/[\p{L}\p{M}]+/gu, word => numberMap.get(word) ?? word);
}

const knownDistricts = [
  ['Nalanda', /\bnalanda\b|नालन्दा|नालंदा/gu],
  ['Nawada', /nawada|navada|नवादा/gu], ['Patna', /patna|पटना/gu],
  ['Gaya', /\bgaya\b|गया(?=\s+(?:से|जिला|ज़िला))|^गया$/gu],
  ['Bhagalpur', /bhagalpur|भागलपुर/gu], ['Jhabua', /jhabua|झाबुआ/gu],
  ['Delhi', /\bdelhi\b|दिल्ली/gu], ['Mumbai', /\bmumbai\b|मुंबई/gu]
];
const interestPatterns = [
  ['tailoring', /\b(?:tailor(?:ing)?|stitch(?:ing)?|sew(?:ing)?|garments?|sportswear|silai|silaai|silna)\b|सिलाई|सिलाइ|सिलन[ाेी]|दर्ज़ी|दर्जी|कटाई/gu],
  ['repair', /\b(?:smartphones?|mobile(?: phones?)?|phones?|handsets?)\s+(?:repair(?:ing)?|fix)\b|\b(?:repair(?:ing)?|fix(?:ing)?)\s+(?:(?:a|my|broken)\s+)*(?:smartphones?|mobiles?|phones?|handsets?)\b|(?:मोबाइल|फ़ोन|फोन)(?:\s+(?:फ़ोन|फोन))?\s+(?:की\s+)?(?:रिपेयर|मरम्मत|बनाना|ठीक करना)|रिपेयर|मरम्मत|marammat|^(?:smartphone|mobile|phone|मोबाइल|फ़ोन|फोन)$/gu]
];

const clarify = Symbol('clarify');

function negated(text, hit) {
  const before = text.slice(0, hit.index);
  const after = text.slice(hit.index + hit[0].length);
  return /(?:\bnot(?: from| in| into| interested in)?|\bno longer(?: want)?|\b(?:don't|do not) (?:want|live in)|\binstead of|\brather than)(?: (?:to learn|learning))?\s*$/u.test(before)
    || /^\s*(?:(?:सीखना|सीखनी|seekhna|seekhni)\s+)?(?:नहीं|नही|नहि|nahin?)(?:\s|$)/u.test(after);
}

function recognised(text, patterns) {
  const hits = [];
  for (const [label, re] of patterns) {
    for (const hit of text.matchAll(re)) hits.push({ label, hit });
  }
  if (!hits.length) return null;
  const positive = hits.filter(({ hit }) => !negated(text, hit)).sort((a, b) => a.hit.index - b.hit.index);
  if (!positive.length) return clarify;
  if (new Set(positive.map(({ label }) => label)).size === 1) return positive[0].label;
  const gap = text.slice(positive.at(-2).hit.index, positive.at(-1).hit.index);
  if (/actually|i meant|correction|sorry|मेरा मतलब|असल में|दरअसल|बल्कि|matlab/u.test(gap)) return positive.at(-1).label;
  return clarify;
}

function districtIn(t, pending) {
  const known = recognised(t, knownDistricts);
  if (known) return known;
  const named = t.match(/(?:\b(?:i live in|i am from|i'm from|my district is|district is|(?:change|correct) (?:my )?district to)\s+)([a-z]+(?: [a-z]+)?)(?=\s+(?:and|i |i'm|i've|class|want)|$)/u)?.[1]
    ?? t.match(/([\p{L}\p{M}]+)\s+से\s+(?:हूँ|हूं|है)/u)?.[1]
    ?? t.match(/([a-z]+)\s+se\s+(?:hoon|hun|hu)\b/u)?.[1];
  if (named) return named.trim().replace(/^[a-z]/, c => c.toUpperCase());
  if ((pending === 'district' || pending === 'district-check') && /^[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?$/u.test(t)
    && !affirmative.test(t) && !negative.test(t) && !recognised(t, interestPatterns)
    && !/repeat|again|unsure|noise|unclear|unknown|maybe|पता नहीं|don't know|नहीं पता|शोर|सुनाई|पता|छोड़ें|मालूम/.test(t)) {
    return t.replace(/^[a-z]/, c => c.toUpperCase());
  }
  return null;
}

function educationIn(raw, n, pending) {
  if (/never (?:went to|attended) school|no (?:formal )?schooling|no school|स्कूल नहीं|अनपढ़|निरक्षर/u.test(raw)) return 0;
  if (/(?:not|never|didn't).{0,12}(?:pass|finish|complete)|(?:पास|पूरी) नहीं|(?:still in|currently in|studying in|अभी).{0,10}(?:class|grade|कक्षा)|\bfailed (?:class|grade)|वीं फेल/u.test(raw)) return clarify;
  const ordinal = raw.match(/(?:^|\s)(दसवीं|आठवीं|नौवीं|बारहवीं|पाँचवीं|पांचवीं|ग्यारहवीं|दसवी|eighth|ninth|tenth|twelfth|dasvin?|barahvi)(?=\s|$)/u)?.[1];
  const number = n.match(/(?:class|grade|कक्षा|क्लास|standard)\s*(\d{1,2})/u)?.[1]
    ?? n.match(/(?:^|\s)(\d{1,2})\s*(?:th|st|nd|rd|वीं|वी|वां|वाँ|class|grade|standard|कक्षा|क्लास|पास|pass\b)/u)?.[1]
    ?? n.match(/(?:completed|passed|finished|qualified)\s+(\d{1,2})(?:\s|$)/u)?.[1]
    ?? numberMap.get(ordinal)
    ?? (pending === 'education' ? n.match(/^(\d{1,2})$/u)?.[1] : null);
  if (number !== null && number !== undefined && Number(number) <= 12) return Number(number);
  if (/graduated from college|college graduate|bachelor'?s degree|स्नातक|ग्रेजुएट/u.test(raw)) return 12;
  return null;
}

function minutesIn(n, pending) {
  if (/\d+(?:\s+(?:or|या|maybe|शायद|se|से|to|या फिर)\s+|\s+(?:minutes?|mins?|मिनट)\s+(?:or|या)\s+)\d+\s*(?:minutes?|mins?|मिनट|hours?|घंट)|\bbetween\s+\d+\s+and\s+\d+|round trip|both ways (?:together|combined)|कुल आने जाने|आने जाने का कुल/u.test(n)) return clarify;
  // The last stated limit handles self-corrections such as “twenty, actually thirty minutes”.
  const unit = /(\d+(?:\.\d+)?)\s*(minutes?|mins?|मिनट|मिनिट|mints?|hours?|hrs?|घंट[ाे]|घण्ट[ाे]|ghant[ae])/gu;
  let minutes = null;
  let previous = null;
  let deniedDuration = false;
  for (const m of n.matchAll(unit)) {
    const before = n.slice(0, m.index);
    const after = n.slice(m.index + m[0].length);
    // In a dictated profile, durations can also describe work, lessons or chores.
    if (/^\s+(?:(?:on|for|of)\s+(?:(?:my|the|our)\s+)?(?:homework|classwork|schoolwork|work|chores|study|studies|practice|cooking|lessons?)\b|(?:doing|studying|working|practising|practicing|cooking|reading)\b|(?:पढ़ाई|होमवर्क|अभ्यास)\s+(?:कर|में))/u.test(after)
      || /(?:homework|lessons?|practice|classwork|lunch break) (?:takes?|lasts?|is)\s*$/u.test(before)) continue;
    if (negated(n, m)) { deniedDuration = true; continue; }
    const isHour = /hour|hr|घंट|घण्ट|ghant/.test(m[2]);
    const value = Number(m[1]) * (isHour ? 60 : 1);
    const compound = previous?.hour && !isHour && /^\s*(?:and|और)?\s*$/.test(n.slice(previous.end, m.index));
    if (previous && !compound && !/(?:actually|instead|i meant|sorry|correction|मेरा मतलब|बल्कि|दरअसल)/u.test(n.slice(previous.end, m.index))) return clarify;
    minutes = compound ? minutes + value : value;
    previous = { hour: isHour, end: m.index + m[0].length };
  }
  if (minutes === null && pending === 'minutes' && /^\d+(?:\.\d+)?$/.test(n)) minutes = Number(n);
  if (minutes === null && deniedDuration) return clarify;
  return minutes !== null && minutes > 0 && minutes <= 1440 ? Math.round(minutes) : null;
}

function experienceIn(n, pending) {
  if (/no (?:work )?experience|no relevant experience|कोई अनुभव नहीं|अनुभव नहीं|बिना अनुभव|new to (?:it|this)/u.test(n)
    || (pending === 'experience' && /^(?:none|zero|0|no|नहीं|नही|नया|नयी)$/u.test(n))) return 0;
  if (pending !== 'experience' && !/experience|काम.*(?:साल|वर्ष)|अनुभव|worked|work history/u.test(n)) return null;
  const months = n.match(/(\d+(?:\.\d+)?)\s*(?:months?|महीने|महीनों|महीना)/u)?.[1];
  if (months != null) return Number(months) / 12;
  const withoutAge = n.replace(/\d+\s*(?:years? old|(?:साल|वर्ष) (?:की उम्र|का हूँ|की हूँ))/gu, '');
  const years = withoutAge.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|साल|वर्ष)/u)?.[1]
    ?? (pending === 'experience' ? n.match(/^(\d+(?:\.\d+)?)$/u)?.[1] : null);
  return years != null && Number(years) <= 80 ? Number(years) : null;
}

function summary(s) {
  const p = s.profile;
  const skill = p.interest === 'repair' ? say(s, 'phone repair', 'मोबाइल रिपेयर') : say(s, 'tailoring', 'सिलाई');
  const schooling = p.education === 0 ? say(s, 'no formal schooling', 'स्कूल नहीं गए') : say(s, `completed class ${p.education}`, `कक्षा ${p.education} पूरी`);
  return say(s, `I heard ${p.district}, ${schooling}, ${skill} and up to ${p.minutes} minutes each way. Is that right?`,
    `मैंने सुना नालंदा, ${schooling}, ${skill} और एक तरफ़ ${p.minutes} मिनट तक। सही समझा?`);
}

function courseLine(s, c) {
  return say(s, `${c.centre.en} offers ${c.title.en}, ${c.minutes} minutes from the sample village. ${c.description.en}`,
    `${c.centre.hi} में ${c.title.hi} का कोर्स है। डेमो गाँव से ${c.minutes} मिनट लगते हैं। ${c.description.hi}`);
}

function results(s) {
  const candidates = matchCourses({ ...s.profile, minutes: Infinity });
  const eligible = candidates.filter(c => evaluateEntry(c, s.profile) === 'meets');
  const options = eligible.filter(c => c.minutes <= s.profile.minutes);
  s.matches = options.map(c => c.id);
  s.selectedId = null;
  s.activeId = options[0]?.id ?? null;
  s.previewId = null;
  s.pending = null;
  if (options.length) {
    s.stage = 'results';
    const more = options.slice(1);
    const overview = more.length
      ? say(s, `${options.length} options fit your ${s.profile.minutes}-minute limit. The other centre is ${more.map(c => c.centre.en).join(', ')}. Say “compare”, “next”, “repeat” or “choose this one”.`,
        `आपकी ${s.profile.minutes} मिनट की सीमा में ${options.length} विकल्प हैं। दूसरा सेंटर ${more.map(c => c.centre.hi).join(', ')} है। “दोनों में फ़र्क”, “अगला”, “दोहराइए” या “यही चुनना है” कहें।`)
      : say(s, `This fits your ${s.profile.minutes}-minute limit. Say “choose this one” or “repeat”.`, `यह आपके ${s.profile.minutes} मिनट के अंदर है। “यही चुनना है” या “दोहराइए” कहें।`);
    return reply(s, [courseLine(s, options[0]), overview, say(s, 'Centres and travel times are demo examples.', 'सेंटर और सफ़र का समय उदाहरण हैं।')].join(' '));
  }
  s.stage = 'no-match';
  if (eligible.length) {
    const closest = eligible[0];
    s.pending = 'preview';
    s.previewId = closest.id;
    return reply(s, say(s, `Nothing matching your skill and entry route is within ${s.profile.minutes} minutes. The nearest demo option is ${closest.minutes} minutes away. Would you like to hear about it?`,
      `${s.profile.minutes} मिनट के अंदर इस काम का कोई उपयुक्त कोर्स नहीं मिला। सबसे पास का डेमो विकल्प ${closest.minutes} मिनट दूर है। उसके बारे में सुनें?`));
  }
  if (s.profile.age != null) {
    const minimum = Math.min(...courses.filter(c => c.interest === s.profile.interest).map(c => c.minimumAge));
    if (s.profile.age < minimum) return reply(s, say(s, `You said you are ${s.profile.age}. The lowest published entry age for this skill in our sample is ${minimum}. You can check the qualification in the course guide or ask about another skill.`,
      `आपने अपनी उम्र ${s.profile.age} साल बताई। इस डेमो में इस काम के कोर्स में प्रवेश की सबसे कम उम्र ${minimum} साल है। कोर्स गाइड में शर्तें देखें या दूसरा काम बताएं।`));
  }
  return reply(s, say(s, 'I can’t confirm a matching entry route with the details given. Entry can also depend on prior qualifications. Check the published routes in the course guide or tell me about a different skill or qualification.',
    'दी गई जानकारी से प्रवेश का सही रास्ता तय नहीं हुआ। पहले की योग्यता भी गिनी जा सकती है। कोर्स गाइड में प्रवेश की शर्तें देखें या अपनी दूसरी रुचि या योग्यता बताएं।'));
}

function progress(s, direct = false) {
  if (s.profile.district && s.profile.district !== 'Nalanda') {
    s.stage = 'intake'; s.pending = 'district-check'; s.matches = []; s.activeId = null; s.selectedId = null;
    if (s.profile.district === 'Nawada') return reply(s, say(s, 'I heard Nawada. Did you say Nawada or Nalanda? Say the district name, or say yes to confirm Nawada.',
      'मैंने नवादा सुना। नवादा कहा था या नालंदा? ज़िले का नाम बताएं या नवादा सही है तो “हाँ” कहें।'));
    return reply(s, say(s, `I heard “${s.profile.district}”. Is that district correct? You can say the district again.`,
      `मैंने “${s.profile.district}” सुना। सही ज़िला है? आप ज़िले का नाम फिर से बता सकते हैं।`));
  }
  const missing = ['interest', 'district', 'education', 'minutes'].find(k => s.profile[k] == null);
  if (missing) return ask(s, missing);
  if (!s.experienceSkipped && s.profile.experience == null && courses.some(c =>
    c.interest === s.profile.interest && entryNeedsExperience(c, s.profile))) return ask(s, 'experience');
  if (direct) return results(s);
  s.stage = 'confirm'; s.pending = 'confirm';
  return reply(s, summary(s));
}

function selectCourse(s, id) {
  const course = getCourse(id);
  if (!course || !s.matches.includes(id)) return reply(s, say(s, 'Which of the current matches would you like to choose?', 'मिले हुए विकल्पों में से कौन-सा चुनना है?'));
  s.stage = 'selected'; s.pending = null; s.activeId = id; s.selectedId = id;
  return reply(s, say(s, `You chose ${course.title.en} at ${course.centre.en}, a ${course.minutes}-minute sample journey. The published minimum age is ${course.minimumAge}. Before travelling, ask the centre, “When does the next batch start, and is there a seat?” The demo has no live seat information. Say “repeat”, change a preference or say “end”.`,
    `आपने ${course.centre.hi} का ${course.title.hi} कोर्स चुना है। डेमो गाँव से ${course.minutes} मिनट लगेंगे। प्रवेश की न्यूनतम आयु ${course.minimumAge} साल है। जाने से पहले सेंटर से पूछें, “अगला बैच कब शुरू होगा और उसमें जगह है?” सीट की पुष्टि सेंटर करेगा। फिर से सुनें, पसंद बदलें या “बंद करें” कहें।`));
}

function answerDistrictCheck(s, yes) {
  if (!yes) {
    s.profile.district = null;
    return ask(s, 'district');
  }
  s.stage = 'no-match'; s.pending = null; s.previewId = null;
  return reply(s, say(s, `Our sample centres are in Nalanda. I can’t recommend a journey from ${s.profile.district}. Tell me a corrected district, say “restart”, or say “end”.`,
    `अभी डेमो में केवल नालंदा के सेंटर हैं। ${s.profile.district} से रास्ते की जानकारी नहीं है। सही ज़िला बताएं, “फिर से शुरू” या “बंद करें” कहें।`));
}

const affirmative = /^(?:yes|yeah|yep|correct|that's right|right|sounds good|ok(?:ay)?|confirm|haan|han|ha|sahi|हाँ|हां|जी|ठीक|सही)(?:\s|$)/u;
const negative = /^(?:no|nope|nah|nahi|nahin|नहीं|नही|गलत)(?:\s|$)/u;
const repeat = /^(?:repeat|replay|say (?:that|it) again|again|please repeat|दोहराइए|दोहराओ|दोहराएं|दोहराएँ|फिर से (?:बताइए|बताओ|बताएं|सुनाइए|सुनाओ|सुनाएं)|dobara|dohra)/u;
const compare = /compare|difference|फ़र्क|फर्क|तुलना|अंतर|फरक|far[ak]+|dono mein/u;
const next = /^(?:next|another option|अगला|अगली|दूसरा विकल्प|अगले|agla)/u;
const choose = /choose|select|pick|go with|चुन|यही वाला|यही चाहिए|इसे लेना|इसी को|chun|yahi wala/u;

function browsingCommand(s, t) {
  const visible = s.matches.map(getCourse).filter(Boolean);
  if (!visible.length) return null;
  if (/\b(?:seat|seats|enrol|enroll|enrollment|batch|vacancy|vacancies|admission date)\b|सीट|बैच|दाखिला कब|जगह है/u.test(t)) {
    return reply(s, say(s, 'The centre needs to confirm batch dates, admission and available seats. Ask, “When does the next batch start, and is there a place?”', 'बैच की तारीख, दाखिले और खाली सीट की पुष्टि सेंटर करेगा। पूछें, “अगला बैच कब शुरू होगा और उसमें जगह है?”'), 'batch');
  }
  if (compare.test(t)) {
    if (visible.length === 1) return reply(s, say(s, `There is one match at this limit. ${courseLine(s, visible[0])}`, `अभी एक ही विकल्प है। ${courseLine(s, visible[0])}`));
    s.stage = 'results'; s.pending = 'candidate-selection';
    return reply(s, visible.map(c => courseLine(s, c)).join(' ') + say(s, ' Which centre would you choose?', ' कौन-सा सेंटर चुनेंगे?'));
  }
  if (next.test(t)) {
    const i = s.matches.indexOf(s.activeId);
    if (i >= visible.length - 1) return reply(s, say(s, 'That was the last match. Say “choose this one”, ask to compare, or change your travel time.', 'यह आख़िरी विकल्प था। “यही चुनना है” कहें, तुलना पूछें या सफ़र का समय बदलें।'));
    s.stage = 'results'; s.activeId = visible[i + 1].id; s.pending = null; s.selectedId = null;
    return reply(s, courseLine(s, visible[i + 1]));
  }
  const named = courses.find(c => t.includes(c.id) || t.includes(normalise(c.centre.hi).split(' ')[0]));
  if (!choose.test(t) && !(named && (t === named.id || t === normalise(named.centre.en) || t === normalise(named.centre.hi) || s.pending === 'candidate-selection'))) return null;
  if (/(?:don't|do not|not|नहीं|नही|nahin?)(?:\s|$)/u.test(t)) return reply(s, say(s, 'Which centre would you like to choose?', 'कौन-सा सेंटर चुनना चाहते हैं?'), 'pick');
  if (named) return selectCourse(s, named.id);
  if (s.pending !== 'candidate-selection' && /(?:this one|this course|this option|choose it|यही|इसे|इसी|yahi)/u.test(t)) return selectCourse(s, s.activeId);
  return reply(s, say(s, 'Please say the centre name so I select the right one.', 'सेंटर का नाम बोलें ताकि सही विकल्प चुना जाए।'), 'pick');
}

function interpret(s, t) {
  const n = withNumbers(t);
  const age = n.match(/(?:\bage(?:d)?(?: is)?|उम्र|आयु)\s+(\d{1,2})|(?:^|\s)(\d{1,2})\s*(?:years? old|साल (?:का|की) हूँ)|\bi(?: am|'m) (\d{1,2})(?=\s+(?:class|grade|from|and|i\b)|$)/u);
  const found = {
    interest: recognised(t, interestPatterns), district: districtIn(t, s.pending),
    education: educationIn(t, n, s.pending), minutes: minutesIn(n, s.pending), experience: experienceIn(n, s.pending)
  };
  if (!found.interest && /want to learn|(?:change|switch) (?:my )?(?:skill|trade) to|सीखना है|सीखनी है/u.test(t)) found.interest = clarify;
  if (age) found.age = Number(age[1] ?? age[2] ?? age[3]);
  let captured = false;
  let uncertain = null;
  if (found.interest && s.profile.interest && found.interest !== s.profile.interest) {
    s.profile.experience = null; s.experienceSkipped = false;
  }
  for (const [field, value] of Object.entries(found)) {
    if (value === clarify) {
      s.profile[field] = null;
      uncertain ??= field;
    } else if (value != null) { s.profile[field] = value; captured = true; }
  }
  return { captured, uncertain };
}

export function respond(previous, utterance) {
  const raw = String(utterance ?? '').trim();
  if (!raw) return previous;
  const s = { ...previous, profile: { ...previous.profile }, matches: [...previous.matches], messages: [...previous.messages, { role: 'user', text: raw }] };
  const pack = packFor(s.lang);
  const t = normalise(pack ? parseRegional(raw, pack, s.pending, s.lang) : raw);
  if (/^(?:restart|start (?:again|over)|new search|नया सर्च|फिर से शुरू|दोबारा शुरू|नई खोज)/u.test(t)) return startSession(s.lang);
  if (/^(?:end|end call|stop|bye|finish|quit|बंद करें|बंद करो|समाप्त|अलविदा|बस इतना ही)$/u.test(t)) {
    s.stage = 'ended'; s.pending = null;
    return reply(s, say(s, 'Your call has ended. You can start a new search whenever you like.', 'बातचीत पूरी हुई। जब चाहें नई खोज शुरू करें।'));
  }
  if (s.stage === 'ended') return reply(s, say(s, 'Say “restart” for a new search.', 'नई खोज के लिए “फिर से शुरू” कहें।'));
  const changeLang = /^(?:english|switch to english|speak english|in english|अंग्रेज़ी में(?: बात करें)?|इंग्लिश)$/u.test(t) ? 'en'
    : /^(?:hindi|switch to hindi|speak hindi|in hindi|hi[n]?di mein(?: baat karein)?|हिंदी|हिन्दी|हिंदी में(?: बात करें)?)$/u.test(t) ? 'hi' : null;
  if (changeLang) {
    return switchLanguage(s, changeLang);
  }
  if (repeat.test(t)) {
    if (s.stage === 'selected') return selectCourse(s, s.selectedId);
    if (s.stage === 'results' && s.activeId) return reply(s, courseLine(s, getCourse(s.activeId)));
    return reply(s, s.lastReply || say(s, ...questions.interest), 'repeat');
  }
  if (s.stage === 'results' || s.stage === 'selected') {
    const answer = browsingCommand(s, t);
    if (answer) return answer;
  }
  if (s.pending === 'experience' && /^(?:skip|pass|unsure|don't know|पता नहीं|छोड़ें|छोड़ो)$/u.test(t)) {
    s.experienceSkipped = true;
    return progress(s);
  }
  // Capture corrections before interpreting a leading “yes” or “no”.
  const { captured, uncertain } = interpret(s, t);
  if (captured || uncertain) {
    s.matches = []; s.activeId = null; s.selectedId = null; s.previewId = null;
    if (uncertain) return ask(s, uncertain, say(s, 'Let’s check that detail.', 'यह बात एक बार साफ़ कर लें।'), 'unclear');
    return progress(s, ['results', 'selected', 'no-match'].includes(previous.stage));
  }
  if (s.pending === 'district-check') {
    if (affirmative.test(t)) return answerDistrictCheck(s, true);
    if (negative.test(t)) return answerDistrictCheck(s, false);
  }
  if (s.stage === 'confirm') {
    if (affirmative.test(t)) return results(s);
    if (negative.test(t)) return reply(s, say(s, 'Tell me the detail to change, for example, “I can travel 45 minutes”.', 'जो बदलना है वही बताएं। जैसे “पैंतालीस मिनट भी चलेंगे।”'), 'correct');
    return reply(s, summary(s));
  }
  if (s.previewId && s.stage === 'no-match' && (affirmative.test(t) || /preview|सुनाओ|सुनाइए/u.test(t))) {
    const c = getCourse(s.previewId);
    if (s.pending === 'widen' || pack) { s.profile.minutes = c.minutes; return results(s); }
    s.pending = 'widen';
    return reply(s, courseLine(s, c) + say(s, ` Your limit is still ${s.profile.minutes} minutes. Change it to ${c.minutes} minutes?`, ` आपकी सीमा अभी ${s.profile.minutes} मिनट है। इसे ${c.minutes} मिनट करें?`));
  }
  if (s.previewId && negative.test(t)) {
    s.pending = 'preview';
    return reply(s, say(s, 'I kept your travel limit. You can change a preference or say “end”.', 'आपकी समय सीमा वही रखी है। कोई पसंद बदलें या “बंद करें” कहें।'), 'kept');
  }
  if (s.stage === 'results' || s.stage === 'selected') return reply(s, say(s, 'You can say “repeat”, “next”, “compare”, “choose this one”, or change your skill or travel time.', '“दोहराइए”, “अगला”, “दोनों में फ़र्क”, “यही चुनना है” कहें या काम या समय बदलें।'));
  if (s.stage === 'no-match') return reply(s, say(s, 'Tell me a new skill, district or travel limit, or say “end”.', 'दूसरा काम, ज़िला या सफ़र का समय बताएं, या “बंद करें” कहें।'));
  if (s.pending === 'interest') return ask(s, 'interest', say(s, 'The pilot covers two trades.', 'इस डेमो में दो तरह के काम हैं।'));
  if (s.pending && questions[s.pending]) return ask(s, s.pending, say(s, 'I didn’t catch that.', 'यह जवाब साफ़ नहीं आया।'), 'unclear');
  return progress(s);
}
export function switchLanguage(previous, code) {
  if (!hasLanguage(code)) return previous;
  const s = { ...previous, lang: code, messages: [...previous.messages] };
  if (s.stage === 'ended') return reply(s, say(s, 'Your call has ended.', 'बातचीत पूरी हुई।'));
  if (s.stage === 'selected') return selectCourse(s, s.selectedId);
  if (s.stage === 'confirm') return reply(s, summary(s));
  if (s.stage === 'results') {
    const ids = s.pending === 'candidate-selection' ? s.matches : [s.activeId];
    return reply(s, ids.map(id => courseLine(s, getCourse(id))).join(' '));
  }
  if (s.stage === 'no-match' && s.pending === 'widen' && s.previewId) {
    const c = getCourse(s.previewId);
    return reply(s, courseLine(s, c) + say(s, ` Change your limit to ${c.minutes} minutes?`, ` अपनी सीमा ${c.minutes} मिनट करें?`));
  }
  if (s.stage === 'no-match') return s.profile.district === 'Nalanda' ? results(s) : answerDistrictCheck(s, true);
  return progress(s);
}
