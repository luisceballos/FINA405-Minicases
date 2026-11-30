const expected={"r0c0": 1000000, "r0c1": -1000000, "r0c2": 0, "r0c3": 20000000, "r0c4": 20000000, "r1c0": -25000.0, "r1c1": 25000.0, "r1c2": 0, "r1c3": -800000, "r1c4": -800000, "r2c0": -35000.0, "r2c1": 35000.0, "r2c2": 0, "r2c3": -800000, "r2c4": -800000, "r3c0": -20000.0, "r3c1": 20000.0, "r3c2": 0, "r3c3": -800000, "r3c4": -800000, "r4c0": -1030000.0, "r4c1": 1030000.0, "r4c2": 0, "r4c3": -20800000, "r4c4": -20800000, "interest": 800000, "rate": 8, "maturity": 20800000};

const $=id=>document.getElementById(id),teacher=window.MC5InstructorPreview===true;
let state=JSON.parse(JSON.stringify(window.MC5InitialState));
const fields=[...document.querySelectorAll('[data-key]')];
function count(){return $('reason').value.trim().split(/\s+/).filter(Boolean).length}
function update(){ $('words').textContent=count()+' words · minimum 50 · no maximum';}
function lock(){if(state.done?.[0]&&!teacher){fields.forEach(e=>e.disabled=true);for(const id of ['reason','currency','exposure','finish'])$(id).disabled=true;$('feedback').textContent='Final answers submitted. Read-only view.';}}
function save(){if(state.done?.[0]&&!teacher)return;state.a=Object.fromEntries(fields.map(e=>[e.dataset.key,e.value]));for(const id of ['reason','currency','exposure'])state[id]=$(id).value;MC5Persist.queue(state);update();}
function ok(e){const x=expected[e.dataset.key],tol=e.dataset.key==='rate'?.05:Math.max(.01,Math.abs(x)*.005);return e.value.trim()!==''&&Number.isFinite(Number(e.value))&&Math.abs(Number(e.value)-x)<=tol+1e-9}
function choices(id){
 if(id==='rate')return [4,5,6,8,16];
 if(id==='interest')return [400000,800000,1600000,20000000,20800000];
 if(id==='maturity')return [800000,1600000,20000000,20800000,21600000];
 const c=Number(id.slice(-1)),maturity=id.startsWith('r4');
 if(c===2)return [-1000000,-35000,0,35000,1000000];
 if(c>=3)return maturity?[-21600000,-20800000,-20000000,-800000,20800000]:[-1600000,-800000,-400000,0,800000];
 if(maturity)return [-1030000,-1000000,-30000,30000,1000000,1030000];
 return [-35000,-25000,-20000,0,20000,25000,35000];
}
fields.forEach(e=>{
 const id=e.dataset.key,values=choices(id),saved=state.a[id]??'';
 for(const x of values)e.add(new Option(Number(x).toLocaleString('en-US')+(id==='rate'?'%':''),String(x)));
 // Preserve exact historical values, including wrong/rounded entries, without rewriting them.
 if(saved!==''&&![...e.options].some(o=>o.value===saved))e.add(new Option(saved+' (previously saved)',saved));
 e.value=saved;e.onchange=save;
});
for(const id of ['reason','currency','exposure']){$(id).value=state[id]||'';$(id).oninput=save;}
$('check').onclick=()=>{let n=0;fields.forEach(e=>{const good=ok(e);e.className=good?'ok':'bad';n+=good});$('feedback').textContent=n+'/'+fields.length+' numerical answers accepted. Currency: '+($('currency').value==='MXN'?'correct':'review')+'. Rate exposure: '+($('exposure').value==='Fixed'?'correct':'review')+'. Numerical errors or blanks do not block final submission. Use the formulas to review.';};
$('finish').onclick=()=>MC5Persist.action(async()=>{if(count()<50){$('feedback').textContent='Your explanation has '+count()+' words. At least 50 required; there is no maximum.';$('reason').focus();return;}if(teacher){$('feedback').textContent='Preview complete; no student data saved.';return;}save();state.done[0]={at:new Date().toISOString()};MC5Persist.queue(state);await MC5Persist.flush();lock();});
window.MC5UI={getState:()=>state};if(teacher)document.querySelectorAll('.key').forEach(e=>e.hidden=false);update();lock();
