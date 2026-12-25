import assert from 'node:assert/strict'
import {records} from './members.mjs'
import {scenarios,evidence,summarize} from './coach.mjs'
import {answer,reviewLive,start} from './flow.mjs'
let n=0
function check(label,fn){try{fn();n++}catch(e){console.error(label);throw e}}
const run=(...answers)=>{const r=start(records[0]);for(const a of answers)answer(r,a);return r}
const ask=(...lines)=>run('Yes, speaking','Yes, go ahead',...lines)
const reply=(...lines)=>ask(...lines).lines.at(-1).text
const results=['callback_requested','visit_requested','acknowledged','callback_requested','declined','acknowledged','declined','visit_requested','acknowledged','acknowledged','acknowledged']
for(const [i,[label,...turns]] of scenarios.entries())check(label,()=>{
 const r=run(...turns);assert.equal(r.outcome,results[i]);assert.equal(r.lines.length,1+turns.length*2)
 assert.ok(!r.lines.some(l=>l.text.includes('undefined')))
})
check('dynamic name',()=>assert.match(start(records[1]).lines[0].text,/Asha/))
check('AI disclosure',()=>assert.match(run('Haan ji').lines.at(-1).text,/AI receptionist/))
check('AI question',()=>assert.match(run('Are you a robot?').lines.at(-1).text,/AI receptionist/))
check('permission with plan',()=>assert.match(run('Haan ji','Haan, monthly membership ke charges kya hain?').lines.at(-1).text,/3,000/))
check('busy with callback',()=>assert.match(run('Yes','I am busy, call me tomorrow at 6 PM').slot.label,/6:00 PM/))
check('time in words',()=>assert.match(ask('kal shaam paanch baje').slot.label,/5:00 PM/))
check('monthly price',()=>assert.match(reply('How much is monthly membership?'),/3,000/))
check('annual price',()=>assert.match(reply('What is your annual plan?'),/24,000/))
check('Indian digits and comma',()=>assert.match(reply('My budget is ₹2,500 per month'),/7,500/))
check('unknown budget period',()=>assert.match(reply('Budget is 2000'),/per month|Per month/))
check('goal difference',()=>assert.notEqual(reply('Muscle gain'),reply('Weight loss')))
check('goal already known',()=>assert.doesNotMatch(reply('Weight loss','Monthly plan please'),/fitness goal/i))
check('visit never scheduled',()=>{const r=ask('Can I visit?','Tomorrow evening at 5 PM','Thanks');assert.equal(r.outcome,'visit_requested');assert.ok(!r.slot)})
check('unknown policy',()=>assert.match(reply('Do you have a swimming pool?'),/verified|reception/))
check('no assumptions on greeting',()=>assert.deepEqual(evidence(run()),{}))
check('no price as budget',()=>assert.equal(evidence(ask('Is the monthly fee ₹3,000?')).budget,undefined))
check('no question as plan',()=>assert.equal(evidence(ask('How much is monthly membership?')).plan,undefined))
check('no callback as workout',()=>assert.equal(evidence(ask('Call me tomorrow evening')).workout,undefined))
check('stated facts',()=>{const r=run(...scenarios[1].slice(1));assert.deepEqual(Object.keys(evidence(r)).sort(),['goal','interest','name','plan','questions','visit','workout']);assert.ok(summarize(r,'Review').includes('weight loss'))})
const mock=lines=>reviewLive(start(records[0]),lines.map(text=>({role:'user',text})),'example')
check('live decline',()=>assert.equal(mock(['Not interested']).outcome,'declined'))
check('live explicit busy',()=>assert.equal(mock(['I am busy']).outcome,'busy'))
check('live callback requires review',()=>assert.equal(mock(['call me tomorrow at 4 PM','yes']).outcome,'unclear'))
check('live stop overrides request',()=>assert.equal(mock(['Call me tomorrow','stop calling']).outcome,'opt_out'))
check('interim discarded',()=>{const r=reviewLive(start(records[0]),[{role:'user',text:'budget 1200',interim:true},{role:'user',text:'Budget 2400'}],'id');assert.equal(evidence(r).budget,'Budget 2400')})
console.log(n+' additional checks passed')
