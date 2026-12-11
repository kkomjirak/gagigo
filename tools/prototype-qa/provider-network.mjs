// Only the provider's browser-public JS key may authorize these two SDK GETs.
// Never log/return header contents; no REST/admin/Bearer credential is accepted.
export function isAllowedPublicRequest(request, publicKey) {
 const url=new URL(request.url()),authorization=request.headers().authorization;
 if(request.method()!=='GET')return false;
 const origin=url.origin,pathname=url.pathname,type=request.resourceType();
 const service=origin==='https://dapi.kakao.com' && type==='xhr' && ['/v2/local/search/keyword.json','/v2/local/geo/coord2address.json'].includes(pathname);
 if(authorization)return service && typeof publicKey==='string' && publicKey.length>0 && authorization===`KakaoAK ${publicKey}`;
 if(service)return false;
 if(origin==='https://kkomjirak.github.io')return pathname.startsWith('/gagigo/');
 if(origin==='https://dapi.kakao.com')return pathname==='/v2/maps/sdk.js' && type==='script';
 if(origin==='https://t1.kakaocdn.net')return (type==='script' && /^\/mapjsapi\/js\/(?:main|libs\/services)\//.test(pathname)) || (type==='image' && pathname.startsWith('/mapjsapi/'));
 return origin==='https://mts.kakaocdn.net' && type==='image';
}
