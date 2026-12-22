<script setup>
import {computed,ref,reactive,watch,onMounted} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import MapView from './MapView.vue'
import Icon from './Icon.vue'
import MediaFrame from './MediaFrame.vue'
import GuideCard from './GuideCard.vue'
import ExploreMap from './ExploreMap.vue'
import PlacePreview from './PlacePreview.vue'
import PlaceScreenshot from './PlaceScreenshot.vue'
import SourceCard from './SourceCard.vue'
import PlaceActions from './PlaceActions.vue'
import './place-detail.css'
import {locationPrecision,placeNavigation,safePublicUrl,primaryTag} from './placeSource.js'
import {validCoordinates,routePoint} from './coordinates.js'
import {migratePlaceAliases} from './placeAliases.js'
import './explore-ui.css'
import {visualFor} from './placeVisuals.js'
import {isJournalImage,makeJournalImage} from './journal.js'
import {plan,clock,minutes} from './planner.js'
import './itinerary-ui.css'

const router=useRouter(),route=useRoute()
const places=ref([]), cities=ref([]), guides=ref([])
const loading=ref(true), error=ref(''), notice=ref('')
const routeHighlight=ref('')
watch(()=>route.path,()=>window.scrollTo({top:0,behavior:'instant'}))
function dayLabel(index){
 if(!settings.date)return '第 '+(index+1)+' 天'
 const date=new Date(settings.date+'T12:00:00Z')
 date.setUTCDate(date.getUTCDate()+index)
 return '第 '+(index+1)+' 天'+(Number.isFinite(date.valueOf())?' · '+date.toISOString().slice(0,10):'')
}
async function uploadPhoto(event,id){
 const file=event.target.files[0]
 event.target.value=''
 const record=personal.checkins[id]
 if(!file||!record)return
 try{
  const photo=await makeJournalImage(file)
  if(personal.checkins[id]!==record)return
  const previous=record.photo
  record.photo=photo
  try{localStorage.setItem(storageKey,JSON.stringify(personal))}
  catch{record.photo=previous;announce('浏览器存储空间不足，请先备份并移除部分照片。');return}
  announce('打卡照片已保存')
 }catch(error){announce(error.message||'读取照片失败，请更换文件。')}
}
const nav=[['/map','同款地图'],['/plan','路线规划'],['/guides','精选攻略'],['/profile','我的足迹']]
const empty=()=>({favorites:[],checkins:{},guides:[],saved:[]})
const storageKey='yuanji-personal-v1'
function read(){try{return {...empty(),...JSON.parse(localStorage.getItem(storageKey))}}catch{return empty()}}
const personal=reactive(read())
const aliases=computed(()=>Object.fromEntries(places.value.flatMap(place=>(place.legacyIds||(place.id==='CQ011'?['CQ049']:[])).map(id=>[id,place.id]))))
const canonicalId=id=>Object.hasOwn(aliases.value,id)?aliases.value[id]:id
const migratePersonal=data=>migratePlaceAliases(data,aliases.value)
watch(personal,()=>{try{localStorage.setItem(storageKey,JSON.stringify(personal))}catch{announce('浏览器无法保存，请导出备份。')}},{deep:true})
let noticeTimer
function announce(message){notice.value=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.value='',3500)}
onMounted(async()=>{
 try{
  const data=await Promise.all(['places','cities','guides'].map(async name=>{
   if(window.__YUANJI_DATA__)return window.__YUANJI_DATA__[name]
   const res=await fetch(import.meta.env.BASE_URL+'data/'+name+'.json')
   if(!res.ok)throw Error()
   return res.json()
  }))
  ;[places.value,cities.value,guides.value]=data
  migratePersonal(personal)
 }catch{error.value='加载地点数据失败，请刷新页面。'}finally{loading.value=false}
})
const newMapFilters=(city,selectedId='')=>({city,selectedId,query:'',district:'',category:'',favoritesOnly:false,visited:''})
const mapFilters=ref(newMapFilters('重庆'))
const cityBy=name=>cities.value.find(c=>c.name===name)||cities.value[0]
const byId=id=>places.value.find(p=>p.id===canonicalId(id))
const favoritePlaces=computed(()=>personal.favorites.map(byId).filter(Boolean))
function returnToMap(){
 const place=detail.value
 if(place&&mapFilters.value.selectedId!==place.id)mapFilters.value=newMapFilters(place.city,place.id)
}
const detail=computed(()=>byId(route.params.id))
const detailPrecision=computed(()=>locationPrecision(detail.value))
const detailAddress=computed(()=>[detail.value?.district,detail.value?.address].filter(Boolean).join(' · '))
const realDataCities=computed(()=>new Set(places.value.filter(p=>!p.isMock).map(p=>p.city)))
const catalogPlaces=computed(()=>places.value.filter(p=>!p.hidden&&(!p.isMock||!realDataCities.value.has(p.city))))
const detailReferences=computed(()=>{
 const place=detail.value
 return [...new Set([...(place?.sourceLinks||[]),place?.sameStyle?.sourceImagePage,place?.locationImageSourcePage,place?.navigationTarget?.sourceUrl].map(safePublicUrl).filter(Boolean))]
})
const guide=computed(()=>guides.value.find(g=>g.id===route.params.id))
const guideCity=ref(''), guideDays=ref('')
const shownGuides=computed(()=>guides.value.filter(g=>(!guideCity.value||g.city===guideCity.value)&&(!guideDays.value||g.days===Number(guideDays.value))))
function toggle(list,id){const i=list.indexOf(id);if(i===-1)list.push(id);else list.splice(i,1)}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
function check(id){
 if(personal.checkins[id]){delete personal.checkins[id];return}
 personal.checkins[id]={date:today(),note:''}
 announce('已打卡 · 获得「'+visualFor(primaryTag(byId(id))).label+'」印章')
}
const feedback=import.meta.env.VITE_FEEDBACK_URL
const settings=reactive({city:'重庆',origin:'',days:1,date:'',start:'09:00',end:'19:00',mode:'transit',pace:'normal'})
const selected=ref([]), output=ref(null), routeError=ref(''), manualMode=ref(false)
const candidates=computed(()=>{
 const cityPlaces=places.value.filter(p=>p.city===settings.city)
 const showingDemo=selected.value.some(row=>byId(row.id)?.isMock)
 return cityPlaces.filter(p=>(!p.hidden||selected.value.some(row=>row.id===p.id))&&(!realDataCities.value.has(settings.city)||Boolean(p.isMock)===showingDemo))
})
const chosen=computed(()=>selected.value.map(row=>({...byId(row.id),required:row.required,preferredDay:Number(row.preferredDay)||0})).filter(p=>p.name&&p.city===settings.city))
const origin=computed(()=>candidates.value.find(p=>p.id===settings.origin&&validCoordinates(p))||cityBy(settings.city))
const travelModes={walk:'步行',transit:'公共交通',drive:'驾车'}
const routeStops=computed(()=>output.value?.days.flatMap(day=>day.stops)||[])
const stopNumbers=computed(()=>Object.fromEntries(routeStops.value.map((stop,index)=>[stop.place.id,index+1])))
const routeMinutes=computed(()=>output.value?.days.reduce((total,day)=>total+day.total,0)||0)
watch(settings,()=>{output.value=null;routeError.value=''},{flush:'sync'})
watch(selected,()=>{output.value=null;routeError.value=''},{deep:true,flush:'sync'})
function changeCity(){selected.value=[];settings.origin=''}
function normalizeDays(){if(!Number.isInteger(settings.days)||settings.days<1||settings.days>7)return;for(const row of selected.value){if(row.preferredDay>settings.days)row.preferredDay=undefined}}
function add(p){
 if(settings.city!==p.city||(realDataCities.value.has(settings.city)&&selected.value.length&&selected.value.some(row=>Boolean(byId(row.id)?.isMock)!==Boolean(p.isMock)))){settings.city=p.city;changeCity()}
 if(!selected.value.some(row=>row.id===p.id)){selected.value.push({id:p.id,required:true});announce('已加入路线 · '+p.name)}else announce('已在路线中')
}
function choose(p){const i=selected.value.findIndex(row=>row.id===p.id);if(i<0)add(p);else selected.value.splice(i,1)}
function generate(manual=false){
 if(!chosen.value.length){routeError.value='请先选择至少一个地点。';return}
 if(!Number.isInteger(settings.days)||settings.days<1||settings.days>7||!(minutes(settings.start)<minutes(settings.end))){routeError.value='请设置 1–7 天及有效的每日时间范围。';return}
 routeError.value='';routeHighlight.value='';manualMode.value=manual;output.value=plan(chosen.value,settings,origin.value,manual)
}
function reorder(source,target,run=false){
 if(source===target||source<0||source>=selected.value.length||target<0||target>=selected.value.length)return
 const rows=[...selected.value];rows.splice(target,0,rows.splice(source,1)[0]);selected.value=rows
 if(run)generate(true)
}
function dropOrder(event,target){const data=event.dataTransfer.getData('text/plain');if(/^\d+$/.test(data))reorder(Number(data),target)}
function editStop(a,b){
 const ids=output.value.days.flatMap(d=>d.stops.map(s=>s.place.id))
 const from=ids.indexOf(a), to=ids.indexOf(b)
 if(from<0||to<0)return
 ids.splice(to,0,ids.splice(from,1)[0])
 selected.value=[...ids.map(id=>selected.value.find(row=>row.id===id)),...selected.value.filter(row=>!ids.includes(row.id))]
 generate(true)
}
function useGuide(g){Object.assign(settings,{city:g.city,origin:'',days:g.days});selected.value=g.keepOrder?g.itinerary.flatMap((ids,day)=>ids.filter(id=>g.placeIds.includes(id)).map(id=>({id,required:true,preferredDay:day+1}))):g.placeIds.map(id=>({id,required:true}));router.push('/plan');generate(Boolean(g.keepOrder))}
function save(){const item={id:crypto.randomUUID(),date:today(),settings:{...settings},selected:structuredClone(selected.value.map(row=>({...row}))),manual:manualMode.value};personal.saved.unshift(item);announce('行程已保存在此浏览器')}
function restoreRoute(item){Object.assign(settings,{date:'',...item.settings});selected.value=item.selected.map(row=>({...row}));router.push('/plan');generate(item.manual)}
const routeText=computed(()=>output.value?['源迹｜'+settings.city+'打卡行程','交通与距离为估算',...output.value.days.flatMap((d,i)=>['',dayLabel(i)+' · '+d.km.toFixed(1)+' km',...d.stops.map(s=>stopNumbers.value[s.place.id]+'. '+clock(s.arrival)+' '+s.place.name+' · 停留 '+s.stay+' 分钟'),...d.reading.map(p=>'未估算路段 · '+p.name)]),...output.value.pending.map(s=>'未安排 '+s.place.name+' · '+s.reason)].join('\n'):'')
function download(name,content,mime){const uri=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=uri;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(uri),1000)}
async function copy(content){try{await navigator.clipboard.writeText(content);announce('已复制')}catch{announce('无法访问剪贴板，可使用导出或地址栏。')}}
const cityCount=computed(()=>new Set(places.value.filter(p=>personal.checkins[p.id]).map(p=>p.city)).size)
const records=computed(()=>places.value.filter(p=>personal.checkins[p.id]).sort((a,b)=>personal.checkins[b.id].date.localeCompare(personal.checkins[a.id].date)))
const profileCity=ref('重庆')
function exportData(){download('源迹个人数据.json',JSON.stringify(personal,null,2),'application/json')}
async function importData(e){
 const file=e.target.files[0];e.target.value='';if(!file)return
 try{
  const data=JSON.parse(await file.text())
  if(!data||!Array.isArray(data.favorites)||!Array.isArray(data.guides)||!Array.isArray(data.saved)||!data.checkins||Array.isArray(data.checkins))throw Error()
  const checkins=Object.fromEntries(Object.entries(data.checkins)
   .filter(([id,row])=>byId(id)&&row&&/^\d{4}-\d{2}-\d{2}$/.test(row.date)&&typeof row.note==='string')
   .map(([id,row])=>[id,{date:row.date,note:row.note,...(isJournalImage(row.photo)?{photo:row.photo}:{})}]))
  const saved=data.saved.filter(item=>item?.settings&&cityBy(item.settings.city)?.name===item.settings.city&&['walk','transit','drive'].includes(item.settings.mode)&&['slow','normal','fast'].includes(item.settings.pace)&&typeof item.settings.start==='string'&&typeof item.settings.end==='string'&&Array.isArray(item.selected)&&item.selected.every(row=>row&&byId(row.id)))
  const restored=migratePersonal({favorites:data.favorites.filter(byId),guides:[...new Set(data.guides.filter(id=>guides.value.some(g=>g.id===id)))],checkins,saved})
  localStorage.setItem(storageKey,JSON.stringify(restored))
  Object.assign(personal,restored);announce('已恢复个人数据')
 }catch{announce('无法恢复备份，请检查文件格式和浏览器存储空间。')}
}
const referenceDomain=url=>new URL(url).hostname
const isAdded=place=>selected.value.some(row=>row.id===place.id)
const stamps=computed(()=>[...new Set(records.value.map(p=>primaryTag(p)))])
const planLines=computed(()=>output.value?.days.filter(d=>d.stops.length).map(d=>[origin.value,...d.stops.map(({place})=>routePoint(place))])||[])
</script>
<template>
<header><div class="shell top"><RouterLink to="/" class="brand"><span class="brandmark"><Icon name="compass" :size="24"/></span><span>源迹 <small>YUANJI</small></span></RouterLink><nav aria-label="主导航"><RouterLink v-for="[path,title] in nav" :key="path" :to="path">{{title}}</RouterLink></nav><RouterLink to="/plan" class="button small primary header-cta">开始规划 ↗</RouterLink></div></header>
<main class="shell" :class="{'map-shell':route.path==='/map'}" :key="route.path">
<p v-if="loading" class="empty" role="status">正在加载地图和攻略…</p><p v-else-if="error" class="empty" role="alert">{{error}}</p>
<template v-else>
<template v-if="route.path==='/map'">
<div class="page-head explore-head"><h1>同款地图</h1></div>
<ExploreMap v-model="mapFilters" :places="catalogPlaces" :cities="cities" :center="cityBy(mapFilters.city)" :favorites="personal.favorites" :checkins="personal.checkins" @favorite="p=>toggle(personal.favorites,p.id)" @add="add">
 <template #preview="{place,close}">
  <PlacePreview :place="place" :favorite="personal.favorites.includes(place.id)" :added="isAdded(place)" :checked="Boolean(personal.checkins[place.id])" :navigation="placeNavigation(place)" @close="close" @favorite="toggle(personal.favorites,place.id)" @add="add(place)" @check="check(place.id)"/>
 </template>
