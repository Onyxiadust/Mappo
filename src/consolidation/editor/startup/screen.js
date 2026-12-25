// First-paint markup shared by every offline editor export. Everything here
// is static, including the cartography. No network, script or font fetch.
const repeat = (count,draw) => Array.from({length:count},(_,i)=>draw(i)).join('');
const contours = repeat(28,i=>{
 const scale=(.14+i*.042).toFixed(3);
 return '<use href="#nw-ridge" transform="scale('+scale+')" stroke="'+(i%5===2?'#658a76':'#416b62')+'"/>';
});
const ticks = repeat(72,i=>'<path transform="rotate('+i*5+')" d="M0 -69v'+(i%9===0?10:i%3===0?6:3)+'"/>');
const points = repeat(4,i=>'<g transform="rotate('+i*90+')"><path d="M0 -78L12 -12L0 0Z" fill="'+(i?'#e1bd7c':'#ffe3a4')+'"/><path d="M0 -78L-12 -12L0 0Z" fill="#836b47"/></g>');
export const startupScreen = `<div id="nw-startup" role="status" aria-live="polite" aria-atomic="true">
<style>
#nw-startup~*{visibility:hidden!important;pointer-events:none!important}
#nw-startup{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;overflow:hidden;isolation:isolate;user-select:none;color:#f9f2df;background:#102c2b;font:14px system-ui,sans-serif;cursor:progress;text-align:center}
#nw-startup .atlas{position:absolute;inset:0;width:100%;height:100%;z-index:-2;opacity:.63}
#nw-startup:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 55% 75% at 50% 47%,#173f39 0%,#102e2cf7 36%,#102e2c77 71%,#0a23235e)}
#nw-startup .crest{margin:0 auto clamp(10px,3vh,26px);display:block;width:clamp(94px,min(35vw,24vh),197px);height:auto;filter:drop-shadow(0 6px 12px #071d1b80)}
#nw-startup .brand{font:normal clamp(38px,min(10vw,8vh),74px)/1.1 Georgia,"Times New Roman",serif;letter-spacing:-.048em}
#nw-startup .brand span{color:#e8c487}
#nw-startup .track{height:2px;overflow:hidden;background:#a1c3ac40;border-radius:2px;width:min(60vw,268px);margin:clamp(18px,5vh,43px) auto 16px}
#nw-startup .track:after{content:"";display:block;height:100%;background:linear-gradient(90deg,transparent,#efca87,transparent);animation:nw-sweep 1.8s ease-in-out infinite}
#nw-startup #nw-startup-status{font-size:13px;letter-spacing:.045em;color:#c3d9cc}
#nw-startup .dial{transform-origin:0 0;animation:nw-turn 80s linear infinite}
@keyframes nw-sweep{from{transform:translateX(-90%)}to{transform:translateX(90%)}}
@keyframes nw-turn{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#nw-startup .track:after,#nw-startup .dial{animation:none}}
@media(max-height:280px){#nw-startup .crest{display:none}}
</style>
<svg class="atlas" aria-hidden="true" viewBox="0 0 1600 960" preserveAspectRatio="xMidYMid slice" fill="none">
 <defs>
  <path id="nw-ridge" vector-effect="non-scaling-stroke" d="M-405 -117C-390 -271 -245 -224 -154 -272S21 -376 114 -339S139 -245 265 -226S442 -149 397 -34S328 51 279 132S141 171 87 273S-66 348 -136 267S-152 162 -289 139S-453 47 -405 -117Z"/>
  <g id="nw-relief" stroke-width="1.1">${contours}</g>
  <pattern id="nw-meridians" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M0 96V0H96" stroke="#65988b" opacity=".23"/><path d="M0 5V0H5M91 0H96V5M0 91V96H5M91 96H96V91" stroke="#aec3a3" opacity=".46"/></pattern>
 </defs>
 <use href="#nw-relief" transform="translate(129 98) rotate(-33) scale(1.27 .94)"/>
 <use href="#nw-relief" transform="translate(345 828) rotate(-52) scale(1.16 .74)"/>
 <use href="#nw-relief" transform="translate(1381 88) rotate(155) scale(1.03 .85)"/>
 <use href="#nw-relief" transform="translate(1493 857) rotate(75) scale(1.17 1.3)"/>
 <rect width="1600" height="960" fill="url(#nw-meridians)"/>
</svg>
<div>
 <svg class="crest" viewBox="-100 -102 200 201" fill="none" aria-hidden="true">
  <g stroke="#d6b477"><circle r="73"/><circle r="57" opacity=".55"/><g class="dial">${ticks}</g></g>
  <path d="M-44 -44L0 -18L44 -44L18 0L44 44L0 18L-44 44L-18 0Z" fill="#407569" stroke="#e4c380"/>
  <path d="M-97 0H97M0 -82V97" stroke="#d6b477" opacity=".65"/>
  ${points}
  <circle r="11" fill="#143733" stroke="#f2cf8d" stroke-width="1.5"/><circle r="4" fill="#f2cf8d"/>
  <text y="-85" font-family="Georgia,serif" font-size="16" text-anchor="middle" fill="#efcd8f">N</text>
 </svg>
 <div class="brand">Mappo<span>Studio</span></div>
 <div class="track" aria-hidden="true"></div>
 <div id="nw-startup-status">Opening the editor…</div>
 <noscript>Enable JavaScript to open MappoStudio.</noscript>
</div></div>`;
