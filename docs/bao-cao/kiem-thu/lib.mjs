import {randomUUID as uuid} from 'crypto';
export {uuid};
export const B=process.env.B||'http://127.0.0.1:3199/api/v1', PW=process.env.QP;
export async function login(u,p=PW){const r=await fetch(B+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:u,password:p})});
 const c=(r.headers.get('set-cookie')||'').split(';')[0];const s=async(m,path,body,h={})=>{for(let i=0;;i++){const r=await fetch(B+path,{method:m,headers:{cookie:c,...(body?{'content-type':'application/json'}:{}),...h},body:body?JSON.stringify(body):undefined});
  if(r.status==429&&i<20){await new Promise(z=>setTimeout(z,300));continue}
  const ct=r.headers.get('content-type')||'';const b=ct.includes('json')?await r.json():new Uint8Array(await r.arrayBuffer());return {s:r.status,b,code:b?.code,ct}}};
 s.status=r.status;s.body=await r.json().catch(()=>null);return s}
export const out=[];
export async function tc(id,f){try{const [ok,act]=await f();out.push([id,ok?'Đạt':'KHÔNG ĐẠT',act]);console.log(id,ok?'PASS':'FAIL',JSON.stringify(act))}catch(e){out.push([id,'LỖI',e.message]);console.log(id,'ERR',e.message)}}
export const pay=(s,b,k=uuid())=>s('POST','/receipts',b,{'Idempotency-Key':k});
