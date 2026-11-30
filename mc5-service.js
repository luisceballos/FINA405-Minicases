/* MC5 only. Serialized snapshots, transactional reservations, immutable completed screens. */
(function(root){'use strict';
const EDITION='mc5-ccs-v1',clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>x&&typeof x==='object'?(Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))):x;
const equal=(a,b)=>JSON.stringify(canonical(a??null))===JSON.stringify(canonical(b??null));
const words=s=>typeof s==='string'?s.trim().split(/\s+/).filter(Boolean).length:0;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
async function digest(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}
function versionFor(student){const n=MC405_ROSTER.students.findIndex(s=>s.id===student.id&&s.name===student.name);if(n<0)throw Error('Choose a roster name.');return 1;}
function blank(v){return {v,t:0,a:{},reason:'',currency:'',exposure:'',done:{}};}
function validate(old,next){
 if(next.v!==old.v||next.t!==0)throw Error('Invalid case.');
 if(!next.a||typeof next.a!=='object'||Array.isArray(next.a))throw Error('Invalid answers.');
 const allowed=new Set(['interest','rate','maturity',...Array.from({length:4},(_,j)=>Array.from({length:5},(_,c)=>'r'+(j+1)+'c'+c)).flat()]);
 for(const [k,v] of Object.entries(next.a))if(!allowed.has(k)||typeof v!=='string'||v.length>150)throw Error('Invalid numerical field.');
 if(typeof next.reason!=='string')throw Error('Invalid explanation.');
 if(!['','USD','MXN'].includes(next.currency)||!['','Fixed','Floating'].includes(next.exposure))throw Error('Invalid selection.');
 if(old.done?.[0]&&!equal(old,next))throw Error('Final submission is locked.');
 if(next.done?.[0]&&words(next.reason)<50)throw Error('Write at least 50 words. There is no maximum.');
}
function service(db,options={}){
 const suffix=options.qa?'_qa_'+options.qa:'',collection='mc405_mc5_individual'+suffix,archives='mc405_mc5_archives'+suffix,config=db.doc(options.qa?'mc405_mc5_tests/'+options.qa:'minicase_hub405/config');
 function openConfig(c){if(!c||!(options.qa?c.active:c.minicases?.[4]?.active&&c.minicases[4].sections?.[0]?.active))throw Error('MC5 is closed. Your work remains saved. Contact your instructor.');}
 async function claim(student,code,session){const hash=await digest(student.id+':'+code),v=versionFor(student),ref=db.doc(collection+'/'+student.id);return db.runTransaction(async tx=>{const [cfg,snap]=await Promise.all([tx.get(config),tx.get(ref)]);openConfig(cfg.data());const old=snap.data();if(old&&old.codeHash!==hash)throw Error('This name is already reserved. Use your recovery code or ask the instructor to release it.');const r=old||{edition:EDITION,studentId:student.id,studentName:student.name,version:v,attempt:random(),revision:0,status:'draft',codeHash:hash,state:blank(v),createdAt:new Date().toISOString()};if(r.edition!==EDITION||r.version!==v)throw Error('Record version mismatch. Contact your instructor.');r.session=session;r.updatedAt=new Date().toISOString();tx.set(ref,r);return r;});}
 async function save(id,session,attempt,revision,next){const ref=db.doc(collection+'/'+id);return db.runTransaction(async tx=>{const [cfg,snap]=await Promise.all([tx.get(config),tx.get(ref)]);openConfig(cfg.data());const r=snap.data();if(!r||r.attempt!==attempt||r.session!==session)throw Error('This session was released or resumed on another computer. Your unsaved draft is preserved here.');if(r.status==='submitted')throw Error('Final submission is locked.');if(r.revision!==revision)throw Error('A newer saved revision exists. Reload to resume.');validate(r.state,next);r.state=clone(next);r.revision++;r.updatedAt=new Date().toISOString();if(next.done?.[0]){r.status='submitted';r.submittedAt=r.updatedAt;}tx.set(ref,r);return r;});}
 async function release(id,password){const ref=db.doc(collection+'/'+id);return db.runTransaction(async tx=>{const [cfg,snap]=await Promise.all([tx.get(db.doc('minicase_hub405/config')),tx.get(ref)]);if(!password||cfg.data()?.password!==password)throw Error('Instructor sign-in required.');if(snap.exists){tx.set(db.doc(archives+'/'+id+'_'+random()),{...snap.data(),archivedAt:new Date().toISOString(),reason:'Instructor released name'});tx.delete(ref);}return true;});}
 return {collection,archives,config,claim,save,release,ref:id=>db.doc(collection+'/'+id)};
}
root.MC5Service={service,versionFor,blank,validate,equal,random,EDITION};
})(globalThis);