</ExploreMap>
</template>

<template v-else-if="route.path.startsWith('/place/')">
<article v-if="detail" class="place-detail">
<RouterLink class="back" to="/map" @click="returnToMap">← 返回地图</RouterLink>
 <div class="page-head place-page-title">
  <p class="eyebrow kicker">{{detail.city}} · {{detail.tags?.join(' · ')||primaryTag(detail)}}</p>
  <h1>{{detail.name}}</h1><p v-if="detail.description">{{detail.description}}</p>
 </div>
 <PlaceActions :reference-only="detail.referenceOnly" :added="isAdded(detail)" :checked="Boolean(personal.checkins[detail.id])" :navigation="placeNavigation(detail)" @add="add(detail)" @check="check(detail.id)">
  <button class="icon-action" :class="{hearted:personal.favorites.includes(detail.id)}" :aria-pressed="personal.favorites.includes(detail.id)" @click="toggle(personal.favorites,detail.id)"><Icon name="heart" :size="17"/> {{personal.favorites.includes(detail.id)?'取消收藏':'收藏地点'}}</button>
 </PlaceActions>
 <div class="place-detail-columns">
  <div class="place-detail-media">
   <SourceCard :place="detail"/>
   <PlaceScreenshot :key="detail.id" :place="detail"/>
  </div>
  <div class="place-detail-visit">
  <section class="card card-body place-arrival">
   <div class="place-arrival-heading"><h2>打卡建议</h2><span class="status-mark" :data-precision="detailPrecision.id">{{detailPrecision.label}}</span></div>
   <dl v-if="placeNavigation(detail)||detailAddress||detail.navigationTip||detail.sceneStatus||detail.openingHoursText||detail.openingHours||detail.averageCost!=null||detail.visitDuration!=null||detail.sameStyle?.bestTime||(detail.recommendedDishes||detail.sameStyle?.recommendedDishes)?.length">
    <template v-if="detailAddress"><dt>区域与地址</dt><dd>{{detailAddress}}<small v-if="detail.addressNote"> · {{detail.addressNote}}</small></dd></template>
    <template v-if="detail.navigationTip||placeNavigation(detail)?.label==='导航'"><dt>导航提示</dt><dd>{{detail.navigationTip||'请在高德搜索结果中核对地址和入口。攻略线索及历史地址仅作参考。'}}</dd></template>
    <template v-if="detail.sceneStatus"><dt>现场状态</dt><dd>{{detail.sceneStatus}}</dd></template>
    <template v-if="detail.openingHoursText||detail.openingHours"><dt>营业时间参考</dt><dd>{{detail.openingHoursText||(typeof detail.openingHours==='string'?detail.openingHours:detail.openingHours.start+'–'+detail.openingHours.end)}}</dd></template>
    <template v-if="detail.averageCost!=null"><dt>人均消费参考</dt><dd>{{typeof detail.averageCost==='number'?'¥'+detail.averageCost:detail.averageCost}}<span v-if="detail.priceReferenceDate"> · {{detail.priceReferenceDate}}</span></dd></template>
    <template v-if="detail.visitDuration!=null"><dt>建议停留</dt><dd>{{detail.visitDuration}} 分钟</dd></template>
    <template v-if="detail.sameStyle?.bestTime"><dt>建议到访时段</dt><dd>{{detail.sameStyle?.bestTime}}</dd></template>
    <template v-if="(detail.recommendedDishes||detail.sameStyle?.recommendedDishes)?.length"><dt>攻略推荐菜品</dt><dd>{{(detail.recommendedDishes||detail.sameStyle?.recommendedDishes).join('、')}}</dd></template>
   </dl>
   <p v-if="[detail.sameStyle?.photoTips,detail.travelTips].some(tip=>tip&&tip!==detail.navigationTip)">{{[...new Set([detail.sameStyle?.photoTips,detail.travelTips])].filter(tip=>tip&&tip!==detail.navigationTip).join(' ')}}</p>
  </section>
   <section v-if="validCoordinates(routePoint(detail))" class="card place-detail-location">
    <div class="place-detail-location-heading">
     <h2>地点位置</h2>
     <a v-if="placeNavigation(detail)" :href="placeNavigation(detail).url" target="_blank" rel="noopener noreferrer">打开导航 ↗</a>
    </div>
    <MapView class="place-detail-map" :points="[routePoint(detail)]" :center="routePoint(detail)" :highlight="detail.id" :checked="personal.checkins"/>
   </section>
  </div>
 </div>
 <details v-if="detailReferences.length||detail.guideSource||detail.verificationNote||detailPrecision.note||detail.coordinateNote||detail.coordinateSourceUrl||detail.updatedAt" class="card place-detail-references">
   <summary>参考资料</summary>
   <p v-if="detailPrecision.note">{{detailPrecision.note}}</p>
   <p v-if="detail.coordinateNote||safePublicUrl(detail.coordinateSourceUrl)">
    <a v-if="safePublicUrl(detail.coordinateSourceUrl)" :href="detail.coordinateSourceUrl" target="_blank" rel="noopener">坐标来源 ↗</a>
    {{[detail.coordinatePrecision,detail.coordinateNote].filter(Boolean).join(' · ')}}
   </p>
   <p v-if="detail.verificationNote" class="precision-note">{{detail.verificationNote}}</p>
   <ul v-if="detailReferences.length"><li v-for="(url,i) in detailReferences" :key="url"><a :href="url" target="_blank" rel="noopener">参考 {{i+1}} · {{referenceDomain(url)}} ↗</a></li></ul>
   <p v-if="detail.guideSource">{{detail.guideSource}}</p>
   <small v-if="detail.updatedAt">更新于 {{detail.updatedAt}}</small>
 </details>
