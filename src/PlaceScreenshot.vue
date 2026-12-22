<script setup>
import {computed, reactive, ref} from 'vue'
import {placeImages} from './placeSource.js'

const props=defineProps({place:{type:Object,required:true}})
const photos=computed(()=>placeImages(props.place))
const dimensions=reactive({})
const current=ref(0)
const enlarged=ref('')
const viewer=ref(null)
const paired=computed(()=>{
 if(photos.value.length!==2)return false
 const [first,second]=photos.value.map(photo=>dimensions[photo])
 return first>0&&first<1&&second>0&&second<1&&Math.max(first,second)/Math.min(first,second)<=1.2
})
const visible=computed(()=>paired.value?photos.value:photos.value.slice(current.value,current.value+1))
const imageUrl=photo=>window.__YUANJI_PLACE_IMAGES__?.[photo]||photo
function measure(photo,{target}){
 if(target.naturalHeight)dimensions[photo]=target.naturalWidth/target.naturalHeight
}
function caption(photo){
 if(photo?.endsWith('/CQ024_building.jpg'))return '建筑外观'
 if(photo?.endsWith('/CQ111_room.jpg'))return '同款包间标识'
 return props.place.id==='CQ005'?'节目画面':'王源同款照片'
}
function enlarge(photo){
 enlarged.value=photo
 viewer.value.showModal()
}
</script>

<template>
 <figure class="place-gallery" aria-label="同款影像">
  <div v-if="visible.length" class="place-gallery-images" :class="{'place-gallery-pair':paired}">
   <button v-for="photo in visible" :key="photo" type="button" class="place-gallery-photo" :aria-label="'放大查看'+caption(photo)" @click="enlarge(photo)">
    <img :src="imageUrl(photo)" :alt="place.name+' · '+caption(photo)" @load="measure(photo,$event)">
   </button>
  </div>
  <p v-else class="place-gallery-empty">暂无同款影像</p>
  <figcaption v-if="photos.length">
   <strong v-if="photos.length">{{caption(visible[0])}}</strong>
  </figcaption>
  <div v-if="photos.length>1" v-show="!paired" class="place-gallery-thumbnails" aria-label="切换同款影像">
   <button v-for="(photo,index) in photos" :key="photo" type="button" :aria-pressed="current===index" :aria-label="'查看第 '+(index+1)+' 张影像'" @click="current=index">
    <img :src="imageUrl(photo)" alt="" @load="measure(photo,$event)">
   </button>
  </div>
  <dialog ref="viewer" class="place-gallery-viewer" aria-label="原图预览" @click.self="viewer.close()" @close="enlarged=''">
   <form method="dialog"><button aria-label="关闭原图" autofocus>关闭</button></form>
   <img v-if="enlarged" :src="imageUrl(enlarged)" :alt="place.name+' · '+caption(enlarged)">
  </dialog>
 </figure>
</template>
