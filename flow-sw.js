// Only the two virtual videos use this worker. The portfolio and its links stay network-first.
importScripts('./flow-data.js','./flow-bytes.js')
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
const paths=new Map(Object.keys(dreamFiles).map(name=>[new URL('media/dream/'+name+'.mp4',self.location.href).href,name]))
self.addEventListener('fetch',event=>{
 const request=event.request, name=paths.get(request.url)
 if(!name||!['GET','HEAD'].includes(request.method))return
 event.respondWith(serve(request,name))
})
function serve(request,name){
 const pieceSize=stride(name),size=dreamFiles[name].size
 const range=request.headers.get('range')
 const m=range&&/^bytes=(\d*)-(\d*)$/i.exec(range)
 let start=0,end=size-1
 if(m){
  start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
  if(m[1]&&m[2])end=Math.min(end,Number(m[2]))
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 }
 const headers={'Content-Type':'video/mp4','Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'no-store'}
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 let cursor=start,cancelled=false
 const stream=request.method==='HEAD'?null:new ReadableStream({
  async pull(controller){
   const i=Math.floor(cursor/pieceSize)
   const part=piece(name,i)
   for(let j=i+1;j<=i+3&&j*pieceSize<=end;j++)piece(name,j)
   const blob=await part
   const next=Math.min(end+1,(i+1)*pieceSize)
   const buf=await blob.slice(cursor-i*pieceSize,next-i*pieceSize).arrayBuffer()
   if(cancelled)return
   controller.enqueue(new Uint8Array(buf))
   cursor=next
   if(cursor>end)controller.close()
  },
  cancel(){cancelled=true}
 })
 return new Response(stream,{headers,status:m?206:200})
}