</article><p v-else class="empty">未找到该地点。</p>
</template>

<template v-else-if="route.path==='/plan'">
<div class="page-head"><p class="eyebrow kicker">ITINERARY</p><h1>路线规划</h1><p>选好必去的地点，按你的时间和节奏安排。</p></div>
<div class="grid two plan-grid itinerary">
 <form class="card card-body itinerary-form" novalidate @submit.prevent="generate()">
  <h2>出行设置</h2>
  <div class="fields">
   <label>城市<select v-model="settings.city" @change="changeCity"><option v-for="c in cities" :key="c.name">{{c.name}}</option></select></label>
   <label>每日出发地点<select v-model="settings.origin"><option value="">城市中心（示例）</option><option v-for="p in candidates.filter(validCoordinates)" :key="p.id" :value="p.id">{{p.name}}</option></select></label>
   <label>每日开始<input v-model="settings.start" type="time" required></label>
   <label>每日结束<input v-model="settings.end" type="time" required></label>
  </div>
  <fieldset class="itinerary-mode">
   <legend>交通方式</legend>
   <div><label v-for="(label,mode) in travelModes" :key="mode"><input v-model="settings.mode" name="travel-mode" type="radio" :value="mode"><span>{{label}}</span></label></div>
  </fieldset>
  <h3>选择地点 <small>{{chosen.length}} 个</small></h3>
  <div class="checklist"><label v-for="p in candidates" :key="p.id"><input type="checkbox" :checked="selected.some(row=>row.id===p.id)" @change="choose(p)"> {{p.name}} </label></div>
  <fieldset v-if="chosen.length" class="itinerary-required">
   <legend>必去地点</legend>
   <div class="checklist"><label v-for="row in selected" :key="row.id"><input v-model="row.required" type="checkbox"> {{byId(row.id)?.name}}</label></div>
  </fieldset>
  <details class="itinerary-settings">
   <summary>更多设置 <small>{{settings.days || '—'}} 天</small></summary>
   <div class="fields">
    <label>旅行天数<input v-model.number="settings.days" min="1" max="7" type="number" required @change="normalizeDays"></label>
    <label>启程日期（可选）<input v-model="settings.date" type="date"></label>
    <label>旅行节奏<select v-model="settings.pace"><option value="slow">休闲</option><option value="normal">适中</option><option value="fast">紧凑</option></select></label>
   </div>
   <h3 v-if="chosen.length">原始顺序与游览日期</h3>
   <div v-for="(row,i) in selected" :key="row.id" class="edit-row" draggable="true" @dragstart="$event.dataTransfer.setData('text/plain',String(i))" @dragover.prevent @drop.prevent="dropOrder($event,i)">
    <span>{{i+1}}. {{byId(row.id)?.name}}</span>
    <select v-model.number="row.preferredDay" :aria-label="byId(row.id)?.name+'的游览日期'">
     <option :value="undefined">自动分日</option><option v-for="d in Number.isInteger(settings.days)&&settings.days>=1&&settings.days<=7?settings.days:0" :key="d" :value="d">第 {{d}} 天</option>
    </select>
    <button type="button" :disabled="i===0" @click="reorder(i,i-1)" aria-label="上移">↑</button><button type="button" :disabled="i===selected.length-1" @click="reorder(i,i+1)" aria-label="下移">↓</button><button type="button" @click="selected.splice(i,1)" aria-label="移除">×</button>
   </div>
  </details>
  <p v-if="routeError" class="warning" role="alert">{{routeError}}</p>
  <button class="primary" type="submit">生成我的路线 ↗</button>
 </form>
 <section class="results">
  <div v-if="!output" class="empty"><h2>我的行程</h2><p>选好地点并生成路线，即可查看顺序、抵达时间与估算路程。</p></div>
  <template v-else>
   <div class="card route-overview">
    <MediaFrame :city="settings.city"/>
    <div class="card-body"><p class="eyebrow">{{settings.city}} · 参考行程</p><h2>{{settings.city}}同款旅行</h2><div class="metadata"><span>{{settings.days}} 天</span><span>{{travelModes[settings.mode]}}</span></div></div>
   </div>
   <div v-if="routeStops.length" class="route-canvas">
    <MapView :points="routeStops.map(({place})=>routePoint(place))" :center="origin" :highlight="routeHighlight" :lines="planLines" :stop-numbers="stopNumbers" :checked="personal.checkins" @select="p=>routeHighlight=p.id" @reset="routeHighlight=''"/>
   </div>
   <dl class="route-metrics" aria-label="路线概览">
    <div><dt>已安排站点</dt><dd>{{routeStops.length}} 站</dd></div>
    <div><dt>估算总距离</dt><dd>{{output.total.toFixed(2)}} km</dd></div>
    <div><dt>预计行程用时</dt><dd>{{routeMinutes}} 分钟</dd></div>
   </dl>
   <div class="card card-body itinerary-board">
    <h2>我的行程</h2>
    <p class="itinerary-notes">距离与用时按坐标和模拟交通速度估算，未计返程。<span v-if="routeStops.length">同站点、同分日站数的原顺序估算为 {{output.comparableBaseline.toFixed(2)}} km。</span></p>
    <p v-if="routeStops.length>1" class="itinerary-notes">拖动行程中的站点，或用上移按钮调整顺序。</p>
    <div v-for="(day,i) in output.days" :key="i" class="day itinerary-day">
     <h3>{{dayLabel(i)}} <small>{{day.km.toFixed(2)}} km · {{day.total}} 分钟</small></h3>
     <p v-if="!day.stops.length&&!day.untimed.length">当天未安排地点。</p>
     <ol v-if="day.stops.length">
      <li v-for="(stop,j) in day.stops" :key="stop.place.id" class="itinerary-stop" :class="{'stop-active':routeHighlight===stop.place.id}" draggable="true" @dragstart="$event.dataTransfer.setData('text/plain',stop.place.id)" @dragover.prevent @drop.prevent="editStop($event.dataTransfer.getData('text/plain'),stop.place.id)">
       <div class="route-leg"><Icon name="route" :size="14"/>{{j===0?'从起点出发':'从上一站出发'}} · {{travelModes[settings.mode]}}约 {{stop.travel}} 分钟 · {{stop.km.toFixed(2)}} km<span v-if="stop.wait"> · 等待 {{stop.wait}} 分钟</span></div>
       <div class="stop-line">
        <button class="quiet stop-title" :aria-pressed="routeHighlight===stop.place.id" @click="routeHighlight=stop.place.id">
         <span class="route-number" aria-hidden="true">{{stopNumbers[stop.place.id]}}</span><span><strong>{{stop.place.name}}</strong><small><time>{{clock(stop.arrival)}}</time> 到达 · {{stop.place.visitDuration==null?'预计停留':'停留'}} {{stop.stay}} 分钟<span v-if="!stop.place.openingHours"> · 开放时间待核实</span></small></span>
        </button>
        <RouterLink :to="'/place/'+stop.place.id" :aria-label="'查看 '+stop.place.name"><Icon name="external" :size="16"/></RouterLink>
        <button v-if="j>0" @click="editStop(stop.place.id,day.stops[j-1].place.id)" aria-label="提前一站">↑</button>
        <button @click="selected=selected.filter(row=>row.id!==stop.place.id);generate()" aria-label="移除这一站">×</button>
       </div>
      </li>
     </ol>
     <template v-if="day.untimed.length">
      <h4>未估算路段</h4><p>这些地点已保留，可在「更多设置」中调整顺序和日期。</p>
      <ul><li v-for="place in day.untimed" :key="place.id"><RouterLink :to="'/place/'+place.id">{{place.name}}</RouterLink></li></ul>
     </template>
    </div>
    <div v-if="output.pending.length" class="warning"><strong>未安排地点</strong><p v-for="s in output.pending" :key="s.place.id">{{s.place.name}} {{s.place.required?'（必去）':''}} · {{s.reason}}</p></div>
    <div class="actions compact"><button class="primary" @click="save">保存行程</button><button @click="download('源迹行程.txt',routeText,'text/plain;charset=utf-8')">导出文字攻略</button><button @click="copy(routeText)">复制路线</button></div>
   </div>
  </template>
 </section>
