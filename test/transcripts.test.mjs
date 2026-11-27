import assert from 'node:assert/strict';
import test from 'node:test';
import { respond, startSession } from '../src/conversation.mjs';

// Simulated, written transcripts supplied at the point where dictation would end.
// Each expected decision is a hand label. No recording, recogniser or handset is involved.
const scenarios = [
  {
    title: 'Hindi: everyday words for sewing clothes',
    lang: 'hi',
    turns: [
      ['नालंदा से हूँ। दसवीं पास हूँ। कपड़े सिलना सीखना है।', { pending: 'minutes' }],
      ['आधा घंटा, एक तरफ़।', { minutes: 30 }],
      ['हाँ, सही है।', { matches: ['gulmohar'] }],
    ],
  },
  {
    title: 'Roman Hindi: ask for silai and choose a named centre',
    lang: 'hi',
    turns: [
      ['Nalanda se hoon. Dasvi pass hoon, silai ka course chahiye.', { pending: 'minutes' }],
      ['Bees minute.', { minutes: 20 }],
      ['Haan.', { matches: ['gulmohar'] }],
      ['Gulmohar.', { selectedId: 'gulmohar' }],
    ],
  },
  {
    title: 'Hindi: ask about hands-on mobile work and a 15-minute limit',
    lang: 'hi',
    turns: [
      ['मैं नालंदा से हूँ, दसवीं पास। मोबाइल बनाना सीखना है।', { pending: 'minutes' }],
      ['पंद्रह मिनट।', { minutes: 15 }],
      ['हाँ जी।', { matches: ['neem'] }],
    ],
  },
  {
    title: 'English: express a fifteen-minute journey in hours',
    lang: 'en',
    turns: [
      ['I live in Nalanda and finished class ten. Could I learn phone repair?', { pending: 'minutes' }],
      ['I can travel a quarter of an hour each way.', { minutes: 15 }],
      ['Yes.', { matches: ['neem'] }],
    ],
  },
  {
    title: 'English: a homework duration gives no travel limit',
    lang: 'en',
    turns: [
      ['I finished class ten in Nalanda and want to learn sewing. I spend 45 minutes on homework every evening.',
        { pending: 'minutes', minutes: null, education: 10 }],
      ['I can travel twenty minutes each way.', { minutes: 20 }],
      ['Yes, that works.', { matches: ['gulmohar'] }],
    ],
  },
  {
    title: 'Hindi: correct the travel time in one breath',
    lang: 'hi',
    turns: [
      ['मैं नालंदा से हूँ, दसवीं पास हूँ। सिलाई सीखनी है।', { pending: 'minutes' }],
      ['बीस नहीं, चालीस मिनट।', { minutes: 40 }],
      ['हाँ।', { matches: ['gulmohar', 'palash'] }],
    ],
  },
  {
    title: 'Hinglish: correct the district while keeping schooling, skill and time',
    lang: 'hi',
    turns: [
      ['Nawada se hoon, class 10 pass. Silai ka course hai? Thirty minutes.', { pending: 'district-check' }],
      ['Nalanda, Nawada nahi.', { district: 'Nalanda', education: 10, interest: 'tailoring', minutes: 30 }],
      ['Haan.', { matches: ['gulmohar'] }],
    ],
  },
  {
    title: 'Hindi: an uncertain duration calls for clarification',
    lang: 'hi',
    turns: [
      ['नालंदा में रहती हूँ। दसवीं पास हूँ, सिलाई का कोर्स चाहिए।', { pending: 'minutes' }],
      ['घर से बीस या चालीस मिनट, पक्का नहीं।', { minutes: null, pending: 'minutes' }],
      ['बीस मिनट पक्का।', { minutes: 20 }],
      ['हाँ।', { matches: ['gulmohar'] }],
    ],
  },
  {
    title: 'English: compare two courses and select the farther centre',
    lang: 'en',
    turns: [
      ["I'm in Nalanda. I finished grade ten. I'd like to learn to sew. Forty-five minutes works.", { minutes: 45 }],
      ['Yes.', { matches: ['gulmohar', 'palash'] }],
      ["What's the difference between them?", { reply: /Gulmohar[\s\S]*Palash/i }],
      ["I'll go with Palash.", { selectedId: 'palash' }],
    ],
  },
  {
    title: 'Hindi: a Class 8 learner describes relevant mobile shop experience',
    lang: 'hi',
    turns: [
      ['मैं नालंदा से हूँ। आठवीं पास हूँ। मोबाइल मरम्मत सीखनी है।', { pending: 'minutes' }],
      ['बीस मिनट।', { pending: 'experience' }],
      ['तीन साल से मोबाइल की दुकान में काम करता हूँ।', { experience: 3 }],
      ['हाँ।', { matches: ['neem'] }],
    ],
  },
  {
    title: 'English: a phone mentioned in passing is separate from the requested skill',
    lang: 'en',
    turns: [
      ['I heard about this on my phone. I want to learn sewing in Nalanda. I passed grade ten. Thirty minutes one way.',
        { interest: 'tailoring', stage: 'confirm' }],
      ['Yes.', { matches: ['gulmohar'] }],
    ],
  },
  {
    title: 'Hinglish: change from mobile repair to silai after reviewing matches',
    lang: 'hi',
    turns: [
      ['Nalanda se hoon. 10th pass, mobile repair seekhna hai. Main 20 min tak ja sakta hoon.', { minutes: 20 }],
      ['Yes.', { matches: ['neem'] }],
      ['Actually, silai seekhni hai.', { matches: ['gulmohar'], interest: 'tailoring', minutes: 20 }],
      ['Gulmohar.', { selectedId: 'gulmohar' }],
    ],
  },
];

for (const scenario of scenarios) {
  test('Simulated transcript — ' + scenario.title, context => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 27, 12) });
    let state = startSession(scenario.lang);
    for (const [words, expected] of scenario.turns) {
      state = respond(state, words);
      assert.equal(state.lang, scenario.lang, words);
      const values = { ...state.profile, ...state };
      for (const [field, value] of Object.entries(expected)) {
        if (field === 'reply') assert.match(state.lastReply, value, words);
        else assert.deepEqual(values[field], value, words + ' [' + field + ']');
      }
    }
  });
}
