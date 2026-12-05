import{useEffect as E,useRef as a,useState as M}from"react";import b from"@moodle/lms/core/pending";import{renderBlocks as v,showError as x,signature as u}from"./api";/**
 * Server-rendered block HTML for the canvas, cached by block signature.
 *
 * The server renderer is the one the live page uses, so the canvas matches it. Only blocks whose data changed are
 * sent, batched and debounced. Moodle blocks come back with the JavaScript they need and, the first time, with the
 * id of the block instance created for them, which is handed to onInstance so the builder keeps it.
 *
 * @module     local_retanipage_builder/builder/useBlockHtml
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const C=220,O=300;function T(f,g,m){const e=a(new Map),i=a(new Set),p=a(m);p.current=m;const[,k]=M(0);return E(()=>{const r=f.filter(l=>{const n=u(l);return!e.current.has(n)&&!i.current.has(n)});if(!r.length)return;const h=window.setTimeout(async()=>{const l=new Map(r.map(t=>[t.key,t])),n=new Map(r.map(t=>[t.key,u(t)]));n.forEach(t=>i.current.add(t));const w=new b("local_retanipage_builder/render");try{(await v(r,g)).forEach(({key:c,html:B,js:y,instanceid:o})=>{const s=l.get(c);if(!s)return;e.current.size>O&&e.current.delete(e.current.keys().next().value);const d={html:B,js:y};e.current.set(n.get(c),d),o&&o!==s.content.instanceid&&(e.current.set(u({...s,content:{...s.content,instanceid:o}}),d),p.current(c,o))}),k(c=>c+1)}catch(t){x(t)}finally{n.forEach(t=>i.current.delete(t)),w.resolve()}},C);return()=>window.clearTimeout(h)},[f,g]),r=>e.current.get(u(r))}export{T as default};
