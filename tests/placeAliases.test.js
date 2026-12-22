import {test} from 'node:test'
import assert from 'node:assert/strict'
import {migratePlaceAliases} from '../src/placeAliases.js'

test('旧钟楼广场 ID 的收藏、打卡及行程迁移到同一个展示点',()=>{
 const checkin={date:'2026-12-14',note:'旧记录',photo:'local-photo'}
 const state={favorites:['CQ049','CQ011'],checkins:{CQ049:checkin},
  saved:[{settings:{origin:'CQ049'},selected:[{id:'CQ049',preferredDay:2},{id:'CQ011',required:true}]}]}
 migratePlaceAliases(state,{CQ049:'CQ011'})
 assert.deepEqual(state.favorites,['CQ011'])
 assert.deepEqual(state.checkins,{CQ011:checkin})
 assert.deepEqual(state.saved,[{settings:{origin:'CQ011'},selected:[{id:'CQ011',preferredDay:2,required:true}]}])
 state.checkins.CQ049={note:'另一条旧打卡'}
 migratePlaceAliases(state,{CQ049:'CQ011'})
 assert.equal(state.checkins.CQ011,checkin)
 assert.equal(state.checkins.CQ049.note,'另一条旧打卡')
})
