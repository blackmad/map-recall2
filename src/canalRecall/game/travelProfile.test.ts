import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resetLanguageForTests, setLanguage } from '../../i18n/index.ts';
import { travelProfile, usesRoadConstraint, usesWaterTest } from './travelProfile.ts';
import { type TravelMode } from './modes.ts';

// The copy fields resolve through t() at call time, so pin the interface
// language for the copy assertions and put it back afterwards.
function inEnglish(fn: () => void): void {
  resetLanguageForTests();
  setLanguage('en', { persist: false });
  try {
    fn();
  } finally {
    setLanguage('en', { persist: false });
    resetLanguageForTests();
  }
}

test('boat profile: water everywhere, no road constraint', () => {
  inEnglish(() => {
    assert.deepEqual(travelProfile('boat'), {
      id: 'boat',
      labelKey: 'setup.travel.boat',
      label: 'Boat',
      extractFile: 'water',
      quizRouteSubject: 'waterway',
      quizRouteQuestionKey: 'ride.question.waterway',
      quizRouteQuestion: 'Which waterway are you on now?',
      learnedKind: 'water',
      motion: 'water',
      vehicle: 'boat',
      networkNoun: 'waterways',
      networkNounSingular: 'waterway',
      recallNounKey: 'ride.noun.canals',
      recallNoun: 'Canals',
      exploreNounKey: 'ride.noun.canals',
      exploreNoun: 'Canals',
      usesRoadConstraint: false,
      usesWaterTest: true,
    });
  });
});

test('car profile rides the streets extract as a bike on the road', () => {
  inEnglish(() => {
    assert.deepEqual(travelProfile('car'), {
      id: 'car',
      labelKey: 'setup.travel.bike',
      label: 'Bike',
      extractFile: 'streets-routing',
      quizRouteSubject: 'street',
      quizRouteQuestionKey: 'ride.question.street',
      quizRouteQuestion: 'Which street are you on now?',
      learnedKind: 'street',
      motion: 'road',
      vehicle: 'bike',
      networkNoun: 'streets',
      networkNounSingular: 'street',
      recallNounKey: 'ride.noun.streets',
      recallNoun: 'Streets',
      exploreNounKey: 'ride.noun.streets',
      exploreNoun: 'Streets',
      usesRoadConstraint: true,
      usesWaterTest: false,
    });
  });
});

test('transit profile: corridors, lines and stops, road-constrained but no water', () => {
  inEnglish(() => {
    assert.deepEqual(travelProfile('transit'), {
      id: 'transit',
      labelKey: 'setup.travel.transit',
      label: 'Transit',
      extractFile: 'transit-network',
      quizRouteSubject: 'line',
      quizRouteQuestionKey: 'ride.question.line',
      quizRouteQuestion: 'Which line are you on now?',
      learnedKind: 'transit',
      motion: 'corridor',
      vehicle: 'transit',
      networkNoun: 'tram lines',
      networkNounSingular: 'line',
      recallNounKey: 'ride.noun.lines',
      recallNoun: 'Lines',
      exploreNounKey: 'ride.noun.linesAndStops',
      exploreNoun: 'lines and stops',
      usesRoadConstraint: true,
      usesWaterTest: false,
    });
  });
});

test('an unknown mode falls back to the boat profile', () => {
  inEnglish(() => {
    assert.deepEqual(travelProfile('hovercraft' as TravelMode), travelProfile('boat'));
  });
});

test('the boolean helpers read the same profile', () => {
  assert.equal(usesRoadConstraint('boat'), false);
  assert.equal(usesRoadConstraint('car'), true);
  assert.equal(usesRoadConstraint('transit'), true);
  assert.equal(usesWaterTest('boat'), true);
  assert.equal(usesWaterTest('car'), false);
  assert.equal(usesWaterTest('transit'), false);
});

test('copy is resolved at call time, not frozen at module load', () => {
  resetLanguageForTests();
  setLanguage('en', { persist: false });
  try {
    assert.equal(travelProfile('boat').label, 'Boat');
    setLanguage('nl', { persist: false });
    const dutch = travelProfile('boat');
    assert.equal(dutch.label, 'Boot');
    assert.equal(dutch.quizRouteQuestion, 'Welke waterweg ben je nu op?');
    assert.equal(dutch.recallNoun, 'Grachten');
    assert.equal(dutch.exploreNoun, 'Grachten');
    assert.equal(travelProfile('car').label, 'Fiets');
    assert.equal(travelProfile('transit').label, 'OV');
    // the non-copy fields do not move with the language
    assert.equal(dutch.extractFile, 'water');
    assert.equal(dutch.vehicle, 'boat');
  } finally {
    setLanguage('en', { persist: false });
    resetLanguageForTests();
  }
  assert.equal(travelProfile('boat').label, 'Boat', 'back to English');
});
