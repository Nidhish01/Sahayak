import assert from 'node:assert/strict';
import test from 'node:test';
import { respond, startSession } from '../src/conversation.mjs';
import { loadLanguage } from '../src/languages.mjs';

// Written learner turns, independent of the dictionaries used to parse them.
const utterances = {
  ta: {
    completed: 'நான் நாலந்தாவில் இருக்கிறேன். பத்தாம் வகுப்பு முடித்தேன். தையல் கற்க விருப்பம். அரை மணி நேரம் செல்லலாம்.',
    incomplete: 'நான் நாலந்தாவில் இருக்கிறேன். தையல் கற்க விருப்பம். பத்தாம் வகுப்பு தேர்ச்சி பெறவில்லை. அரை மணி செல்லலாம்.',
    yes: 'ஆமாம்',
  },
  te: {
    completed: 'నేను నలందలో ఉంటాను. పదో తరగతి పూర్తి చేశాను. కుట్టుపని నేర్చుకోవాలి. అరగంట ప్రయాణించగలను.',
    incomplete: 'నేను నలందలో ఉంటాను. కుట్టుపని నేర్చుకోవాలి. పదో తరగతి పాస్ కాలేదు. అరగంట వెళ్లగలను.',
    yes: 'అవును',
  },
  kn: {
    completed: 'ನಾನು ನಳಂದದಲ್ಲಿ ವಾಸಿಸುತ್ತೇನೆ. ಹತ್ತನೇ ತರಗತಿ ಮುಗಿಸಿದ್ದೇನೆ. ಬಟ್ಟೆ ಹೊಲಿಯಲು ಕಲಿಯಬೇಕು. ಅರ್ಧ ಗಂಟೆ ಪ್ರಯಾಣಿಸಬಹುದು.',
    incomplete: 'ನಾನು ನಳಂದದಲ್ಲಿ ಇದ್ದೇನೆ. ಹೊಲಿಗೆ ಕಲಿಯಬೇಕು. ಹತ್ತನೇ ತರಗತಿ ಪಾಸಾಗಿಲ್ಲ. ಅರ್ಧ ಗಂಟೆ ಹೋಗಬಹುದು.',
    yes: 'ಹೌದು',
  },
  ml: {
    completed: 'ഞാൻ നളന്ദയിലാണ് താമസം. പത്താം ക്ലാസ് കഴിഞ്ഞു. തയ്യൽ പഠിക്കണം. അര മണിക്കൂർ യാത്ര ചെയ്യാം.',
    incomplete: 'ഞാൻ നളന്ദയിലാണ്. തയ്യൽ പഠിക്കണം. പത്താം ക്ലാസ് ജയിച്ചില്ല. അര മണിക്കൂർ പോകാം.',
    yes: 'അതെ',
  },
  sa: {
    completed: 'नालन्दायां निवसामि। दशमीं कक्षाम् उत्तीर्णा। वस्त्रसीवनं शिक्षितुम् इच्छामि। अर्धघण्टाम् गन्तुं शक्नोमि।',
    incomplete: 'नालन्दायां निवसामि। वस्त्रसीवनं शिक्षितुम् इच्छामि। दशमीं कक्षाम् न उत्तीर्णा। अर्धघण्टाम् गन्तुं शक्नोमि।',
    yes: 'आम्',
  },
  kok: {
    completed: 'हांव नालंदांत रावतां. धावी यत्ता पास जालां. कपडे शिवपाक शिकपाची इत्सा आसा. अर्दो तास वचूंक शकतां.',
    incomplete: 'हांव नालंदांत रावतां. कपडे शिवपाक शिकपाची इत्सा आसा. धावी यत्ता पास जावंक ना. अर्दो तास वचूंक शकतां.',
    yes: 'हय',
  },
  mai: {
    completed: 'हम नालंदामे रहैत छी। दसम कक्षा पास छी। कपड़ा सिअब सीखऽ चाहैत छी। आध घंटा जा सकैत छी।',
    incomplete: 'हम नालंदामे रहैत छी। कपड़ा सिअब चाहैत छी। दसम कक्षा पास नहि भेलहुँ। आध घंटा जा सकैत छी।',
    yes: 'हँ',
  },
  bho: {
    completed: 'हम नालंदा में रहेनी। दसवाँ किलास पास बानी। कपड़ा सिले के सीखल चाहत बानी। आध घंटा जा सकेनी।',
    incomplete: 'हम नालंदा में रहेनी। कपड़ा सिले के सीखल चाहत बानी। दसवाँ किलास पास ना भइनी। आध घंटा जा सकेनी।',
    yes: 'ठीक बा',
  },
};

for (const [language, words] of Object.entries(utterances)) {
  test(language + ' keeps the skill, district, school level and one-way time in a single reply', async context => {
    context.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 10, 27, 12) });
    await loadLanguage(language);
    const state = respond(startSession(language), words.completed);
    assert.equal(state.lang, language);
    assert.equal(state.stage, 'confirm');
    assert.equal(state.profile.district, 'Nalanda');
    assert.equal(state.profile.education, 10);
    assert.equal(state.profile.interest, 'tailoring');
    assert.equal(state.profile.minutes, 30);
    assert.deepEqual(respond(state, words.yes).matches, ['gulmohar']);
  });

  test(language + ' asks for the completed class when the learner mentions a failed class', async () => {
    await loadLanguage(language);
    const state = respond(startSession(language), words.incomplete);
    assert.equal(state.lang, language);
    assert.equal(state.stage, 'intake');
    assert.equal(state.pending, 'education');
    assert.equal(state.profile.education, null);
    assert.equal(state.profile.minutes, 30);
    assert.deepEqual(state.matches, []);
  });
}
