import {login,uuid,pay} from './lib.mjs';import fs from 'fs';
const kt=await login('kt.thuha');const tqs=await Promise.all(Array.from({length:10},()=>login('tq.lananh')));
const res={};const pct=(a,p)=>{a=[...a].sort((x,y)=>x-y);return Math.round(a[Math.min(a.length-1,Math.ceil(a.length*p)-1)])};
let t=performance.now();const g=await kt('POST','/fee-invoices/generate',{period:'2026-12'});res.gen={ms:Math.round(performance.now()-t),...g.b};
const run=async(n,f)=>{const ts=[],st={};const T=performance.now();let i=0;await Promise.all(tqs.map(async s=>{while(i<n){const k=i++;const t=performance.now();const r=await f(s,k);ts.push(performance.now()-t);st[r.s]=(st[r.s]||0)+1}}));return {n:ts.length,p50:pct(ts,.5),p95:pct(ts,.95),max:pct(ts,1),rps:Math.round(ts.length/(performance.now()-T)*1000),st}};
const code=k=>'T'+String(k%1000+1).padStart(4,'0');const D={};
await run(50,(s,k)=>s('GET',`/debts?apartmentCode=${code(k+900)}&throughPeriod=2026-12`));
res.debts=await run(1000,async(s,k)=>{const r=await s('GET',`/debts?apartmentCode=${code(k)}&throughPeriod=2026-12`);D[k]=r.b;return r});
res.receipts=await run(500,(s,k)=>pay(s,{apartmentId:D[k].apartmentId,payerName:'Người nộp '+k,paymentMethod:'CASH',items:D[k].items.map(i=>({sourceKind:i.sourceKind,sourceId:i.sourceId,amount:i.outstanding}))}));
t=performance.now();const r=await kt('GET','/reports/collections?fromPeriod=2026-01&toPeriod=2026-12');res.report={ms:Math.round(performance.now()-t),s:r.s};
t=performance.now();const x=await kt('GET','/reports/apartment-balances?period=2026-12&format=xlsx');res.xlsx={ms:Math.round(performance.now()-t),s:x.s,kb:Math.round(x.b.length/1024)};
// tin cậy
const d=D[900];const it=[{sourceKind:d.items[0].sourceKind,sourceId:d.items[0].sourceId,amount:1000}];const k=uuid();const bd={apartmentId:d.apartmentId,payerName:'Trùng',paymentMethod:'CASH',items:it};
const same=await Promise.all(Array.from({length:20},(_,i)=>pay(tqs[i%10],bd,k)));res.same={st:same.map(r=>r.s).sort().join(),phieu:[...new Set(same.map(r=>r.b.receiptNo))].length};
const d2=D[901],full=d2.items[0].outstanding;const over=await Promise.all(Array.from({length:20},(_,i)=>pay(tqs[i%10],{apartmentId:d2.apartmentId,payerName:'Đua',paymentMethod:'CASH',items:[{sourceKind:'INVOICE',sourceId:d2.items[0].sourceId,amount:full}]})));
const inv=(await kt('GET','/fee-invoices/'+d2.items[0].sourceId)).b;res.over={ok:over.filter(r=>r.s==201).length,tuChoi:over.filter(r=>r.s==409).length,khac:over.filter(r=>![201,409].includes(r.s)).map(r=>r.s+r.code),paid:inv.paidAmount==inv.amount};
console.log(JSON.stringify(res,null,1));fs.writeFileSync('nfr.json',JSON.stringify(res));
