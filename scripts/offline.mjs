import {readFileSync,writeFileSync} from 'node:fs'
import {placeImages as imagesFor} from '../src/placeSource.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const data=Object.fromEntries(['places','cities','guides'].map(name=>[name,JSON.parse(read('public/data/'+name+'.json'))]))
const artwork=Object.fromEntries([['chongqing','chongqing.jpg'],['atlas','city-atlas.jpg']].map(([id,name])=>{
 const image=readFileSync(new URL('../public/images/'+name,import.meta.url))
 return [id,'data:image/jpeg;base64,'+image.toString('base64')]
}))
const inline=text=>text.replace(/<\/script/gi,'<\\/script')
const placeImages={}
const imageTypes={jpg:'jpeg',jpeg:'jpeg',png:'png',webp:'webp'}
const paths=new Set([...data.places.flatMap(imagesFor),...data.guides.map(guide=>guide.cover).filter(cover=>cover?.startsWith('./'))])
for(const path of paths){
  const image=readFileSync(new URL('../public/'+path,import.meta.url))
  placeImages[path]='data:image/'+imageTypes[path.split('.').at(-1)]+';base64,'+image.toString('base64')
}
const page=read('dist/index.html')
 .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/,(_,path)=>'<style>'+read('dist/'+path)+'</style>')
 .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/,(_,path)=>'<script>window.__YUANJI_DATA__='+inline(JSON.stringify(data))+';window.__YUANJI_ART__='+JSON.stringify(artwork)+';window.__YUANJI_PLACE_IMAGES__='+JSON.stringify(placeImages)+';</script><script type="module">'+inline(read('dist/'+path))+'</script>')
if(!page.includes('__YUANJI_DATA__')||!page.includes('<style>'))throw Error('无法内联构建资源')
writeFileSync(new URL('../源迹离线演示.html',import.meta.url),page)



