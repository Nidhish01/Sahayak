import { courses, getCourse, evaluateEntry } from './catalogue.mjs';
import { startSession, respond } from './conversation.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'raahi.learning-conversation.v1';
const reply = byId('reply');
const form = byId('reply-form');
const log = byId('conversation-log');
const voice = window.speechSynthesis;
const languageTag = { en: 'en-IN', hi: 'hi-IN' };
const stages = new Set(['ready', 'intake', 'confirm', 'results', 'no-match', 'selected', 'ended']);

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (!saved || !['en', 'hi'].includes(saved.lang)) return {};
    if (saved.session && (!stages.has(saved.session.stage) || !saved.session.profile ||
      !Array.isArray(saved.session.messages) || !Array.isArray(saved.session.matches))) return {};
    return saved;
  } catch {
    return {};
  }
}

const saved = restore();
let session = saved.session || null;
let lang = session?.lang || saved.lang || 'en';
let chatOpen = Boolean(session && saved.chatOpen);
let voiceEnabled = saved.voiceEnabled !== false;
let dictationEnabled = saved.dictationEnabled === true;
let speechToken = 0;
let activeSpeech = null;
let autoTimer = 0;
let pendingText = '';
let previousField = '';
let composing = false;
let renderedMessages = [];

const sayIn = (en, hi) => lang === 'hi' ? hi : en;

function persist() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ session, lang, chatOpen, voiceEnabled, dictationEnabled }));
  } catch {
    // The current conversation still works when a browser disables storage.
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function voiceStatus(text = '') {
  const status = byId('voice-status');
  if (status) status.textContent = text;
}

function stopAudio() {
  speechToken++;
  activeSpeech = null;
  voice?.cancel();
}

function speak(text, force = false) {
  stopAudio();
  voiceStatus();
  if (!text || (!voiceEnabled && !force)) return;
  if (!voice || typeof window.SpeechSynthesisUtterance !== 'function') {
    voiceStatus(sayIn('This browser cannot read replies aloud. The reply is in the conversation.',
      'यह ब्राउज़र जवाब बोल नहीं सकता। बातचीत में जवाब पढ़ें।'));
    return;
  }
  const voices = voice.getVoices();
  const choice = voices.find(v => v.lang.toLowerCase() === languageTag[lang].toLowerCase()) ||
    voices.find(v => v.lang.toLowerCase().split('-')[0] === lang);
  if (voices.length && !choice) {
    voiceStatus(sayIn('No English voice is available on this device. The written reply is ready.',
      'इस डिवाइस पर हिंदी की आवाज़ उपलब्ध नहीं है। जवाब बातचीत में पढ़ें।'));
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = choice?.lang || languageTag[lang];
  if (choice) utterance.voice = choice;
  utterance.rate = 0.98;
  const token = speechToken;
  utterance.onend = () => {
    if (token === speechToken) activeSpeech = null;
  };
  utterance.onerror = event => {
    if (token !== speechToken || ['canceled', 'interrupted'].includes(event.error)) return;
    activeSpeech = null;
    voiceStatus(sayIn('Audio was unavailable. Read the reply or try Replay.',
      'आवाज़ उपलब्ध नहीं थी। जवाब पढ़ें या दोबारा सुनने की कोशिश करें।'));
  };
  activeSpeech = utterance;
  voice.speak(activeSpeech);
}

function updateLanguage() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-en][data-hi]')) node.textContent = node.dataset[lang];
  for (const node of document.querySelectorAll('[data-label-en][data-label-hi]')) {
    node.setAttribute('aria-label', lang === 'hi' ? node.dataset.labelHi : node.dataset.labelEn);
  }
  for (const node of document.querySelectorAll('[data-placeholder-en][data-placeholder-hi]')) {
    node.placeholder = lang === 'hi' ? node.dataset.placeholderHi : node.dataset.placeholderEn;
  }
  for (const button of document.querySelectorAll('[data-lang]')) {
    const current = button.dataset.lang === lang;
    button.setAttribute('aria-pressed', String(current));
    button.classList.toggle('is-active', current);
  }
}

function drawMessages() {
  if (!log) return;
  const messages = session?.messages || [];
  let from = renderedMessages.length;
  if (from > messages.length || renderedMessages.some((m, i) =>
    m.role !== messages[i]?.role || m.text !== messages[i]?.text)) {
    log.replaceChildren();
    from = 0;
  }
  for (const m of messages.slice(from)) {
    const line = element('div', 'message message--' + (m.role === 'user' ? 'user' : 'assistant'));
    line.append(
      element('span', 'message__speaker', m.role === 'user' ? sayIn('You', 'आप') : sayIn('Raahi', 'राही')),
      element('p', 'message__text', m.text)
    );
    log.append(line);
  }
  renderedMessages = messages.slice();
  if (chatOpen && from < messages.length) log.scrollTop = log.scrollHeight;
}

