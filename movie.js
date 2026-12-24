// GitHub upload segments are byte slices. Reassembling them preserves the encoded stream.
async function filmURL(name){
 const sizes={'seek-4k':80857590,'villa-4k':88435628,compact:15880443}
 const bytes=sizes[name],size=6000000,parts=new Array(Math.ceil(bytes/size))
 let next=0
 async function worker(){
  while(next<parts.length){
   const i=next++,url='media/'+name+'-'+String(i).padStart(2,'0')+'.bin'
   for(let attempt=0;attempt<2;attempt++){
    try{
     const response=await fetch(url)
     if(!response.ok)throw Error(response.status)
     const part=await response.blob()
     if(part.size!==Math.min(size,bytes-i*size))throw Error('Incomplete part')
     parts[i]=part
     break
    }catch(e){if(attempt)throw e}
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(4,parts.length)},worker))
 return URL.createObjectURL(new Blob(parts,{type:'video/mp4'}))
}