</div>
</template>

<template v-else-if="route.path==='/guides'">
<div class="page-head"><p class="eyebrow kicker">FIELD GUIDES</p><h1>精选攻略</h1><p>选一条喜欢的路线，按你的节奏重新安排。</p></div>
<div class="filters guide-filters"><select v-model="guideCity" aria-label="攻略城市"><option value="">全部城市</option><option v-for="c in cities" :key="c.name">{{c.name}}</option></select><select v-model="guideDays" aria-label="攻略天数"><option value="">不限天数</option><option value="1">一日</option><option value="2">两日</option></select></div>
<p v-if="!shownGuides.length" class="empty">暂无符合条件的攻略。</p><div class="grid three"><GuideCard v-for="g in shownGuides" :key="g.id" :guide="g" :saved="personal.guides.includes(g.id)" @favorite="toggle(personal.guides,g.id)" @import="useGuide(g)"/></div>
</template>

<template v-else-if="route.path.startsWith('/guide/')">
<RouterLink class="back" to="/guides">← 返回攻略</RouterLink><template v-if="guide"><div class="page-head"><p class="eyebrow kicker">{{guide.isMock?'参考攻略':'旅行攻略'}} · {{guide.city}} · {{guide.days}} 天</p><h1>{{guide.title}}</h1><p>{{guide.description}}<span v-if="Number.isFinite(guide.estimatedCost)"> 预计花费 ¥{{guide.estimatedCost}}。</span></p></div><div class="guide-detail-art"><MediaFrame :src="guide.cover" :city="guide.city" eager/></div><div class="card card-body guide-detail"><div v-for="(ids,i) in guide.itinerary" :key="i"><h2>第 {{i+1}} 天<span v-if="guide.areas?.[i]"> · {{guide.areas[i]}}</span></h2><p v-if="i===0&&guide.startLabel">出发地 · {{guide.startLabel}}</p><ol><li v-for="id in ids" :key="id"><RouterLink v-if="byId(id)" :to="'/place/'+id">{{byId(id).name}}</RouterLink><span v-else>{{id}}</span></li></ol></div><p>{{guide.tips}}</p><div class="actions"><button class="primary" @click="useGuide(guide)">导入并调整路线 ↗</button><button @click="toggle(personal.guides,guide.id)">{{personal.guides.includes(guide.id)?'取消收藏':'收藏攻略'}}</button></div></div></template><p v-else class="empty">未找到该攻略。</p>
</template>

