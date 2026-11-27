import { courses } from './catalogue.mjs';

const limit = document.getElementById('map-limit');
const panel = document.getElementById('journey-map');
const count = document.getElementById('map-count');
const offline = document.getElementById('offline-status');

function connectionMessage() {
  offline.hidden = navigator.onLine;
  offline.textContent = navigator.onLine ? '' : document.documentElement.lang === 'hi' ?
    'आप ऑफ़लाइन हैं। यहीं टाइप करके जारी रखें। Wispr Flow से बोलने के लिए इंटरनेट चाहिए।' :
    'You are offline. Type to continue with the local course guide. Wispr Flow needs internet for dictation.';
}

function drawMap() {
  const hi = document.documentElement.lang === 'hi';
  const minutes = Number(limit.value);
  panel.dataset.budget = String(minutes);
  let within = 0;
  for (const course of courses) {
    const tag = panel.querySelector('.p-' + course.id);
    tag.querySelector('span').textContent = course.centre[hi ? 'hi' : 'en'];
    tag.querySelector('small').textContent = course.minutes + (hi ? ' मिनट' : ' min');
    if (course.minutes <= minutes) within++;
  }
  for (const option of limit.options) option.textContent = option.value + (hi ? ' मिनट' : ' min');
  count.textContent = hi ? 'समय सीमा में ' + within + ' केंद्र' :
    within + (within === 1 ? ' centre' : ' centres') + ' within reach';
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
