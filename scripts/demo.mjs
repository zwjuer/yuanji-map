import {writeFileSync,mkdirSync} from 'node:fs'
const definitions = [
 ['重庆',106.55,29.56,'山城街巷与双江风景','山坡面摊,江畔步道,绿荫书店,桥下观景台,石梯巷口,白墙茶馆,老街火锅,山顶看台,码头广场,轻轨观景台,坡道小馆,沿江剧场,水边露台,山城放映厅'],
 ['北京',116.40,39.90,'胡同与城市漫步','胡同小馆,红墙街角,公园长椅,演出广场'],
 ['上海',121.47,31.23,'街角与滨水漫步','红砖剧场,河湾平台,街角甜品店,梧桐路口'],
 ['成都',104.07,30.67,'茶馆与街巷','小巷茶铺,桥边书屋,竹影剧场,巷口面铺'],
 ['杭州',120.16,30.27,'湖畔与绿道','湖边长廊,青石台阶,松林小馆,湖东露台']
]
const types=['同款美食','同款机位','Vlog打卡地','MV取景地','综艺取景地','公开历史足迹','演唱会相关地点']
const cities=definitions.map(([name,longitude,latitude,description],i)=>({id:i,name,longitude,latitude,description,zoom:13,cover:''}))
const places=definitions.flatMap(([city,lng,lat,,names],i)=>names.split(',').map((name,j)=>{
 const category=types[j%7]
 return {id:'demo-'+i+'-'+j,name,city,district:'演示片区',category,tags:[category,'示例'],address:'虚构地点 · 演示坐标',longitude:lng+((j*13)%23-11)*.004,latitude:lat+((j*7)%17-8)*.003,cover:'',images:[],description:'行程演示使用的虚构地点，展示'+category+'信息的组织方式。',sameStyle:{description:category==='同款美食'?'示例任务：记录菜品、菜单与适合到访的时段。':'示例任务：记录公开作品与地点之间可核对的关联。',sourceType:'待核实',sourceTitle:'待补充公开出处',sourceUrl:'',sourceDate:'',recommendedDishes:category==='同款美食'?['示例招牌小面']:[],photoTips:'示例：从开放步道一侧取景。'},openingHours:{start:j%4===0?'11:00':'09:00',end:j%3===0?'17:30':'20:00'},averageCost:[25,0,40,0,15,35,65][j%7],visitDuration:[50,25,35,30,30,40,65][j%7],travelTips:'出行前确认开放状况，遵守公共场地管理规定。',verified:false,isMock:true,updatedAt:'2026-12-11'}
}))
const guides=[
 ['重庆同款美食一日游',0,1,[0,6,10],120,'用一条路线串起几处示例餐饮点。'],
 ['重庆两天一夜打卡',0,2,[4,1,0,9,3,12,11],240,'在江岸和街巷之间留出慢走的时间。'],
 ['重庆同款拍照机位路线',0,1,[9,3,1,12],60,'从高处远眺，到沿江步道收尾。'],
 ['北京周末同款打卡',1,2,[0,1,2,3],160,'把餐饮、街角和演出广场排进周末。'],
 ['演唱会前半日打卡',0,1,[2,8,11],80,'先逛附近地点，再留出入场时间。'],
 ['学生党低预算路线',3,1,[0,1,3],55,'优先选择免费地点与平价餐饮。']
].map(([title,city,days,ids,estimatedCost,description],i)=>{
 const placeIds=ids.map(j=>'demo-'+city+'-'+j)
 return {id:'guide-'+i,title,city:cities[city].name,days,placeIds,estimatedCost,cover:'',description,tags:['示例行程'],itinerary:Array.from({length:days},(_,d)=>placeIds.slice(d*Math.ceil(ids.length/days),(d+1)*Math.ceil(ids.length/days))),tips:'建议使用公共交通，提前查询开放及演出入场时间。',isMock:true}
})
mkdirSync('public/data',{recursive:true})
for(const [name,data] of Object.entries({cities,places,guides})) writeFileSync('public/data/'+name+'.json',JSON.stringify(data,null,2)+'\n')
