<script setup>
import { computed } from 'vue'
import Icon from './Icon.vue'
import { placeSource } from './placeSource.js'

const props = defineProps({
  place: { type: Object, required: true },
  compact: Boolean
})

const source = computed(() => placeSource(props.place))
const action = computed(() => {
  const { timestamp, timestampUrl, url } = source.value
  if (timestampUrl && timestamp) return { url: timestampUrl, label: '从 ' + timestamp + ' 查看' }
  const publicUrl = url || timestampUrl
  if(publicUrl)return {url:publicUrl,label:'查看原始出处'}
  return source.value.imagePage ? {url:source.value.imagePage,label:'查看物料出处页'} : null
})
</script>

<template>
 <div class="source-card" :class="{'source-card-compact': compact, 'source-card-empty': !action}">
  <span class="source-icon"><Icon :name="source.timestamp ? 'film' : 'book'" :size="compact ? 16 : 20"/></span>
  <div class="source-main">
   <span class="source-kicker">同款出处</span>
   <strong>{{ source.title || (action ? '公开物料' : '公开出处待补充') }}</strong>
   <div v-if="source.type || source.date || source.timestamp" class="source-meta">
    <span v-if="source.type">{{ source.type }}</span>
    <span v-if="source.date">发布于 {{ source.date }}</span>
    <span v-if="source.timestamp">出现于 {{ source.timestamp }}</span>
   </div>
  </div>
  <a v-if="action" :href="action.url" target="_blank" rel="noopener noreferrer" class="source-action">
   {{ action.label }} <Icon name="external" :size="14"/>
  </a>
 </div>
</template>

<style scoped>
.source-card {
 display: flex;
 align-items: flex-start;
 flex-wrap: wrap;
 gap: 10px;
 padding: 12px;
 color: var(--ink);
 background: #f0f4eb;
 border: 1px solid #dce5d8;
 border-radius: 6px;
}
.source-card-empty { background: #f4f2eb; border-color: var(--line); }
.source-icon {
 display: grid;
 place-items: center;
 width: 37px;
 height: 37px;
 flex: none;
 color: var(--green);
 background: var(--white);
 border-radius: 4px;
}
.source-main { display: grid; flex: 1 1 130px; min-width: 0; }
.source-main strong { font-size: .9rem; line-height: 1.45; overflow-wrap: anywhere; }
.source-kicker, .source-meta { color: var(--muted); font-size: .74rem; }
.source-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; margin-top: 3px; }
.source-action {
 display: inline-flex;
 align-items: center;
 align-self: center;
 gap: 3px;
 font-size: .8rem;
 font-weight: 650;
}
.source-card-compact { gap: 7px; padding: 7px 8px; }
.source-card-compact .source-icon { width: 27px; height: 27px; }
.source-card-compact .source-main { flex-basis: 111px; }
.source-card-compact .source-main strong { font-size: .82rem; }
</style>

