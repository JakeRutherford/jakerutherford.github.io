async function ridgeBitmap(){
  const response=await fetch(new URL('./ridge-stock.webp',import.meta.url));
  if(!response.ok)throw new Error('Cannot load the ridge texture');
  return createImageBitmap(await response.blob(),{imageOrientation:'flipY'});
}

let paint;
self.onmessage=async ({data})=>{
  try{
    if(data.day){
      // Transfer each underground image together with its document offset.
      // Updating an independently scrolling placeholder a frame late would
      // make the rock and text drift apart on mobile browsers.
      data.depths=new OffscreenCanvas(1,1);
      const [{createEngine},bitmap]=await Promise.all([import('./runtime.js'),ridgeBitmap()]);
      data.bitmap=bitmap;
      paint=await createEngine(data,()=>self.postMessage({refresh:true}));
      self.postMessage({ready:true});
    }else{
      const result=paint(data);
      if(!result)return;
      const image=result.cave?.image;
      self.postMessage(result,image?[image]:[]);
    }
  }catch(error){
    self.postMessage({error:error.message});
  }
};
