// Inert raw edits are draft UI data, never canonical request text or event payloads.
const textFields={pickupAddress:1,deliveryAddress:1,'recipientContact.label':1,'recipientContact.note':1,itemName:2,'dropoffPreference.placeDescription':3,requestNote:3};
const numericFields={declaredValueWon:{step:2,min:0,max:100000000,integer:true},quantity:{step:2,min:1,max:99,integer:true},weightKg:{step:2,min:0,max:1000},...Object.fromEntries(['width','height','depth'].map(k=>[`dimensionsCm.${k}`,{step:2,min:0,max:1000}])),...Object.fromEntries(['walk','transit','bicycle','motorcycle','car'].flatMap(mode=>['minWon','maxWon','capWon'].map(k=>[`offerCapsWon.${mode}.${k}`,{step:3,min:0,max:100000000,integer:true}])))};
export const inputPaths=[...Object.keys(textFields),...Object.keys(numericFields)];
export function validRequestEdit(value){return value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype && Object.keys(value).length===3 && ['path','raw','badInput'].every(k=>Object.hasOwn(value,k)) && inputPaths.includes(value.path) && typeof value.raw==='string' && typeof value.badInput==='boolean' && (!value.badInput || Object.hasOwn(numericFields,value.path));}
export function inputStep(path){return textFields[path] || numericFields[path]?.step;}
export function inputPatch(request,{path,raw,badInput}){
 const parts=path.split('.'),root=parts[0],numeric=numericFields[path];
 const value=numeric?(raw.trim()===''?null:Number(raw)):raw.trim();
 const invalid=/[\u0000-\u001f\u007f]/u.test(raw) || Boolean(numeric && (badInput || value===null || !Number.isFinite(value) || value<numeric.min || value>numeric.max || (!numeric.integer && value===0) || (numeric.integer && !Number.isSafeInteger(value))));
 const patch={[root]:structuredClone(request[root])};let owner=patch;
 for(const key of parts.slice(0,-1)){if(!owner[key])return {patch:{},invalid:true};owner=owner[key];}
 owner[parts.at(-1)]=value;
 return {patch,invalid};
}
export function requestInputErrors(state,step=4){return (state.ui.requestEdits || []).filter(e=>inputStep(e.path)<=step).map(e=>({path:e.path,code:'REJECTED_INPUT',message:/[\u0000-\u001f\u007f]/u.test(e.raw)?'줄바꿈·탭 등 제어문자 없이 한 줄로 입력해 주세요. 수정 전에는 진행·검토·등록할 수 없습니다.':'데모 입력 범위와 형식을 확인해 주세요. 수정 전에는 진행·검토·등록할 수 없습니다.'}));}
