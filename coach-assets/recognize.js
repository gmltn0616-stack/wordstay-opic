import {pipeline,env} from './transformers.min.js';
const root=new URL('./',import.meta.url).href;
env.allowLocalModels=true;
env.allowRemoteModels=false;
env.localModelPath=root;
env.backends.onnx.wasm.wasmPaths=root;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
let recognizer;
self.onmessage=async({data})=>{
 try{
  recognizer??=await pipeline('automatic-speech-recognition','whisper',{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress'&&p.file.endsWith('onnx'))postMessage({progress:Math.round(p.progress),file:p.file})}});
  postMessage({progress:100,file:'ready'});
  const {text}=await recognizer(data,{max_new_tokens:96,do_sample:false});
  postMessage({text});
 }catch(e){postMessage({error:e.message});}
};
