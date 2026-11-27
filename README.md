# Raahi / राही

Raahi helps a learner in Nalanda, Bihar answer a practical question. **“Where can I learn silai and still get home on time?”** A short conversation turns everyday Hindi, English or Hinglish into a shortlist using published entry routes and a one-way travel limit. This is the Raahi project for the Wispr Flow Build for Bharat challenge, hosted in the Sahayak repository.

## Run locally

Use Node.js 20 or later. The app has no package dependencies. From the repository root run:

~~~sh
npm start
~~~

Open **http://127.0.0.1:4173/**. To publish the web app on a static host, run `npm run build` and serve the generated `dist/` directory over HTTPS. The app supports hosting under a subdirectory.

## Try one journey

1. Start a conversation and tap **Your reply**. With Wispr Flow installed, hold the Android Flow bubble or use your configured desktop shortcut. Release, review the transcript and send it. For a voice-led walkthrough, enable **Send dictated phrases automatically** before dictating. Ordinary typing and the Send button are always available. [Wispr Flow Android instructions](https://docs.wisprflow.ai/articles/5906198129-starting-your-first-dictation-on-android)
2. Say “I live in Nalanda, I passed class ten, I want to learn silai.” When asked about the journey, say “आधा घंटा”. Confirm the profile. Gulmohar’s 20-minute tailoring course fits.
3. Say “Actually, I can travel forty-five minutes.” Palash appears too. Say “दोनों में क्या फ़र्क है?” and hear how sportswear stitching differs from garment tailoring. Say “Choose Gulmohar.” Replay the choice or use **Save course note** to take the course details and questions with you.
4. Try a ten-minute limit. Raahi asks before widening the search. Try an unclear district, a lower school class or a different trade to hear its follow-up questions. Speech playback uses a voice available on the device.

## Data a learner can check

| Qualification | NSQF level | Example centre | Example one-way journey |
| --- | --- | --- | --- |
| [Tailor](https://nqr.gov.in/qualifications/12893) | 2.5 | Gulmohar | 20 min |
| [Sportswear Maker](https://nqr.gov.in/qualifications/13164) | 3 | Palash | 40 min |
| [Repair and Maintenance Assistant “Smart Phones”](https://nqr.gov.in/qualifications/11654) | 3 | Neem | 15 min |

The catalogue records official titles, entry routes, minimum ages, validity dates and links to the qualification files. For Sportswear Maker, the register and its attachment give different experience thresholds in some routes. Those cases need centre confirmation. Centres and journey times in this prototype are fictional. A learner should confirm the actual address, journey, fees, documents, next batch and available seats with a real provider. [National Qualifications Register catalogue](https://kaushalverse.ncvet.gov.in/homepage/repository)

## Resources and verification

Course matching, transcript interpretation and the map run in the browser. They make zero inference or map-service calls per turn. The UI uses system fonts and a schematic drawn in the page. A service worker caches the application after the first successful load. With the app cached, typing, comparison and selection work during a connection loss. The conversation stays in the current browser tab across refreshes. Wispr Flow needs connectivity for transcription. Voice quality, data use and account limits depend on the installed service. [Wispr Flow connection requirements](https://docs.wisprflow.ai/articles/2772472373-what-is-flow)

~~~sh
npm test
npm run build
npm run bench
~~~

The tests cover bilingual conversation turns, corrections, explicit consent to widen a search, selected courses, published entry rules, known minimum ages and qualification validity. The benchmark checks 24 hand-labelled profiles. It reports local lookup CPU time, batch timing and uncompressed shipped JavaScript bytes. These measurements cover a catalogue of three courses. Recorded speech recognition, whole-device battery use, centre availability and outcomes for real learners need separate measurements.

On 27 November 2026, all 54 automated tests passed. An independently written set of 12 simulated conversations (40 learner turns) initially passed 8 scenarios. The four failures led to fixes for everyday Hindi sewing vocabulary, “a quarter of an hour”, a phone mentioned in passing, and time spent on homework being mistaken for commute time. The same 12 scenarios then passed. On Windows x64 with Node 24.16, 744,000 warmed catalogue lookups averaged about 1.3 microseconds of process CPU per lookup. The eight web assets totalled about 96 kB uncompressed, or 30 kB when each file was compressed with gzip. This excludes the separately installed Wispr Flow client and system voices.

## Related projects consulted

| Project | What informed this build |
| --- | --- |
| [Saksham](https://github.com/vaish1409/saksham-serpapi) | Its profile read-back and reasons for a match suit a voice interview. Raahi asks explicitly before widening a commute and stores the course decision in the tab. |
| [SAMVAAD](https://github.com/joshuaglazer-ai/Samvaad-) | Its separation of verified and simulated data informed our centre labels. Each Raahi result also links to the relevant official qualification and explains uncertain entry rules. |
| [Sahayak by hpl99](https://github.com/hpl99/Sahayak) | It combines profile matching with local speech models and reports an initial model download of about 2 GB. Raahi delegates dictation to an installed Wispr Flow client and ships no speech model with the web app. This trades offline dictation for a smaller app download. |

Written from scratch. These repositories served as design references. The benchmark measures this implementation on its own workload.
