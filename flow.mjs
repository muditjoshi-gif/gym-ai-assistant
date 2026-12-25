import {date,india,variables,blocked} from './members.mjs'
import {consult} from './coach.mjs'
export const actions = {visit_requested:'Check trial availability',
 opt_out:'Suppress all contact',wrong_number:'Quarantine number',payment_review:'Verify payment with reception',
 callback_requested:'Reception to confirm',busy:'No automatic retry',declined:'Close without follow-up',
 acknowledged:'Close reminder',unclear:'Review transcript',cancelled:'Cancel request',no_answer:'No automatic retry'
}
export const names={visit_requested:'Visit preference',opt_out:'Do not contact',wrong_number:'Wrong number',payment_review:'Payment review',callback_requested:'Callback requested',busy:'Busy',declined:'Declined',acknowledged:'Acknowledged',unclear:'Needs review',cancelled:'Cancelled',no_answer:'No answer'}
export function start(m,history=[],now=Date.now()){
 if(blocked(m,history)) throw Error('This member is excluded')
 const vars=variables(m,now)
 return {mid:m.id,started:now,mode:'Practice',vars,step:'identity',lines:[{role:'assistant',text:'Hello, kya meri baat '+m.first+' ji se ho rahi hai?'}],wa:'Unknown',concern:'',lang:'mix',tries:0}
}
function clean(s){return s.toLowerCase().replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/[’']/g,'').replace(/a\.m\.?/g,'am').replace(/p\.m\.?/g,'pm').replace(/[?!,।.]/g,' ').trim().replace(/\s+/g,' ')}
const yes=/^(yes|yep|yeah|sure|okay|ok|correct|confirmed|absolutely|speaking|thats me|this is me|go ahead|of course|ha+n*|ji|bilkul|sahi|theek|thik|boliye|हाँ|हां|जी|बिल्कुल|सही|ठीक)(\s|$)/
const no=/(^|\s)(no|nope|nah+i*n?|na|nhi|mat|not|never|dont|do not|cancel|गलत|मत|नहीं|ना)(\s|$)/
const thirdParty=/\b(brother|father|mother|sister|husband|wife|friend|colleague|roommate|son|daughter|bhai|behen|dost|papa|mummy|someone else|he is|she is|hes away|shes away)\b|भाई|बहन|पिता|माता|दोस्त/
const busy=/\b(busy|later please|not (a good time|now|free)|cant talk|cannot talk|call later|baad me|baad mein|abhi nahi)\b|व्यस्त|बाद में/
const price=/price|pricing|cost|fees?|discount|offer|kitn|paisa|rupee|charges|rate\b|महंगा|छूट|कीमत|फीस|कितन/
const cb=/call ?back|call me|call kar|call tomorrow|call today|reception|speak to|talk to|कॉल|फोन/
const timing=/\b(today|tomorrow|aaj|kal|\d{1,2}\s*(am|pm)|baje)\b|कल|आज|बजे/
function priority(t){
 if(/^(stop|unsubscribe)$|\b(stop|unsubscribe|remove (my|me)|never (call|contact)|do not (call|contact)|dont (call|contact)|opt out|dnd|no more calls|no further contact|dobara (phone|call) (mat|nahi)|call mat|phone mat|mat (call|karna)|band karo)\b|कॉल मत|फोन मत|मत करना|बंद कर/.test(t) && !/^(stop speaking|stop talking)$/.test(t))return 'opt_out'
 if(thirdParty.test(t)||/wrong (number|person)|galat|गलत नंबर|not (him|her)|isnt me|not me/.test(t))return 'wrong_number'
 if(/already (paid|renewed)|paid already|i paid|payment (ho|kar)|renew (kar|ho)|paise de|भुगतान कर|कर दिया|पैसे दे/.test(t)&& !no.test(t))return 'payment_review'
 if(/cancel (my |the )?(call|request)|callback cancel|कॉल रद्द/.test(t))return 'cancelled'
}
export function slot(input,now=Date.now()){
 let t=clean(input).replace(/\bi am\b/g,'i').replace(/[०-९]/g,x=>String('०१२३४५६७८९'.indexOf(x)))
 if(/day after|parso|परसों|yesterday|tonight|next week| or | या |utc|pst|gmt|est\b/.test(t))return null
 const day=/(tomorrow|\bkal\b|कल)/.test(t),today=/(today|\baaj\b|आज)/.test(t)
 if(day===today)return null
 const am=/morning|subah|सुबह|\bam\b|\dam\b/.test(t),pm=/evening|afternoon|shaam|sham|दोपहर|शाम|\bpm\b|\dpm\b/.test(t)
 if(am===pm)return null
 const words=['','one ek एक','two do दो','three teen तीन','four chaar char चार','five paanch panch पांच पाँच','six chhe che छह छः','seven saat सात','eight aath आठ','nine nau नौ','ten das दस','eleven gyarah ग्यारह','twelve barah बारह']
 words.slice(1).forEach((w,i)=>{for(const a of w.split(' '))t=t.replace(new RegExp('(^| )'+a+'(?= |$)','g'),'$1'+(i+1))})
 const match=t.match(/\d+(?::\d+)?/g)
 if(match?.length!==1||!/^([1-9]|0[1-9]|1[0-2])(:[0-5]\d)?$/.test(match[0])||/half|quarter|saadhe|sawa|साढ़े|से पहले|around|maybe|before|after|लगभग/.test(t))return null
 const [h,min='00']=match[0].split(':')
 const d=india(now);d.setUTCDate(d.getUTCDate()+Number(day));d.setUTCHours(+h%12+(pm?12:0),+min,0,0)
 const at=d.getTime()-330*60000
 return at>now?{at,label:date(+day,now)+' at '+(+h)+':'+min+(pm?' PM':' AM')+' IST'}:null
}
export function finish(s,outcome='unclear',now=Date.now()){
 s.step='done';s.outcome=outcome;s.ended=now
 if(outcome!=='callback_requested'){delete s.slot;delete s.confirmed;s.wa=outcome==='opt_out'?'No':'Unknown'}
 return s
}
export function answer(s,input,now=Date.now()){
 if(s.outcome||!input.trim())return
 const t=clean(input), prev=s.step
 s.lines.push({role:'user',text:input.trim()})
 if(/english|अंग्रेजी/.test(t))s.lang='en'
 else if(/hindi|[\u0900-\u097f]/.test(t))s.lang='hi'
 else if(/\b(haan|ji|mujhe|baje|kal|main|kya|kar|pe|milega|nahi)\b/.test(t))s.lang='mix'
 else if(/\b(yes|no|please|how|what|can|my|i|tomorrow|today|ok|correct)\b/.test(t))s.lang='en'
 const say=(a,b,c)=>s.lang==='hi'?c:s.lang==='mix'?b:a
 const send=(next,msg,outcome)=>{
   s.lines.push({role:'assistant',text:msg})
   if(next!==prev)s.tries=0
   s.step=next
   if(outcome)finish(s,outcome,now)
   return msg
 }
 const end=(o,msg)=>send('done',msg,o)
 const thanks=say('Thank you. Have a good day.','Thank you, have a great day!','Thank you, आपका दिन अच्छा रहे!')
 const clarify=msg=>++s.tries>=2?end('unclear',say('I’m still unsure, so I’ll leave it here. Thank you.','Maaf kijiye, clear nahi hua. Dhanyavaad.','माफ़ कीजिए, समझ नहीं आया। धन्यवाद।')):send(prev,msg)
 const flag=priority(t),neg=no.test(t),ok=yes.test(t)&&!neg&&!/maybe|unsure|but|wrong|not sure|only if|shayad|शायद/.test(t)
 if(flag==='opt_out')return end(flag,say('Understood. No further contact. Goodbye.','Samajh gayi. Aage contact nahi hoga.','समझ गई। आगे संपर्क नहीं होगा।'))
 if(flag==='wrong_number'||prev==='identity'&&/^(not (rahul|aditya|asha|karan|rohan)|wrong person)/.test(t)||prev==='identity'&&(neg&&!busy.test(t)&&!/(not sure|maybe)/.test(t)||/(this is|i am|main) (rahul|aditya|asha|karan|rohan)/.test(t)&&!t.includes(s.vars.member_name.toLowerCase())))return end('wrong_number',say('Sorry for the mix-up. Goodbye.','Maaf kijiye, galat number lag gaya.','माफ़ कीजिए, गलत नंबर लग गया।'))
 if(flag==='cancelled'||prev!=='whatsapp'&&t==='cancel')return end('cancelled',say('Understood. No callback.','Theek hai, callback nahi.','ठीक है, कोई कॉल नहीं।'))
 if(flag==='payment_review')return end(flag,say('Reception needs to verify the payment. Thank you.','Payment reception se verify karna hoga. Dhanyavaad.','भुगतान की पुष्टि रिसेप्शन से करनी होगी। धन्यवाद।'))
 if(busy.test(t)&&!(prev!=='identity'&&cb.test(t)&&(!no.test(t)||/not now.*call me/.test(t))))return end('busy',say('Of course, I’ll let you go. Thank you.','Theek hai, abhi disturb nahi karungi.','ठीक है, अभी परेशान नहीं करूँगी।'))
 if(/not interested|interested nahi|no thanks|no thank you|nahi chahiye|रुचि नहीं/.test(t)&&prev!=='whatsapp')return end('declined',thanks)
 const id=say('Am I speaking with '+s.vars.member_name+'?','Kya aap '+s.vars.member_name+' hain?','क्या आप '+s.vars.member_name+' हैं?')
 const convenient='Hi '+s.vars.member_name+say(', I’m Priya, the AI receptionist at Udaan Fitness. Is now a good time?',', main Priya bol rahi hoon, Udaan Fitness ki AI receptionist. Abhi baat kar sakte hain?',', मैं Priya बोल रही हूँ, Udaan Fitness की AI receptionist. अभी बात कर सकते हैं?')
 if(/are you (an? )?(ai|robot|bot)|who is (this|speaking)|kaun bol|कौन बोल|are you real|real person/.test(t))return send(prev,say('I’m Priya, Udaan Fitness’s AI receptionist. ','Main Priya hoon, Udaan Fitness ki AI receptionist. ','मैं Priya हूँ, Udaan Fitness की AI receptionist. ')+(prev==='identity'?id:prev==='permission'?'Is now a good time?':''))
 const reminder=say('Your membership ends on '+s.vars.expiry_date+'. Is that date clear?','Aapki membership '+s.vars.expiry_date+' ko khatam hogi. Date clear hai?', 'आपकी membership '+s.vars.expiry_date+' को खत्म होगी। Date clear है?')
 if(prev==='identity'){
  if(/yes (who|why|what)|not sure|maybe|not available|who is this/.test(t))return clarify(id)
  const first=s.vars.member_name.toLowerCase()
  return ok||!neg&&(t==='this is '+first||t==='i am '+first||t.startsWith('main '+first+' '))?send('permission',convenient):clarify(id)
 }
 if(prev==='permission'&&!(busy.test(t)&&cb.test(t)&&(!neg||/not now.*call me/.test(t)))){
  if(/not sure|maybe|who is this/.test(t))return clarify(convenient)
  if(neg)return end('declined',thanks)
  if(ok&&/discount|offer|छूट/.test(t)){s.concern='Discount';return send('offer',say('I have no verified discount. Would you like reception to call?','Koi discount confirm nahi hai. Staff ka callback chahiye?','Discount confirm नहीं है। Callback चाहिए?'))}
  if(ok){const response=consult(s,t,send,end,thanks);if(response)return response}
  return ok||/^(you can speak|go on|abhi baat kar sakte hain)$/.test(t)?send('reminder',reminder):clarify(convenient)
 }
 const wa=say('Once reception confirms the time, may they send just that confirmation on WhatsApp?','Reception time confirm kare toh sirf confirmation WhatsApp pe bhej sakte hain?','समय तय होने पर क्या सिर्फ़ पुष्टि के लिए व्हाट्सऐप कर सकते हैं?')
 const askTime=say('What day and time would you prefer? For example, tomorrow at 5 PM, India time.','Kaunsa din aur time? Jaise kal shaam 5 baje, India time.','कौन सा दिन और समय? जैसे कल शाम पाँच बजे, भारतीय समय।')
 const request=()=>end('callback_requested',say('Reception still needs to confirm your request. Thank you.','Request abhi reception se confirm honi baaki hai. Dhanyavaad.','आपके अनुरोध की पुष्टि रिसेप्शन से बाकी है। धन्यवाद।'))
 if(price.test(t))s.concern=/discount|offer|छूट/.test(t)?'Discount':'Price'
 if(prev==='whatsapp'&&!timing.test(t)){
   if(neg||ok&&!/only call|call only|phone only|sirf call|सिर्फ कॉल/.test(t)){s.wa=neg?'No':'Yes';return request()}
   if(++s.tries>=2)return request()
   return send(prev,wa)
 }
 if(prev==='confirm'&&ok&&(!timing.test(t)&&!/\d|instead|actually|change|different/.test(t)||t.includes(s.slot.label.toLowerCase()))){
   if(s.slot.at<=now){delete s.slot;return send('time',askTime)}
   s.confirmed=true;return send('whatsapp',wa)
 }
 if(['reminder','explore','offer','visit'].includes(prev)){
  const response=consult(s,t,send,end,thanks)
  if(response)return response
 }
 if(prev==='confirm'||prev==='time'||prev==='whatsapp'||(cb.test(t)||timing.test(t))&&(!neg||/not now.*call me/.test(t))){
   if(neg&&!timing.test(t)&&prev!=='confirm'&&!/not now.*call me/.test(t))return end('declined',thanks)
   delete s.confirmed;delete s.slot
   const when=slot(t,now)
   if(!when)return prev==='time'?clarify(askTime):send('time',askTime)
   s.slot=when
   return send('confirm',when.label+say('. Is that correct?','. Sahi hai?','। सही है?'))
 }
 if(price.test(t)||/refund|trainer|medical|health|freeze|address|hours|timings|plan|दाम|ट्रेनर/.test(t)){
   s.concern||='Staff question'
   return send('offer',say('Only reception can confirm that. Would you like a staff callback?','Ye reception hi confirm kar sakta hai. Staff ka callback chahiye?','इसकी पुष्टि रिसेप्शन ही कर सकता है। क्या आप उनसे कॉल चाहेंगे?'))
 }
 if(/\?|\b(what|how|where|can i|is there|kya)\b/.test(input.toLowerCase())&&!/expiry|repeat|english|hindi|date/.test(t))return send('offer',say('I don’t have a verified answer. Would you like reception to call?','Ye reception hi confirm kar sakta hai. Callback chahiye?','ये reception ही confirm करेगा। Callback चाहिए?'))
 if(prev==='offer'&&ok)return send('time',askTime)
 if(/repeat|again|expiry|when|english|hindi|dobara|tarikh|कब|तारीख|दोबारा/.test(t))return send('reminder',reminder)
 if(neg)return end('declined',thanks)
 if(ok||/clear|understood|thank|got it|samajh|धन्यवाद/.test(t))return end('acknowledged',thanks)
 return clarify(prev==='offer'?say('Would you like a call from reception?','Reception ka call chahiye?','रिसेप्शन से कॉल चाहिए?'):reminder)
}
export function reviewLive(s,lines,runId,now=Date.now()){
 s.lines=lines.filter(l=>!l.interim&&l.text).map(({role,text,interrupted})=>({role,text,interrupted}))
 s.runId=runId;s.mode='Bolna'
 const replies=s.lines.filter(l=>l.role==='user').map(l=>clean(l.text))
 const flags=replies.map(priority)
 if(replies.some(t=>price.test(t)))s.concern='Pricing question'
 // Never infer an agreed callback or WhatsApp permission from a short answer.
 const hold=['opt_out','wrong_number','payment_review','cancelled'].find(f=>flags.includes(f))
 const last=replies.at(-1)||''
 const request=replies.some(t=>cb.test(t)||/trial|visit|ट्रायल/.test(t))
 let result='unclear'
 if(!request&&/^(no thanks|not interested|i am not interested|interested nahi|नहीं चाहिए)$/.test(last))result='declined'
 else if(!request&&busy.test(last))result='busy'
 else if(!request&&/^(yes clear|yes it is clear|date clear hai|समझ गया|date is clear|yes the date is clear)$/.test(last))result='acknowledged'
 return finish(s,hold||result,now)
}
export function recordReview(history,r,outcome,when,consent,confirmed,now=Date.now()){
 if(!confirmed||r.mode!=='Bolna'||r.outcome!=='unclear'||!r.lines.some(l=>l.role==='user')||!history.includes(r))throw Error('Check the voice transcript first.')
 if(!['callback_requested','acknowledged','declined','busy','payment_review','wrong_number','opt_out','cancelled'].includes(outcome))throw Error('Choose a result.')
 if(outcome==='callback_requested'){
  if(history.some(x=>x.mid===r.mid&&(['opt_out','wrong_number','payment_review'].includes(x.outcome)||x.started>r.started)))throw Error('A newer session or contact restriction prevents this callback.')
  const at=Date.parse(when+':00+05:30')
  if(!Number.isFinite(at)||at<=now)throw Error('Enter a future date and time in India.')
  const d=india(at)
  const label=date(0,at)+' at '+(d.getUTCHours()%12||12)+':'+String(d.getUTCMinutes()).padStart(2,'0')+(d.getUTCHours()>=12?' PM':' AM')+' IST'
  r.slot={at,label};r.confirmed=true;r.wa=consent?'Yes':'No'
 }
 r.reviewed=true
 finish(r,outcome,r.ended)
 save(history.filter(x=>x!==r),r)
}
export function save(history,s){
 if(!s.outcome||history.some(x=>x.id===s.id || (s.runId&&x.runId===s.runId)))return history
 if(['opt_out','wrong_number','cancelled','payment_review','callback_requested'].includes(s.outcome)){
  for(const r of history) if(r.mid===s.mid&&r.outcome==='callback_requested'&&!r.revoked){
   r.revoked=true;r.wa='No';r.approved=false
  }
 }
 return [s,...history]
}
export function preview(r){
 if(!r.approved||r.revoked||r.wa!=='Yes'||!r.confirmed||r.outcome!=='callback_requested')return ''
 return 'Hi '+r.vars.member_name+', Udaan Fitness reception has confirmed your requested callback for '+r.slot.label+'.'
}
export function suggestions(s){
 return ({
  identity:['Yes, speaking','Haan, main '+s.vars.member_name+' bol raha hoon','Wrong number'],
  permission:['Haan ji, boliye','Yes, go ahead','I’m busy'],
  explore:['I want to lose weight','I prefer evenings','Can I try a trial session?','Thanks'],
  visit:['Tomorrow evening at 6 PM','Saturday morning','No thanks'],
  reminder:['Repeat in English','Annual plan pe discount milega?','Already paid','Yes, clear'],
  offer:['Kal shaam 5 baje','Yes, call me','No thanks'],
  time:['Tomorrow at 5 PM','Kal shaam 6 baje','Cancel'],
  confirm:['Yes, correct','Actually, tomorrow at 6 PM','Cancel'],
  whatsapp:['Yes, confirmation only','No WhatsApp','Stop contacting me']
 })[s.step]||[]
}
