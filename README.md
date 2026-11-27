# Raahi / राही

Raahi helps a learner in Nalanda, Bihar answer a practical question. **“Where can I learn silai and still get home on time?”** A short conversation turns a skill, schooling and a one-way travel limit into a shortlist using published entry routes. Choose a language in the page header to begin. This is the Raahi project for the Wispr Flow Build for Bharat challenge, hosted in the Sahayak repository.

## Languages and voice

The picker offers all 22 languages in India's Eighth Schedule, plus Bhojpuri and English. The choices are Assamese, Bengali, Bhojpuri, Bodo, Dogri, English, Gujarati, Hindi, Kannada, Kashmiri, Konkani, Maithili, Malayalam, Manipuri, Marathi, Nepali, Odia, Punjabi, Sanskrit, Santali, Sindhi, Tamil, Telugu and Urdu. India also has languages outside this list. [Eighth Schedule language list](https://www.mha.gov.in/web/sites/default/files/2022-10/LanguagesintheEighthSchedule%5B1%5D.pdf)

English and Hindi support the original free-form interview, including Hinglish. The other 22 choices offer a guided interview with local course descriptions, common terms and numerals, and one-tap replies. Change languages during a search to keep your answers and course selection. The app uses Meitei Mayek for Manipuri, Ol Chiki for Santali, Gurmukhi for Punjabi, and right-to-left layouts for Urdu, Kashmiri and Sindhi. The new translations are prototype drafts. Native-speaker review and tests with real learners are pending.

To dictate, select the language in Wispr Flow too, if the installed version offers it. Read-aloud uses a matching voice installed on the device. Typing and tapping work independently of either speech service. The first use of a new language downloads its text pack, which the app caches for future offline use. [Wispr Flow language settings](https://docs.wisprflow.ai/articles/3191899797-Use-Flow-with-multiple-languages)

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

The multilingual build passed 121 automated tests on 27 November 2026, including guided decisions in every regional pack and independently written multilingual transcripts. Each of the 24 choices was also checked in a narrow browser viewport. The shared app assets are about 37 kB with per-file gzip compression. A regional language adds approximately 2.3–3.3 kB compressed on first selection. These figures exclude the installed Wispr Flow client and device voices.

In the original English/Hindi regression suite, 8 of 12 simulated conversations passed before fixes and all 12 passed afterward. The fixes covered everyday Hindi sewing vocabulary, “a quarter of an hour”, a phone mentioned in passing, and homework time mistaken for commute time.

## Related projects consulted

| Project | What informed this build |
| --- | --- |
| [Saksham](https://github.com/vaish1409/saksham-serpapi) | Its profile read-back and reasons for a match suit a voice interview. Raahi asks explicitly before widening a commute and stores the course decision in the tab. |
| [SAMVAAD](https://github.com/joshuaglazer-ai/Samvaad-) | Its separation of verified and simulated data informed our centre labels. Each Raahi result also links to the relevant official qualification and explains uncertain entry rules. |
| [Sahayak by hpl99](https://github.com/hpl99/Sahayak) | It combines profile matching with local speech models and reports an initial model download of about 2 GB. Raahi delegates dictation to an installed Wispr Flow client and ships no speech model with the web app. This trades offline dictation for a smaller app download. |

Written from scratch. These repositories served as design references. The benchmark measures this implementation on its own workload.
