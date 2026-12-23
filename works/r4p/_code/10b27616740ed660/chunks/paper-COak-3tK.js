import{gsapScene as e}from"@lincyaw/addon-motion/scene";`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#F7F5F0"/><ellipse cx="256" cy="464" rx="156" ry="16" fill="#E2EEEC"/><path fill="none" stroke="#151419" stroke-width="30" stroke-linecap="round" d="M346 448 C420 456 450 404 420 356"/><path fill="#151419" d="M196 262 C166 312 148 382 148 422 C148 454 180 464 256 464 C332 464 364 454 364 422 C364 382 346 312 316 262 Z"/><path fill="#151419" stroke="#151419" stroke-width="34" stroke-linejoin="round" d="M158 172 L164 100 L224 128 Z M288 128 L348 100 L354 172 Z"/><path fill="#151419" d="M148 208 C148 148 182 116 256 116 C330 116 364 148 364 208 C364 262 322 292 256 292 C190 292 148 262 148 208 Z"/><circle cx="212" cy="190" r="31" fill="#E09838" stroke="#C47A22" stroke-width="4.03"/><circle cx="215.72" cy="191.86" r="17.98" fill="#151419"/><circle cx="223.16" cy="181.94" r="6.82" fill="#fff"/><circle cx="300" cy="190" r="31" fill="#E09838" stroke="#C47A22" stroke-width="4.03"/><circle cx="303.72" cy="191.86" r="17.98" fill="#151419"/><circle cx="311.16" cy="181.94" r="6.82" fill="#fff"/><path fill="none" stroke="#28A8B0" stroke-width="14" stroke-linecap="round" d="M188 284 Q256 316 324 284"/><circle cx="256" cy="310" r="13" fill="#F0C050"/><rect x="126" y="236" width="260" height="34" rx="6" fill="#F7F5F0" stroke="#1C1B19" stroke-width="5"/><ellipse cx="126" cy="253" rx="10" ry="17" fill="#F7F5F0" stroke="#1C1B19" stroke-width="5"/><ellipse cx="386" cy="253" rx="10" ry="17" fill="#F7F5F0" stroke="#1C1B19" stroke-width="5"/><path fill="none" stroke="#1C1B19" stroke-width="3" stroke-linecap="round" d="M386 247 a5 6 0 1 1 -2 9"/><g transform="translate(229 226) scale(1.6875)"><rect width="32" height="32" rx="7" fill="#0F5F5C"/><path fill="#F7F5F0" fill-rule="evenodd" d="M11 8h7.5a6.5 6.5 0 0 1 0 13H15v4h-4zM15 12v5h3.5a2.5 2.5 0 0 0 0-5z"/></g></svg>
`.replace(/ width="\d+" height="\d+"/,``);var t={tiny:1.25,small:1.5,label:1.75,body:2,lead:2.6,title:3.6,hero:5.2},n=`.fx { position: absolute; inset: 0; container-type: size; overflow: hidden; font-family: var(--pm-font-sans);
  color: var(--pm-color-ink); line-height: 1.35; 
  --c-ink: var(--pm-color-ink); --c-muted: var(--pm-color-muted); --c-line: var(--pm-color-line); --c-line-strong: var(--pm-color-line-strong);
  --c-surface: var(--pm-color-surface); --c-sunk: var(--pm-color-sunk); --c-accent: var(--pm-color-accent); --c-accent-soft: var(--pm-color-accent-soft);
  --c-ours: #d1495b; --c-ours-soft: color-mix(in srgb, #d1495b 14%, var(--pm-color-surface));
  --c-held: #eda100; --c-held-soft: color-mix(in srgb, #eda100 16%, var(--pm-color-surface));
  --c-base: var(--pm-color-ink);
  --c-fit: color-mix(in srgb, var(--pm-color-ink) 62%, var(--pm-color-surface));
 }`,r=`
  * { box-sizing: border-box; }
  .abs { position: absolute; }
  .muted { color: var(--pm-color-muted); }
  .mono { font-family: var(--pm-font-mono); }
  .num { font-variant-numeric: tabular-nums; }
  .note { font-size: ${t.tiny}cqw; color: var(--pm-color-muted); white-space: nowrap; }
  .kw { position: absolute; white-space: nowrap; font-size: ${t.lead}cqw; font-weight: 700; }
  .chip { display: inline-flex; align-items: center; gap: 0.5cqw; padding: 0.35cqw 1cqw; border-radius: 99cqw; white-space: nowrap;
    font-size: ${t.small}cqw; font-weight: 650; }
  .card { position: absolute; border-radius: 1cqw; background: var(--pm-color-surface); border: 0.15cqw solid var(--pm-color-line-strong); }
  svg.layer { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  svg.layer text { font-family: var(--pm-font-sans); fill: currentColor; }
  .brand { position: absolute; left: 2.4cqw; top: 2.4cqh; display: flex; align-items: center; gap: 0.7cqw; font-size: ${t.small}cqw;
    color: var(--pm-color-muted); white-space: nowrap; }
  .brand b { color: var(--pm-color-ink); font-weight: 700; }
  .brand__m { width: 2.6cqw; height: 2.6cqw; border-radius: 0.6cqw; overflow: hidden; box-shadow: 0 0 0 0.1cqw var(--c-line-strong); }
  .brand__m svg { width: 100%; height: 100%; display: block; }
`;function i(e){let t=e.closest(`.pm-present .pm-slide-fit__canvas`);if(!t||t.hasAttribute(`data-continuous`))return;t.setAttribute(`data-continuous`,``);let n=null,r=null,i=null,a=()=>{r?.remove(),r=i=null},o=()=>{let e=t.querySelector(`.pm-slide .pm-scene`);if(e?.matches(`[data-status="failed"],[data-status="missing"]`)){a(),n=null;return}let o=e?.dataset.status===`ready`?e.querySelector(`.pm-scene__layer:not([data-pending]) > .fx`):null;n&&!n.isConnected&&!r&&(r=n.cloneNode(!0),r.setAttribute(`aria-hidden`,`true`),r.setAttribute(`data-held-frame`,``),r.inert=!0,Object.assign(r.style,{pointerEvents:`none`,zIndex:`1`,background:`#fff`}),t.appendChild(r)),o&&o!==i&&(r?(i=o,requestAnimationFrame(()=>requestAnimationFrame(()=>{i===o&&o.isConnected&&(n=o,a())}))):n=o)};new MutationObserver(o).observe(t,{subtree:!0,childList:!0,attributes:!0,attributeFilter:[`data-status`,`data-pending`]}),o()}function a(e,t,a){return i(e),e.innerHTML=`<div class="fx"><style>${n}@scope {${r}${t}}</style>${a}</div>`,e.firstElementChild}function o(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`)}var s=`
  .paper-header {
    position:absolute; inset:4.4cqh 5.55cqw auto;
    display:grid; grid-template-columns:1fr auto; column-gap:2cqw;
    align-items:center; text-align:left;
  }
  .paper-header__venue {
    grid-column:-2; grid-row:1; justify-self:end; align-self:start;
    font:720 1.82cqw/4cqw var(--pm-font-site);
    color:var(--c-accent); white-space:nowrap; letter-spacing:.015em;
  }
  .paper-header strong {
    grid-column:1; grid-row:1; display:grid; font:780 3.8cqw/1.06 var(--pm-font-site);
    letter-spacing:-.032em; text-wrap:balance;
  }
  .paper-header strong span { grid-area:1 / 1; }
  .paper-header strong:has(.paper-header__cue) {
    grid-template-columns:auto 1fr; column-gap:.22em; font-size:3.24cqw;
  }
  .paper-header__cue { grid-area:1 / 1; color:var(--c-accent); font-weight:inherit; }
  .paper-header strong .paper-header__cue ~ span { grid-column:2; }
  .paper-header__observation { opacity:max(0, 1 - 2 * var(--reveal)); }
  .paper-header__claim { opacity:max(0, 2 * var(--reveal) - 1); }
  .paper-header__intro {
    grid-column:1 / -1; margin-top:1.45cqh; font:475 1.94cqw/1.2 var(--pm-font-sans);
    color:var(--c-muted); text-wrap:pretty;
  }
  .paper-header--center { grid-template-columns:1fr auto 1fr; text-align:center; }
  .paper-header--center strong { grid-column:2; }
  .paper-header--split { grid-template-columns:1fr 1.04fr auto; top:3cqh; height:15cqh; }
  .paper-header--split strong { font-size:3.08cqw; }
  .paper-header--split .paper-header__intro { grid-column:2; grid-row:1; font-size:1.78cqw; margin:0; }
  .paper-header--split .paper-header__venue { margin-top:1.4cqh; }
`;function c(e){let t=`<span class="paper-header__venue">${o(e)}</span>`;return(e,n=[])=>{if(!e)return`<header class="paper-header">${t}</header>`;let{title:r,observation:i,align:a=`left`}=e,s=e.intro?.trim(),c=a===`split`&&!s?`left`:a,l=e.sectionCue?.trim(),u=l?`<b class="paper-header__cue">${o(l)}:</b> `:``,d=l?`<strong>${u}<span>${o(r)}</span></strong>`:`<strong>${o(r)}</strong>`;if(i){if(!n.includes(i.until))throw Error(`Unknown evidence step for ${r}`);d=`<strong style="--reveal:var(--${i.until})">${u}
        <span class="paper-header__observation" aria-hidden="true">${o(i.title)}</span>
        <span class="paper-header__claim">${o(r)}</span>
      </strong>`}let f=s?`<span class="paper-header__intro">${o(s)}</span>`:``;return`<header class="paper-header paper-header--${c}">${d}${f}${t}</header>`}}function l(e,t=e){return`<rect aria-hidden="true" rx="8" style="${[`x`,`y`,`width`,`height`].map(n=>`${n}:calc(${e[n]}px + ${t[n]-e[n]}px * var(--progress, 1))`).join(`;`)}"
    fill="var(--atom-tone-soft, var(--c-accent-soft))" stroke="var(--atom-tone, var(--c-accent))" stroke-width="2.5"/>`}var u=`var(--c-ink)`,d=`var(--c-muted)`,f=`var(--c-accent)`,p=`var(--c-accent-soft)`,m=`var(--c-surface)`,h=`var(--c-sunk)`,g=`var(--cl-fail)`,_=`var(--cl-error)`,v=`var(--pm-color-warn)`,y=`var(--pm-color-warn-soft)`;function b(){return`
    color-scheme:light;
    --c-ink:#253843; --c-surface:#fff; --c-muted:#576b76;
    --c-accent:#157b71; --c-accent-soft:#edf8f6;
    --cl-fail:#ac4634; --cl-error:#fcefe9; --c-sunk:#ebf0ef;
    --c-line:#dbe5e4; --c-line-strong:#c5d3d4; --c-held:#e1b15c;
    --pm-color-warn:#ac7725; --pm-color-warn-soft:#fcf4e4;
    font-family:var(--pm-font-site); font-weight:400; font-synthesis:none;
    color:var(--c-ink); background:var(--c-surface);`}var x=s+`
  :scope {background:#fff}
  .cl, .cover {transform:scale(.885); transform-origin:50% 43%}
  .paper-header {inset:5.5cqh 6.65cqw auto}
  .paper-header strong {font:460 2.92cqw/1.16 var(--pm-font-site);letter-spacing:-.018em}
  .cl-section {color:var(--c-accent);font:inherit}
  .cl-divider {color:#91a6aa;font:inherit}
  .paper-header__venue {font:400 1.23cqw/3.4cqw var(--pm-font-site);letter-spacing:.015em;color:#5c7479}
`,S=(e,t,n,r=22,i=u,a=550,s=`start`)=>`<text x="${e}" y="${t}" fill="${i}" font-size="${Math.max(14.5,r*.885)}" font-weight="${a>=740?530:400}" text-anchor="${s}">${o(String(n))}</text>`,C=(e,t,n,r=22,i=u,a=600)=>S(e,t,n,r,i,a,`middle`),w=(e,t,n,r,i=h,a=12)=>`<rect x="${e}" y="${t}" width="${n}" height="${r}" rx="${a}" fill="${i}"/>`,T=(e,t=d,n=3)=>`<path d="${e}" fill="none" stroke="${t}" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"/>`,E=(e,t,n,r=f)=>T(`M${e} ${t}H${n}m-10 -8 10 8-10 8`,r,3.5),D=(e,t)=>`<g style="opacity:calc(${e})">${t}</g>`,O=(e,t,n)=>`<g transform="translate(${e} ${t})">${n}</g>`,k=(e,t,n,r)=>l({x:e,y:t,width:n,height:r});function A(e,t,n,r){let i=w(-n/2,-n/2,n,n,r?`#267f73`:`#ebf0ef`,n>24?1.5:1),a=r?`<g transform="scale(`+n/48+`)">`+T(`M-10 0l7 7 13-14`,m,n>24?2.6:4.4)+`</g>`:``;return O(e,t,`<g data-test-cell="">`+i+a+`</g>`)}function j(e,t,n,r=32){return`<g transform="translate(${e} ${t}) scale(${r/32})">
    ${w(-16,-16,32,32,n?p:_,6)}
    ${T(n?`M-8 0L-2 6 9 -7`:`M-6 -6L6 6M-6 6L6 -6`,n?f:g,3.4)}
  </g>`}var M=(e,t,n)=>`<g style="transform:translate(calc(${e}),calc(${t}))">${n}</g>`,N=(e,t,n,r=f)=>`<circle cx="${e}" cy="${t}" r="${n}" fill="${r}"/>`,P=(e,t)=>D(`max(0, 2 * (${e}) - 1)`,t),F=(e,t,n,r)=>O(e,t,r.map((e,t)=>P(`max(0, 1 - max(${t} - (${n}), (${n}) - ${t}))`,e)).join(``));function I(t){let n=c(t),r=(e,t)=>{let r=n(e,t);if(!e)return r;let[i,a]=e.title.split(` — `);if(!i||!a)return r;let s=`<b class="cl-section">`+o(i)+`</b><i class="cl-divider"> — </i>`+o(a);return r.replace(o(e.title),()=>e.observation?s:`<span>`+s+`</span>`)};function i(t,n){return e(({root:e,parameters:i,gsap:s,durations:c,at:l})=>{let u=i;if(t.length!==c.length)throw Error(`Unexpected state count for ${u.title}`);a(e,`
      .cl { position:absolute; inset:0; ${b()} }
      .stage { position:absolute; inset:0 6.65cqw 12cqh; }
      ${x}
      .diagram { position:absolute; width:100%; height:64cqh; top:${u.intro?20:17}cqh;
        font-variant-numeric:lining-nums tabular-nums; overflow:visible; }
    `,`<div class="cl operation" style="${t.map(e=>`--`+e+`:1`).join(`;`)}">${r(u,t)}<div class="stage">
        <svg class="diagram" viewBox="0 0 1000 410" role="img" aria-label="${o(u.alt)}">
          ${n(u)}
        </svg>
      </div></div>`);let d=s.timeline();return t.forEach((e,t)=>{let n=`--`+e;d.fromTo(`.operation`,{[n]:0},{[n]:1,ease:`power1.inOut`,duration:c[t]/1e3,immediateRender:!0},l(t)/1e3)}),d})}return{header:r,scene:i}}var{header:L,scene:R}=I(`Findings of EMNLP 2026`);export{f as accent,E as arrow,O as at,g as bad,m as bg,w as box,N as circle,P as fade,k as focus,v as gold,L as header,x as headingCSS,u as ink,j as mark,C as mid,M as move,d as muted,a as n,_ as paleBad,b as palette,I as paper,T as path,R as scene,D as show,p as soft,F as swap,o as t,A as testCell,h as tint,S as txt,y as warm};