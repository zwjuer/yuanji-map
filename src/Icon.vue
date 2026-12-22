<script setup>
defineProps({name:String,size:{type:Number,default:18}})
const paths={
 compass:'m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
 map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
 pin:'M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
 arrow:'M5 12h14m-6-6 6 6-6 6',
 external:'M7 17 17 7M7 7h10v10',
 heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1 7.8 7.1 7.8-7.1 1-1a5.5 5.5 0 0 0 0-7.8z',
 camera:'M3 6h4l2-3h6l2 3h4v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
 image:'M3 3h18v18H3z M3 17l5-5 5 5 3-3 5 5 M16 8h.01',
 book:'M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2zm0 0v15',
 route:'M5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm14 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M7 5h10a3.5 3.5 0 1 1 0 7H7a3.5 3.5 0 1 0 0 7h10',
 food:'M3 2v7a4 4 0 0 0 8 0V2 M7 2v20 M21 2c-4 2-5 7-5 12h5m0-12v20',
 film:'M3 3h18v18H3z M7 3v18m10-18v18M3 8h4m-4 8h4m10-8h4m-4 8h4',
 music:'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2',
 stamp:'M5 14h14a2 2 0 0 1 2 2v3H3v-3a2 2 0 0 1 2-2zm-1 8h16M9 14l1-5a4 4 0 1 1 4 0l1 5',
 check:'m5 12 4 4L19 6',
 search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-1 5 5 5',
 plus:'M12 5v14M5 12h14',
 minus:'M5 12h14',
 reset:'M12 3v4m0 10v4M3 12h4m10 0h4m-9-5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'
}
</script>
<template><svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]"/></svg></template>
