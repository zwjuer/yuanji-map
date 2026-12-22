<script setup>
import Icon from './Icon.vue'
import MediaFrame from './MediaFrame.vue'
defineProps({guide:Object, saved:Boolean, compact:Boolean})
defineEmits(['favorite','import'])
</script>
<template>
<article class="card guide-card">
 <RouterLink class="guide-cover" :to="'/guide/'+guide.id" :aria-label="'查看'+guide.title"><MediaFrame :src="guide.cover" :city="guide.city"/><span>{{guide.city}} · {{guide.days}} 天</span></RouterLink>
 <div class="card-body">
  <div class="metadata"><span>{{guide.placeIds.length}} 个地点</span><span v-if="Number.isFinite(guide.estimatedCost)">预计 ¥{{guide.estimatedCost}}</span><span v-if="guide.isMock">参考攻略</span></div>
  <h3><RouterLink :to="'/guide/'+guide.id">{{guide.title}}</RouterLink></h3><p>{{guide.description}}</p>
  <div v-if="!compact" class="actions compact"><button class="icon-action" :class="{hearted:saved}" :aria-label="saved?'取消收藏攻略':'收藏攻略'" :aria-pressed="saved" @click="$emit('favorite')"><Icon name="heart"/></button><button @click="$emit('import')">导入路线 <Icon name="arrow" :size="15"/></button></div>
 </div>
</article>
</template>

