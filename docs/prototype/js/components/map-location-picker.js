import {el} from '../format.js';
const names={pickup:'보내는 곳',dropoff:'받는 곳'};
const control=(label,action,asset,attrs={})=>el('button',{type:'button','data-map-action':action,...attrs},asset?el('img',{src:`./assets/map-control-${asset}.svg`,alt:'',width:24,height:24}):null,label);
export function mapLocationPicker(request){
 return el('div',{'data-map-picker':'',class:'map-picker','data-phase':'idle','aria-busy':'false'},
  el('h3',{id:'map-title'},'경로 선택'),el('p',{class:'note'},'지도 선택은 선택 사항입니다. 아래 주소를 직접 입력해도 됩니다.'),
  el('div',{class:'map-endpoints',role:'tablist','aria-label':'선택할 경로 지점'},Object.entries(names).map(([endpoint,label])=>el('button',{type:'button',id:`map-tab-${endpoint}`,role:'tab','aria-selected':String(endpoint==='pickup'),'aria-controls':'map-sheet',tabindex:endpoint==='pickup'?0:-1,'data-map-endpoint':endpoint},label))),
  el('div',{class:'map-toolbar'},control('지도에서 선택','load',null),control('주소 검색','search','search',{disabled:true}),control('전체 경로 보기','overview','route-overview',{disabled:true}),control('현재 위치','location','current-location',{disabled:true,'aria-describedby':'map-gps-hint'})),
  el('p',{class:'note',id:'map-gps-hint'},'현재 위치 연결은 이 검토 범위에 포함되지 않습니다.'),
  el('div',{class:'map-stage','data-map-stage':'',role:'region','aria-labelledby':'map-title','aria-describedby':'map-route-summary'},el('div',{'data-map-canvas':'',class:'map-canvas','aria-label':'지도 지점 선택. 키보드는 주소 검색 또는 직접 입력을 이용하세요.'})),
  el('div',{class:'map-sheet','data-map-sheet':'',id:'map-sheet',role:'tabpanel','aria-labelledby':'map-tab-pickup'},
   el('div',{'data-map-status':'',role:'status','aria-live':'polite'},'지도를 열거나 주소를 직접 입력해 주세요.'),
   el('div',{'data-map-search':'',hidden:true,class:'stack'},
    el('div',{class:'field'},el('label',{for:'map-query'},'장소·주소 검색'),el('input',{id:'map-query',type:'search',maxlength:160,autocomplete:'off','aria-describedby':'map-search-hint'}),el('span',{id:'map-search-hint',class:'note'},'합성 검토 데이터만 입력해 주세요. 결과 선택 후 위치 확인이 필요합니다.')),
    el('div',{class:'map-toolbar'},control('검색','submit',null),control('검색 취소','cancel',null)),el('div',{'data-map-result-count':'',role:'status','aria-live':'polite'}),el('div',{'data-map-results':'',class:'stack'})),
   el('div',{'data-map-candidate':'',class:'map-candidate'}),
   control('이 위치로 선택','confirm',null,{class:'primary',disabled:true,'data-map-confirm':'','aria-describedby':'map-confirm-hint'}),
   el('p',{id:'map-confirm-hint',class:'note'},'확인할 위치를 먼저 선택해 주세요.'),
   control('지도 다시 시도','retry','retry',{hidden:true})),
  el('div',{'data-map-summary':'',id:'map-route-summary',class:'route-summary','aria-label':'경로 텍스트 요약'},summaryNodes(request)));
}
function summaryNodes(request){return [el('p',{},`보내는 곳: ${request.pickupAddress || '직접 입력 또는 위치 선택 필요'}`),el('p',{},`받는 곳: ${request.deliveryAddress || '직접 입력 또는 위치 선택 필요'}`),el('p',{class:'note'},'합성 거리·예상 이동: 제공하지 않음. 데모 경로이며 실제 길찾기가 아닙니다.')];}
/** Update only product-owned nodes. Never replace the provider canvas or active input. */
export function updateMapPicker(root,state,request,{phase,searchOpen,message=''}){
 const query=selector=>root.querySelector(selector),ready=phase==='ready';
 root.dataset.phase=phase;root.setAttribute('aria-busy',String(phase==='loading'));
 query('[data-map-stage]').classList.toggle('skeleton',phase==='loading');
 for(const tab of root.querySelectorAll('[data-map-endpoint]')){const active=tab.dataset.mapEndpoint===state.activeEndpoint;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}
 query('[data-map-sheet]').setAttribute('aria-labelledby',`map-tab-${state.activeEndpoint}`);
 query('[data-map-action=load]').disabled=phase==='loading' || ready;
 query('[data-map-action=search]').disabled=!ready;
 query('[data-map-action=overview]').disabled=!ready || !state.confirmed.pickup || !state.confirmed.dropoff;
 query('[data-map-action=retry]').hidden=!['error','unconfigured'].includes(phase);
 query('[data-map-search]').hidden=!searchOpen;
 const status=query('[data-map-status]');status.setAttribute('role',message || phase==='error'?'alert':'status');
 status.textContent=message || (state.serviceArea==='outside'?'현재 합성 서비스 지역 밖입니다. 다른 위치를 검색하거나 주소를 직접 입력해 주세요.':phase==='loading'?'지도 준비 중':phase==='unconfigured'?'지도 연결이 설정되지 않았습니다. 주소 목록으로 계속 선택할 수 있습니다.':phase==='error'?'지도를 불러오지 못했습니다. 주소 목록으로 계속 선택할 수 있습니다.':ready?'지도 또는 주소 검색에서 위치 후보를 골라 주세요.':'지도를 열거나 주소를 직접 입력해 주세요.');
 const candidate=state.candidate;query('[data-map-candidate]').replaceChildren(...[el('strong',{},`${names[state.activeEndpoint]} · ${candidate?'선택 후보':'아직 선택한 후보가 없습니다'}`),candidate?el('p',{},candidate.label):null,candidate?el('p',{},candidate.addressText):null].filter(Boolean));
 query('[data-map-confirm]').disabled=!ready || state.serviceArea!=='inside' || !candidate;
 query('#map-confirm-hint').textContent=state.serviceArea==='outside'?'서비스 지역 밖의 후보는 확인할 수 없습니다.':candidate?'이 버튼을 눌러야 작성 중인 주소가 바뀝니다.':'확인할 위치를 먼저 선택해 주세요.';
 const count=query('[data-map-result-count]'),results=query('[data-map-results]');results.setAttribute('aria-busy',String(state.search.status==='loading'));
 count.textContent=state.search.status==='loading'?'장소 검색 중':state.search.status==='ready'?`검색 결과 ${state.search.results.length}개`:'';
 results.replaceChildren(...(state.search.status==='ready'?state.search.results.map((result,index)=>el('button',{type:'button','data-map-result':index,class:'map-result'},el('strong',{},result.label),el('span',{},result.addressText),el('span',{class:'note'},'선택'))):state.search.status==='empty'?[el('p',{},'검색 결과가 없어요. 검색어를 바꾸어 다시 검색해 주세요.')]:state.search.status==='error'?[el('p',{role:'alert'},'검색을 완료하지 못했습니다. 검색어를 확인하고 다시 검색해 주세요.')]:[]));
 query('[data-map-summary]').replaceChildren(...summaryNodes(request));
}
