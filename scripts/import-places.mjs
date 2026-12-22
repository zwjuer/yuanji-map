import {readFileSync,writeFileSync} from 'node:fs'
import {validCoordinates} from '../src/coordinates.js'

const dataFile=new URL('../public/data/places.json',import.meta.url)
const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const [sourceFile,coordinateFile,updatesFile,mode]=process.argv.slice(2)
const localUpdate=mode==='--local-update'
if(!sourceFile)throw Error('Usage: node scripts/import-places.mjs places.json [coordinates.json] [updates.json] [--local-update]')
const readOptional=file=>file&&file!=='-'?read(file):{}
const locations=readOptional(coordinateFile)
const updates=readOptional(updatesFile)
const supplied=read(sourceFile)
const importedIds=new Set(supplied.map(row=>row.id))
for(const id of Object.keys(updates.addresses||{})){
 if(!importedIds.has(id))throw Error('Address update has no matching record: '+id)
}
const rows=[...supplied.map(row=>Object.hasOwn(updates.addresses||{},row.id)?{...row,address:updates.addresses[row.id]}:row),...(updates.newPlaces||[])]
const ids=new Set()
const city=rows[0]?.city
const prefixes={'重庆':'CQ','北京':'BJ','天津':'TJ'}
if(!Object.hasOwn(prefixes,city))throw Error('Unsupported city: '+city)
const validId=new RegExp('^'+prefixes[city]+'[0-9]+$')
const categoryMap={'作品取景地':'作品取景地','演唱会相关':'演唱会相关地点','成长记忆':'公开历史足迹'}
const allowedImage=['licensed_for_web','user_authorized']
const existing=read(dataFile)
const previousById=new Map(existing.map(place=>[place.id,place]))
function parseHours(value){
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/
 if(value&&typeof value==='object'&&time.test(value.start)&&time.test(value.end))return value
 const match=typeof value==='string'&&value.match(/((?:[01]\d|2[0-3]):[0-5]\d)\s*[-–—至~～]\s*((?:[01]\d|2[0-3]):[0-5]\d)/)
 return match?{start:match[1],end:match[2]}:null
}
function toCatalog(row){
 if(!validId.test(row.id)||ids.has(row.id)||row.city!==city||!row.name||!row.category?.length)throw Error('Invalid city record '+row.id)
 ids.add(row.id)
 const referenceOnly=row.placeRole==='historical_reference'||row.showOnMap===false||row.id==='CQ045'
 const candidate=validCoordinates(row)||row.locationVerificationStatus==='pending'?row:locations[row.id]||row
 const coordinates=!referenceOnly&&validCoordinates(candidate)?candidate:null
 const imagesAllowed=allowedImage.includes(row.imageUsageRights)
 const evidenceFor=(path,kind)=>{
  if(!localUpdate||!path||/^https?:\/\//i.test(path))return null
  const pattern=new RegExp('^assets/images/places/'+row.id+'_'+kind+'_[0-9]+\\.webp$')
  const evidence=row.guideImageEvidence?.find(entry=>entry.path===path)
  if(!pattern.test(path)||!evidence)throw Error('Invalid image evidence: '+path)
  const image=readFileSync(new URL('../public/'+path,import.meta.url))
  if(image.toString('ascii',0,4)!=='RIFF'||image.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP: '+path)
  return {...evidence,path:'./'+path}
 }
 const sourcePhotos=[...new Set([row.celebrityImage,...(row.celebrityImages||[])])].map(path=>evidenceFor(path,'celebrity')).filter(Boolean)
 const locationPhoto=evidenceFor(row.locationImage,'location')
 const openingHours=parseHours(row.openingHours)
 const grade=['A','B','C'].includes(row.verificationStatus)?row.verificationStatus:null
 return {
  id:row.id,name:row.name,city:row.city,district:row.district||'',
  category:categoryMap[row.category[0]]||row.category[0],tags:row.category.map(category=>categoryMap[category]||category),
  address:row.address||(localUpdate?previousById.get(row.id)?.address:'')||'',longitude:coordinates?.longitude??null,latitude:coordinates?.latitude??null,
  coordinateSystem:coordinates?.coordinateSystem??null,coordinateSourceUrl:coordinates?.coordinateSource||coordinates?.sourceUrl||'',
  locationPrecision:coordinates?.locationVerificationStatus==='reference_point'?'area':coordinates?.locationVerificationStatus==='map_poi'?'precise':coordinates?.precision||'pending',
  coordinatePrecision:coordinates?.coordinatePrecision||'',
  cover:locationPhoto?.path||(imagesAllowed&&!localUpdate?row.locationImage||'':''),images:[],
  ...(localUpdate?{locationPhoto}:{}),
  description:row.description||'',
  sameStyle:{
   description:row.description||'',sourceType:'',sourceTitle:row.sameStyleSource||'',
   sourceUrl:row.originalVideoUrl||'',sourceDate:row.sameStyleDate||'',
   sourceImage:sourcePhotos[0]?.path||(imagesAllowed&&!localUpdate?row.celebrityImage||'':''),sourceImagePage:row.celebrityImageSourcePage||'',
   ...(localUpdate?{sourcePhotos}:{}),
   sourceImageStatus:row.celebrityImageStatus||'',
   sourceTimestamp:row.videoTimestamp??'',recommendedDishes:row.recommendedFood||[],
   photoTips:row.photoGuide||'',bestTime:row.bestVisitTime||''
  },
  sourceLinks:row.sourceLinks||[],guideSource:row.guideSource||'',locationImageSourcePage:row.locationImageSourcePage||'',
  openingHours,openingHoursText:typeof row.openingHours==='string'?row.openingHours:'',averageCost:row.averagePrice??null,priceReferenceDate:row.priceReferenceDate||'',visitDuration:null,
  travelTips:row.visitNotice||(referenceOnly?'仅收录公开历史资料。':''),referenceOnly,
  verified:grade==='A',verificationStatus:grade,verificationNote:row.verificationNote||'',
  isMock:false,updatedAt:row.lastUpdated||''
 }
}
const records=rows.map(toCatalog)
const unaffected=existing.filter(p=>localUpdate?!ids.has(p.id):p.city!==city||p.isMock)
writeFileSync(dataFile,JSON.stringify([...records,...unaffected],null,2)+'\n')
console.log(city+'地点：'+records.length+' 条，已定位 '+records.filter(validCoordinates).length+' 条')




