<script setup>
import {primaryTag,placeImages,placeSource} from './placeSource.js'
import {computed,nextTick,ref,watch} from 'vue'
import Icon from './Icon.vue'
import MapView from './MapView.vue'
import MediaFrame from './MediaFrame.vue'
import {filterPlaces,placeDistricts} from './explore.js'
import {validCoordinates} from './coordinates.js'
import {visualFor} from './placeVisuals.js'

const props=defineProps({places:Array,cities:Array,center:Object,favorites:Array,checkins:Object})
const emit=defineEmits(['favorite','add'])
const filters=defineModel({type:Object,required:true})
const listOpen=ref(true)
const results=ref(null)
const previewDock=ref(null)
const categories=['同款美食','同款机位','纪录片打卡点','演唱会']
const filtered=computed(()=>filterPlaces(props.places,filters.value,props.favorites,props.checkins))
const mapped=computed(()=>filtered.value.filter(p=>!p.referenceOnly&&validCoordinates(p)))
const historyCount=computed(()=>filtered.value.filter(p=>p.referenceOnly).length)
const unmappedCount=computed(()=>filtered.value.length-mapped.value.length-historyCount.value)
const active=computed(()=>filtered.value.find(place=>place.id===filters.value.selectedId))
const districts=computed(()=>[...new Set(props.places.filter(p=>p.city===filters.value.city).flatMap(placeDistricts))].sort((a,b)=>a.localeCompare(b,'zh-CN')))
const extraFilters=computed(()=>Number(filters.value.favoritesOnly)+Number(Boolean(filters.value.visited))+Number(Boolean(filters.value.district)))
const filtering=computed(()=>Boolean(filters.value.query.trim()||filters.value.category||extraFilters.value))
function update(field,value){filters.value={...filters.value,[field]:value}}
function switchCity(event){filters.value={...filters.value,city:event.target.value,district:'',selectedId:''}}
function clear(){filters.value={city:filters.value.city,district:'',query:'',category:'',visited:'',favoritesOnly:false,selectedId:''}}
function select(place,fromPin=false){
 update('selectedId',place.id)
 nextTick(()=>{
  if(matchMedia('(max-width: 760px)').matches){
   previewDock.value?.scrollIntoView({block:'nearest'})
   return
  }
  if(!fromPin)return
  const list=results.value
  const row=list?.querySelector('[data-selected="true"]')
  if(row&&list.scrollHeight>list.clientHeight){
   const offset=row.getBoundingClientRect().top-list.getBoundingClientRect().top
   if(offset<0||offset+row.offsetHeight>list.clientHeight)list.scrollTop+=offset
  }
 })
}
watch(filtered,items=>{
 if(filters.value.selectedId&&!items.some(place=>place.id===filters.value.selectedId))update('selectedId','')
})
</script>

<template>
<section class="explore" aria-label="地图上的同款地点" @keydown.esc="update('selectedId','')">
 <div class="explore-tools">
  <div class="explore-search">
   <label class="search-field"><Icon name="search" :size="17"/><input :value="filters.query" @input="update('query',$event.target.value)" type="search" aria-label="搜索地点、行政区或作品" placeholder="搜地点、行政区或作品"></label>
   <label class="explore-city"><Icon name="pin" :size="16"/><select :value="filters.city" @change="switchCity" aria-label="城市"><option v-for="c in cities" :key="c.name">{{c.name}}</option></select></label>
   <details class="explore-filters">
    <summary>筛选<span v-if="extraFilters"> {{extraFilters}}</span></summary>
    <div class="explore-filter-options">
     <label>行政区<select :value="filters.district" @change="update('district',$event.target.value)"><option value="">全部行政区</option><option v-for="district in districts" :key="district">{{district}}</option></select></label>
     <label><input :checked="filters.favoritesOnly" type="checkbox" @change="update('favoritesOnly',$event.target.checked)"> 只看收藏</label>
     <label>打卡状态<select :value="filters.visited" @change="update('visited',$event.target.value)"><option value="">全部状态</option><option value="yes">已打卡</option><option value="no">未打卡</option></select></label>
    </div>
   </details>
  </div>
  <div class="explore-categories" role="group" aria-label="地点类别">
   <button :aria-pressed="!filters.category" @click="update('category','')">全部</button>
   <button v-for="category in categories" :key="category" :aria-pressed="filters.category===category" :style="{'--category-ink':visualFor(category).color}" @click="update('category',category)">
    <Icon :name="visualFor(category).icon" :size="15"/> {{category}}
   </button>
  </div>
 </div>

 <div class="explore-stage">
  <MapView :key="filters.city" :points="mapped" :center="center" :highlight="active?.id" :checked="checkins" sticker-pins @select="select($event,true)" @reset="update('selectedId','')"/>
  <div class="explore-map-hint"><Icon name="pin" :size="15"/> {{filters.city}} <span>·</span> {{mapped.length}} 个地图点位 <template v-if="unmappedCount">· {{unmappedCount}} 条无坐标</template><template v-if="historyCount"> · {{historyCount}} 条历史资料</template></div>
 </div>

 <aside class="explore-dock" aria-label="同款地点">
 <div v-if="active" ref="previewDock" class="explore-preview-dock">
  <slot name="preview" :place="active" :close="()=>update('selectedId','')"/>
 </div>
 <div class="explore-results">
  <div class="explore-list-header">
   <h2>地点 <span>{{filtered.length}}</span></h2>
   <button v-if="filtering" class="quiet reset-filters" @click="clear">清除筛选</button>
   <button class="quiet explore-list-toggle" :aria-expanded="listOpen" aria-controls="explore-results-list" @click="listOpen=!listOpen">{{listOpen?'收起列表':'展开列表'}}</button>
  </div>
  <div id="explore-results-list" ref="results" class="explore-result-list" :class="{'is-open':listOpen}">
   <p v-if="!filtered.length" class="empty">没有找到地点，试试换一个关键词或类别。</p>
   <article v-for="place in filtered" :key="place.id" class="explore-result" :data-selected="active?.id===place.id">
    <button class="explore-result-main" :aria-pressed="active?.id===place.id" @click="select(place)">
     <MediaFrame v-if="placeImages(place)[0]" :src="placeImages(place)[0]" :thumbnail="240"/>
     <span v-else class="explore-category-icon" :style="{'--category-ink':visualFor(primaryTag(place)).color}"><Icon :name="visualFor(primaryTag(place)).icon" :size="19"/></span>
     <span class="explore-result-copy">
      <strong>{{place.name}}</strong>
      <small>{{place.district||place.city}} · {{checkins[place.id]?'已打卡':primaryTag(place)}}</small>
      <small>{{placeSource(place).title||'公开出处待补充'}}</small>
     </span>
    </button>
    <div class="explore-result-actions">
     <button class="icon-action" :class="{hearted:favorites.includes(place.id)}" :aria-pressed="favorites.includes(place.id)" :aria-label="(favorites.includes(place.id)?'取消收藏 ':'收藏 ')+place.name" @click="emit('favorite',place)"><Icon name="heart" :size="16"/></button>
     <button class="icon-action" :aria-label="'加入行程 '+place.name" title="加入行程" @click="emit('add',place)"><Icon name="plus" :size="17"/></button>
     <RouterLink class="button icon-action" :to="'/place/'+place.id" :aria-label="'查看详情 '+place.name" title="查看详情"><Icon name="external" :size="15"/></RouterLink>
    </div>
   </article>
  </div>
 </div>
 </aside>
</section>
</template>



