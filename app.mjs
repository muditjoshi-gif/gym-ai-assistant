import {scenarios,evidence,summarize,labels} from './coach.mjs'
import {checkMic,invalidate,micReady,audioSettings,playLine} from './voice.mjs'
import {records,variables,blocked} from './members.mjs'
import {recordReview,start,answer,finish,reviewLive,save,preview,suggestions,names,actions} from './flow.mjs'
const $=id=>document.getElementById(id)
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
const btn=(label,fn,cls='')=>Object.assign(el('button',label,cls),{onclick:fn,type:'button'})
const icon=(d,n=20)=>'<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+d+'"/></svg>'
const phone=icon('M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-4 1Q5 19 3 7q-1-4 1-4z',17)
$('mic').innerHTML=icon('M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3')
$('send').innerHTML=icon('M12 20V4m-7 7 7-7 7 7')
$('read').innerHTML=icon('M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14')
for(let i=-22;i<=22;i++){
 const b=el('i'),f=1-Math.abs(i)/23
 b.style.height=4+f*(24+Math.cos(i*.87)*15+Math.cos(i*1.81)*26)+'px'
 b.style.opacity=.32+f*.68;b.style.animationDelay=-Math.cos(i*4.6)*1.9+'s';$('wave').append(b)
}
const store='udaan-private-v1',agent=''
let history=JSON.parse(localStorage.getItem(store)||'[]'),current,live=false,config,call,reading=false,mic,connecting=false,voiceHint='',micOK=false
let sim=false,paused=false,epoch=0,autoIndex=1,clientText='',speakerTimer,watchdog
const scenario=()=>scenarios[Number($('scenario').value)]
scenarios.forEach(([name],i)=>$('scenario').add(new Option(name,i)))
$('scenario').onchange=()=>reset()
$('sim').onclick=()=>{live=false;sim=true;reset()}
$('probe').onclick=()=>checkMic(draw)
$('device').onchange=()=>{invalidate();draw()}
$('mute').onclick=()=>{
 if(!call||!active())return
 call.setMuted(!call.isMuted());$('mute').textContent=call.isMuted()?'Unmute mic':'Mute mic'
 $('inputState').textContent=call.isMuted()?'Muted • Priya cannot hear you.':'Mic enabled • Say a short reply.'
}
$('agent').value=agent
const member=()=>records[Number($('person').value)]
const active=()=>!!current&&!current.outcome
const flag=()=>blocked(member(),history)
const notice=t=>$('notice').textContent=t
const pair=(label,value)=>{const p=el('div','','pair');p.append(el('span',label),el('b',value));return p}
for(const m of records)$('person').add(new Option(m.name+(m.block?' · Excluded':''),m.id))
function view(page){
 if(active())return
 if(page!=='lab')invalidate()
 quiet()
 for(const [id,tab] of [['lab','studio'],['desk','history'],['config','setup']]){
 $(id).hidden=id!==page;$(tab).classList.toggle('on',id===page)
 }
 if(page==='desk')desk()
 if(page==='lab'){if(current?.outcome)current=null;draw()}
 window.scrollTo(0,0)
}
$('studio').onclick=()=>view('lab');$('history').onclick=()=>view('desk');$('setup').onclick=()=>view('config')
function reset(){quiet();invalidate();current=null;voiceHint='';$('message').value='';notice('');draw()}
$('person').onchange=reset
$('cloud').onclick=()=>{live=true;sim=false;reset()}
$('local').onclick=()=>{live=false;sim=false;reset()}
const steps={visit:'Visit preference',explore:'Member needs',identity:'Identity',permission:'Permission',reminder:'Reminder',offer:'Staff support',time:'Preferred time',confirm:'Read-back',whatsapp:'WhatsApp consent',done:'Complete',voice:'Web call'}
function showLine(l,m){
 const box=el('div','','line '+(l.role==='user'?'user':''))
 box.append(el('small',(l.role==='user'?m.first:'Priya')+(l.interim?' · hearing…':l.interrupted?' · interrupted':'')),el('div',l.text));return box
}
function renderLines(){
 const box=$('thread');box.replaceChildren()
 if(current?.lines.length){for(const l of current.lines)box.append(showLine(l,member()))}
 else{
 const div=el('div','','empty')
 div.innerHTML=icon('M3 10v4m4-9v14M12 2v20M17 6v12m4-9v6',62)
 div.append(el('b',active()?'Waiting for audio…':flag()?'Reminder paused':live?'Talk to Priya':sim?'Listen to both sides':'Play the role of '+member().first),
 el('span',active()?'Allow microphone access in your browser.':flag()?'Choose an eligible test member to continue.':live?'Use fictional details only. A web call uses your Bolna credits.':sim?'Priya and '+member().first+' · '+scenario()[0]+'. Pause or take over at any time.':$('scenario').value==='0'?'Try asking about a discount, then request a callback for tomorrow at 5 PM.':'Try saying “'+scenario()[3]+'” after confirming your identity.'))
 box.append(div)
 }
 box.scrollTop=box.scrollHeight
}
function tick(){
 const t=current?Math.floor(((current.ended||Date.now())-current.started)/1000):0
 $('timer').textContent=[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
setInterval(tick,1000)
function draw(){
 const m=member(),s=current,a=active()
 $('profile').replaceChildren(pair('Plan',m.plan),pair('Expiry',m.days===0?'—':variables(m).expiry_date))
 $('guard').textContent=flag()?'Excluded · '+flag():'Eligible · '+m.scenario
 $('sim').classList.toggle('on',sim);$('local').classList.toggle('on',!live&&!sim);$('cloud').classList.toggle('on',live)
 for(const id of ['person','history','setup','local','cloud','sim','scenario'])$(id).disabled=a
 $('provider').textContent=live?'Bolna · Simran · Live audio':sim?'Browser voices · Simulated · ₹0':'Interactive rules · ₹0'
 $('status').textContent=connecting?'Connecting':a?live?'On web call':sim?paused?'Paused':'Simulating':'Practising':s?'Ended':flag()?'Excluded':'Ready'
 $('stage').textContent=s?steps[s.step]:'Standby'
 $('read').hidden=live||sim;$('read').disabled=!window.speechSynthesis
 $('play').className=a?'danger':'lime';$('play').disabled=!!flag()&&!a
 $('play').innerHTML=phone+(a?live?'End web call':sim?'End simulation':'End practice':live?config?micReady()?'Start web call':'Check microphone':'Set up voice':sim?'Play simulation':s?'Practise again':'Start practice')
 $('wave').classList.toggle('active',a)
 $('entry').hidden=!!s?.outcome;$('recap').hidden=!s?.outcome
 $('compose').hidden=live||sim
 $('soundcheck').hidden=!live
 $('probe').hidden=$('device').hidden=$('level').hidden=a
 $('mute').hidden=!a||connecting||!live
 $('playback').hidden=!sim||!a
 $('pause').textContent=paused?'Resume':'Pause'
 for(const id of ['mic','message','send'])$(id).disabled=!a||live
 $('hint').textContent=live?(voiceHint||(a?'Speak naturally. End the call when finished.':config?'Settings entered · Key verified only when starting a call.':'Connect your public widget key for live audio.')):a?'Reply as '+m.first+' or choose an example':'Start practice to reply as the member.'
 $('chips').replaceChildren()
 if(sim)$('hint').textContent=a?'Client examples · Priya responds using local rules.':'Choose a scenario, then play both voices.'
 if(live||!sim){
  const example=scenario()[1+(s?.lines.filter(l=>l.role==='user'&&!l.interim).length||0)]
  if(live&&example&&a)$('chips').append(el('div','Say aloud if relevant — “'+example+'”','small'))
  if(a&&!live){
   const opts=suggestions(s)
   if(example&&$('scenario').value!=='0')opts.unshift(example)
   for(const hint of new Set(opts))$('chips').append(btn(hint,()=>reply(hint)))
  }
 }
 if(!a&&!s){
  const recent=history.find(r=>r.mid===m.id&&r.lines.some(l=>l.role==='user'))
  if(recent)$('guard').append(btn('Last session ↗',()=>detail(recent)))
 }
 if(s?.outcome){
 $('recap').replaceChildren(el('strong',names[s.outcome]),el('div',s.slot?.label||actions[s.outcome],'small'),btn('Review in reception →',()=>view('desk')),btn('Saved responses',()=>detail(s)))
 }
 $('badge').textContent=history.length;tick();renderLines()
}
function persist(){
 for(const r of history)if(r.details)r.summary=summarize(r,status(r))
 try{localStorage.setItem(store,JSON.stringify(history))}catch{alert('Storage full. This change is only in memory. Export your outcomes.')}
}
function commit(){
 current.details=evidence(current);current.summary=summarize(current,status(current))
 history=save(history,current);persist();draw()
}
function quiet(){epoch++;clearTimeout(speakerTimer);window.speechSynthesis?.cancel();if(mic){mic.onresult=null;mic.abort();mic=null}}
function speak(t){
 if(!reading||!t||live)return
 const token=epoch
 playLine({role:'assistant',text:t},current.lang,ok=>{if(!ok&&epoch===token)notice('Browser speech unavailable. Use text or Bolna voice.')})
}
// Wait for each voice to finish. The fallback timer also handles devices without speech support.
function advance(){
 if(!sim||paused||!current)return
 const session=current,token=epoch
 const line=clientText?{role:'user',text:clientText}:session.lines.at(-1)
 let handled=false
 const next=ok=>{
  if(token!==epoch||handled||current!==session||paused)return
  handled=true;clearTimeout(speakerTimer)
  if(!ok)notice('Browser speech unavailable. Playing the text version.')
  speakerTimer=setTimeout(()=>{
   if(token!==epoch||!active()||!sim||paused)return
   if(clientText){
    const input=clientText;clientText='';answer(session,input)
    if(session.outcome)commit();else draw()
    advance()
   }else{
    clientText=scenario()[autoIndex++]||''
    if(!clientText){finish(session,session.confirmed?'callback_requested':'unclear');commit();return}
    $('thread').append(showLine({role:'user',text:clientText},member()));$('thread').scrollTop=$('thread').scrollHeight
    advance()
   }
  },ok?330:1250)
 }
 if($('scenario').value==='10'&&!clientText&&autoIndex===3&&!session.outcome){
  speakerTimer=setTimeout(()=>{if(token!==epoch)return;handled=true;line.interrupted=true;window.speechSynthesis?.cancel();handled=false;renderLines();next(true)},650)
 }else speakerTimer=setTimeout(()=>next(false),Math.max(7000,line.text.length*145))
 playLine(line,session.lang,next)
}
$('pause').onclick=()=>{quiet();paused=!paused;$('pause').textContent=paused?'Resume':'Pause';$('status').textContent=paused?'Paused':'Simulating';if(!paused)advance()}
$('takeover').onclick=()=>{quiet();sim=false;paused=false;current.mode='Simulation + practice';clientText='';draw();$('message').focus()}
$('read').onclick=()=>{
 quiet();reading=!reading;$('read').setAttribute('aria-pressed',reading);notice(reading?'Browser voice on · Tap again to silence.':'Browser voice off')
 if(reading&&current)speak(current.lines.at(-1)?.text)
}
function reply(t){
 if(!active()||live||!t.trim())return
 quiet();notice('');$('message').value=''
 const out=answer(current,t)
 if(current.outcome)commit();else draw()
 speak(out)
}
$('compose').onsubmit=e=>{e.preventDefault();reply($('message').value)}
$('mic').onclick=()=>{
 quiet()
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR)return notice('Dictation unavailable in this browser. Use the keyboard.')
 if(!micOK&&!confirm('Your browser may send audio to its speech service. Use fictional details only. Enable dictation?'))return
 micOK=true
 const r=mic=new SR();r.lang=current.lang==='hi'?'hi-IN':'en-IN'
 r.onresult=e=>{if(r===mic){$('message').value=e.results[0][0].transcript;notice('Check the words, then send.');$('message').focus()}}
 r.onerror=e=>{if(r===mic)notice('Dictation unavailable · '+e.error+'. Type your reply.')}
 r.onend=()=>{if(mic===r){mic=null;if($('notice').textContent==='Listening…')notice('Try again or type your reply.')}}
 try{notice('Listening…');r.start()}catch{notice('Dictation unavailable. Type your reply.')}
}
$('play').onclick=async()=>{
 quiet();notice('')
 if(active()){
  if(live){const c=call;try{await c?.stop()}finally{if(active())endVoice(c)}}
  else{finish(current,current.confirmed?'callback_requested':current.lines.length===1?'no_answer':'unclear');commit()}
  return
 }
 if(flag())return
 if(live&&!config)return view('config')
 if(live&&!micReady()){if(!$('probe').disabled)return checkMic(draw);return}
 if(live&&!confirm('Start a Bolna web call? This sends microphone audio and fictional details to Bolna and consumes credits. Proceed only if you have sufficient free credit.'))return
 current=start(member(),history);current.id=crypto.randomUUID()
 current.scenario=scenario()[0]
 if(live)return beginVoice(current)
 if(sim){paused=false;autoIndex=1;clientText='';current.mode='Simulation';draw();advance();return}
 draw();speak(current.lines[0].text)
 if(window.innerWidth<=600)$('thread').parentNode.scrollIntoView()
}

$('connect').onsubmit=e=>{
 e.preventDefault()
 const publicKey=$('key').value.trim(),agentId=$('agent').value.trim()
 if(!/^pk_[A-Za-z0-9_-]{8,}$/.test(publicKey)||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(agentId)){
 $('key').value='';$('connection').textContent='Use an agent UUID and a public pk_ widget key only.';return
 }
 config={publicKey,agentId};$('key').value='';$('connection').textContent='Key in memory for this tab only. Reload to forget.'
 live=true;sim=false;reset();view('lab')
}
$('forget').onclick=()=>{config=null;$('agent').value=agent;$('key').value='';$('connection').textContent='Key cleared.'}
function sdk(){
 if(window.BolnaWebCall)return Promise.resolve()
 return new Promise((resolve,reject)=>{
 const tag=el('script')
 tag.src='https://cdn.jsdelivr.net/gh/bolna-ai/web-call@v3.2.0/dist/bolna-web-call.min.js'
 tag.onload=resolve;tag.onerror=reject;document.head.append(tag)
 })
}
function endVoice(c){
 if(call!==c||!active())return
 connecting=false;call=null;clearTimeout(watchdog);invalidate()
 const lines=c?.getTranscript()||[]
 if(!lines.length&&!current.answered){
 current=null;draw();notice(voiceHint||'No audio connected. Check permissions and the widget key.');return
 }
 reviewLive(current,lines,c?.getRunId());commit()
 if(!current.lines.some(l=>l.role==='user'))voiceHint||='No final client speech received. Recheck your mic and speak after the greeting.'
 if(voiceHint)notice(voiceHint)
}
async function beginVoice(s){
 s.step='voice';s.lines=[];s.mode='Bolna';connecting=true;voiceHint='';draw()
 let c
 try{
 await sdk()
 if(s!==current||!active())return
 c=call=new window.BolnaWebCall({...config,userData:s.vars,audio:audioSettings(),transcript:'interim'})
 c.on('call-start',()=>{if(c===call){connecting=false;s.answered=true;c.setMuted(false);$('mute').textContent='Mute mic'
 $('inputState').textContent='Mic on • Answer Priya aloud after the question.'
 watchdog=setTimeout(()=>{if(c===call&&!s.lines.some(l=>l.role==='user'))$('inputState').textContent='No client words yet. Speak now, or end the call and check your input.'},8500)
 draw()}})
 c.on('transcript',()=>{if(c===call){s.lines=c.getTranscript();renderLines()
 const replies=s.lines.filter(l=>l.role==='user')
 if(replies.length){
  clearTimeout(watchdog)
  $('inputState').textContent=c.isMuted()?'Mic muted':replies.at(-1).interim?'Bolna is hearing you…':'Client replies received · '+replies.length
  const hint=scenario()[replies.length+1];$('chips').replaceChildren();if(hint)$('chips').append(el('div','Say aloud if relevant — “'+hint+'”','small'))
 }}})
 c.on('error',e=>{if(c===call){voiceHint='Bolna · '+e.code+' · Check the key, microphone and network.';notice(voiceHint)}})
 c.on('call-end',()=>endVoice(c))
 await c.start()
 if(c!==call)await c.stop()
 }catch{
 if(current!==s||!active())return
 voiceHint||='Connection failed. Check internet, microphone access and widget limits.'
 endVoice(c||null);await c?.stop().catch(()=>{})
 }
}
window.addEventListener('pagehide',()=>{quiet();invalidate();if(active()&&live&&current.answered)endVoiceOnExit();else call?.stop()})
function endVoiceOnExit(){const c=call;endVoice(c);c?.stop()}
function status(r){return r.revoked?'Cancelled':r.approved?'Staff confirmed · demo':names[r.outcome]}
function next(r){return r.revoked?'No follow-up':r.approved?'No live booking':actions[r.outcome]}
function pending(r){return r.outcome==='callback_requested'&&!r.approved&&!r.revoked}
function desk(){
 $('badge').textContent=history.length
 $('stats').replaceChildren()
 for(const [k,v] of [['Sessions',history.length],['Awaiting staff',history.filter(pending).length],['Payment reviews',history.filter(r=>r.outcome==='payment_review').length],['Excluded members',records.filter(m=>blocked(m,history)).length]]){
 const box=el('div',k,'card panel');box.append(el('b',v));$('stats').append(box)
 }
 $('log').replaceChildren()
 if(!history.length)$('log').append(el('div','Completed practice and web sessions will appear here.','card panel'))
 for(const r of history){
 const item=el('div','','card row'),who=el('div'),what=el('div'),when=el('div')
 who.append(el('strong',records[r.mid].name),el('div',r.mode+' · '+new Date(r.started).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})+' IST','small'))
 what.append(el('b',status(r)),el('div',r.concern||next(r),'small'))
 when.append(el('div',r.revoked?'—':r.slot?.label||'—'),el('div','WhatsApp · '+r.wa,'small'))
 item.append(who,what,when,btn('Review',()=>detail(r)));$('log').append(item)
 }
 $('export').disabled=!history.length
}
$('close').onclick=()=>$('modal').close()
function reviewForm(box,r){
 const d=el('details'),choose=el('select'),when=el('input'),ok=el('input'),wa=el('input'),slotFields=el('div')
 choose.add(new Option('Select the spoken outcome',''))
 for(const k of ['callback_requested','acknowledged','declined','busy','payment_review','wrong_number','opt_out','cancelled'])choose.add(new Option(names[k],k))
 choose.setAttribute('aria-label','Spoken outcome')
 when.type='datetime-local';when.setAttribute('aria-label','Requested slot in India')
 ok.type=wa.type='checkbox';ok.style.width=wa.style.width='auto'
 const consent=el('label'),verified=el('label')
 consent.append(wa,' Explicit permission for one WhatsApp confirmation')
 verified.append(ok,' I checked the transcript and any requested time was read back and confirmed.')
 slotFields.append(el('div','Requested time · India (IST)','small'),when,consent)
 slotFields.hidden=true
 choose.onchange=()=>{slotFields.hidden=choose.value!=='callback_requested';wa.checked=ok.checked=false}
 d.append(el('summary','Review voice outcome'),choose,slotFields,verified,btn('Save reviewed outcome',()=>{
 try{recordReview(history,r,choose.value,when.value,wa.checked,ok.checked);persist();desk();detail(r)}
 catch(err){alert(err.message)}
 },'dark'))
 box.append(d)
}
function detail(r){
 const box=$('detail')
 $('dialogTitle').textContent=records[r.mid].name
 box.replaceChildren(pair('Outcome',status(r)),pair('Next action',next(r)),pair('Concern',r.concern||'—'),pair('WhatsApp consent',r.wa))
 if(r.slot)box.append(pair('Requested time',r.slot.label))
 if(r.runId)box.append(el('div','Bolna execution · '+r.runId,'small'))
 if(r.mode==='Bolna'&&r.outcome==='unclear')box.append(el('div','Check the full transcript in Bolna Call History. Voice requests require manual review. No follow-up is created automatically.','note'))
 if(r.mode==='Bolna'&&r.outcome==='unclear'&&r.lines.some(l=>l.role==='user'))reviewForm(box,r)
 if(pending(r)&&r.confirmed){
 box.append(btn('Simulate staff confirmation',()=>{
 if(r.slot.at<=Date.now())return alert('This slot has passed. Leave it for reception.')
 r.approved=true;persist();desk();detail(r)
 },'dark'))
 }
 if(preview(r))box.append(el('div','WhatsApp preview only · '+preview(r),'note'))
 if(!r.revoked&&r.outcome==='callback_requested')box.append(btn('Cancel request',()=>{r.revoked=true;r.wa='No';r.approved=false;persist();desk();detail(r)}))
 if(!blocked(records[r.mid],history))box.append(btn('Mark do not contact',()=>{
 if(!confirm('Stop all follow-up for this fictional member?'))return
 const stop={...start(records[r.mid],history),id:crypto.randomUUID(),lines:[],mode:'Staff'}
 history=save(history,finish(stop,'opt_out'));persist();desk();$('modal').close()
 }))
 box.append(el('h3','Call summary'),el('div',summarize(r,status(r)),'note'))
 const facts=evidence(r)
 box.append(el('h3','Saved responses'),el('div','Client words only · Read later corrections in order.','small'))
 if(!Object.keys(facts).length)box.append(el('div','No supported details confirmed.','small'))
 for(const [k,v] of Object.entries(facts))box.append(pair(labels[k],v))
 box.append(el('h3','Transcript'))
 for(const l of r.lines)box.append(showLine(l,records[r.mid]))
 if(!$('modal').open)$('modal').showModal()
}
$('reset').onclick=()=>{
 if(!confirm('Clear this browser’s fictional history, including simulated opt-outs? Bolna records are unaffected.'))return
 history=[];persist();reset();desk()
}
$('export').onclick=()=>{
 const rows=[['Member','Source','Started UTC','Outcome','Concern','Next action','Time IST','WhatsApp permission','Bolna ID',...Object.values(labels),'Summary'],...history.map(r=>[records[r.mid].name,r.mode,new Date(r.started).toISOString(),status(r),r.concern,next(r),r.revoked?'':r.slot?.label,r.wa,r.runId,...Object.keys(labels).map(k=>evidence(r)[k]),summarize(r,status(r))])]
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const link=el('a');link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));link.download='Udaan-demo.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
fetch('/Priya.txt').then(r=>r.text()).then(t=>{
 const d=el('details');d.append(el('summary','Read complete setup and prompt'),el('pre',t))
 $('prompts').append(d,btn('Copy test variables',async()=>{await navigator.clipboard.writeText(JSON.stringify(variables(member())));$('connection').textContent='Test values copied for '+member().first+'.'}))
})
draw()
