import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLanguage } from '../src/languages.mjs';
import { startSession, respond } from '../src/conversation.mjs';

// Authored user utterances, supplied where the dictation service inserts text.
// Every opening turn states a district, completed class and desired skill.
const conversations = {
  as: [
    'মই নালন্দাত থাকোঁ। দশম শ্ৰেণী পাছ। চিলাই শিকিব বিচাৰোঁ।',
    'এফালে ত্ৰিশ মিনিট।',
    'হয়',
  ],
  bn: [
    'আমি নালন্দায় থাকি। দশম শ্রেণি পাশ করেছি। সেলাই শিখতে চাই।',
    'একদিকে ত্রিশ মিনিট যেতে পারি।',
    'হ্যাঁ',
  ],
  gu: [
    'હું નાલંદામાં રહું છું. દસમું ધોરણ પાસ છું. સિલાઈ શીખવી છે.',
    'એક તરફ ત્રીસ મિનિટ.',
    'હા',
  ],
  mr: [
    'मी नालंदा जिल्ह्यात राहतो. दहावी पास आहे. शिवणकाम शिकायचं आहे.',
    'एका बाजूला तीस मिनिटे चालतील.',
    'हो',
  ],
  ne: [
    'म नालन्दामा बस्छु। कक्षा दस पास गरेको छु। सिलाइ सिक्न चाहन्छु।',
    'एकतर्फी तीस मिनेट।',
    'हो',
  ],
  or: [
    'ମୁଁ ନାଳନ୍ଦାରେ ରହେ। ଦଶମ ଶ୍ରେଣୀ ପାସ୍। ସିଲେଇ ଶିଖିବାକୁ ଚାହେଁ।',
    'ଗୋଟିଏ ପଟକୁ ତିରିଶି ମିନିଟ୍।',
    'ହଁ',
  ],
  pa: [
    'ਮੈਂ ਨਾਲੰਦਾ ਤੋਂ ਹਾਂ। ਦਸਵੀਂ ਜਮਾਤ ਪਾਸ ਕੀਤੀ ਹੈ। ਸਿਲਾਈ ਸਿੱਖਣਾ ਚਾਹੁੰਦੀ ਹਾਂ।',
    'ਇੱਕ ਪਾਸੇ ਤੀਹ ਮਿੰਟ।',
    'ਹਾਂ',
  ],
  ur: [
    'میں نالندہ میں رہتا ہوں۔ دسویں جماعت پاس ہوں۔ سلائی سیکھنا چاہتا ہوں۔',
    'ایک طرف تیس منٹ۔',
    'ہاں',
  ],
};

const corrections = {
  bn: [
    'আসলে দ্বাদশ শ্রেণি পাশ করেছি, পঁয়তাল্লিশ মিনিট যেতে পারব।',
    'দুটোর মধ্যে তফাত কী?',
    'পলাশ বেছে নেব।',
  ],
  ur: [
    'اصل میں بارہویں جماعت پاس ہوں، پینتالیس منٹ جا سکتا ہوں۔',
    'دونوں میں کیا فرق ہے؟',
    'پلاش منتخب کریں۔',
  ],
};

const incompleteSchool = {
  as: 'মই নালন্দাত থাকোঁ। দশম শ্ৰেণী পাছ কৰা নাই। চিলাই শিকিব বিচাৰোঁ।',
  bn: 'আমি নালন্দায় থাকি। দশম শ্রেণি পাশ করিনি। সেলাই শিখতে চাই।',
  gu: 'હું નાલંદામાં રહું છું. દસમું ધોરણ પાસ નથી કર્યું. સિલાઈ શીખવી છે.',
  mr: 'मी नालंदा जिल्ह्यात राहतो. दहावी पास झालो नाही. शिवणकाम शिकायचं आहे.',
  ne: 'म नालन्दामा बस्छु। कक्षा दस पास गरेको छैन। सिलाइ सिक्न चाहन्छु।',
  or: 'ମୁଁ ନାଳନ୍ଦାରେ ରହେ। ଦଶମ ଶ୍ରେଣୀ ପାସ୍ କରିନି। ସିଲେଇ ଶିଖିବାକୁ ଚାହେଁ।',
  pa: 'ਮੈਂ ਨਾਲੰਦਾ ਤੋਂ ਹਾਂ। ਦਸਵੀਂ ਜਮਾਤ ਪਾਸ ਨਹੀਂ ਕੀਤੀ। ਸਿਲਾਈ ਸਿੱਖਣੀ ਹੈ।',
  ur: 'میں نالندہ میں رہتا ہوں۔ دسویں جماعت پاس نہیں کی۔ سلائی سیکھنا چاہتا ہوں۔',
};

for (const [lang, [introduction, duration, confirmation]] of Object.entries(conversations)) {
  test(lang + ' understands a regional profile in one sentence and a spoken travel limit', async context => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 27, 12) });
    await loadLanguage(lang);
    const intake = respond(startSession(lang), introduction);
    assert.equal(intake.pending, 'minutes');
    assert.equal(intake.profile.district, 'Nalanda');
    assert.equal(intake.profile.education, 10);
    assert.equal(intake.profile.interest, 'tailoring');
    const summary = respond(intake, duration);
    assert.equal(summary.stage, 'confirm');
    assert.equal(summary.profile.minutes, 30);
    assert.deepEqual(respond(summary, confirmation).matches, ['gulmohar']);
  });
}

for (const [lang, [correction, compare, choose]] of Object.entries(corrections)) {
  test(lang + ' corrects schooling and travel together, compares and chooses a named centre', async context => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 27, 12) });
    await loadLanguage(lang);
    let state = conversations[lang].reduce(respond, startSession(lang));
    state = respond(state, correction);
    assert.equal(state.profile.education, 12);
    assert.equal(state.profile.minutes, 45);
    assert.deepEqual(state.matches, ['gulmohar', 'palash']);
    state = respond(state, compare);
    assert.equal(state.pending, 'candidate-selection');
    state = respond(state, choose);
    assert.equal(state.selectedId, 'palash');
    assert.equal(state.lang, lang);
  });
}

for (const [lang, introduction] of Object.entries(incompleteSchool)) {
  test(lang + ' asks for completed schooling when a learner says they did not pass', async () => {
    await loadLanguage(lang);
    const state = respond(startSession(lang), introduction);
    assert.equal(state.profile.education, null);
    assert.equal(state.pending, 'education');
    assert.equal(state.profile.interest, 'tailoring');
    assert.equal(state.profile.district, 'Nalanda');
    assert.deepEqual(state.matches, []);
  });
}