function profileItems() {
  const p = session?.profile || {};
  const entries = [];
  if (p.interest) entries.push([sayIn('Skill', 'हुनर'), p.interest === 'repair'
    ? sayIn('Mobile repair', 'मोबाइल रिपेयर') : p.interest === 'tailoring'
      ? sayIn('Tailoring', 'सिलाई') : p.interest]);
  if (p.district) entries.push([sayIn('District', 'ज़िला'), p.district.toLowerCase() === 'nalanda'
    ? sayIn('Nalanda', 'नालंदा') : p.district]);
  if (p.education != null) entries.push([sayIn('Schooling', 'पढ़ाई'),
    Number(p.education) === 0 ? sayIn('No completed class', 'कोई कक्षा पूरी नहीं') :
      sayIn('Class ' + p.education, 'कक्षा ' + p.education)]);
  if (p.minutes != null) entries.push([sayIn('One-way limit', 'एक तरफ़ का समय'), p.minutes + sayIn(' min', ' मिनट')]);
  if (p.age != null) entries.push([sayIn('Age', 'उम्र'), p.age + sayIn(' years', ' साल')]);
  if (p.experience != null) entries.push([sayIn('Experience', 'अनुभव'), p.experience + sayIn(' yr', ' साल')]);
  return entries;
}

function drawProfile() {
  const profile = byId('profile');
  if (!profile) return;
  profile.replaceChildren(...profileItems().map(([label, value]) => {
    const item = element('div', 'profile-item');
    item.append(element('span', 'profile-item__label', label), element('strong', 'profile-item__value', value));
    return item;
  }));
  profile.hidden = !profile.childElementCount;
}

