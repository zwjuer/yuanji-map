import {execFile} from 'node:child_process'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const base=fileURLToPath(new URL('../dist',import.meta.url))
const port=Number(process.argv.slice(2).find(arg=>/^\d+$/.test(arg))||4173)
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'}
createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname
  const file=resolve(base,'.'+decodeURIComponent(path==='/'?'/index.html':path))
  if(!file.startsWith(base+sep)){res.writeHead(403).end();return}
  const contents=await readFile(file)
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(contents)
 }catch{res.writeHead(404).end('Not found')}
}).listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+port
 console.log('源迹 '+url)
 if(process.platform==='win32'&&process.argv.includes('--open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',url])
})


