export const isJournalImage=value=>typeof value==='string'&&value.length<=290000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)

export async function makeJournalImage(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error('请选择 15 MB 以内的 JPG、PNG 或 WebP 照片。')
 const bitmap=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale))
  canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const context=canvas.getContext('2d')
  context.fillStyle='#faf8f2'
  context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(bitmap,0,0,canvas.width,canvas.height)
  for(const quality of [.8,.62,.45,.32]){
   const result=canvas.toDataURL('image/jpeg',quality)
   if(isJournalImage(result))return result
  }
  throw Error('照片压缩后仍过大，请选择更小的照片。')
 }finally{bitmap.close()}
}
