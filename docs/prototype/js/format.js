export const won = value => `${new Intl.NumberFormat('ko-KR').format(value ?? 0)}원`;
export const time = value => value ? `${value.slice(11,16)} UTC (합성)` : '기록 없음';
export const modeLabels={walk:'도보',transit:'대중교통',bicycle:'자전거',motorcycle:'이륜차',car:'자동차'};
export const handlingLabels={fragile:'파손 주의',upright:'세워서 운반',dry:'습기 주의',freshness:'신선도 유지'};
// Text nodes are the only path for user-provided strings.
export function el(tag,attrs={},...children) {
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs)) {if(value===null || value===undefined || value===false)continue;if(key==='class')node.className=value;else if(key==='text')node.textContent=value;else if(key==='checked' || key==='disabled')node[key]=Boolean(value);else if(key==='value')node.value=String(value);else node.setAttribute(key,String(value));}
 for(const child of children.flat(Infinity))if(child!==null && child!==undefined && child!==false)node.append(child instanceof Node?child:document.createTextNode(String(child)));
 return node;
}
export const button=(label,action,payload={},attrs={})=>el('button',{type:'button','data-action':action,'data-payload':JSON.stringify(payload),...attrs},label);
export const link=(label,route,attrs={})=>el('a',{href:route,'data-route':route,...attrs},label);
export const region=(id,title,...children)=>el('section',{'data-testid':`screen-${id}`,'aria-labelledby':`title-${id}`},el('h2',{id:`title-${id}`},title),...children);
export const note=text=>el('p',{class:'note'},text);
