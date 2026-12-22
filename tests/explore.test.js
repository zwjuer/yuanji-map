import {test} from 'node:test'
import assert from 'node:assert/strict'
import {filterPlaces} from '../src/explore.js'
const data=[
 {id:'a',city:'重庆',district:'渝中区',name:'山城老街',category:'机位',sameStyle:{sourceTitle:'旅行 Vlog'}},
 {id:'b',city:'重庆',district:'南岸区、江北区',name:'江畔步道',category:'机位'},
 {id:'c',city:'北京',district:'东城区',name:'老街',category:'美食'}
]
const defaults={city:'重庆',category:'',query:'',favoritesOnly:false,visited:''}
const ids=(filters,favorites=[],checkins={})=>filterPlaces(data,{...defaults,...filters},favorites,checkins).map(place=>place.id)
test('同款搜索可组合行政区、地名和物料标题',()=>{
 assert.deepEqual(ids({query:'  渝中 VLOG ' }),['a'])
 assert.deepEqual(ids({query:'老街'}),['a'])
 assert.deepEqual(ids({city:'北京',query:'老街'}),['c'])
})
test('类别、收藏和打卡筛选与关键词和城市共同生效',()=>{
 assert.deepEqual(ids({category:'机位',favoritesOnly:true,visited:'yes'},['a','b'],{a:{}}),['a'])
 assert.deepEqual(ids({visited:'no'},[],{a:{}}),['b'])
 assert.deepEqual(ids({category:'美食'}),[])
 assert.deepEqual(ids({district:'江北区',category:'机位',query:'步道',favoritesOnly:true},['b']),['b'])
})
