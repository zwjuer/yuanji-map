import {placeTags,placeSource} from './placeSource.js'
export const placeDistricts = place => (place.district||'').split(/[、，,／/]+/).map(name=>name.trim()).filter(Boolean)

export function filterPlaces(places,{city,district,category,query,favoritesOnly,visited},favorites,checkins){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
 return places.filter(place=>{
  if(place.city!==city||(category&&place.category!==category&&!placeTags(place).includes(category)&&!place.tags?.includes(category)))return false
  if(district&&!placeDistricts(place).includes(district))return false
  if(favoritesOnly&&!favorites.includes(place.id))return false
  if(visited&&(visited==='yes')!==Boolean(checkins[place.id]))return false
  const source=place.sameStyle
  const searchText=[place.name,place.city,place.district,place.category,place.description,place.address,placeSource(place).title,source?.description,...placeTags(place),...(place.id==='CQ011'?['重庆之圆','甜甜圈']:[])].filter(Boolean).join(' ').toLowerCase()
  return terms.every(term=>searchText.includes(term))
 })
}

