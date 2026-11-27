// Compact source format for the guided language packs. Each row follows the
// named keys below. Placeholder names stay in English when translating.
export const groups = {
  ui: 'language how start browse hero tagline around examples limit reachable guide options dataNote chat conversation restart replay soundOn soundOff reply send dictateHint autoSend preferences skill district schooling age experience requirements source choose save before close you centre minutes years offline noVoice',
  talk: 'welcome askSkill askDistrict askSchool askMinutes askExperience confirm yes no unclear correct found compare next repeat pick selected none widen kept otherDistrict ended again batch ageMin checkEntry',
  terms: 'tailor repair districtName classWord minute hour half yes no next repeat compare choose end restart skip none',
};

export function defineLocale({ ui, talk, terms, courses, numbers, incompleteSchool }) {
  const pack = { courses, numbers, incompleteSchool };
  for (const [group, values] of Object.entries({ ui, talk, terms })) {
    const keys = groups[group].split(' ');
    if (values.length !== keys.length) throw new Error(group + ': expected ' + keys.length + ' entries, received ' + values.length);
    pack[group] = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  }
  return pack;
}
