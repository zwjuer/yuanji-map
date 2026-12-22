import {validCoordinates,routePoint,coordinateDatum} from './coordinates.js'
export const placeTags=place=>Array.isArray(place?.celebrityImages)?place.tags||[]:[...new Set([place?.category,...(place?.tags||[])].filter(Boolean).map(tag=>tag.startsWith('演唱会')?'演唱会':/纪录片/.test(tag)?'纪录片打卡点':tag==='同款美食'||tag==='同款机位'?tag:'同款机位'))]
export const primaryTag=place=>placeTags(place)[0]
export const placeImages=place=>place?.celebrityImages?.map(path=>'./'+path)??[...new Set([...(place?.sameStyle?.sourcePhotos||[]).map(photo=>photo.path),place?.sameStyle?.sourceImage].filter(Boolean))]
const precisionLabels = {
  mock: { id: 'mock', label: '模拟点位', note: '此点位仅供演示。' },
  area: { id: 'area', label: '地点参考位置', note: '标记代表公开地标或区域，仅用于到访参考。' },
  pending: { id: 'pending', label: '位置待确认', note: '' },
  precise: { id: 'precise', label: '地点已定位', note: '' }
}

export function locationPrecision(place) {
  if (place?.isMock) return precisionLabels.mock
  if (place?.referenceOnly) return {id:'reference',label:'历史资料',note:'仅供查阅公开历史资料。'}
  if (!validCoordinates(place)||place.locationPrecision==='pending') return precisionLabels.pending
  if (place.locationPrecision==='area') return precisionLabels.area
  return precisionLabels.precise
}

export function canNavigateToPlace(place) {
  return Boolean(place&&!place.isMock&&validCoordinates(routePoint(place)))
}

export function placeNavigation(place) {
  if (!place || place.isMock || (place.referenceOnly&&!place.navigationTarget&&!validCoordinates(place))) return null
  const target=routePoint(place)
  if (canNavigateToPlace(place)) {
    const params = new URLSearchParams({
      position: target.longitude+','+target.latitude,
      name: typeof target.navigationTarget==='string'?target.navigationTarget:target.name,
      coordinate: coordinateDatum(target)==='WGS84'?'wgs84':'gaode'
    })
    return {url:'https://uri.amap.com/marker?'+params,label:'高德导航'}
  }
  const address = cleanText(target.address)
  if (!address) return null
  const params = new URLSearchParams({keyword:address,city:place.city,src:'yuanji'})
  return {url:'https://uri.amap.com/search?'+params,label:'导航'}
}

export function sameStyleStatus(place) {
  if (place?.isMock) return ''
  const grade=place?.verificationStatus
  if (grade==='A') return '有公开资料支持（A）'
  if (grade==='B') return '有线索，关联待复核（B）'
  if (grade==='C') return '同款关联待核实（C）'
  return place?.verified ? '已核实' : ''
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function safePublicUrl(value) {
  try {
    const url = new URL(cleanText(value))
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href
  } catch {
    // An omitted or malformed URL leaves the known source metadata visible.
  }
  return ''
}

function timestampLabel(value) {
  if (typeof value === 'string' && /^(?:\d+:)?\d{1,2}:[0-5]\d$/.test(value.trim())) {
    const parts = value.trim().split(':')
    if (parts.length === 2 || Number(parts[1]) < 60) return value.trim()
  }
  if (Number.isSafeInteger(value) && value >= 0) {
    const hours = Math.floor(value / 3600)
    const minutes = Math.floor((value % 3600) / 60)
    const seconds = String(value % 60).padStart(2, '0')
    return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + seconds : minutes + ':' + seconds
  }
  return ''
}

export function placeSource(place) {
  const source = place?.isMock ? {} : place?.sameStyle || {}
  return {
    title: cleanText(place?.sameStyleSource ?? source.sourceTitle),
    type: cleanText(source.sourceType),
    date: cleanText(place?.sameStyleDate ?? source.sourceDate),
    url: safePublicUrl(source.sourceUrl),
    imagePage: safePublicUrl(source.sourceImagePage),
    timestamp: timestampLabel(source.sourceTimestamp),
    timestampUrl: safePublicUrl(source.sourceTimestampUrl)
  }
}




