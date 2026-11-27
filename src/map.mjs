import { courses } from './catalogue.mjs';
import { courseText, packFor, format } from './languages.mjs';

const limit = document.getElementById('map-limit');
const panel = document.getElementById('journey-map');
const count = document.getElementById('map-count');
const offline = document.getElementById('offline-status');

function connectionMessage() {
  offline.hidden = navigator.onLine;
  offline.textContent = navigator.onLine ? '' : packFor(document.documentElement.lang)?.ui.offline ?? (document.documentElement.lang === 'hi' ?
    'आप ऑफ़लाइन हैं। यहीं टाइप करके जारी रखें। Wispr Flow से बोलने के लिए इंटरनेट चाहिए।' :
    'You are offline. Type to continue with the local course guide. Wispr Flow needs internet for dictation.');
}

function drawMap() {
  const lang = document.documentElement.lang;
  const hi = lang === 'hi';
  const pack = packFor(lang);
  const unit = ' ' + (pack?.ui.minutes ?? (hi ? 'मिनट' : 'min'));
  const minutes = Number(limit.value);
  panel.dataset.budget = String(minutes);
  let within = 0;
  for (const course of courses) {
    const tag = panel.querySelector('.p-' + course.id);
    tag.querySelector('span').textContent = courseText(course, lang).centre;
    tag.querySelector('small').textContent = course.minutes + unit;
    if (course.minutes <= minutes) within++;
  }
  for (const option of limit.options) option.textContent = option.value + unit;
  count.textContent = pack ? format(pack.ui.reachable, {count: within}) : hi ?
    'समय सीमा में ' + within + ' केंद्र' : within + (within === 1 ? ' centre' : ' centres') + ' within reach';
  connectionMessage();
}

limit.addEventListener('change', drawMap);
new MutationObserver(drawMap).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
drawMap();
window.addEventListener('online', connectionMessage);
window.addEventListener('offline', connectionMessage);
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Browser privacy settings may disable caching. The online app still works.
  });
}