function buildCard(course, mode) {
  const result = mode === 'result';
  const chosen = result && session.selectedId === course.id;
  const card = element('article', 'course-card');
  card.dataset.course = course.id;
  if (result && session?.activeId === course.id) card.classList.add('is-current');
  if (result && session?.selectedId === course.id) card.classList.add('is-selected');
  if (chosen) card.append(element('strong', 'course-card__selection', sayIn('Your course choice', 'आपका चुना हुआ कोर्स')));
  const heading = element('h3', 'course-card__title', course.title[lang]);
  const meta = element('p', 'course-card__meta', course.centre[lang] + ' · ' + course.minutes +
    sayIn(' min one way', ' मिनट एक तरफ़'));
  const description = element('p', 'course-card__body', course.description[lang]);
  const source = element('a', 'course-card__link', sayIn('Official qualification ↗', 'आधिकारिक योग्यता ↗'));
  source.href = course.sourceUrl;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const info = element('div', 'course-card__info');
  info.append(element('span', 'course-card__level', 'NSQF ' + course.level),
    element('span', 'course-card__age', sayIn('Minimum age ', 'न्यूनतम उम्र ') + course.minimumAge + sayIn(' years', ' साल')),
    element('span', 'course-card__sample', sayIn('Demo centre and travel time', 'उदाहरण केंद्र और यात्रा समय')));
  card.append(heading, meta, description, info);
  const entry = element('details', 'course-card__entry');
  entry.append(element('summary', '', sayIn('Entry requirements', 'प्रवेश की शर्तें')),
    element('p', 'course-card__note', course.entryNote[lang]),
    element('p', 'course-card__note', course.officialTitle + ' · ' + course.qualificationCode));
  card.append(entry);
  if (result) {
    const route = evaluateEntry(course, session.profile);
    const check = route === 'meets' ? sayIn('Your schooling and experience fit a published entry route.',
      'आपकी पढ़ाई और अनुभव बताई गई प्रवेश शर्तों में से एक के अनुसार हैं।') :
      sayIn('Ask a training centre which entry route applies to you.', 'किसी प्रशिक्षण केंद्र से पूछें कि कौन सी प्रवेश शर्त आप पर लागू है।');
    card.append(element('p', 'course-card__note', check));
  }
  if (chosen) {
    const next = element('div', 'course-card__next');
    next.append(element('strong', '', sayIn('Before you travel', 'जाने से पहले')),
      element('p', 'course-card__body', sayIn(
        'Ask a real centre offering ' + course.officialTitle + ' about the next batch, fees, documents and available seats. Check the address and your actual journey time.',
        course.officialTitle + ' का कोर्स कराने वाले किसी वास्तविक केंद्र से अगला बैच, फ़ीस, ज़रूरी कागज़ और खाली सीटें पूछें। पता और सफ़र का समय पक्का करें।')));
    card.append(next);
  }
  const footer = element('div', 'course-card__footer');
  footer.append(source);
  if (!result) {
    const explore = element('button', 'course-card__action', sayIn('Ask about this skill', 'इस हुनर के बारे में पूछें'));
    explore.type = 'button';
    explore.dataset.start = course.interest;
    footer.append(explore);
  }
  if (chosen) {
    const save = element('button', 'course-card__action', sayIn('Save course note', 'कोर्स की जानकारी सहेजें'));
    save.type = 'button';
    save.addEventListener('click', () => {
      const lines = [course.title[lang], course.officialTitle + ' · NSQF ' + course.level,
        sayIn('Example centre: ', 'उदाहरण केंद्र: ') + course.centre[lang],
        sayIn('Example one-way journey: ', 'एक तरफ़ का उदाहरण समय: ') + course.minutes + sayIn(' minutes', ' मिनट'),
        sayIn('Minimum age: ', 'न्यूनतम उम्र: ') + course.minimumAge + sayIn(' years', ' साल'),
        course.entryNote[lang], '',
        sayIn('Before travelling, ask a real centre about fees, documents, the next batch, available seats and the actual address.',
          'जाने से पहले असली केंद्र से फ़ीस, कागज़, अगला बैच, खाली सीटें और सही पता पूछें।'), '', course.sourceUrl];
      const url = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\n')], { type: 'text/plain;charset=utf-8' }));
      const link = element('a');
      link.href = url;
      link.download = 'Raahi-' + course.id + '-' + lang + '.txt';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    footer.append(save);
  }
  if (result && session.stage === 'results') {
    const choose = element('button', 'course-card__action', sayIn('Choose this course', 'यह कोर्स चुनें'));
    choose.type = 'button';
    choose.addEventListener('click', () => sendCommand(sayIn('choose ' + course.centre.en, course.centre.hi + ' चुनना है')));
    footer.append(choose);
  }
  card.append(footer);
  return card;
}

function drawCourses() {
  const grid = byId('catalogue-grid');
  if (grid) grid.replaceChildren(...courses.map(c => buildCard(c, 'catalogue')));
}

function drawMatches() {
  const panel = byId('matches');
  if (!panel) return;
  const ids = session?.stage === 'selected' && session.selectedId ?
    [session.selectedId] : session?.matches || [];
  const available = ids.map(getCourse).filter(Boolean);
  panel.replaceChildren(...available.map(c => buildCard(c, 'result')));
  panel.hidden = !available.length;
}

function drawControls() {
  const toggle = byId('voice-toggle');
  if (toggle) {
    const label = voiceEnabled ? sayIn('Mute spoken replies', 'बोले जाने वाले जवाब बंद करें') :
      sayIn('Turn on spoken replies', 'बोले जाने वाले जवाब चालू करें');
    toggle.setAttribute('aria-pressed', String(voiceEnabled));
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.classList.toggle('is-active', voiceEnabled);
    const visible = toggle.querySelector('[data-voice-label]');
    (visible || toggle).textContent = voiceEnabled ? sayIn('Sound on', 'आवाज़ चालू') : sayIn('Sound off', 'आवाज़ बंद');
  }
  if (byId('dictation')) byId('dictation').checked = dictationEnabled;
  if (reply) reply.placeholder = dictationEnabled ? sayIn('Dictate a complete phrase…', 'पूरा वाक्य बोलें…') :
    sayIn('Review your words, then send…', 'अपने शब्द जाँचें, फिर भेजें…');
  if (byId('replay')) byId('replay').disabled = !session?.lastReply;
  if (byId('send') && reply) byId('send').disabled = !reply.value.trim();
}

function draw() {
  if (byId('landing')) byId('landing').hidden = chatOpen;
  if (byId('chat')) byId('chat').hidden = !chatOpen;
  drawMessages();
  drawProfile();
  drawMatches();
  drawControls();
}

function focusReply() {
  if (chatOpen && reply) reply.focus({ preventScroll: true });
}

function stopAutoSend() {
  clearTimeout(autoTimer);
  pendingText = '';
}

function clearField() {
  stopAutoSend();
  previousField = '';
  if (reply) reply.value = '';
}

function sendCommand(text) {
  if (!session || !String(text || '').trim()) return;
  const next = respond(session, text.trim());
  const changedLanguage = lang !== next.lang;
  session = next;
  lang = next.lang;
  if (changedLanguage) {
    updateLanguage();
    drawCourses();
  }
  draw();
  persist();
  focusReply();
  speak(session.lastReply);
}

function sendReply() {
  const text = reply?.value.trim();
  if (!text) return;
  clearField();
  sendCommand(text);
}

function openChat(interest, reset = false) {
  if (!session || reset || session.stage === 'ended') {
    session = startSession(lang);
    renderedMessages = [];
    log?.replaceChildren();
    clearField();
  }
  chatOpen = true;
  draw();
  focusReply();
  byId('chat')?.scrollIntoView({ block: 'start' });
  if (interest === 'tailoring' || interest === 'repair') {
    sendCommand(interest === 'tailoring' ? sayIn('I want to learn tailoring', 'सिलाई सीखनी है') :
      sayIn('I want to learn mobile repair', 'मोबाइल रिपेयर सीखना है'));
  } else {
    persist();
    speak(session.lastReply);
  }
}

function goHome() {
  stopAutoSend();
  stopAudio();
  chatOpen = false;
  draw();
  persist();
  document.querySelector('[data-start]')?.focus({ preventScroll: true });
  byId('landing')?.scrollIntoView({ block: 'start' });
}

function changeLanguage(next) {
  if (!['en', 'hi'].includes(next) || next === lang) return;
  stopAudio();
  if (session?.stage === 'ended') {
    session = { ...session, lang: next };
  } else if (session) {
    session = respond(session, next === 'hi' ? 'हिंदी में बात करें' : 'switch to English');
  }
  lang = next;
  updateLanguage();
  drawCourses();
  draw();
  persist();
  if (chatOpen) {
    focusReply();
    if (session?.stage !== 'ended') speak(session?.lastReply);
  }
}

function queueAutoSend(value) {
  stopAutoSend();
  if (!dictationEnabled || !value.trim()) return;
  pendingText = value;
  autoTimer = setTimeout(() => {
    if (!composing && chatOpen && reply?.value === pendingText && dictationEnabled) sendReply();
  }, 420);
}

reply?.addEventListener('beforeinput', () => { previousField = reply.value; });
reply?.addEventListener('compositionstart', () => {
  composing = true;
  stopAutoSend();
});
reply?.addEventListener('compositionend', event => {
  composing = false;
  if (event.data?.length > 1 && reply.value.trim() === event.data.trim()) queueAutoSend(reply.value);
});
reply?.addEventListener('input', event => {
  drawControls();
  const value = reply.value;
  if (composing || event.isComposing) return;
  if (pendingText === value) return;
  stopAutoSend();
  // Wispr inserts the completed turn into the focused field. Ordinary single
  // keystrokes and edits always wait for Enter/Send, including in this mode.
  const wholeInsertion = !previousField.trim() && value.trim().length > 1 &&
    ['insertText', 'insertReplacementText', 'insertFromPaste', '', undefined].includes(event.inputType);
  if (wholeInsertion) queueAutoSend(value);
  previousField = value;
});
reply?.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !composing && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    sendReply();
  }
});
form?.addEventListener('submit', event => {
  event.preventDefault();
  if (!composing) sendReply();
});

