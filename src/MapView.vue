<script setup>
import basemapKeys from './basemap-tiles.json'
import {primaryTag} from './placeSource.js'
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {hasAmap,loadAmap} from './amap.js'
import Icon from './Icon.vue'
import {visualFor} from './placeVisuals.js'
import {coordinateDatum,toWgs84,validCoordinates} from './coordinates.js'
const props=defineProps({points:Array,center:Object,highlight:String,checked:Object,lines:Array,stopNumbers:Object,stickerPins:Boolean})
const emit=defineEmits(['select','reset'])
const locatedPoints=computed(()=>props.points.filter(validCoordinates))
const real=ref(false), realError=ref(''), target=ref(null)
let amap, overlays=[], amapUpdate=0
const canUseAmap=computed(()=>hasAmap&&onlineAllowed&&!locatedPoints.value.some(point=>point.isMock))
async function switchMap(){
 if(real.value){real.value=false;amap?.destroy();amap=null;overlays=[];return}
 if(!canUseAmap.value)return
 real.value=true;realError.value=''
 try{
  const api=await loadAmap();await nextTick()
  if(!real.value||!target.value)return
  amap=new api.Map(target.value,{zoom:props.center.zoom||13,center:[center.value.longitude,center.value.latitude],features:['bg','road','building'],viewMode:'2D'})
  await syncMap(api)
 }catch{amap?.destroy();amap=null;overlays=[];real.value=false;realError.value='高德地图暂不可用，已切换到 OpenStreetMap。'}
}
async function syncMap(api){
 const instance=amap
 if(!instance)return
 const update=++amapUpdate
 const points=locatedPoints.value.filter(p=>!p.isMock)
 const lines=(props.lines||[]).filter(line=>line.every(p=>!p.isMock))
 const mapCenter=center.value
 const wgs=[...new Set([mapCenter,...points,...lines.flat()].filter(p=>coordinateDatum(p)==='WGS84'))]
 const converted=new Map()
 if(wgs.length){
  const positions=await new Promise(resolve=>{
   const timeout=setTimeout(()=>resolve([]),4000)
   api.convertFrom(wgs.map(p=>[p.longitude,p.latitude]),'gps',(status,result)=>{
    clearTimeout(timeout)
    resolve(status==='complete'?result.locations||[]:[])
   })
  })
  wgs.forEach((p,i)=>converted.set(p,positions[i]))
 }
 if(amap!==instance||update!==amapUpdate)return
 const position=p=>coordinateDatum(p)==='WGS84'?converted.get(p):[p.longitude,p.latitude]
 if(overlays.length)amap.remove(overlays)
 overlays=points.filter(p=>position(p)).map(p=>{
  const options={position:position(p),title:p.name}
  const number=props.stopNumbers?.[p.id]
  if(number){
   const badge=document.createElement('span')
   badge.className='route-number amap-route-number'
   badge.textContent=number
   options.content=badge
   options.anchor='center'
  }
  if(props.stickerPins&&!number){
   const badge=document.createElement('span')
   badge.className='amap-place-marker'
   badge.style.background=visualFor(primaryTag(p)).color
   badge.textContent=p.id===props.highlight?p.name:visualFor(primaryTag(p)).label
   options.content=badge
   options.anchor='center'
  }
  const marker=new api.Marker(options)
  marker.on('click',()=>emit('select',p))
  return marker
 })
 for(const line of lines){
  if(line.some(p=>!position(p)))continue
  overlays.push(new api.Polyline({path:line.map(position),strokeColor:'#17654c',strokeWeight:5}))
 }
 if(overlays.length)amap.add(overlays)
 if(position(mapCenter))amap.setCenter(position(mapCenter))
}
watch(()=>[props.points,props.lines,props.highlight,props.center,props.stopNumbers],()=>{if(amap)syncMap(window.AMap)})
onBeforeUnmount(()=>amap?.destroy())
const zoom=ref(1), x=ref(0), y=ref(0)
const surface=ref(null), width=ref(0), height=ref(0)
const onlineAllowed=location.protocol==='http:'||location.protocol==='https:'
const customTiles=import.meta.env.VITE_MAP_TILE_URL
const localHost=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const useBright=ref(localHost&&props.stickerPins&&!customTiles)
const tileUrl=computed(()=>customTiles||(useBright.value
 ? 'https://tiles.stadiamaps.com/tiles/alidade_bright/{z}/{x}/{y}.png'
 : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'))
const online=ref(onlineAllowed), tileReady=ref(false)
watch(canUseAmap,available=>{if(!available&&real.value)switchMap()})
let observer, timer, drag
const loadedTiles=new Set(), failedTiles=new Set()
const initialView=computed(()=>{
 const defaultLevel=props.center.zoom||13
 if(!props.stopNumbers||!locatedPoints.value.length)return {center:props.center,level:defaultLevel}
 const locations=[props.center,...locatedPoints.value].map(toWgs84)
 const longitude=locations.map(place=>place.longitude)
 const latitude=locations.map(place=>place.latitude)
 const northwest={longitude:Math.min(...longitude),latitude:Math.max(...latitude)}
 const southeast={longitude:Math.max(...longitude),latitude:Math.min(...latitude)}
 const center={longitude:(northwest.longitude+southeast.longitude)/2,latitude:(northwest.latitude+southeast.latitude)/2,coordinateSystem:'WGS84'}
 let level=defaultLevel
 while(level>10&&width.value&&height.value){
  const [left,top]=pixel(northwest,level), [right,bottom]=pixel(southeast,level)
  if(right-left<=width.value*.75&&bottom-top<=height.value*.72)break
  level--
 }
 return {center,level}
})
const center=computed(()=>locatedPoints.value.find(p=>p.id===props.highlight)||initialView.value.center)
const wgsCenter=computed(()=>toWgs84(center.value))
watch(center,()=>{x.value=y.value=0})
function observe(element){
 observer?.disconnect()
 if(element)observer?.observe(element)
}
onMounted(()=>{

 observer=new ResizeObserver(([entry])=>{width.value=entry.contentRect.width;height.value=entry.contentRect.height})
 observe(surface.value)
})
watch(surface,observe)
onBeforeUnmount(()=>{observer?.disconnect();clearTimeout(timer)})
const level=computed(()=>Math.min(18,Math.max(10,initialView.value.level+Math.round(Math.log2(zoom.value)))))
function pixel(p,z=level.value){
 const size=256*2**z
 const lat=Math.min(85.05,Math.max(-85.05,p.latitude))*Math.PI/180
 return [(p.longitude+180)/360*size,(1-Math.asinh(Math.tan(lat))/Math.PI)/2*size]
}
const frame=computed(()=>{
 const [cx,cy]=pixel(wgsCenter.value)
 return [cx-width.value*(.5+x.value/100),cy-height.value*(.5+y.value/100)]
})
const localTiles=computed(()=>{
 if(!onlineAllowed||!width.value||!height.value)return []
 const [left,top]=frame.value
 const size=256*2**(level.value-12)
 return basemapKeys.flatMap(key=>{
  const [col,row]=key.split('-').map(Number)
  const x=col*size-left,y=row*size-top
  if(x>=width.value||y>=height.value||x+size<=0||y+size<=0)return []
  return [{key,x,y,size,source:import.meta.env.BASE_URL+'basemap/'+key+'.svg'}]
 })
})
const tiles=computed(()=>{
 if(!online.value||!width.value||!height.value)return []
 const [left,top]=frame.value, z=level.value, count=2**z, result=[]
 for(let col=Math.floor(left/256);col<Math.ceil((left+width.value)/256);col++){
  const wrapped=(col%count+count)%count
  for(let row=Math.max(0,Math.floor(top/256));row<Math.min(count,Math.ceil((top+height.value)/256));row++){
   result.push({id:(useBright.value?'bright/':'standard/')+z+'/'+col+'/'+row,left:col*256-left,top:row*256-top,bright:useBright.value,source:tileUrl.value.replace('{z}',z).replace('{x}',wrapped).replace('{y}',row)})
  }
 }
 return result
})
function failed(){
 if(!online.value)return
 clearTimeout(timer)
 if(useBright.value){useBright.value=false;tileReady.value=false;return}
 online.value=false;tileReady.value=false
 realError.value='街道底图暂不可用 · 当前显示地点坐标图'
}
watch(()=>tiles.value.map(t=>t.id).join('|'),ids=>{
 clearTimeout(timer)
 const visibleIds=new Set(tiles.value.map(tile=>tile.id))
 for(const id of loadedTiles)if(!visibleIds.has(id))loadedTiles.delete(id)
 for(const id of failedTiles)if(!visibleIds.has(id))failedTiles.delete(id)
 tileReady.value=loadedTiles.size>0
 if(ids&&!tileReady.value)timer=setTimeout(failed,20000)
})
function received(tile){loadedTiles.add(tile.id);tileReady.value=true;clearTimeout(timer)}
function tileFailed(tile){
 failedTiles.add(tile.id)
 if(tiles.value.every(({id})=>failedTiles.has(id)))failed()
}
function retry(){realError.value='';tileReady.value=false;online.value=true}
function point(p){
 const location=toWgs84(p)
 if(width.value&&height.value){
  const [px,py]=pixel(location), [left,top]=frame.value
  return [(px-left)/width.value*100,(py-top)/height.value*100]
 }
 return [50+(location.longitude-wgsCenter.value.longitude)*620*zoom.value+x.value,50-(location.latitude-wgsCenter.value.latitude)*950*zoom.value+y.value]
}
const groups=computed(()=>{
 const groups=[]
 const canGroup=!props.stopNumbers&&width.value>0&&height.value>0&&zoom.value<16&&(!online.value||level.value<18)
 for(const place of locatedPoints.value){
  const [left,top]=point(place)
  const separate=!canGroup||place.id===props.highlight
  const neighbor=separate ? null : groups.find(group=>!group.separate&&Math.hypot((group.left-left)*width.value/100,(group.top-top)*height.value/100)<37)
  if(neighbor){neighbor.items.push(place);continue}
  groups.push({left,top,separate,items:[place]})
 }
 return groups
})
const markerLabels=computed(()=>{
 if(!props.stickerPins||!width.value||!height.value)return new Map()
 const mapWidth=width.value, mapHeight=height.value
 const markers=groups.value.map(group=>({
  group,x:group.left*mapWidth/100,y:group.top*mapHeight/100
 })).filter(({x,y})=>x>22&&x<mapWidth-22&&y>26&&y<mapHeight-42)
 const candidates=markers.filter(({group})=>group.items.length===1)
 candidates.sort((a,b)=>Number(b.group.items[0].id===props.highlight)-Number(a.group.items[0].id===props.highlight))
 const boxes=[], labels=new Map(), maximum=tileReady.value?(mapWidth<510?2:6):(mapWidth<510?6:12)
 for(const marker of candidates){
  const {group,x,y}=marker, place=group.items[0], selected=place.id===props.highlight
  if(!selected&&(level.value<12||labels.size>=maximum))continue
  const labelWidth=Math.min(116,Math.max(37,Array.from(place.name).length*12+12))
  const sides=x<mapWidth*.65?['right','left']:['left','right']
  for(const side of sides){
   const left=side==='right'?x+16:x-16-labelWidth
   const right=left+labelWidth
   if(left<8||right>mapWidth-47)continue
   const collides=markers.some(other=>other!==marker&&Math.abs(y-other.y)<30&&other.x>left-16&&other.x<right+16)
    ||boxes.some(box=>Math.abs(y-box.y)<27&&left<box.right+5&&right>box.left-5)
   if(collides)continue
   boxes.push({left,right,y})
   labels.set(place.id,side)
   break
  }
 }
 return labels
})
function selectGroup(group){
 if(group.items.length===1){emit('select',group.items[0]);return}
 x.value+=50-group.left
 y.value+=50-group.top
 scale(2)
}
function down(e){if(e.target.closest('button,a'))return;drag=[e.clientX,e.clientY,x.value,y.value];e.currentTarget.setPointerCapture(e.pointerId)}
function move(e){if(!drag)return;x.value=drag[2]+(e.clientX-drag[0])/e.currentTarget.clientWidth*100;y.value=drag[3]+(e.clientY-drag[1])/e.currentTarget.clientHeight*100}
function scale(factor, anchorX=50, anchorY=50){
 const previousZoom=zoom.value
 const previousLevel=level.value
 zoom.value=Math.min(16,Math.max(.25,previousZoom*factor))
 const ratio=width.value&&height.value
  ? 2**(level.value-previousLevel)
  : zoom.value/previousZoom
 x.value+=(anchorX-50-x.value)*(1-ratio)
 y.value+=(anchorY-50-y.value)*(1-ratio)
}
function wheel(event){
 if(!event.deltaY)return
 const map=event.currentTarget
 const bounds=map.getBoundingClientRect()
 const anchorX=(event.clientX-bounds.left-map.clientLeft)/map.clientWidth*100
 const anchorY=(event.clientY-bounds.top-map.clientTop)/map.clientHeight*100
 scale(event.deltaY<0?2:.5,anchorX,anchorY)
}
function resetView(){
 zoom.value=1
 x.value=y.value=0
 emit('reset')
}
</script>
<template>
<div v-if="real" class="map real-map"><div ref="target" class="real-map-target"></div><button class="switch-map" @click="switchMap">切换 OpenStreetMap</button></div>
<div v-else ref="surface" class="map" :class="{'sticker-pins':stickerPins}" :aria-label="(tileReady||localTiles.length) ? '真实街道地图' : '地点坐标图'" @wheel.prevent="wheel" @pointerdown="down" @pointermove="move" @pointerup="drag=null" @pointercancel="drag=null">
  <div class="coordinate-grid" aria-hidden="true" :style="{backgroundPosition: -frame[0]+'px '+(-frame[1])+'px'}"></div>
  <img v-for="tile in localTiles" :key="tile.key" class="street-tile" :src="tile.source" :style="{left:tile.x+'px',top:tile.y+'px',width:tile.size+'px',height:tile.size+'px'}" alt="" draggable="false">
  <img v-for="tile in tiles" :key="tile.id" class="street-tile" :src="tile.source" :style="{left:tile.left+'px',top:tile.top+'px'}" width="256" height="256" alt="" draggable="false" referrerpolicy="strict-origin-when-cross-origin" @load="tile.bright===useBright&&received(tile)" @error="tile.bright===useBright&&tileFailed(tile)">
  <svg class="maplines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline v-for="(line,i) in lines" :key="i" :points="line.map(p=>point(p).join(',')).join(' ')" fill="none" :stroke="['#00785d','#b77a33','#5666a9'][i%3]" :stroke-dasharray="stopNumbers?'6 5':undefined" stroke-linecap="round" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
  <button v-for="group in groups" :key="group.items[0].id" type="button" class="pin" :class="{cluster:group.items.length>1,checked:checked?.[group.items[0].id],active:group.items[0].id===highlight,'numbered-pin':stopNumbers?.[group.items[0].id]}" :style="{left:group.left+'%',top:group.top+'%','--pin-color':stopNumbers?'var(--green)':visualFor(primaryTag(group.items[0])).color}" :aria-label="group.items.length>1?'放大查看 '+group.items.length+' 个地点':stopNumbers?.[group.items[0].id]?'第 '+stopNumbers[group.items[0].id]+' 站 · '+group.items[0].name:group.items[0].name" :title="group.items.map(p=>p.name).join('、')" @click="selectGroup(group)">
   <span v-if="group.items.length>1">{{group.items.length}}</span><span v-else-if="stopNumbers?.[group.items[0].id]">{{stopNumbers[group.items[0].id]}}</span><Icon v-else :name="checked?.[group.items[0].id]?'check':visualFor(primaryTag(group.items[0])).icon" :size="16"/>
   <span v-if="markerLabels.has(group.items[0].id)" class="sticker-pin-title" :class="'sticker-pin-title-'+markerLabels.get(group.items[0].id)" aria-hidden="true">{{group.items[0].name}}</span>
  </button>
  <div class="zoom"><button aria-label="放大" @click="scale(2)"><Icon name="plus" :size="18"/></button><button aria-label="缩小" @click="scale(.5)"><Icon name="minus" :size="18"/></button><button aria-label="复位" @click="resetView"><Icon name="reset" :size="18"/></button></div>
  <div class="map-provider"><button v-if="canUseAmap" @click="switchMap">高德底图</button><button v-if="!online && onlineAllowed" @click="retry">重试真实地图</button></div>
  <span v-if="online&&(tileReady||!localTiles.length)" class="mapnote">{{tileReady ? (points.some(p=>p.isMock)?"真实底图 · 示例点位":"真实街道底图") : "地点坐标图 · 正在加载街道"}} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a><template v-if="useBright"> · © <a href="https://stadiamaps.com/attribution/" target="_blank" rel="noopener">Stadia Maps</a> · © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a></template></span>
  <span v-else-if="!localTiles.length" class="mapnote">{{realError || "地点坐标图"}}</span>
  <span v-if="localTiles.length&&!tileReady" class="mapnote">城市街道底图 · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a></span>
</div>
</template>












