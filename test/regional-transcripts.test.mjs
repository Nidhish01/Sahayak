import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLanguage } from '../src/languages.mjs';
import { startSession, respond } from '../src/conversation.mjs';

// Fixed, written sample utterances. These exercise transcript interpretation,
// independently of any handset, speech model or dictation provider.
const examples = [
  {
    code: 'brx', skill: 'tailoring', minutes: 30, match: 'gulmohar',
    profile: 'आं नालन्दायाव थायो। जि थाखो पास खालामबाय। जि सुनाय सोलोंनो लुबैयो। थामजि मिनिट थांनो हायो।',
    yes: 'औ', incomplete: 'आं जि थाखो पास खालामाखै।',
  },
  {
    code: 'doi', skill: 'repair', minutes: 20, match: 'neem',
    profile: 'में नालंदा च रौह्नां। दसमीं जमात पास कीती ऐ। मोबाइल दी मरम्मत सिक्खनी ऐ। बीह् मिंट जाई सकनां।',
    yes: 'हां जी', incomplete: 'दसमीं जमात पास नेईं कीती।',
  },
  {
    code: 'ks', skill: 'tailoring', minutes: 30, match: 'gulmohar',
    profile: 'بہٕ چھُس نالندہس منز روزان۔ دہم کلاس چھُ پاس کَرمُت۔ سلائی ہیچھُن یژھان چھُس۔ ۳۰ منٹ ہیکہٕ گٔژھِتھ۔',
    yes: 'آ', incomplete: 'دہم کلاس پاس نہ کرمت۔',
  },
  {
    code: 'mni', skill: 'repair', minutes: 20, match: 'neem',
    profile: 'ꯑꯩ ꯅꯥꯂꯟꯗꯥꯗꯥ ꯂꯩ꯫ ꯀ꯭ꯂꯥꯁ ꯱꯰ ꯄꯥꯁ ꯇꯧꯔꯦ꯫ ꯐꯣꯟ ꯁꯦꯝꯖꯤꯟꯕꯥ ꯇꯝꯕꯥ ꯄꯥꯝꯃꯤ꯫ ꯃꯤꯅꯤꯠ ꯲꯰ ꯆꯠꯄꯥ ꯉꯝꯃꯤ꯫',
    yes: 'ꯍꯣꯏ', incomplete: 'ꯀ꯭ꯂꯥꯁ ꯱꯰ ꯄꯥꯁ ꯇꯧꯈꯤꯗꯦ꯫',
  },
  {
    code: 'sat', skill: 'tailoring', minutes: 30, match: 'gulmohar',
    profile: 'ᱤᱧ ᱱᱟᱞᱚᱱᱫᱟ ᱨᱮᱧ ᱛᱟᱦᱮᱱᱟ᱾ ᱜᱮᱞ ᱠᱞᱟᱥ ᱯᱟᱥ ᱟᱠᱟᱫᱟᱹᱧ᱾ ᱥᱮᱞᱟᱭ ᱪᱮᱫ ᱥᱟᱱᱟᱭᱮᱫᱤᱧ᱾ ᱯᱮ ᱜᱮᱞ ᱢᱤᱱᱤᱴ ᱥᱮᱱ ᱫᱟᱲᱮᱭᱟᱹᱧ᱾',
    yes: 'ᱦᱮᱸ', incomplete: 'ᱜᱮᱞ ᱠᱞᱟᱥ ᱵᱟᱹᱧ ᱯᱟᱥ ᱞᱮᱱᱟ᱾',
  },
  {
    code: 'sd', skill: 'repair', minutes: 15, match: 'neem',
    profile: 'مان نالندا ۾ رهان ٿو. ڏهون درجو پاس ڪيو آهي. فون جي مرمت سکڻ چاهيان ٿو. پندرهن منٽ وڃي سگهان ٿو.',
    yes: 'ها', incomplete: 'مون ڏهون درجو پاس نه ڪيو آهي.',
  },
];

for (const example of examples) {
  test('Regional transcript and school clarification in ' + example.code, async context => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 27, 12) });
    await loadLanguage(example.code);
    let session = respond(startSession(example.code), example.profile);
    assert.equal(session.profile.district, 'Nalanda');
    assert.equal(session.profile.interest, example.skill);
    assert.equal(session.profile.education, 10);
    assert.equal(session.profile.minutes, example.minutes);
    assert.equal(session.stage, 'confirm');
    session = respond(session, example.yes);
    assert.deepEqual(session.matches, [example.match]);
    const revised = respond(session, example.incomplete);
    assert.equal(revised.profile.education, null);
    assert.equal(revised.pending, 'education');
    assert.equal(revised.profile.interest, example.skill);
    assert.equal(revised.profile.minutes, example.minutes);
  });
}
