import test from 'node:test';
import assert from 'node:assert/strict';
import { startSession, createSession, respond } from '../src/conversation.mjs';

const talk = (state, ...turns) => turns.reduce(respond, state);
const english = () => startSession('en');
const profile = 'I live in Nalanda, passed class ten, want to learn tailoring and can travel ';
const matching = (limit = 45) => talk(english(), profile + limit + ' minutes.', 'Yes');

test('retains the facts in a naturally spoken Hindi question and asks only for travel', () => {
  const learner = talk(startSession('hi'), 'मैं नालंदा से हूँ, दसवीं पास हूँ। घर के पास कहीं सिलाई सीख सकते हैं?');
  assert.equal(learner.pending, 'minutes');
  const confirmed = talk(learner, 'आधा घंटा।');
  assert.equal(confirmed.stage, 'confirm');
  assert.equal(confirmed.profile.minutes, 30);
  const result = talk(confirmed, 'हाँ, सही समझा।');
  assert.deepEqual(result.matches, ['gulmohar']);
  assert.match(result.lastReply, /गुलमोहर/);
  assert.match(result.lastReply, /20/);
});

test('handles Hindi digits, Roman Hindi, changes of language and spoken corrections', () => {
  const first = talk(english(), 'Nalanda se hun, dasvi pass, silai seekhni hai, aadha ghanta.');
  assert.equal(first.stage, 'confirm');
  const switched = talk(first, 'हिंदी में बात करें', 'नहीं, एक तरफ़ पैंतालीस मिनट ठीक हैं।', 'हाँ');
  assert.equal(switched.lang, 'hi');
  assert.deepEqual(switched.matches, ['gulmohar', 'palash']);
  const repair = talk(switched, 'सिलाई नहीं, मोबाइल रिपेयर सीखना है।');
  assert.deepEqual(repair.matches, ['neem']);
  const narrowed = talk(repair, 'अब १० मिनट तक जा सकता हूँ।', 'switch to English');
  assert.equal(narrowed.profile.interest, 'repair');
  assert.equal(narrowed.profile.education, 10);
  assert.equal(narrowed.profile.district, 'Nalanda');
  assert.equal(narrowed.profile.minutes, 10);
  assert.equal(narrowed.lang, 'en');
  assert.equal(narrowed.stage, 'no-match');
});

test('does not choose between ambiguous districts or travel limits', () => {
  const heard = talk(english(), 'Tailoring, class ten, 30 minutes, Nalanda or Nawada.');
  assert.equal(heard.profile.district, null);
  assert.equal(heard.pending, 'district');
  const confirmed = talk(heard, 'Nawada');
  assert.equal(confirmed.pending, 'district-check');
  const unavailable = talk(confirmed, 'Yes');
  assert.equal(unavailable.stage, 'no-match');
  assert.equal(unavailable.profile.district, 'Nawada');
  assert.deepEqual(unavailable.matches, []);
  const corrected = talk(unavailable, 'Actually Nalanda, not Nawada');
  assert.deepEqual(corrected.matches, ['gulmohar']);
  const unclear = talk(corrected, 'Can travel 15 or 50 minutes.');
  assert.equal(unclear.profile.minutes, null);
  assert.equal(unclear.pending, 'minutes');
  assert.deepEqual(unclear.matches, []);
  const roundTrip = talk(unclear, '30 minutes round trip.');
  assert.equal(roundTrip.pending, 'minutes');
  const repaired = talk(roundTrip, '15 minutes one way.', 'yes');
  assert.equal(repaired.stage, 'no-match');
  assert.equal(repaired.profile.minutes, 15);
});

test('only widens a constraint after the learner hears the preview and agrees to a new limit', () => {
  const empty = matching(10);
  assert.equal(empty.stage, 'no-match');
  assert.deepEqual(empty.matches, []);
  const preview = talk(empty, 'Yes');
  assert.equal(preview.pending, 'widen');
  assert.equal(preview.profile.minutes, 10);
  assert.deepEqual(preview.matches, []);
  const declined = talk(preview, 'No');
  assert.equal(declined.profile.minutes, 10);
  assert.deepEqual(declined.matches, []);
  const accepted = talk(declined, 'Yes', 'Yes');
  assert.equal(accepted.profile.minutes, 20);
  assert.deepEqual(accepted.matches, ['gulmohar']);
  assert.equal(empty.profile.minutes, 10);
});

