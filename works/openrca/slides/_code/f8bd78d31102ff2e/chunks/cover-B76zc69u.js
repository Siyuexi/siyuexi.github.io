import{accent as e,at as t,bad as n,bg as r,circle as i,header as a,headingCSS as o,ink as s,n as c,palette as l,path as u,soft as d,t as f}from"./paper-FWm-0onv.js";import{gsapScene as p}from"@lincyaw/addon-motion/scene";function m(e,t){return p(({root:n,parameters:r,gsap:i})=>{let{title:a,authors:s,affiliations:u,alt:d}=r,p=a.indexOf(`:`)+1;return c(n,`
    .cover { position:absolute; inset:0; ${l()} }
    ${o}
    .front { position:absolute; inset:7.5cqh 6.65cqw 13cqh; display:grid; grid-template-rows:51cqh 1fr; }
    .top { display:grid; grid-template-columns:48cqw 1fr; align-items:center; }
    .top strong { font:480 ${p>10?5.15:6.2}cqw/1.03 var(--pm-font-site); letter-spacing:-.028em; color:var(--c-accent); }
    .top span { display:block; margin-top:2.7cqh; font:390 2.65cqw/1.2 var(--pm-font-site); letter-spacing:-.01em; text-wrap:balance; }
    .top svg { width:87%; justify-self:center; }
    .people { align-self:center; }
    .authors { font:400 1.72cqw/1.38 var(--pm-font-site); text-wrap:balance; }
    .affiliations { margin-top:3.2cqh; display:flex; gap:3cqw; color:var(--c-muted); font:400 1.4cqw/1.3 var(--pm-font-site); }
  `,`<div class="cover">${e()}<div class="front"><div class="top">
    <div><strong>${f(a.slice(0,p))}</strong><span>${f(a.slice(p).trim())}</span></div>
    ${t(d)}</div>
    <div class="people"><div class="authors">${s.map(e=>f(e).replaceAll(` `,`&nbsp;`)).join(`, `)}</div>
    <div class="affiliations">${u.map(e=>`<span>`+f(e)+`</span>`).join(``)}</div></div>
    </div></div>`),i.timeline()})}var h=m(a,a=>`<svg viewBox="0 0 460 320" aria-label="${f(a)}" role="img">
   ${u(`M51 202L174 116 298 116 413 55M174 116L297 212 410 256`,`#b7caca`,4)}
   ${u(`M51 202L174 116 298 116 413 55`,e,4)}
   ${[[51,202],[174,116],[298,116],[413,55],[297,212],[410,256]].map(([a,o],s)=>t(a,o,i(0,0,28,s===0?n:s>3?`#b7caca`:e)+i(0,0,24,r)+i(0,0,13,s===0?n:s>3?`#e0e9e8`:d))).join(``)}
   ${u(`M14 267h25l8 -16 8 33 9 -17h40`,n,3)}
   ${u(`M101 154l14 1 -4 14M228 107l10 9 -10 9M352 77l13 3 -5 13`,s,3)}
  </svg>`);export{h as default};