import test from 'node:test';
import assert from 'node:assert/strict';
import { languages, loadLanguage, packFor, courseText, firstAlias, isRtl, selectVoice } from '../src/languages.mjs';
import { getCourse } from '../src/catalogue.mjs';
import { startSession, respond, switchLanguage } from '../src/conversation.mjs';
import { groups } from '../src/locale-schema.mjs';

const scheduled = 'as bn brx doi gu hi kn ks kok mai ml mni mr ne or pa sa sat sd ta te ur'.split(' ');
test('the picker includes the scheduled languages, Bhojpuri and English', () => {
  assert.deepEqual(Object.keys(languages).sort(), [...scheduled, 'en', 'bho'].sort());
  assert.deepEqual(Object.keys(languages).filter(isRtl).sort(), ['ks','sd','ur']);
  assert.equal(selectVoice([{lang:'en-IN'},{lang:'mni-Beng-IN'}],'mni'), undefined);
  assert.equal(selectVoice([{lang:'mni-Beng-IN'},{lang:'mni-Mtei-IN'}],'mni').lang, 'mni-Mtei-IN');
});

for (const lang of Object.keys(languages).filter(code => code !== 'en' && code !== 'hi')) {
  test(lang + ' supports the guided journey in its own language', async context => {
    context.mock.timers.enable({apis:['Date'], now:Date.UTC(2026,10,27)});
    await loadLanguage(lang);
    const pack = packFor(lang);
    for (const [group, keys] of Object.entries(groups)) {
      for (const key of keys.split(' ')) assert.ok(pack[group][key]?.trim(), group + '.' + key);
    }
    for (const course of pack.courses) {
      assert.equal(course.length, 4);
      assert.ok(course.every(value => typeof value === 'string' && value.trim().length));
    }
    const t = key => firstAlias(pack.terms[key]);
    let s = startSession(lang);
    function turn(text) {
      s = respond(s, text);
      assert.equal(s.lang, lang);
      assert.doesNotMatch(s.lastReply, /undefined|\{\w+\}/);
    }
    assert.ok(s.lastReply.includes(pack.talk.askSkill));
    turn(t('tailor')); turn(t('districtName')); turn('10'); turn(t('half'));
    assert.equal(s.stage, 'confirm');
    assert.equal(s.profile.minutes, 30);
    turn(t('yes'));
    assert.deepEqual(s.matches, ['gulmohar']);
    turn('45 ' + t('minute'));
    assert.deepEqual(s.matches, ['gulmohar','palash']);
    turn(t('compare'));
    assert.ok(s.lastReply.includes(courseText(getCourse('palash'), lang).title));
    turn(t('choose') + ' ' + pack.courses[1][0]);
    assert.equal(s.selectedId,'palash');
    assert.ok(s.lastReply.includes(pack.talk.batch));
    const english = switchLanguage(s, 'en');
    assert.equal(english.selectedId, 'palash');
    assert.ok(english.lastReply.includes('Palash'));
    turn(t('restart')); turn(t('repair')); turn(t('districtName')); turn('10'); turn('10 ' + t('minute')); turn(t('yes'));
    assert.equal(s.stage, 'no-match');
    assert.equal(s.profile.minutes,10);
    turn(t('no'));
    assert.equal(s.profile.minutes,10);
    turn(t('yes'));
    assert.equal(s.profile.minutes,15);
    assert.deepEqual(s.matches,['neem']);
  });
}

const transcripts = [
  ['bn', ['সেলাই শিখতে চাই','নালন্দা','১০','আধা ঘণ্টা','হ্যাঁ']],
  ['ta', ['தையல்','நாலந்தா','௧௦','அரை மணி','ஆம்']],
  ['ur', ['سلائی','نالندہ','۱۰','۳۰ منٹ','ہاں']],
  ['mr', ['शिवणकाम','नालंदा','१०','३० मिनिटे','हो']],
];
for (const [code, words] of transcripts) {
  test(code + ' accepts an independently written script and local digits', async context => {
    context.mock.timers.enable({apis:['Date'], now:Date.UTC(2026,10,27)});
    await loadLanguage(code);
    const s = words.reduce(respond, startSession(code));
    assert.equal(s.profile.education,10);
    assert.equal(s.profile.minutes,30);
    assert.deepEqual(s.matches,['gulmohar']);
    assert.deepEqual(s.messages.filter(m=>m.role==='user').map(m=>m.text),words);
  });
}
