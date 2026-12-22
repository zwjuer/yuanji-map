<script setup>
import {computed,ref,watch} from 'vue'
import Icon from './Icon.vue'
const props=defineProps({src:String,alt:String,label:String,city:String,eager:Boolean,thumbnail:Number})
const ready=ref(false), broken=ref(false)
const useOriginal=ref(false)
const artwork=window.__YUANJI_ART__||{}
const hero=artwork.chongqing||'./images/chongqing.jpg'
const cityAtlas=artwork.atlas||'./images/city-atlas.jpg'
const atlasIndex={北京:0,上海:1,成都:2,杭州:3}
const inlineImage=computed(()=>window.__YUANJI_PLACE_IMAGES__?.[props.src])
const thumbnail=computed(()=>props.thumbnail&&props.src?.startsWith('./assets/images/places/')&&!inlineImage.value
 ? './thumbnails/'+props.thumbnail+'/'+props.src.slice(2)+'.webp'
 : '')
const image=computed(() => {
 const source=inlineImage.value || (!useOriginal.value&&thumbnail.value) || props.src || (props.city==='重庆' ? hero : '')
 return source.startsWith('./')?new URL(source,window.location.href).href:source
})
const atlas=computed(()=>!props.src&&Object.hasOwn(atlasIndex,props.city))
watch(()=>props.src,()=>{useOriginal.value=false})
watch(()=>[image.value,props.city],()=>{ready.value=broken.value=false})
function imageFailed(){
 if(thumbnail.value&&!useOriginal.value){useOriginal.value=true;return}
 broken.value=true
}
</script>
<template>
<div class="media-frame" :class="{'media-ready':ready,'media-atlas':atlas&&!broken}">
 <img v-if="image&&!broken" :key="image" :src="image" :alt="alt||''" :loading="eager?'eager':'lazy'" :fetchpriority="eager?'high':'auto'" decoding="async" @load="ready=true" @error="imageFailed">
 <img v-else-if="atlas&&!broken" :src="cityAtlas" alt="" class="atlas-photo" loading="lazy" decoding="async" :style="{left:atlasIndex[city]%2*-100+'%',top:Math.floor(atlasIndex[city]/2)*-100+'%'}" @load="ready=true" @error="broken=true">
 <div v-if="!ready" class="media-placeholder"><Icon name="image" :size="24"/><button v-if="broken&&eager" class="quiet" @click="broken=false">重试图片</button><span v-else-if="label">{{label}}</span></div>
</div>
</template>


