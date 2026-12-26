// The public MP4s are contiguous slices, never remuxed or processed in the player.
const stride=name=>name==="ultra"?1500000:6000000
const recent=new Map()
let archive
try{archive=self.caches?.open('kelvin-villa-dream-v1').catch(()=>null)}catch{}
async function readPiece(variant,i){
 const pieceSize=stride(variant),file=self.dreamFiles[variant], expected=file.parts[i]
 const url=new URL('media/dream/'+variant+'-'+String(i).padStart(2,'0')+'.bin?v='+expected.slice(0,12),self.location.href)
 const size=Math.min(pieceSize,file.size-i*pieceSize)
 const cache=await archive
 const saved=await cache?.match(url).catch(()=>null)
 if(saved){
  const hit=await saved.blob()
  if(hit.size===size)return hit
 }
 for(let n=0;n<3;n++){
  try{
   const abort=new AbortController()
   const timer=setTimeout(()=>abort.abort(),45000)
   let body
   try{
    const part=await fetch(url,{signal:abort.signal,cache:n?'reload':'default'})
    if(!part.ok)throw Error('Media unavailable')
    body=await part.arrayBuffer()
   }finally{clearTimeout(timer)}
   if(body.byteLength!==size)throw Error('Incomplete media')
   if(self.crypto?.subtle){
    const hash=await crypto.subtle.digest('SHA-256',body)
    if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')!==expected)throw Error('Media verification failed')
   }
   const blob=new Blob([body])
   if(cache)cache.put(url,new Response(blob)).catch(()=>{})
   return blob
  }catch(error){
   if(n===2)throw error
   await new Promise(ok=>setTimeout(ok,350*(n+1)))
  }
 }
}
function piece(variant,i){
 const key=variant+i
 if(!recent.has(key)){
  const bytes=readPiece(variant,i)
  recent.set(key,bytes)
  bytes.catch(()=>recent.delete(key))
  if(recent.size>10)recent.delete(recent.keys().next().value)
 }
 return recent.get(key)
}
