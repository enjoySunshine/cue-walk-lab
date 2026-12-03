#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const destination = require('../index');

const start = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Point',
    coordinates: [11.4, 48.2]
  }
};

const cases = [
  {
    name: 'north 12 km / 0 degrees',
    args: [12, 0, 'kilometers'],
    expected: [11.4, 48.30788472527177]
  },
  {
    name: 'south 12 km / 180 degrees',
    args: [12, 180, 'kilometers'],
    expected: [11.4, 48.09211527472823]
  },
  {
    name: 'east 12 km / 90 degrees',
    args: [12, 90, 'kilometers'],
    expected: [11.56185943010434, 48.199886399815405]
  },
  {
    name: 'west 12 km / -90 degrees',
    args: [12, -90, 'kilometers'],
    expected: [11.238140569895663, 48.199886399815405]
  },
  {
    name: 'northeast 12 km / 37 degrees',
    args: [12, 37, 'kilometers'],
    expected: [11.497573710344803, 48.28611934087364]
  },
  {
    name: 'northwest 12 km / -37 degrees',
    args: [12, -37, 'kilometers'],
    expected: [11.302426289655202, 48.28611934087364]
  },
  {
    name: 'east 12 miles / 90 degrees',
    args: [12, 90, 'miles'],
    expected: [11.660486798839992, 48.19970577773628]
  },
  {
    name: 'north 12 degrees / 0 bearing',
    args: [12, 0, 'degrees'],
    expected: [11.4, 60.200000002739955]
  },
  {
    name: 'final 7.5 km / 123 degrees',
    args: [7.5, 123, 'kilometers'],
    expected: [11.484781038540229, 48.163244920845294]
  }
];

const exactStrings = [
  '0.10788472527176651',
  '0.10788472527177362',
  '7.105427357601002e-15',
  '96.4',
  '0.16185943010433945',
  '0.16185943010433768',
  '1.7763568394002505e-15',
  '0.32371886020867713',
  '0.09757371034480222',
  '0.09757371034479867',
  '3.552713678800501e-15',
  '2.7399522650739527e-9',
  '0.0001136001845978285',
  'id="east-latitude"',
  'id="north-latitude"'
];

let failures = 0;

function fail(message) {
  failures += 1;
  console.error('FAIL ' + message);
}

for (const testCase of cases) {
  const actual = destination(start, ...testCase.args).geometry.coordinates;

  testCase.expected.forEach((expectedValue, index) => {
    if (!Object.is(actual[index], expectedValue)) {
      fail(testCase.name + ' coordinate ' + index + ': got ' + String(actual[index]) + ', expected ' + String(expectedValue));
    }
  });

  console.log('ok ' + testCase.name + ' -> [' + actual.map(String).join(', ') + ']');
}

const stagePath = path.join(__dirname, '..', 'stage.html');
const html = fs.readFileSync(stagePath, 'utf8');

for (const needle of exactStrings) {
  if (html.indexOf(needle) === -1) {
    fail('stage.html is missing exact string: ' + needle);
  }
}

const eastCard = html.match(/id="east-latitude"[^>]*>([^<]+)</);
const northCard = html.match(/id="north-latitude"[^>]*>([^<]+)</);

if (!eastCard || eastCard[1] !== '48.199886399815405') {
  fail('east latitude card does not preserve 48.199886399815405');
}
if (!northCard || northCard[1] !== '48.30788472527177') {
  fail('north latitude card does not preserve 48.30788472527177');
}

if (failures > 0) {
  console.error('\ncue-walk stage check failed with ' + failures + ' problem(s).');
  process.exit(1);
}

console.log('\ncue-walk stage check passed: ' + cases.length + ' destination walks and exact stage strings.');
