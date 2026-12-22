export function migratePlaceAliases(data,aliases){
 const canonical=id=>Object.hasOwn(aliases,id)?aliases[id]:id
 if(data.favorites.some(id=>canonical(id)!==id)){
  data.favorites=[...new Set(data.favorites.map(canonical))]
 }
 for(const [legacy,id] of Object.entries(aliases)){
  if(data.checkins[legacy]&&!data.checkins[id]){
   data.checkins[id]=data.checkins[legacy]
   delete data.checkins[legacy]
  }
 }
 for(const item of data.saved){
  if(!Array.isArray(item?.selected)||!item.settings)continue
  if(item.selected.some(row=>canonical(row.id)!==row.id)){
   const stops=new Map()
   for(const row of item.selected){
    const id=canonical(row.id)
    const prior=stops.get(id)
    stops.set(id,prior?{...prior,required:prior.required||row.required,preferredDay:prior.preferredDay||row.preferredDay}:{...row,id})
   }
   item.selected=[...stops.values()]
  }
  if(canonical(item.settings.origin)!==item.settings.origin)item.settings.origin=canonical(item.settings.origin)
 }
 return data
}
