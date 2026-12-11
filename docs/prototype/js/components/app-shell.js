import {el,button} from '../format.js';
import {roleSwitcher} from './role-switcher.js';
import {statusBanner} from './status-banner.js';
const transactionScreens=new Set(['payment','match','pickup','tracking','delivery','completion']);
function activeNav(route){
 if(route.screen==='request')return 'request';
 if(route.screen==='market')return 'market';
 if(transactionScreens.has(route.screen))return 'delivery';
 return route.screen;
}
const navLink=([id,label,icon,hash],active)=>el('a',{href:hash,'data-route':hash,'aria-current':active===id?'page':null},el('span',{class:'bottom-nav-icon','aria-hidden':'true'},icon),el('span',{class:'bottom-nav-label'},label));
export function appShell(v,route,content,persistence,error){
 const nav=[['home','홈','⌂','#/home'],['request','요청','＋','#/request/step/1'],['market','거래','◇','#/market'],['delivery','배송','→',v.primaryRoute],['demo','데모','◎','#/demo'],['map','지도','⌖','#/map']];
 const active=activeNav(route);
 return [el('header',{},el('div',{class:'brand-row'},button('뒤로','navigation.back'),el('span',{class:'brand'},'가지고'),el('span',{class:'badge'},'PROTOTYPE')),roleSwitcher(v),statusBanner(persistence)),el('main',{id:'main',tabindex:'-1'},el('div',{class:'row'},el('span',{class:'badge'},v.statusLabel),el('span',{class:'note','data-testid':'order-id'},v.orderId)),error?el('div',{role:'alert',class:'notice error',id:'action-error',tabindex:'-1'},error):null,content),el('nav',{class:'bottom-nav','aria-label':'주요 화면'},nav.map(item=>navLink(item,active)))];
}