<template v-else-if="route.path==='/profile'">
<div class="page-head"><p class="eyebrow kicker">MY TRAVEL JOURNAL</p><h1>我的足迹</h1><p>个人照片、感想和路线保存在当前浏览器。</p></div>
<div class="grid three journal-stats"><div class="card stat"><Icon name="map"/><b>{{cityCount}}</b>已解锁城市</div><div class="card stat"><Icon name="stamp"/><b>{{records.length}}</b>已打卡地点</div><div class="card stat"><Icon name="heart"/><b>{{personal.favorites.length}}</b>收藏地点</div></div>
<div class="grid two profile-grid">
 <div>
  <div class="card card-body stamp-page"><h2>电子印章</h2><p v-if="!stamps.length">完成第一次打卡，收下你的旅行印章。</p><div class="stamps"><span v-for="category in stamps" :key="category" class="trip-stamp" :style="{color:visualFor(category).color}"><Icon :name="visualFor(category).icon" :size="23"/>{{category}}</span></div></div>
  <div class="card card-body"><h2>足迹地图</h2><select v-model="profileCity" aria-label="足迹地图城市"><option v-for="c in cities" :key="c.name">{{c.name}}</option></select>
   <MapView :points="catalogPlaces.filter(p=>p.city===profileCity&&validCoordinates(p))" :center="cityBy(profileCity)" :checked="personal.checkins" @select="p=>router.push('/place/'+p.id)"/>
   <div v-for="c in cities" :key="c.name" class="progress"><span>{{c.name}}</span><progress :aria-label="c.name+'打卡进度'" :value="catalogPlaces.filter(p=>p.city===c.name&&personal.checkins[p.id]).length" :max="catalogPlaces.filter(p=>p.city===c.name).length||1"/><small>{{catalogPlaces.filter(p=>p.city===c.name&&personal.checkins[p.id]).length}} / {{catalogPlaces.filter(p=>p.city===c.name).length}}</small></div>
  </div>
 </div>
 <div>
  <div class="card card-body journal-records"><h2>旅行手账</h2><p v-if="!records.length">在地点详情页完成第一次打卡后，就能记录照片和感想。</p>
   <article v-for="p in records" :key="p.id" class="record">
    <div class="record-heading"><RouterLink :to="'/place/'+p.id">{{p.name}}</RouterLink><span :style="{color:visualFor(primaryTag(p)).color}"><Icon :name="visualFor(primaryTag(p)).icon" :size="15"/> {{primaryTag(p)}}</span></div>
    <img v-if="personal.checkins[p.id].photo" class="journal-photo" :src="personal.checkins[p.id].photo" :alt="p.name+'的个人打卡照片'" loading="lazy">
    <label>打卡日期<input type="date" v-model="personal.checkins[p.id].date"></label><label>旅行感想<textarea v-model="personal.checkins[p.id].note" placeholder="记下这一次的旅行"></textarea></label>
    <div class="actions compact"><label class="button photo-upload"><Icon name="camera" :size="16"/> {{personal.checkins[p.id].photo?'更换照片':'上传照片'}}<input type="file" accept="image/jpeg,image/png,image/webp" class="hidden-file" @change="uploadPhoto($event,p.id)"></label><button v-if="personal.checkins[p.id].photo" @click="delete personal.checkins[p.id].photo">移除照片</button><button class="quiet" @click="check(p.id)">取消打卡</button></div>
   </article>
  </div>
  <div class="card card-body"><h2>收藏与行程</h2><p v-if="!favoritePlaces.length&&!personal.guides.length&&!personal.saved.length">暂无收藏或行程。</p><ul><li v-for="p in favoritePlaces" :key="p.id"><RouterLink :to="'/place/'+p.id">{{p.name}}</RouterLink></li><li v-for="g in guides.filter(g=>personal.guides.includes(g.id))" :key="g.id"><RouterLink :to="'/guide/'+g.id">{{g.title}}</RouterLink></li><li v-for="item in personal.saved" :key="item.id"><button @click="restoreRoute(item)">{{item.settings.city}} · {{item.settings.days}} 天 · {{item.date}}</button> <button @click="personal.saved.splice(personal.saved.indexOf(item),1)">移除</button></li></ul></div>
 </div>
</div>
<div class="actions backup-actions"><button @click="exportData">导出个人数据</button><label class="button">从 JSON 恢复<input type="file" accept=".json,application/json" class="hidden-file" @change="importData"></label><small>有效备份将替换当前记录。</small></div>
</template>
</template>

</main>
<footer><div class="shell footer"><div><strong>源迹 YUANJI</strong><p>非官方粉丝旅行原型 · 部分点位为演示资料 · 城市封面为生成图。</p></div><a v-if="feedback" :href="feedback" target="_blank" rel="noopener">用户反馈 ↗</a><button v-else @click="announce('反馈问卷暂未配置。')">用户反馈</button></div></footer>
<div v-if="notice" class="toast" role="status">{{notice}}</div>
</template>



















