import {createEngine} from './engine.js';

let paint;
self.onmessage=async ({data})=>{
  try{
    if(data.day){
      // Transfer each underground image together with its document offset.
      // Updating an independently scrolling placeholder a frame late would
      // make the rock and text drift apart on mobile browsers.
      data.depths=new OffscreenCanvas(1,1);
      paint=await createEngine(data,()=>self.postMessage({refresh:true}));
      self.postMessage({ready:true});
    }else{
      const result=paint(data);
      const image=result.cave?.image;
      self.postMessage(result,image?[image]:[]);
    }
  }catch(error){
    self.postMessage({error:error.message});
  }
};
