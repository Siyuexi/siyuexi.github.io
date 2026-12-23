import{Ti as e,ma as t}from"./app-DnwYHTr9.js";var n=`def _pm_arg(raw):
    import ast, json
    try:
        return ast.literal_eval(raw)
    except (ValueError, SyntaxError, TypeError, MemoryError, RecursionError):
        pass
    try:
        return json.loads(raw)
    except (ValueError, TypeError, RecursionError):
        return raw`;function r(t,r=``){let i=e(r)===`python`,a=Object.entries(t??{}).filter(([e])=>/^[A-Za-z_]\w*$/.test(e)).map(([e,t])=>`${e} = ${i?`_pm_arg(${JSON.stringify(String(t))})`:JSON.stringify(String(t))}`);if(a.length!==0)return i?[n,...a,`del _pm_arg`].join(`
`):a.join(`
`)}var i=/\u001B\[[0-9;?]*[ -/]*[@-~]/g;function a(e){return e.replace(i,``)}var o=class{outputs=[];#e=[];#t=!1;add(e,n){if(!t(n))return;if(e===`clear_output`){n.wait===!0?this.#t=!0:this.#n();return}if(e===`update_display_data`){let e=s(n),t=l(`display_data`,n);this.#e.forEach((n,r)=>{e!==void 0&&n===e&&t&&(this.outputs[r]=t)});return}let r=e===`stream`?c(n):e===`display_data`||e===`execute_result`?l(e,n):e===`error`?u(n):void 0;if(!r)return;this.#t&&=(this.#n(),!1);let i=this.outputs.at(-1);r.output_type===`stream`&&i?.output_type===`stream`&&i.name===r.name?this.outputs[this.outputs.length-1]={...i,text:i.text+r.text}:(this.outputs.push(r),this.#e.push(e===`display_data`?s(n):void 0))}text(){let e=``,t=``;for(let n of this.outputs)n.output_type===`stream`?n.name===`stdout`?e+=n.text:t+=n.text:n.output_type===`error`&&(t+=`${a(n.traceback.join(`
`))}\n`);return{stdout:e,stderr:t}}#n(){this.outputs.length=0,this.#e=[]}};function s(e){let n=e.transient;return t(n)&&typeof n.display_id==`string`?n.display_id:void 0}function c(e){if(typeof e.text==`string`)return{output_type:`stream`,name:e.name===`stderr`?`stderr`:`stdout`,text:e.text}}function l(e,n){if(t(n.data))return{output_type:e,data:n.data,...t(n.metadata)&&Object.keys(n.metadata).length?{metadata:n.metadata}:{}}}function u(e){let t=Array.isArray(e.traceback)?e.traceback.filter(e=>typeof e==`string`):[];return{output_type:`error`,ename:String(e.ename??`Error`),evalue:String(e.evalue??``),traceback:t}}export{a as n,r,o as t};