byId('dictation')?.addEventListener('change', event => {
  dictationEnabled = event.currentTarget.checked;
  stopAutoSend();
  drawControls();
  persist();
  focusReply();
});
byId('voice-toggle')?.addEventListener('click', () => {
  voiceEnabled = !voiceEnabled;
  stopAudio();
  drawControls();
  persist();
  if (voiceEnabled && chatOpen) speak(session?.lastReply);
  else voiceStatus();
});
byId('replay')?.addEventListener('click', () => speak(session?.lastReply, true));
byId('restart')?.addEventListener('click', () => openChat(null, true));

document.addEventListener('click', event => {
  const start = event.target.closest('[data-start]');
  if (start) {
    event.preventDefault();
    openChat(start.dataset.start);
    return;
  }
  const language = event.target.closest('[data-lang]');
  if (language) {
    event.preventDefault();
    changeLanguage(language.dataset.lang);
    return;
  }
  const cmd = event.target.closest('[data-command]');
  if (cmd && chatOpen) {
    event.preventDefault();
    sendCommand(lang === 'hi' && cmd.dataset.commandHi ? cmd.dataset.commandHi : cmd.dataset.command);
    return;
  }
  if (event.target.closest('[data-home]')) {
    event.preventDefault();
    goHome();
  }
});

const how = byId('how-dialog');
byId('how-open')?.addEventListener('click', () => how?.showModal());
byId('how-close')?.addEventListener('click', () => how?.close());
how?.addEventListener('click', event => {
  if (event.target !== how) return;
  const rect = how.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) how.close();
});
if (log) {
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
}
voice?.getVoices();
updateLanguage();
drawCourses();
draw();
