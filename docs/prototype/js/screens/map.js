import {el,button,region,note} from '../format.js';
import {routeEndpoints} from '../maps/map-overview-controller.js';
export function render(v){
 const endpoints=routeEndpoints(v.request);
 const stage=el('section',{'data-route-map':'','data-phase':'idle','aria-busy':'false','aria-label':'출발지와 도착지를 잇는 합성 경로'},
  el('div',{class:'map-overview-stage'},
   el('div',{class:'map-overview-frame','aria-hidden':'true'},
    el('div',{'data-map-canvas':'',class:'map-overview-canvas'}),
    el('div',{'data-map-overview-fallback':'',class:'map-overview-fallback'},el('span',{class:'map-overview-line'}),el('span',{class:'map-overview-marker map-overview-marker-pickup'},'출발'),el('span',{class:'map-overview-marker map-overview-marker-dropoff'},'도착'))),
   el('p',{'data-map-overview-status':'',class:'note',role:'status','aria-live':'polite',tabindex:'-1'},'지도 보기를 누르면 지도 제공자를 불러옵니다.'),
   button('지도 보기','map.overview.load',{}, {'data-map-overview-action':'',class:'primary','aria-describedby':'map-overview-hint'}),
   el('span',{id:'map-overview-hint',class:'sr-only'},'명시적으로 누를 때만 지도 제공자를 불러옵니다.')
  )
 );
 const details=el('dl',{class:'route-summary','data-map-endpoints':''},el('dt',{},'보내는 곳'),el('dd',{'data-map-pickup':''},endpoints.pickup),el('dt',{},'받는 곳'),el('dd',{'data-map-dropoff':''},endpoints.dropoff));
 return el('article',{'data-screen':'map'},el('h1',{tabindex:'-1'},'경로 지도'),region('map','출발지와 도착지 안내',el('p',{class:'notice'},'읽기 전용 경로 개요입니다. 실제 길찾기, 거리, 도착 예정 시간, 검색, 위치 추적과 편집은 제공하지 않습니다.'),stage,details,note(endpoints.synthetic?'현재 요청에 표시할 주소가 없어 합성 경로 안내를 표시합니다. 실제 주소나 GPS를 수집하지 않습니다.':'현재 요청의 표시 가능한 출발지와 도착지입니다. 좌표나 제공자 응답은 저장하지 않습니다.'),note('두 지점은 단순 직선으로 연결한 데모 표현이며 실제 길찾기가 아닙니다.')));
}
