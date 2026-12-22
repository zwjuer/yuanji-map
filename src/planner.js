import {validCoordinates,toWgs84,routePoint} from './coordinates.js'
const radians = n => n * Math.PI / 180
export function distance(from,to) {
  const a=toWgs84(routePoint(from)), b=toWgs84(routePoint(to))
  const x = Math.sin(radians(b.latitude-a.latitude)/2)**2 + Math.cos(radians(a.latitude))*Math.cos(radians(b.latitude))*Math.sin(radians(b.longitude-a.longitude)/2)**2
  return 12742*Math.asin(Math.sqrt(Math.min(1,x)))
}
export const minutes = time => {const [h,m]=time.split(':').map(Number);return h*60+m}
export const clock = n => String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
export function plan(places, settings, origin, manual=false) {
  const speeds={walk:[4,1.25,0],transit:[19,1.4,8],drive:[28,1.35,5]}
  const [speed,factor,overhead]=speeds[settings.mode]
  const pace={slow:1.25,normal:1,fast:.8}[settings.pace]
  const start=minutes(settings.start), finish=minutes(settings.end)
  const hasCoordinates=place=>validCoordinates(routePoint(place))
  const eligible=places.filter(hasCoordinates)
  const pending=[...eligible]
  const days=[]
  const leg=(a,b)=>distance(a,b)*factor
  const baseline=eligible.reduce((sum,p,i)=>sum+leg(eligible[i-1]||origin,p),0)
  const hours=new Map(eligible.map(place=>[place.id,typeof place.openingHours==='string'?place.openingHours.match(/([0-2]\d:[0-5]\d)\s*[–—~-]\s*([0-2]\d:[0-5]\d)/)?.slice(1):[place.openingHours?.start,place.openingHours?.end]]))
  const open=place=>hours.get(place.id)?.[0]?minutes(hours.get(place.id)[0]):start
  const close=place=>hours.get(place.id)?.[1]?minutes(hours.get(place.id)[1]):finish
  const stay=place=>Math.round((place.visitDuration??30)*pace)
  for(let day=0;day<settings.days;day++){
    let current=origin, time=start
    const stops=[]
    while(pending.length){
      const candidates=pending.filter(place=>!place.preferredDay||place.preferredDay===day+1).map(place=>{
        const km=leg(current,place)
        const travel=Math.ceil(km/speed*60)+(km>.05?overhead:0)
        const arrival=Math.max(time+travel,open(place))
        const duration=stay(place)
        return {place,km,travel,arrival,stay:duration,end:arrival+duration,wait:arrival-time-travel}
      })
      if(!manual) candidates.sort((a,b)=>Number(b.place.required)-Number(a.place.required)||a.km-b.km)
      const feasible=row=>row.end<=Math.min(finish,close(row.place))
      const next=manual ? (candidates[0]&&feasible(candidates[0]) ? candidates[0] : null) : candidates.find(feasible)
      if(!next) break
      stops.push(next)
      pending.splice(pending.indexOf(next.place),1)
      time=next.end
      current=next.place
    }
    days.push({stops,untimed:[],total:time-start,km:stops.reduce((sum,row)=>sum+row.km,0)})
  }
  places.filter(place=>!hasCoordinates(place)).forEach((place,index)=>{
    const day=days[place.preferredDay-1]||days[index%days.length]
    day?.untimed.push(place)
  })
  const scheduledIds=new Set(days.flatMap(day=>day.stops.map(row=>row.place.id)))
  const comparable=places.filter(p=>scheduledIds.has(p.id))
  let comparableBaseline=0
  let offset=0
  for(const day of days){
    let current=origin
    for(const place of comparable.slice(offset,offset+day.stops.length)){comparableBaseline+=leg(current,place);current=place}
    offset+=day.stops.length
  }
  return {days,baseline,comparableBaseline,total:days.reduce((sum,day)=>sum+day.km,0),pending:pending.map(place=>({place,reason:place.preferredDay ? '指定日期无法安排此站，请调整日期或时间设置' : close(place)-Math.max(open(place),start)<stay(place)?'营业窗口不足':'行程时间或营业窗口不足以安排此站'}))}
}



