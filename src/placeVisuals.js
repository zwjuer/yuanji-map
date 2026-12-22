const styles={
 '纪录片打卡点':{icon:'film',color:'#665584',label:'纪录片'},
 '演唱会':{icon:'music',color:'#315e87',label:'演出'},
 '同款美食':{icon:'food',color:'#9b533c',label:'美食'},
 '同款机位':{icon:'camera',color:'#226d59',label:'机位'},
 'MV取景地':{icon:'film',color:'#665584',label:'取景'},
 '综艺取景地':{icon:'film',color:'#665584',label:'取景'},
 'Vlog打卡地':{icon:'film',color:'#665584',label:'取景'},
 '公开历史足迹':{icon:'pin',color:'#8b631e',label:'足迹'},
 '演唱会相关地点':{icon:'music',color:'#315e87',label:'演出'}
}
export const visualFor=category=>styles[category]||{icon:'pin',color:'#175c45',label:'地点'}
