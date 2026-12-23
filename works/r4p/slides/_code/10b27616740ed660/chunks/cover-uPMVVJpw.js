import{accent as e,at as t,box as n,header as r,headingCSS as i,ink as a,mark as o,n as s,palette as c,path as l,soft as u,t as d}from"./paper-COak-3tK.js";import{gsapScene as f}from"@lincyaw/addon-motion/scene";function p(e,t){return f(({root:n,parameters:r,gsap:a})=>{let{title:o,authors:l,affiliations:u,alt:f}=r,p=o.indexOf(`:`)+1;return s(n,`
    .cover { position:absolute; inset:0; ${c()} }
    ${i}
    .front { position:absolute; inset:7.5cqh 6.65cqw 13cqh; display:grid; grid-template-rows:51cqh 1fr; }
    .top { display:grid; grid-template-columns:48cqw 1fr; align-items:center; }
    .top strong { font:480 ${p>10?5.15:6.2}cqw/1.03 var(--pm-font-site); letter-spacing:-.028em; color:var(--c-accent); }
    .top span { display:block; margin-top:2.7cqh; font:390 2.65cqw/1.2 var(--pm-font-site); letter-spacing:-.01em; text-wrap:balance; }
    .top svg { width:87%; justify-self:center; }
    .people { align-self:center; }
    .authors { font:400 1.72cqw/1.38 var(--pm-font-site); text-wrap:balance; }
    .affiliations { margin-top:3.2cqh; display:flex; gap:3cqw; color:var(--c-muted); font:400 1.4cqw/1.3 var(--pm-font-site); }
  `,`<div class="cover">${e()}<div class="front"><div class="top">
    <div><strong>${d(o.slice(0,p))}</strong><span>${d(o.slice(p).trim())}</span></div>
    ${t(f)}</div>
    <div class="people"><div class="authors">${l.map(e=>d(e).replaceAll(` `,`&nbsp;`)).join(`, `)}</div>
    <div class="affiliations">${u.map(e=>`<span>`+d(e)+`</span>`).join(``)}</div></div>
    </div></div>`),a.timeline()})}var m=p(r,r=>{let i=[0,1,2,3].map(r=>t(44,39+78*r,n(0,0,153,54,`#f1f5f5`,5)+l(`M15 15h50M15 39h83`,a,3)+l(`M15 27h`+[95,120,64,104][r],e,4)+l(`M153 27C213 27 201 `+(144-78*r)+` 247 `+(144-78*r),`#8eaaa7`,2.8))).join(``);return`<svg viewBox="0 0 460 355" role="img" aria-label="${d(r)}">${i}
    ${n(285,104,122,158,u,10)}
    ${[!1,!0,!1,!0].map((e,t)=>o(319+t%2*54,151+Math.floor(t/2)*61,e,44)).join(``)}
  </svg>`});export{m as default};