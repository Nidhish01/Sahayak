// National Qualifications Register snapshot, checked 27 November 2026.
// Entry requirements and qualification titles come from the linked records.
const qualifications = {
  tailor: {
    title: { en: 'Garment tailoring', hi: 'कपड़ों की सिलाई' },
    description: {
      en: 'Take measurements, cut fabric to a pattern, stitch clothes and alter them to fit.',
      hi: 'नाप लेना, नमूने के हिसाब से कपड़ा काटना, कपड़े सिलना और उनकी फिटिंग ठीक करना सीखें।',
    },
    officialTitle: 'Tailor',
    awardingBody: 'National Academy of RUDSETI',
    qualificationCode: 'QG-2.5-AP-03424-2024-V2-RUDSETI',
    sourceUrl: 'https://nqr.gov.in/qualifications/12893',
    sourceFileUrl: 'https://www.nqr.gov.in/qualification/file/STT-qualifications-NCVET%20-%20Tailor.pdf',
    level: 2.5,
    validUntil: '2027-12-17',
    minimumAge: 18,
    entryRoutes: [
      { school: 9, years: 0 },
      { school: 8, years: 1.5 },
      { school: 5, years: 6 },
      { literate: true, years: 7.5 },
      { level: 2, years: 0.5 },
    ],
    entryNote: {
      en: 'Class 9 is one entry route. Class 8 with 18 months of tailoring experience also counts. The record lists other routes through experience or an earlier qualification.',
      hi: 'नौवीं पास होना एक रास्ता है। आठवीं पास होने के साथ सिलाई का डेढ़ साल का अनुभव भी मान्य है। अनुभव या पहले की योग्यता से जुड़े और रास्ते भी दिए गए हैं।',
    },
  },
  sportswear: {
    title: { en: 'Sportswear stitching', hi: 'खेल के कपड़ों की सिलाई' },
    description: {
      en: 'Make patterns for sports clothes, cut the pieces, sew them together and check the finished garment.',
      hi: 'खेल के कपड़ों का नमूना बनाना, उसके हिसाब से कपड़ा काटना, टुकड़े सिलना और तैयार कपड़े की जाँच करना सीखें।',
    },
    officialTitle: 'Sportswear Maker',
    awardingBody: 'MSME Technology Centre',
    qualificationCode: 'QG-03-AP-03505-2025-V1-MSME',
    sourceUrl: 'https://nqr.gov.in/qualifications/13164',
    sourceFileUrl: 'https://www.nqr.gov.in/qualification/file/QF_%20Sportswear%20Maker.pdf',
    level: 3,
    validUntil: '2028-02-18',
    minimumAge: 15,
    entryRoutes: [
      { school: 10, years: 0 },
      { school: 9, years: 1.5 },
      { school: 8, years: 3 },
      { school: 5, years: 7.5 },
      { level: 2.5, years: 1.5 },
      { level: 2, years: 3 },
    ],
    // Only the linked qualification file gives these alternatives or lower thresholds.
    // A centre must confirm which entry rule it currently accepts.
    fileOnlyRoutes: [
      { school: 9, years: 1 },
      { school: 8, years: 2 },
      { school: 5, years: 5 },
      { school: 8, additionalRequirement: 'twoYearNtcOrNacAfterClass8', years: 0 },
      { school: 8, additionalRequirement: 'regularSchoolingForTwoYearProgramme', years: 0 },
      { school: 9, additionalRequirement: 'continuingRegularSchooling', years: 0 },
    ],
    entryNote: {
      en: 'Class 10 is one entry route. For Classes 5, 8 and 9, the register and its qualification file give different experience requirements. Ask a centre which rule it uses.',
      hi: 'दसवीं पास होना एक रास्ता है। पाँचवीं, आठवीं और नौवीं के लिए रजिस्टर और उसकी योग्यता फ़ाइल में अनुभव की शर्तें अलग हैं। केंद्र से पूछें कि कौन सी शर्त लागू है।',
    },
  },
  smartphone: {
    title: { en: 'Smartphone repair', hi: 'मोबाइल फ़ोन की मरम्मत' },
    description: {
      en: 'Find out why a phone has stopped working, replace faulty parts and fix common software problems.',
      hi: 'फ़ोन खराब होने की वजह ढूँढना, खराब पुर्ज़े बदलना और सॉफ़्टवेयर की आम दिक्कतें ठीक करना सीखें।',
    },
    officialTitle: 'Repair and Maintenance Assistant “Smart Phones”',
    awardingBody: 'National Institute of Electronics and Information Technology (NIELIT)',
    qualificationCode: 'QG-03-EH-02595-2024-V1-NIELIT',
    sourceUrl: 'https://nqr.gov.in/qualifications/11654',
    sourceFileUrl: 'https://nqr.gov.in/qualification/file/QF_Repair%20and%20Maintenance%20Assistant%20%E2%80%9CSmart%20Phones%E2%80%9D.pdf',
    level: 3,
    validUntil: '2027-05-30',
    minimumAge: 17,
    entryRoutes: [
      { school: 10, years: 0 },
      { school: 8, years: 3 },
      { level: 2, years: 1.5 },
    ],
    entryNote: {
      en: 'Class 10 or equivalent is one entry route. Other routes include Class 8 with three years of relevant work, or a relevant NSQF Level 2 qualification with 18 months of experience.',
      hi: 'दसवीं या उसके बराबर की पढ़ाई एक रास्ता है। आठवीं के साथ तीन साल का संबंधित अनुभव, या इसी काम की एनएसक्यूएफ़ स्तर 2 की योग्यता के साथ डेढ़ साल का अनुभव भी मान्य है।',
    },
  },
};

