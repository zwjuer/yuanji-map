<script setup>
import {primaryTag,placeImages} from './placeSource.js'
import {computed} from 'vue'
import Icon from './Icon.vue'
import MediaFrame from './MediaFrame.vue'
import PlaceActions from './PlaceActions.vue'
import SourceCard from './SourceCard.vue'
import {visualFor} from './placeVisuals.js'

const props=defineProps({place:Object,favorite:Boolean,added:Boolean,checked:Boolean,navigation:Object})
defineEmits(['add','check','favorite','close'])
const visual=computed(()=>visualFor(primaryTag(props.place)))
const sourceImage=computed(()=>props.place.isMock?'':placeImages(props.place)[0])
</script>

<template>
<section id="explore-place-preview" class="place-preview" :aria-label="place.name+'的地点预览'">
 <div class="place-preview-heading">
  <span class="preview-category-icon explore-category-icon" :style="{'--category-ink':visual.color}"><Icon :name="visual.icon" :size="20"/></span>
  <div class="preview-identity">
   <h2>{{place.name}}</h2>
   <p class="metadata">{{primaryTag(place)}} · {{place.city}}</p>
  </div>
  <div class="place-preview-controls">
   <button class="icon-action" :class="{hearted:favorite}" :aria-pressed="favorite" :aria-label="favorite?'取消收藏地点':'收藏地点'" @click="$emit('favorite')"><Icon name="heart" :size="18"/></button>
   <button class="icon-action close-preview" aria-label="关闭地点预览" @click="$emit('close')">×</button>
  </div>
 </div>
 <PlaceActions :reference-only="place.referenceOnly" :added="added" :checked="checked" :navigation="navigation" @add="$emit('add')" @check="$emit('check')"/>
 <div class="preview-location"><Icon name="pin" :size="15"/><span>{{place.district||place.city}}</span></div>
 <p v-if="place.address" class="precision-note">{{place.address}}</p>
 <MediaFrame v-if="sourceImage" :src="sourceImage" :alt="place.name+'的地点图片'" :thumbnail="800" class="preview-source-image" eager/>
 <SourceCard :place="place" compact/>
 <RouterLink class="text-link place-preview-detail" :to="'/place/'+place.id">查看完整详情 <Icon name="arrow" :size="15"/></RouterLink>
</section>
</template>




