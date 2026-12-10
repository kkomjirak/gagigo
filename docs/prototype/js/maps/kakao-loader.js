import {readMapRuntimeConfig} from './provider-adapter.js';
const SDK_URL='https://dapi.kakao.com/v2/maps/sdk.js';
const sdkError=code=>Object.assign(new Error(code),{code});
/** One owner, one lazy script/promise. Failure permits an explicit retry. */
export function createKakaoSdkLoader({document=globalThis.document,globalScope=globalThis,setTimer=globalThis.setTimeout,clearTimer=globalThis.clearTimeout,timeoutMs=8000}={}){
 let shared=null,attempt=null,destroyed=false;
 function cleanup(current,remove){
  if(current.timer!==null)clearTimer(current.timer);
  current.timer=null;
  if(current.script){
   current.script.removeEventListener('load',current.onLoad);
   current.script.removeEventListener('error',current.onError);
   if(remove)current.script.remove();
  }
 }
 function finish(current,code,maps){
  if(attempt!==current || current.settled)return;
  current.settled=true;cleanup(current,Boolean(code));
  if(code){attempt=null;shared=null;current.reject(sdkError(code));}else current.resolve(maps);
 }
 return {
  load(key){
   if(destroyed)return Promise.reject(sdkError('SDK_DESTROYED'));
   if(!readMapRuntimeConfig({__GAGIGO_RUNTIME_CONFIG__:{kakaoMapJavaScriptKey:key}}).kakaoMapJavaScriptKey)return Promise.reject(sdkError('MAP_UNCONFIGURED'));
   if(shared)return shared;
   const current={script:null,timer:null,settled:false,resolve:null,reject:null,onLoad:null,onError:null};
   shared=new Promise((resolve,reject)=>{current.resolve=resolve;current.reject=reject});
   const result=shared;attempt=current;
   current.onError=()=>finish(current,'SDK_LOAD_FAILED');
   current.onLoad=()=>{
    if(attempt!==current || current.settled)return;
    try{
     const maps=globalScope.kakao?.maps;
     if(typeof maps?.load!=='function'){finish(current,'SDK_LOAD_FAILED');return;}
     maps.load(()=>finish(current,null,maps));
    }catch{finish(current,'SDK_LOAD_FAILED');}
   };
   try{
    current.script=document.createElement('script');
    current.script.async=true;
    current.script.src=SDK_URL+'?appkey='+encodeURIComponent(key)+'&libraries=services&autoload=false';
    current.script.addEventListener('load',current.onLoad);
    current.script.addEventListener('error',current.onError);
    current.timer=setTimer(()=>finish(current,'SDK_TIMEOUT'),timeoutMs);
    document.head.appendChild(current.script);
   }catch{finish(current,'SDK_LOAD_FAILED');}
   return result;
  },
  destroy(){
   if(destroyed)return;destroyed=true;
   if(attempt){if(!attempt.settled)finish(attempt,'SDK_DESTROYED');else cleanup(attempt,true);}
   attempt=null;shared=null;
  }
 };
}
