import{accent as e,at as t,bg as n,circle as r,header as i,headingCSS as a,ink as o,n as s,palette as c,path as l,soft as u,t as d}from"./paper-CkkCc2fo.js";import{gsapScene as f}from"@lincyaw/addon-motion/scene";function p(i){let a=(r,i,a=!1)=>t(r,i,`
    <rect x="-26" y="-26" width="52" height="52" rx="8" fill="${a?e:n}" stroke="${e}" stroke-width="4"/>
    ${l(`M-12 0L-3 9 13 -9`,a?n:e,5.5)}`),s=(e,i,a)=>t(e,i,l(`M-79 145L0 0 79 145`,o,2.5)+a+`<path d="M-86 146H86L66 168H-66Z" fill="${u}" stroke="${o}" stroke-width="3.2" stroke-linejoin="round"/>`+r(0,0,9,o)+r(0,0,4,n));return`<svg viewBox="0 0 460 315" role="img" aria-label="${d(i)}">
    <path d="M193 288L230 86L267 288Z" fill="var(--c-held)" stroke="${o}" stroke-width="3.2" stroke-linejoin="round"/>
    ${l(`M152 289H308`,o,4)}
    ${l(`M68 43L392 111`,o,5)}
    ${s(99,49,a(-11,88)+a(0,98)+a(11,108,!0))}
    ${s(361,105,a(-31,112,!0)+a(31,112,!0))}
    ${r(230,77,18,o)}${r(230,77,11,n)}${r(230,77,5,e)}
  </svg>`}var m=f(({root:e,parameters:t,gsap:n})=>{let{title:r,authors:o,affiliations:l,alt:u}=t,f=r.indexOf(`:`)+1;return s(e,`
    .cover { position:absolute; inset:0; ${c()} }
    ${a}
    .front { position:absolute; inset:7.5cqh 6.65cqw 13cqh; display:grid; grid-template-rows:51cqh 1fr; }
    .top { display:grid; grid-template-columns:48cqw 1fr; align-items:center; }
    .top strong { font:480 6.2cqw/1.03 var(--pm-font-site); letter-spacing:-.028em; color:var(--c-accent); }
    .top span { display:block; margin-top:2.7cqh; font:390 2.65cqw/1.2 var(--pm-font-site); letter-spacing:-.01em; text-wrap:balance; }
    .top svg { width:87%; justify-self:center; }
    .people { align-self:center; }
    .authors { font:400 1.72cqw/1.38 var(--pm-font-site); text-wrap:balance; }
    .affiliations { margin-top:3.2cqh; display:flex; gap:3cqw; color:var(--c-muted); font:400 1.4cqw/1.3 var(--pm-font-site); }
  `,`<div class="cover">${i()}<div class="front"><div class="top">
    <div><strong>${d(r.slice(0,f))}</strong><span>${d(r.slice(f).trim())}</span></div>
    ${p(u)}</div>
    <div class="people"><div class="authors">${o.map(e=>d(e).replaceAll(` `,`&nbsp;`)).join(`, `)}</div>
    <div class="affiliations">${l.map(e=>`<span>`+d(e)+`</span>`).join(``)}</div></div>
    </div></div>`),n.timeline()});export{m as default};