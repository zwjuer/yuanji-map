import assert from 'node:assert/strict'
import test from 'node:test'
import { coordinateDatum, toWgs84 } from '../src/coordinates.js'

test('GCJ-02 inverse restores the known WGS84 location without modifying source data', () => {
  // Forward example for 116.404, 39.915:
  // https://github.com/TinyQ/TQLocationConverter/blob/master/README.en-US.md
  const source = Object.freeze({
    longitude: 116.4102444992,
    latitude: 39.91640428150164,
    coordinateSystem: 'GCJ-02'
  })
  const result = toWgs84(source)
  assert.ok(Math.abs(result.longitude - 116.404) < 1e-8)
  assert.ok(Math.abs(result.latitude - 39.915) < 1e-8)
  assert.equal(source.coordinateSystem, 'GCJ-02')
  assert.equal(source.longitude, 116.4102444992)
})

test('existing WGS84 and untagged legacy coordinates pass through', () => {
  const location = { longitude: 106.55, latitude: 29.56 }
  assert.deepEqual(toWgs84({ ...location, coordinateSystem: 'WGS-84' }), location)
  assert.deepEqual(toWgs84(location), location)
  assert.deepEqual(toWgs84({ longitude: -73, latitude: 40, coordinateSystem: 'GCJ-02' }), {
    longitude: -73, latitude: 40
  })
  assert.equal(coordinateDatum({ coordinateSystem: ' gcj02 ' }), 'GCJ-02')
  assert.equal(toWgs84({ longitude: null, latitude: 30 }), null)
})
