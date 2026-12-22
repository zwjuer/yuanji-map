<script setup>
import Icon from './Icon.vue'
defineProps({added:Boolean,checked:Boolean,navigation:Object,referenceOnly:Boolean})
defineEmits(['add','check'])
</script>

<template>
<div class="place-quick-actions">
 <button v-if="!referenceOnly" class="primary" :aria-pressed="checked" :title="checked?'取消打卡':'记录打卡'" @click="$emit('check')"><Icon :name="checked?'check':'stamp'" :size="17"/> {{checked?'已打卡':'打卡'}}</button>
 <RouterLink v-if="added" to="/plan" class="button"><Icon name="route" :size="17"/> 查看行程</RouterLink>
 <button v-else @click="$emit('add')"><Icon name="route" :size="17"/> 加入行程</button>
 <a v-if="navigation" class="button" :href="navigation.url" target="_blank" rel="noopener"><Icon name="external" :size="16"/> {{navigation.label}}</a>
 <slot/>
</div>
</template>


