const shell=document.querySelector('.map-shell');
const states={
  default:{heading:'보내는 곳을 골라 주세요',body:'지도에서 위치를 고르거나 주소를 검색하세요. 선택 뒤에 주소를 한 번 더 확인합니다.',notice:'중앙 핀을 기준으로 후보를 찾았습니다. 실제 GPS를 사용하지 않습니다.',description:'기본 경로 선택 화면'},
  loading:{heading:'지도 준비 중',body:'지도를 준비하는 동안 주소 목록으로도 계속 선택할 수 있습니다.',notice:'로딩 영역은 고정 높이로 유지됩니다. 모션 줄이기 설정에서는 움직임을 사용하지 않습니다.',description:'지도 로딩 상태'},
  empty:{heading:'검색 결과가 없어요',body:'동·건물명 또는 더 짧은 검색어로 다시 찾아보세요.',notice:'선택된 위치는 바꾸지 않았습니다. 검색어를 수정하거나 지도에서 직접 고를 수 있습니다.',description:'검색 결과 없음 상태'},
  error:{heading:'지도를 불러오지 못했습니다',body:'주소 목록으로 계속 선택하거나 지도를 다시 시도할 수 있습니다.',notice:'이미 확인한 주소와 텍스트 안내는 유지됩니다.',description:'지도 오류와 재시도 상태'},
  outside:{heading:'현재 서비스 지역 밖이에요',body:'선택한 위치는 현재 합성 서비스 범위 밖입니다. 다른 위치를 선택해 주세요.',notice:'경로 확인은 서비스 지역 안의 두 지점이 정해진 뒤에 가능합니다.',description:'서비스 지역 밖 상태'}
};
function renderState(state){
  const content=states[state];
  shell.dataset.state=state;
  document.querySelectorAll('[data-copy="heading"]').forEach(node=>node.textContent=content.heading);
  document.querySelectorAll('[data-copy="body"]').forEach(node=>node.textContent=content.body);
  document.querySelectorAll('[data-copy="notice"]').forEach(node=>node.textContent=content.notice);
  document.getElementById('state-description').textContent=content.description;
  document.querySelectorAll('.state-button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.state===state)));
}
document.querySelectorAll('.state-button').forEach(button=>button.addEventListener('click',()=>renderState(button.dataset.state)));
document.querySelectorAll('[data-action="retry"]').forEach(button=>button.addEventListener('click',()=>renderState('loading')));
document.querySelectorAll('[data-action="search"],[data-action="overview"],[data-action="confirm"]').forEach(button=>button.addEventListener('click',()=>renderState('default')));
