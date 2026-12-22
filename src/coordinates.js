export const validCoordinates = place => Number.isFinite(place?.longitude)
  && Number.isFinite(place?.latitude)
  && Math.abs(place.longitude) <= 180
  && Math.abs(place.latitude) <= 90

export function coordinateDatum(place) {
  const label = String(place?.coordinateSystem ?? (Array.isArray(place?.celebrityImages)?'GCJ-02':'')).toUpperCase().replace(/[\s_-]/g, '')
  if (label === 'GCJ02') return 'GCJ-02'
  if (label === 'WGS84') return 'WGS84'
  return ''
}

export function routePoint(place) {
  const target=place?.navigationTarget
  return target&&typeof target==='object'?{...place,...target}:place
}

const semimajorAxis = 6378245
const eccentricitySquared = 0.006693421622965943
const radiansPerDegree = Math.PI / 180

function gcjOffset(longitude, latitude) {
  const x = longitude - 105
  const y = latitude - 35
  const xAngle = x * Math.PI
  const yAngle = y * Math.PI
  const xRoot = Math.sqrt(Math.abs(x))
  const common = 20 * (Math.sin(6 * xAngle) + Math.sin(2 * xAngle))
  const latitudeMetres = -100 + 2*x + 3*y + .2*y*y + .1*x*y + .2*xRoot
    + (common + 20*Math.sin(yAngle) + 40*Math.sin(yAngle/3) + 160*Math.sin(yAngle/12) + 320*Math.sin(yAngle/30)) * (2/3)
  const longitudeMetres = 300 + x + 2*y + .1*x*x + .1*x*y + .1*xRoot
    + (common + 20*Math.sin(xAngle) + 40*Math.sin(xAngle/3) + 150*Math.sin(xAngle/12) + 300*Math.sin(xAngle/30)) * (2/3)

  const latitudeRadians = latitude * radiansPerDegree
  const axisFactor = 1 - eccentricitySquared * Math.sin(latitudeRadians) ** 2
  const primeVerticalRadius = semimajorAxis / Math.sqrt(axisFactor)
  const meridianRadius = primeVerticalRadius * (1 - eccentricitySquared) / axisFactor
  return {
    latitude: latitudeMetres / (meridianRadius * radiansPerDegree),
    longitude: longitudeMetres / (primeVerticalRadius * Math.cos(latitudeRadians) * radiansPerDegree)
  }
}

export function toWgs84(place) {
  if (!validCoordinates(place)) return null
  const { longitude, latitude } = place
  if (coordinateDatum(place) !== 'GCJ-02'
    || longitude < 72.004 || longitude > 137.8347
    || latitude < .8293 || latitude > 55.8271) return { longitude, latitude }

  let wgsLongitude = longitude
  let wgsLatitude = latitude
  // Solve WGS + offset(WGS) = GCJ by refining the offset at the recovered position.
  for (let attempt = 0; attempt < 8; attempt++) {
    const offset = gcjOffset(wgsLongitude, wgsLatitude)
    const nextLongitude = longitude - offset.longitude
    const nextLatitude = latitude - offset.latitude
    if (Math.abs(nextLongitude - wgsLongitude) < 1e-9
      && Math.abs(nextLatitude - wgsLatitude) < 1e-9) return { longitude: nextLongitude, latitude: nextLatitude }
    wgsLongitude = nextLongitude
    wgsLatitude = nextLatitude
  }
  return { longitude: wgsLongitude, latitude: wgsLatitude }
}