// Fictional centres and one-way travel times from the same example village in Nalanda.
const demoCentres = [
  { id: 'gulmohar', centre: { en: 'Gulmohar', hi: 'गुलमोहर' }, minutes: 20, interest: 'tailoring', qualification: 'tailor' },
  { id: 'palash', centre: { en: 'Palash', hi: 'पलाश' }, minutes: 40, interest: 'tailoring', qualification: 'sportswear' },
  { id: 'neem', centre: { en: 'Neem', hi: 'नीम' }, minutes: 15, interest: 'repair', qualification: 'smartphone' },
];

export const courses = demoCentres.map(({ qualification, ...centre }) => ({
  ...qualifications[qualification],
  ...centre,
  district: 'Nalanda',
  isDemoCentre: true,
}));

export function getCourse(id) {
  return courses.find(course => course.id === id);
}

function hasNumber(value) {
  return Number.isFinite(value) && value >= 0;
}

// Each entry route is an AND of its listed facts. Missing facts remain unknown.
function prerequisite(route, profile) {
  if (route.school !== undefined) {
    if (!hasNumber(profile.education)) return undefined;
    if (profile.education < route.school) return false;
    return route.additionalRequirement ? profile[route.additionalRequirement] : true;
  }
  if (route.literate) return profile.literate;
  if (!hasNumber(profile.previousNsqfLevel)) return undefined;
  return profile.previousNsqfLevel === route.level;
}

function evaluateRoute(route, profile) {
  const prior = prerequisite(route, profile);
  const experience = hasNumber(profile.experience) ? profile.experience : undefined;
  if (prior === false || (experience !== undefined && experience < route.years)) return 'unmatched';
  if (prior !== true || (route.years > 0 && experience === undefined)) return 'check';
  return 'meets';
}

// This assesses a published education/experience route. The centre verifies age
// (when unknown) and other admission conditions separately.
export function evaluateEntry(course, profile) {
  if (hasNumber(profile.age) && profile.age < course.minimumAge) return 'unmatched';
  const statuses = course.entryRoutes.map(route => evaluateRoute(route, profile));
  if (statuses.includes('meets')) return 'meets';
  if (statuses.includes('check')) return 'check';
  if (course.fileOnlyRoutes?.some(route => evaluateRoute(route, profile) !== 'unmatched')) return 'check';
  return 'unmatched';
}

export function entryNeedsExperience(course, profile) {
  if (hasNumber(profile.experience) || evaluateEntry(course, profile) !== 'check') return false;
  return course.entryRoutes.some(route => route.years > 0 && prerequisite(route, profile) === true);
}

export function matchCourses(profile, asOf = new Date()) {
  const district = String(profile.district ?? '').trim().toLowerCase();
  if (!['nalanda', 'नालंदा', 'नालन्दा'].includes(district)) return [];
  if (!hasNumber(profile.minutes) && profile.minutes !== Infinity) return [];
  const date = asOf.toISOString().slice(0, 10);
  return courses.filter(course =>
    course.validUntil >= date &&
    course.interest === profile.interest &&
    course.minutes <= profile.minutes &&
    evaluateEntry(course, profile) !== 'unmatched'
  ).sort((first, second) => first.minutes - second.minutes);
}