test('compares the two trades within tailoring and selects the named centre', () => {
  const result = matching();
  assert.match(result.lastReply, /2 options/);
  assert.match(result.lastReply, /Palash/);
  assert.match(result.lastReply, /compare/);
  const comparison = talk(result, 'दोनों में क्या फ़र्क है?');
  assert.match(comparison.lastReply, /Gulmohar/);
  assert.match(comparison.lastReply, /Palash/);
  const ambiguous = talk(comparison, 'choose this one');
  assert.equal(ambiguous.selectedId, null);
  const named = talk(ambiguous, 'Palash');
  assert.equal(named.selectedId, 'palash');
  assert.match(named.lastReply, /40-minute/);
  assert.match(named.lastReply, /seat/);
  assert.equal(talk(named, 'repeat').lastReply, named.lastReply);
  assert.match(talk(named, 'Can I enrol? Is a seat available?').lastReply, /needs to confirm/);
  const next = talk(result, 'अगला');
  assert.equal(next.activeId, 'palash');
  assert.match(talk(next, 'दोहराइए').lastReply, /Palash/);
  assert.equal(talk(next, 'choose Neem').selectedId, null);
});

test('explicit negative trade preferences do not become recommendations', () => {
  const newInterest = talk(matching(), 'I want phone repair, not tailoring.');
  assert.deepEqual(newInterest.matches, ['neem']);
  const onlyNegative = talk(newInterest, "I don't want mobile repair.");
  assert.equal(onlyNegative.pending, 'interest');
  assert.equal(onlyNegative.profile.interest, null);
  assert.deepEqual(onlyNegative.matches, []);
  const hindi = talk(newInterest, 'मोबाइल रिपेयर नहीं सीखना है।');
  assert.equal(hindi.pending, 'interest');
  const unsupported = talk(newInterest, 'Change my skill to welding');
  assert.equal(unsupported.pending, 'interest');
  assert.deepEqual(unsupported.matches, []);
});

test('checks work experience against the published alternative eligibility route', () => {
  const learner = talk(english(), 'Nalanda, class 8, mobile repair, 30 minutes.');
  assert.equal(learner.pending, 'experience');
  const short = talk(learner, '18 months', 'Yes');
  assert.equal(short.profile.experience, 1.5);
  assert.equal(short.stage, 'no-match');
  const enough = talk(learner, 'तीन साल', 'हाँ');
  assert.deepEqual(enough.matches, ['neem']);
  const unknown = talk(learner, 'skip', 'yes');
  assert.deepEqual(unknown.matches, []);
  assert.match(unknown.lastReply, /confirm/);
});

test('understands elapsed time separately from a class or age elsewhere in the utterance', () => {
  const learner = talk(english(), 'I am 16 years old, Nalanda, thirty minutes, tenth pass, mobile repair.', 'yes');
  assert.equal(learner.profile.education, 10);
  assert.equal(learner.profile.minutes, 30);
  assert.equal(learner.profile.age, 16);
  assert.deepEqual(learner.matches, []);
  const longer = talk(english(), 'one and a half hours, tenth pass, Nalanda, tailoring.');
  assert.equal(longer.profile.minutes, 90);
  assert.equal(longer.profile.education, 10);
});

test('volunteered ages are checked without assuming all years are trade experience', () => {
  const learner = talk(english(), 'I’m 16, class 10, Nalanda, phone repair, 30 minutes', 'yes');
  assert.equal(learner.profile.age, 16);
  assert.deepEqual(learner.matches, []);
  assert.match(learner.lastReply, /17/);
  const hindi = talk(startSession('hi'), 'मेरी उम्र १६ साल है, नालंदा से हूँ। दसवीं पास, मोबाइल रिपेयर, आधा घंटा।', 'हाँ');
  assert.equal(hindi.profile.age, 16);
  assert.equal(hindi.profile.experience, null);
  assert.deepEqual(hindi.matches, []);
  const experienced = talk(english(), 'I am 21 years old. Nalanda, phone repair, class 8, 30 minutes, worked for two years.', 'yes');
  assert.equal(experienced.profile.experience, 2);
  assert.deepEqual(experienced.matches, []);
});

test('changing trade keeps schooling and journey but asks about relevant experience again', () => {
  const learner = talk(english(), 'Nalanda class 8 tailoring and 30 minutes', 'three years', 'yes');
  assert.deepEqual(learner.matches, ['gulmohar']);
  const changed = talk(learner, 'I want to learn mobile repair.');
  assert.equal(changed.profile.experience, null);
  assert.equal(changed.profile.education, 8);
  assert.equal(changed.profile.minutes, 30);
  assert.equal(changed.pending, 'experience');
  assert.deepEqual(talk(changed, 'none', 'yes').matches, []);
});

test('empty dictation preserves the pending question and serialized sessions resume', () => {
  const session = talk(english(), 'Nalanda, tailoring, completed class 10');
  assert.equal(session.pending, 'minutes');
  assert.equal(respond(session, '  '), session);
  const restored = JSON.parse(JSON.stringify(session));
  assert.equal(talk(restored, 'noise', 'thirty', 'yes').activeId, 'gulmohar');
  assert.equal(talk(restored, 'stop').stage, 'ended');
  assert.equal(talk(restored, 'stop', 'restart').profile.education, null);
  assert.equal(createSession().stage, 'ready');
});
