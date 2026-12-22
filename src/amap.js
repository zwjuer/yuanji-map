const key=import.meta.env.VITE_AMAP_KEY
const serviceHost=import.meta.env.VITE_AMAP_SERVICE_HOST
const localCode=import.meta.env.DEV&&import.meta.env.VITE_AMAP_DEV_SECURITY_CODE
let loading
export const hasAmap=Boolean(key)
export function loadAmap(){
 if(window.AMap)return Promise.resolve(window.AMap)
 if(loading)return loading
 loading=new Promise((resolve,reject)=>{
  if(serviceHost)window._AMapSecurityConfig={serviceHost}
  else if(localCode)window._AMapSecurityConfig={securityJsCode:localCode}
  const script=document.createElement('script')
  script.src='https://webapi.amap.com/maps?v=2.0&key='+encodeURIComponent(key)
  const timer=setTimeout(()=>{script.remove();reject(Error('地图加载超时'))},9000)
  script.onload=()=>{clearTimeout(timer);if(window.AMap)resolve(window.AMap);else reject(Error('地图加载失败'))}
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('地图加载失败'))}
  document.head.append(script)
 }).catch(error=>{loading=null;throw error})
 return loading
}

