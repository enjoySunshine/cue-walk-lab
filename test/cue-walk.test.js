var test = require('tape');
var fs = require('fs');
var path = require('path');
var destination = require('../');

var START = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Point',
    coordinates: [11.4, 48.2]
  }
};

function walk(distance, bearing, units) {
  return destination(START, distance, bearing, units).geometry.coordinates;
}

function exact(t, actual, expected) {
  t.strictEqual(actual, expected, 'numeric value ' + expected);
  t.strictEqual(String(actual), String(expected), 'printed string ' + expected);
}

test('cue walk: north and south retain longitude and their floating-point ledger', function (t) {
  var north = walk(12, 0, 'kilometers');
  var south = walk(12, 180, 'kilometers');

  exact(t, north[0], 11.4);
  exact(t, north[1], 48.30788472527177);
  exact(t, south[0], 11.4);
  exact(t, south[1], 48.09211527472823);

  var northGain = north[1] - 48.2;
  var southLoss = 48.2 - south[1];

  exact(t, northGain, 0.10788472527176651);
  exact(t, southLoss, 0.10788472527177362);
  exact(t, southLoss - northGain, 7.105427357601002e-15);
  exact(t, north[1] + south[1], 96.4);

  t.end();
});

test('cue walk: east and west stop at the same slightly southern latitude', function (t) {
  var east = walk(12, 90, 'kilometers');
  var west = walk(12, -90, 'kilometers');

  exact(t, east[0], 11.56185943010434);
  exact(t, east[1], 48.199886399815405);
  exact(t, west[0], 11.238140569895663);
  exact(t, west[1], 48.199886399815405);

  t.strictEqual(east[1], west[1]);
  t.notEqual(east[1], 48.2, 'east latitude must not be snapped back to 48.2');
  t.ok(east[1] < 48.2, 'east endpoint is south of the starting latitude');
  exact(t, 48.2 - east[1], 0.0001136001845978285);

  var eastGain = east[0] - 11.4;
  var westLoss = 11.4 - west[0];

  exact(t, eastGain, 0.16185943010433945);
  exact(t, westLoss, 0.16185943010433768);
  exact(t, eastGain - westLoss, 1.7763568394002505e-15);
  exact(t, east[0] - west[0], 0.32371886020867713);

  t.end();
});

test('cue walk: the symmetric 37 and -37 degree walks keep the same latitude', function (t) {
  var northeast = walk(12, 37, 'kilometers');
  var northwest = walk(12, -37, 'kilometers');

  exact(t, northeast[0], 11.497573710344803);
  exact(t, northeast[1], 48.28611934087364);
  exact(t, northwest[0], 11.302426289655202);
  exact(t, northwest[1], 48.28611934087364);

  t.strictEqual(northeast[1], northwest[1]);

  var eastGain = northeast[0] - 11.4;
  var westLoss = 11.4 - northwest[0];

  exact(t, eastGain, 0.09757371034480222);
  exact(t, westLoss, 0.09757371034479867);
  exact(t, eastGain - westLoss, 3.552713678800501e-15);

  t.end();
});

test('cue walk: miles, degrees, and the final 7.5 km / 123 degree walk are separate ledgers', function (t) {
  var milesEast = walk(12, 90, 'miles');
  var degreesNorth = walk(12, 0, 'degrees');
  var finalWalk = walk(7.5, 123, 'kilometers');

  exact(t, milesEast[0], 11.660486798839992);
  exact(t, milesEast[1], 48.19970577773628);

  exact(t, degreesNorth[0], 11.4);
  exact(t, degreesNorth[1], 60.200000002739955);
  exact(t, 48.2 + 12, 60.2);
  exact(t, degreesNorth[1] - 60.2, 2.7399522650739527e-9);

  exact(t, finalWalk[0], 11.484781038540229);
  exact(t, finalWalk[1], 48.163244920845294);

  t.ok(milesEast[0] > walk(12, 90, 'kilometers')[0], '12 miles reaches farther east than 12 km');
  t.notStrictEqual(milesEast[1], walk(12, 90, 'kilometers')[1]);
  t.ok(finalWalk[0] > 11.4 && finalWalk[0] < walk(12, 37, 'kilometers')[0]);
  t.ok(finalWalk[1] < 48.2);

  t.end();
});

test('cue walk: the stage page shows the east and north latitude strings together', function (t) {
  var stagePath = path.join(__dirname, '..', 'stage.html');
  var html = fs.readFileSync(stagePath, 'utf8');

  [
    'id="east-latitude"',
    'id="north-latitude"',
    '48.199886399815405',
    '48.30788472527177',
    '11.56185943010434',
    '11.4',
    '48.09211527472823',
    '11.238140569895663',
    '48.28611934087364',
    '11.497573710344803',
    '11.302426289655202',
    '11.660486798839992',
    '48.19970577773628',
    '60.200000002739955',
    '2.7399522650739527e-9',
    '11.484781038540229',
    '48.163244920845294',
    '7.105427357601002e-15',
    '1.7763568394002505e-15',
    '3.552713678800501e-15',
    '0.32371886020867713'
  ].forEach(function (needle) {
    t.ok(html.indexOf(needle) !== -1, 'stage.html contains ' + needle);
  });

  var eastCard = html.match(/id="east-latitude"[^>]*>([^<]+)</);
  var northCard = html.match(/id="north-latitude"[^>]*>([^<]+)</);
  t.ok(eastCard && eastCard[1] === '48.199886399815405', 'east card keeps the exact latitude segment');
  t.ok(northCard && northCard[1] === '48.30788472527177', 'north card keeps the exact latitude segment');

  t.end();
});
