import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coordinateDatum} from '../src/coordinates.js'
import {filterPlaces} from '../src/explore.js'
import {plan,distance,minutes} from '../src/planner.js'
import {placeNavigation} from '../src/placeSource.js'
const read=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url),'utf8'))
const catalog=read('places'), places=Array.from({length:10},(_,i)=>({id:'test-'+i,longitude:106.55+i*.003,latitude:29.56+i*.002,openingHours:{start:'09:00',end:'20:00'},visitDuration:45})), guides=read('guides'), cities=read('cities')
const origin=cities[0]
const settings={days:1,start:'09:00',end:'20:00',pace:'normal',mode:'transit'}
test('演示数据及攻略引用完整',()=>{
 assert.deepEqual(cities.map(p=>p.name).sort(),['北京','天津','重庆'].sort());assert.equal(guides.length,4)
 assert.equal(new Set(catalog.map(p=>p.id)).size,catalog.length)
 assert.ok(catalog.every(p=>cities.some(city=>city.name===p.city)))
 assert.ok(guides.every(g=>g.placeIds.every(id=>catalog.some(p=>p.id===id&&p.city===g.city))))
})
test('距离为零时不产生交通里程',()=>assert.equal(distance(origin,origin),0))
test('必去优先，且每站遵守营业与每日时间窗口',()=>{
 const result=plan([{...places[1],required:false},{...places[2],required:true}],settings,origin)
 assert.equal(result.days[0].stops[0].place.id,places[2].id)
 for(const stop of result.days[0].stops){
  assert.ok(stop.arrival>=minutes(stop.place.openingHours.start))
  assert.ok(stop.end<=Math.min(minutes(settings.end),minutes(stop.place.openingHours.end)))
 }
})
test('极短窗口明确返回未安排点，多日容量更大',()=>{
 const selected=places.slice(0,10).map(p=>({...p,required:true}))
 assert.equal(plan(selected,{...settings,end:'09:01'},origin).pending.length,10)
 const short={...settings,end:'13:00'}
 assert.ok(plan(selected,{...short,days:3},origin).pending.length<plan(selected,short,origin).pending.length)
})
test('手动顺序保留，交通和节奏改变时刻',()=>{
 const selected=[places[2],places[1]]
 const regular=plan(selected,settings,origin,true)
 const leisurely=plan(selected,{...settings,mode:'walk',pace:'slow'},origin,true)
 assert.deepEqual(regular.days[0].stops.map(s=>s.place.id),selected.map(p=>p.id))
 assert.notEqual(regular.days[0].total,leisurely.days[0].total)
})

test('指定游览日优先保持，日程容量不足时解释未安排原因',()=>{
 const tomorrow={...places[2],required:true,preferredDay:2}
 const first={...places[1],required:false}
 for(const manual of [false,true]){
  const result=plan([tomorrow,first],{...settings,days:2},origin,manual)
  assert.deepEqual(result.days[0].stops.map(s=>s.place.id),[first.id])
  assert.deepEqual(result.days[1].stops.map(s=>s.place.id),[tomorrow.id])
 }
 assert.match(plan([tomorrow],settings,origin).pending[0].reason,/指定日期/)
})


test('缺失坐标仍可列为候选，排程跳过并说明原因',()=>{
 const missing={...places[0],longitude:null,latitude:null}
 const untimed={...places[1],openingHours:null,visitDuration:null}
 const result=plan([missing,untimed],settings,origin)
 assert.deepEqual(result.days[0].stops.map(s=>s.place.id),[untimed.id])
 assert.equal(result.days[0].stops[0].stay,30)
 assert.equal(result.days[0].untimed.length,1)
 assert.equal(Number.isFinite(result.total),true)
})

test('重庆 v6 使用精简字段，32 条全部可导航和进入行程',()=>{
 const imported=catalog.filter(p=>!p.hidden&&!p.isMock&&p.city==='重庆')
 assert.equal(imported.length,32)
 const tags=['同款美食','同款机位','纪录片打卡点','演唱会']
 const paths=new Set()
 for(const place of imported){
  for(const oldKey of ['category','sameStyle','cover','images','locationPhotos','legacyIds','referenceOnly'])
   assert.equal(Object.hasOwn(place,oldKey),false)
  assert.ok(place.tags.length&&place.tags.every(tag=>tags.includes(tag)))
  assert.equal(coordinateDatum(place),'GCJ-02')
  assert.equal(new URL(placeNavigation(place).url).pathname,'/marker')
  for(const path of place.celebrityImages){
   assert.ok(path.startsWith('assets/images/places/chongqing-v6/'))
   assert.ok(readFileSync(new URL('../public/'+path,import.meta.url)).length)
   paths.add(path)
  }
 }
 assert.equal(paths.size,41)
 assert.ok(!imported.some(p=>p.id==='CQ050'))
 assert.deepEqual(filterPlaces(imported,{city:'重庆',query:'甜甜圈'},[],{}).map(p=>p.id),['CQ011'])
 assert.ok(filterPlaces(imported,{city:'重庆',query:'',category:'纪录片打卡点'},[],{}).length)
 const result=plan(imported,{...settings,days:7},origin)
 const ids=[...result.days.flatMap(day=>[...day.stops.map(stop=>stop.place.id),...day.untimed.map(p=>p.id)]),...result.pending.map(stop=>stop.place.id)]
 assert.deepEqual(ids.sort(),imported.map(p=>p.id).sort())
 assert.ok(result.days.some(day=>day.stops.some(stop=>stop.place.id==='CQ113')))
})

test('北京和天津公开展示新版打卡资料',()=>{
 const beijing=catalog.filter(p=>p.city==='北京'&&!p.hidden)
 assert.equal(beijing.length,8)
 assert.equal(new Set(beijing.flatMap(p=>p.celebrityImages)).size,10)
 assert.ok(beijing.every(p=>coordinateDatum(p)==='GCJ-02'&&placeNavigation(p)))
 const tianjin=catalog.filter(p=>p.city==='天津'&&!p.isMock&&!p.hidden)
 assert.equal(tianjin.length,9)
 assert.ok(!tianjin.some(p=>p.id==='TJ005'))
 assert.ok(tianjin.every(p=>coordinateDatum(p)==='GCJ-02'&&new URL(placeNavigation(p).url).pathname==='/marker'))
 const images=new Set(tianjin.flatMap(p=>p.celebrityImages))
 assert.equal(images.size,10)
 for(const path of images)assert.equal(readFileSync(new URL('../public/'+path,import.meta.url)).readUInt16BE(0),0xffd8)
 assert.ok(catalog.find(p=>p.id==='BJ001').celebrityImages.length)
})


