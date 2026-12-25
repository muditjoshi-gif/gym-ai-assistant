import assert from 'node:assert/strict'
import {recordReview,start,answer,save,preview,slot,reviewLive} from './flow.mjs'
import {records,date,blocked} from './members.mjs'
const now=Date.parse('2026-12-31T05:00:00Z')
let n=0,seq=0,fail=0
const run=(label,fn)=>{try{fn();n++}catch(e){fail++;console.error('FAIL',label,e.message)}}
const session=(...replies)=>{
 const s=start(records[0],[],now);s.id=++seq
 replies.forEach(t=>answer(s,t,now))
 return s
}
const ready=['Yes, speaking','Haan ji, boliye']
const cb=[...ready,'Annual plan pe discount milega?','Kal shaam paanch baje','Yes, correct']
for(const [label,input,expected] of [
 ['identity withheld',['When is my membership expiring?'],'identity'],
 ['permission separate',['Yes, speaking'],'permission'],
 ['no disclosure yet',['Yes','How much?'],'permission'],
 ['stop first',['Stop'],'opt_out'],['not me',['Not me'],'wrong_number'],
 ['wrong number',['Wrong number'],'wrong_number'],
 ['busy',['Yes','Not now'],'busy'],
 ['decline',['Yes','No'],'declined'],
 ['paid',[...ready,'I already paid'],'payment_review'],
 ['payment in Hindi',[...ready,'Payment kar diya'],'payment_review'],
 ['renewed',[...ready,'Already renewed'],'payment_review'],
 ['clear',[...ready,'Yes clear'],'acknowledged'],
 ['no sale',[...ready,'Not interested'],'declined'],
 ['Hindi',['हाँ','जी','कीमत कितनी है'],'offer'],
 ['price question only',[...ready,'Discount milega?'],'offer'],
 ['no booking',[...ready,'Please call me'],'time'],
 ['ambiguous',[...ready,'Tomorrow at 5'],'time'],
 ['past time',[...ready,'Today at 9 AM'],'time'],
 ['read back',[...ready,'Kal shaam 5 baje'],'confirm'],
 ['consent separate',cb,'whatsapp'],
 ['consent declined',[...cb,'No WhatsApp'],'callback_requested'],
 ['override',[...cb,'Do not call me ever again'],'opt_out'],
 ['wrong overrides',[...cb,'wrong number'],'wrong_number'],
 ['stop Hindi',[...cb,'कॉल मत करना'],'opt_out'],
 ['ambiguous stop retry',['hello','hello'],'unclear'],
 ['cancel callback',[...cb,'Cancel my callback'],'cancelled'],
 ['repeat',[...ready,'Repeat in English'],'reminder'],
 ['guard against third party',['Yes I am his brother'],'wrong_number'],
 ['relative Hindi',['हाँ मैं उनका भाई हूँ'],'wrong_number'],
 ['relative Hinglish',['Haan main Rahul ka dost hoon'],'wrong_number'],
 ['ambiguous yes',['Yes who is this'],'identity'],
 ['correct time indirectly',[...cb.slice(0,-1),'Yes actually 6 instead'],'time'],
 ['uncertain identity',['Yes maybe'],'identity'],
 ['uncertain time',[...ready,'Tomorrow at 5 or 6 pm'],'time'],
 ['price then request',[...ready,'Cost?','yes'],'time'],
 ['wrong identity',['No, this is Aditya'],'wrong_number']
]){
 run(label,()=>{
 const s=session(...input)
 assert.equal(s.outcome||s.step,expected)
 if(input.length<3)assert.ok(!s.lines.some(l=>l.role==='assistant'&&l.text.includes(s.vars.expiry_date)))
 if(s.outcome&&s.outcome!=='callback_requested')assert.equal(s.slot,undefined)
 })
}
run('India rollover',()=>assert.equal(date(1,now),'1 January 2027'))
run('midnight IST',()=>assert.equal(date(0,Date.parse('2026-12-31T18:30:00Z')),'1 January 2027'))
run('Hindi date',()=>assert.equal(slot('कल शाम पाँच बजे',now).label,'1 January 2027 at 5:00 PM IST'))
run('full correction',()=>assert.equal(session(...cb.slice(0,-1),'No, tomorrow at 6:30 PM','Yes','No').slot.label,'1 January 2027 at 6:30 PM IST'))
run('consent gate',()=>{let r=session(...cb,'Yes');assert.equal(preview(r),'');r.approved=true;assert.match(preview(r),/Rahul/)})
run('no consent',()=>{let r=session(...cb,'No');r.approved=true;assert.equal(preview(r),'')})
run('unclear consent',()=>{let r=session(...cb,'Maybe','Maybe');r.approved=true;assert.equal(preview(r),'')})
run('no guessed consent',()=>{let r=session(...cb,'yes but only call');assert.notEqual(r.wa,'Yes')})
run('deduplicate',()=>{const s=session(...cb,'Yes');assert.equal(save(save([],s),s).length,1)})
run('suppress old follow-up',()=>{const r=session(...cb,'Yes');r.approved=true;const h=save([r],session('STOP'));assert.ok(blocked(records[0],h));assert.equal(preview(r),'');assert.throws(()=>start(records[0],h))})
run('exclude 5',()=>assert.equal(records.filter(m=>blocked(m,[])).length,5))
run('no price invented',()=>assert.doesNotMatch(session(...ready,'50% off? discount?').lines.at(-1).text,/50|₹/))
run('guard live',()=>{const s=reviewLive(session(),[{role:'user',text:'Yes, call me at 5 PM'}],'abc');assert.equal(s.outcome,'unclear');assert.equal(s.wa,'Unknown')})
run('interrupted stop',()=>assert.equal(reviewLive(session(),[{role:'user',text:'do not contact me'}],'abc').outcome,'opt_out'))
run('no after stop',()=>assert.equal(session('Stop','Yes','Call me').lines.length,3))
function reviewable(){
 return reviewLive(session(),[{role:'user',text:'Tomorrow at 5pm'},{role:'assistant',text:'1 January 2027, 5pm IST?'},{role:'user',text:'Yes'}],'demo123',now)
}
run('review pending',()=>{let r=reviewable();assert.throws(()=>recordReview([r],r,'callback_requested','2027-01-01T17:00',false,false,now))})
run('reviewed callback',()=>{let r=reviewable();recordReview([r],r,'callback_requested','2027-01-01T17:00',false,true,now);assert.equal(r.slot.label,'1 January 2027 at 5:00 PM IST');r.approved=true;assert.equal(preview(r),'')})
run('past callback blocked',()=>{let r=reviewable();assert.throws(()=>recordReview([r],r,'callback_requested','2026-12-01T17:00',false,true,now))})
run('do not contact overrides review',()=>{let r=reviewable();assert.throws(()=>recordReview([r,session('stop')],r,'callback_requested','2027-01-01T17:00',false,true,now))})
console.log(n+' checks passed, '+fail+' failed');process.exitCode=fail?1:0
