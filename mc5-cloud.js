(async function(){'use strict';
const el=id=>document.getElementById(id),clone=x=>JSON.parse(JSON.stringify(x));
if(!firebase.apps.length)firebase.initializeApp({apiKey:'AIzaSyAjHL3MztreUN7J7QKW3q_nRbiNoxLwA0E',authDomain:'fina402-60e86.firebaseapp.com',projectId:'fina402-60e86'});
const db=firebase.firestore(),qa=new URLSearchParams(location.search).get('qa');if(qa&&!/^[a-zA-Z0-9_-]{6,70}$/.test(qa))throw Error('Invalid test context');
const svc=MC5Service.service(db,{qa}),storagePrefix='mc5-live-'+(qa||'production')+'-',session=MC5Service.random();let rec,student,code,stale=false,saving=false,acting=false,timer,error=null,lastSaved='',pending=null,waiter=null;
const message=(s)=>{el('cloud-status').textContent=s;if(el('save-status'))el('save-status').textContent=s;};
function latest(){return window.MC5UI?.getState()||pending;}
function stash(s){if(!rec)return;try{localStorage.setItem(storagePrefix+student.id+'-draft',JSON.stringify({attempt:rec.attempt,revision:rec.revision,state:s}));}catch{message('Browser backup unavailable; use Save now before closing.');}}
async function drain(){if(saving)return waiter;clearTimeout(timer);saving=true;waiter=(async()=>{try{while(pending&&JSON.stringify(pending)!==lastSaved){if(stale)throw Error('Session no longer active. Resume with your recovery code.');const snapshot=clone(pending);message('Saving to Firebase… You may keep typing.');rec=await svc.save(student.id,session,rec.attempt,rec.revision,snapshot);lastSaved=JSON.stringify(snapshot);error=null;stash(pending);message(rec.status==='submitted'?'Final submission confirmed in Firebase. Answers are locked.':'Saved in Firebase · '+new Date().toLocaleTimeString());}}catch(e){error=e;message('Save not confirmed: '+e.message+' Your draft remains on this device.');}finally{saving=false;}})();return waiter;}
window.MC5Persist={queue(s){if(rec?.status==='submitted')return;pending=clone(s);stash(pending);clearTimeout(timer);if(!saving)timer=setTimeout(drain,450);},async flush(){if(rec?.status==='submitted')return;pending=clone(latest());await drain();if(error)throw error;if(pending&&JSON.stringify(pending)!==lastSaved){await drain();if(error)throw error;}},async action(fn){if(acting)return;if(stale){message('Session released or moved. Reload to resume.');return;}acting=true;el('transition-mask').hidden=false;try{await this.flush();await fn();await this.flush();}catch(e){message('Action not yet confirmed: '+e.message+' Keep this page open and press Save now.');}finally{acting=false;el('transition-mask').hidden=true;}}};
addEventListener('online',()=>{if(rec&&!stale)MC5Persist.flush().catch(()=>{});});
el('cloud-save').onclick=()=>MC5Persist.flush().catch(()=>{});
el('backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({student:student?.name,attempt:rec?.attempt,state:latest()},null,2)],{type:'application/json'}));a.download='MC5-my-recovery-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
addEventListener('beforeunload',e=>{if(pending&&JSON.stringify(pending)!==lastSaved){e.preventDefault();e.returnValue='Your latest changes have not been confirmed saved.';}});
let cfg;
function rememberedLogin(id){try{return JSON.parse(localStorage.getItem(storagePrefix+id+'-login')||'null');}catch{return null;}}

async function names(){const c=(await svc.config.get({source:'server'})).data();if(!(qa?c?.active:c?.minicases?.[4]?.active&&c.minicases[4].sections?.[0]?.active))throw Error('MC5 is not open. Contact your instructor.');cfg=(await db.doc('minicase_hub405/config').get({source:'server'})).data();const records=await db.collection(svc.collection).get({source:'server'}),taken=new Map(records.docs.map(d=>[d.id,d.data().status]));el('student-name').replaceChildren(new Option('Select your own name',''));for(const s of MC405_ROSTER.students)el('student-name').add(new Option(s.name+(taken.has(s.id)?' — '+(taken.get(s.id)==='submitted'?'submitted':'reserved; recovery code required'):''),s.id));el('login-status').textContent='Individual work · one section · Lecture 13 CCS. Confirm your own name.';
const remembered=MC405_ROSTER.students.filter(s=>rememberedLogin(s.id)?.code);let last;try{last=localStorage.getItem(storagePrefix+'last-student');}catch{}
const resume=remembered.find(s=>s.id===last)||(remembered.length===1?remembered[0]:null);
if(resume){el('student-name').value=resume.id;el('student-name').onchange();el('login-status').textContent='Welcome back, '+resume.name+'. Confirm your name to resume your saved work. Your recovery code is already filled on this browser. No reset is needed.';}
}
el('student-name').onchange=()=>{el('confirm-name').checked=false;el('recovery').value='';try{const stored=JSON.parse(localStorage.getItem(storagePrefix+el('student-name').value+'-login')||'null');if(stored)el('recovery').value=stored.code;}catch{}el('start').textContent=el('recovery').value?'Confirm my name & resume saved work':'Confirm my name & open minicase';};
el('start').onclick=async()=>{const button=el('start');button.disabled=true;try{student=MC405_ROSTER.students.find(s=>s.id===el('student-name').value);if(!student||!el('confirm-name').checked)throw Error('Select your name and confirm that it is your own.');code=el('recovery').value.trim().toLowerCase()||MC5Service.random();rec=await svc.claim(student,code,session);localStorage.setItem(storagePrefix+student.id+'-login',JSON.stringify({code}));localStorage.setItem(storagePrefix+'last-student',student.id);let initial=clone(rec.state);try{const draft=JSON.parse(localStorage.getItem(storagePrefix+student.id+'-draft')||'null');if(rec.status!=='submitted'&&draft?.attempt===rec.attempt&&draft.revision===rec.revision){MC5Service.validate(rec.state,draft.state);initial=draft.state;}}catch{}
lastSaved=JSON.stringify(rec.state);pending=initial;window.MC5InitialState=initial;window.MC5Claim={id:student.id,version:rec.version,attempt:rec.attempt};el('identity').textContent=student.name+' · Individual · Version '+rec.version;el('recovery-code').textContent=code;el('login-panel').hidden=true;el('identity-bar').hidden=false;el('student-work').hidden=false;
const script=document.createElement('script');script.src='mc5-app.js?v=1';script.onload=()=>{if(rec.status==='submitted')message('Final submission already saved. Read-only view.');else{MC5Persist.queue(window.MC5UI.getState());message('Connected to Firebase. Keep your recovery code for another computer.');}};script.onerror=()=>message('Page could not load. Reload; your reservation and code are preserved.');document.head.append(script);
svc.ref(student.id).onSnapshot({includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache)return;const v=snap.data();if(!v||v.attempt!==rec.attempt||v.session!==session){stale=true;el('session-stale').hidden=false;el('student-work').inert=true;message('This name was released or resumed on another computer. Export any unsaved draft, then reload.');}},()=>message('Live connection interrupted. Save confirmation is required before continuing.'));
}catch(e){el('login-status').textContent=e.message;}finally{button.disabled=false;}};
async function instructorPreview(){
 el('login-panel').innerHTML='<h1>MC5 · Instructor preview</h1><p>View the complete case and numerical answers without reserving a student name.</p><label>Instructor password <input id="preview-password" type="password" autocomplete="current-password"></label><p><button id="preview-open">Open minicase as instructor</button></p><p id="login-status" role="status"></p>';
 el('preview-open').onclick=async()=>{const button=el('preview-open');button.disabled=true;try{
 const settings=(await db.doc('minicase_hub405/config').get({source:'server'})).data();
 if(!el('preview-password').value||settings?.password!==el('preview-password').value)throw Error('Incorrect instructor password.');
 cfg=settings;el('preview-password').value='';window.MC5InstructorPreview=true;
 window.MC5InitialState=MC5Service.blank(1);
 window.MC5Persist={queue(){},async flush(){},async action(fn){await fn();}};
 el('login-panel').hidden=true;el('student-work').hidden=false;
 document.querySelector('.review').textContent='INSTRUCTOR PREVIEW · All three questions visible · Answers shown beside cells · Practice only; no student records or submissions are saved.';
 el('save-status').textContent='Instructor preview · Not saved to Firebase';
 const script=document.createElement('script');script.src='mc5-app.js?v=1';script.onerror=()=>{el('login-panel').hidden=false;el('login-status').textContent='Could not load the preview. Reload and try again.';};document.head.append(script);
 }catch(e){el('login-status').textContent=e.message;}finally{button.disabled=false;}};
}
try{if(new URLSearchParams(location.search).get('instructor')==='1')await instructorPreview();else await names();}catch(e){el('login-status').textContent=e.message;el('start').disabled=true;}
})();


