import { createApp, h } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import './style.css'
import './sprout-theme.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [{path:'/',redirect:'/map'}, ...['/map', '/place/:id', '/plan', '/guides', '/guide/:id', '/profile'].map(path => ({path, component: { render: () => h('span') }}))]
})
createApp(App).use(router).mount('#app')

