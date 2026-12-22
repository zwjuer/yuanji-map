import assert from 'node:assert/strict'
import test from 'node:test'
import { canNavigateToPlace, locationPrecision, placeSource, sameStyleStatus } from '../src/placeSource.js'

test('navigation depends on location precision, separate from same-style evidence', () => {
  const existing = { verified: true, longitude: 106.55, latitude: 29.56 }
  assert.equal(locationPrecision(existing).id, 'precise')
  assert.equal(canNavigateToPlace(existing), true)
  assert.equal(locationPrecision({ ...existing, locationPrecision: 'area' }).id, 'area')
  assert.equal(canNavigateToPlace({ ...existing, locationPrecision: 'area' }), true)
  assert.equal(canNavigateToPlace({ ...existing, locationPrecision: 'pending' }), true)
  const lead={...existing,verified:false,verificationStatus:'B',locationPrecision:'precise'}
  assert.equal(canNavigateToPlace(lead),true)
  assert.match(sameStyleStatus(lead),/关联待复核/)
  assert.equal(canNavigateToPlace({...lead,referenceOnly:true}),true)
  assert.equal(canNavigateToPlace({ ...existing, latitude: 200 }), false)
  assert.equal(canNavigateToPlace({ ...existing, isMock: true }), false)
})

test('source metadata can reference a specific public timestamp with its supplied permalink', () => {
  const source = placeSource({ sameStyle: {
    sourceTitle: ' 出处标题 ',
    sourceType: '视频',
    sourceDate: '2026-08-10',
    sourceUrl: 'https://example.org/video',
    sourceTimestamp: 582,
    sourceTimestampUrl: 'https://example.org/video?t=582'
  } })
  assert.equal(source.title, '出处标题')
  assert.equal(source.type, '视频')
  assert.equal(source.date, '2026-08-10')
  assert.equal(source.url, 'https://example.org/video')
  assert.equal(source.timestamp, '9:42')
  assert.equal(source.timestampUrl, 'https://example.org/video?t=582')
})

test('invalid source links do not hide known metadata or turn mock points into factual ones', () => {
  const sameStyle = {
    sourceTitle: '公开文章',
    sourceUrl: 'javascript:alert(1)',
    sourceTimestamp: '1:02:15',
    sourceTimestampUrl: 'https://example.org@other.example/video'
  }
  const source = placeSource({ sameStyle })
  assert.equal(source.url, '')
  assert.equal(source.timestampUrl, '')
  assert.equal(source.timestamp, '1:02:15')
  assert.equal(source.title, '公开文章')
  assert.equal(placeSource({ sameStyle, isMock: true }).title, '')
})

