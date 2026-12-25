// Only sample customer lines are scripted. Priya uses the same turn engine as typed practice.
export const scenarios=[
 ['Expiry reminder','Yes, speaking','Haan ji, boliye','Annual plan pe discount milega?','Kal shaam 5 baje','Yes, correct','Yes, confirmation only'],
 ['Interested','Yes, speaking','Haan, monthly membership ke charges kya hain?','I am interested in a monthly plan. My goal is weight loss.','I prefer evening workouts','I would like a trial tomorrow evening','Thanks'],
 ['Price-sensitive','Haan ji','Haan ji, boliye','My budget is ₹2,500 per month','Quarterly plan please','Thanks'],
 ['Busy','Yes, speaking','I am busy, call me tomorrow at 6 PM','Yes, correct','No WhatsApp'],
 ['Not interested','Yes, speaking','Not interested'],
 ['Beginner','Yes, speaking','Yes, go ahead','I am a beginner, what facilities do you have?','Muscle gain','I prefer morning workouts','Thanks'],
 ['Discount','Haan ji','Haan ji, boliye','Koi discount milega?','No thanks'],
 ['Trial visit','Yes, speaking','Yes, go ahead','Can I try a trial session?','Tomorrow evening at 6 PM','Thanks'],
 ['Unsure','Yes, speaking','Yes, go ahead','I am confused about the plans','Monthly plan please','Thanks'],
 ['English','Yes, speaking','Yes, please speak English','What is the annual membership fee?','General fitness','I prefer evenings','Thanks'],
 ['Interruption','Haan ji','Haan ji, boliye','Wait, actually I want to know about monthly charges','Weight loss, mornings are not possible','I prefer evenings','Thanks']
]
export const labels={name:'Confirmed name',goal:'Fitness goal',plan:'Plan preference',workout:'Workout timing',budget:'Budget',questions:'Questions / concerns',interest:'Stated interest',visit:'Trial / visit',follow:'Callback preference'}
const topics={
 goal:/weight loss|lose weight|fat loss|reduce weight|muscle gain|build muscle|gain muscle|general fitness|stay fit|strength training|वजन कम|वज़न कम|मसल|फिटनेस गोल|वेट लॉस|muscle banana|wazan kam/i,
 plan:/monthly|quarterly|annual|yearly|three months|मंथली|सालाना|तिमाही/i,
 workout:/morning|evening|afternoon|night|weekend|subah|shaam|sham ko|सुबह|शाम|रात|work ?out|after work/i,
 budget:/budget|बजट|afford|can spend|can pay|up to ₹|under ₹|tak de sakta/i,
 questions:/[?？]|how much|what |when |discount|expensive|confused|concern|not sure|beginner|too costly|चिंता|दिक्कत|कितन|kitn|mahang|milega|charges|fees?\b/i,
 interest:/\b(interested|not interested|keen to join|ready to join|not keen|want to join|interested nahi|join karna hai)\b|दिलचस्पी|रुचि/i,
 visit:/\b(trial|visit|tour)\b|ट्रायल|विज़िट/i,
 follow:/\b(call ?back|call me|call kar|phone kar)\b|कॉल कर/i
}
export function evidence(s){
 const result={},name=s.vars?.member_name||''
 let previous=''
 for(const l of s.lines){
  if(l.interim||!l.text)continue
  if(l.role!=='user'){previous=l.interrupted?'':l.text;continue}
  const u=l.text.trim()
  const identity=name&&previous.toLowerCase().includes(name.toLowerCase())&&/speaking|baat|बात|are you|is this|क्या आप|kya aap/i.test(previous)
  if(identity&&/^(yes|haan|ha ji|speaking|this is |हाँ|हां|जी|main |i am )/i.test(u)&&!/(not|wrong|brother|father|sister|friend|no\b|nahi|नहीं|भाई|कौन|who|maybe)/i.test(u)&&
   (/^(yes|haan|ha ji|speaking|हाँ|हां|जी)([,.! ]*((ji|speaking|boliye|that.s me|please|बोलिए|जी)[,.! ]*)?)?$/i.test(u)||u.toLowerCase().includes(name.toLowerCase())))result.name=name
  const callback=topics.follow.test(u)||/call ?back|callback|preferred time|kaunsa din|day and time|कौन सा दिन|callback ke liye/i.test(previous)&&!topics.visit.test(previous)
  const visit=topics.visit.test(u)||topics.visit.test(previous)&&/tomorrow|today|\bkal\b|सुबह|शाम|कल|evening|morning|\d *[ap]m/i.test(u)&&!topics.follow.test(u)
  const question=/\?|^(how|what|can you|do you|is there|kya )|price|charges|kitn|fees?|discount|कितन/i.test(u)
  const add=(k,v=u)=>{if(!result[k])result[k]=[];if(!result[k].includes(v))result[k].push(v)}
  if(visit)add('visit')
  if(topics.follow.test(u)||callback&&/\d|tomorrow|today|kal|कल/i.test(u))add('follow')
  if(!callback&&!visit&&topics.workout.test(u)&&(!question||/prefer|workout|i can|i want|time nahi/i.test(u)))add('workout')
  if(topics.questions.test(u))add('questions')
  if(topics.goal.test(u)&&(!question||/my goal|want to|mera goal/i.test(u)))add('goal')
  if(topics.plan.test(u)&&!question&&!topics.budget.test(u)&&/prefer|choose|interested|please|want|looking for|chahiye|lena|चाहिए|पसंद|^(monthly|annual|quarterly|yearly)( plan)?[.!]?$/i.test(u))add('plan')
  if(topics.budget.test(u)&&/[\d०-९]|thousand|hazaar|हज़ार/i.test(u)&&!question)add('budget')
  if(topics.interest.test(u)&&!question)add('interest')
  previous=''
 }
 if(s.outcome==='wrong_number')delete result.name
 return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,Array.isArray(v)?v.join(' · '):v]))
}
export function summarize(r,status){
 const f=evidence(r)
 const bits=[status]
 if(!r.lines.some(l=>l.role==='user'&&!l.interim))bits.push('No client words captured')
 const used=new Set()
 for(const k of ['goal','plan','budget','workout','interest','visit','questions','follow']){
  if(f[k]&&!used.has(f[k])){bits.push(labels[k]+' — “'+f[k]+'”');used.add(f[k])}
 }
 if(r.confirmed&&!r.revoked&&r.slot)bits.push('Requested callback — '+r.slot.label)
 return bits.join('  •  ')
}
export function consult(s,t,send,end,thanks){
 const mix=s.lang!=='en',choose=(en,hi)=>mix?hi:en
 const work=topics.workout.test(t)
 const askGoal=choose('What’s your fitness goal?','Aapka fitness goal kya hai?')
 const facts=evidence(s)
 const more=facts.goal?choose('Would you like to discuss a visit?','Visit ke baare mein baat karein?'):askGoal
 if(/^(no thanks|thanks|thank you|that.s all|thats all|bas|धन्यवाद)\b/.test(t)&&s.step!=='whatsapp')return end(s.visit?'visit_requested':'acknowledged',thanks)
 if(topics.follow.test(t))return
 if(/discount|offer|छूट|डिस्काउंट/.test(t))return
 if(topics.visit.test(t)&&!/no trial|no visit|dont want|not interested|nahi chahiye/.test(t)){
  if(/tomorrow|today|\bkal\b|weekend|कल|आज|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i.test(t)){
    s.visit=true
    return send('explore',choose('Reception needs to check that visit time. Nothing is booked. Any other questions?','Visit ka time reception se confirm hoga. Abhi booking nahi hui. Aur kuch poochna hai?'))
  }
  return send('visit',choose('Reception can check availability. When would you like to visit?','Availability reception confirm karega. Aap kab aana prefer karenge?'))
 }
 if(s.step==='visit'&&/tomorrow|today|\bkal\b|weekend|कल|आज|\d|morning|evening|saturday|sunday/.test(t)){
  s.visit=true
  return send('explore',choose('Got it. Reception still needs to confirm that visit. Anything else?','Theek hai. Visit ka time reception confirm karega. Aur kuch?'))
 }
 if(/beginner|facilities|equipment|new to the gym|पहली बार/.test(t))
  return send('explore',choose('We have cardio and strength equipment, plus a beginner orientation. ','Cardio aur strength equipment hain. Beginners ke liye orientation bhi hai. ')+more)
 if(/confused|unsure|not sure|समझ नहीं/.test(t))
  return send('explore',choose('Monthly gives flexibility. Quarterly costs less per month. Which matters more?','Monthly flexible hai, quarterly mein per month kam padta hai. Aap kya prefer karenge?'))
 if(/expensive|costly|mehenga|mahanga|महंगा/.test(t)&&!/\d/.test(t))
  return send('explore',choose('I understand. What monthly budget works for you?','Samajh gayi. Monthly budget kitna comfortable rahega?'))
 if(topics.budget.test(t)){
  const amount=Number(t.replaceAll(',','').match(/\d{3,6}/)?.[0])
  if(!amount||!/(per month|monthly|a month|mahine|महीने)/.test(t))return send('explore',choose('What amount works per month?','Per month kitna comfortable rahega?'))
  const line=amount>=3000?'Monthly is ₹3,000.':amount>=2500?'Quarterly is ₹7,500 upfront, ₹2,500 per month.':amount>=2000?'Annual is ₹24,000 upfront, ₹2,000 per month.':choose('Our lowest monthly equivalent is ₹2,000 on the annual plan.','Annual plan ka monthly average ₹2,000 hai.')
  return send('explore',choose('Demo rates — ','Demo rates mein, ')+line+' '+choose('Would that work for you?','Ye aapke liye theek rahega?'))
 }
 if(topics.goal.test(t)&&!/price|charge|fee|कितन/.test(t)){
  const g=/muscle|मसल/.test(t)?'muscle gain':/weight|fat loss|वजन|वेट/.test(t)?'weight loss':'fitness'
  if(/not |dont |no |nahi|नहीं/.test(t)&&!work)return send('explore',askGoal)
  if(work&&/not |dont |no |nahi|नहीं/.test(t))return send('explore',choose('Got it. What other time works for you?','Samajh gayi. Koi aur time convenient rahega?'))
  return send('explore',choose('Got it, '+g+'. ','Achha, '+g+'. ')+(facts.workout?choose('Would you like a trial?','Trial mein interest hai?'):choose('When do you prefer to work out?','Workout ke liye kaunsa time convenient hai?')))
 }
 if(work&&!/hours|open|timings|tomorrow|today|\bkal\b|\d *[ap]m|बजे/.test(t))return send('explore',choose('Thanks for sharing. Would you like to visit first?','Achha, samajh gayi. Pehle gym visit karna chahenge?'))
 if(topics.plan.test(t)||/membership (price|cost|fee|charges)|plans|pricing/.test(t)){
  const rate=/quarter|तिमाही/.test(t)?'₹7,500 for three months':/annual|yearly|सालाना/.test(t)?'₹24,000 for a year':/monthly|मंथली/.test(t)?'₹3,000 for one month':'₹3,000 monthly, ₹7,500 quarterly or ₹24,000 annually'
  return send('explore',choose('Our demo rate is ','Demo pricing hai ')+rate+'. '+more)
 }
 if(topics.interest.test(t))return send('explore',more)
 if(s.step==='explore'&&/^(yes|haan|ji|ok|हाँ|जी)$/.test(t)&&/trial|visit/i.test(s.lines.at(-2)?.text||''))return send('visit',choose('When would you like to visit?','Aap kab aana prefer karenge?'))
 if(s.step==='explore'&&/^(yes|haan|ji|ok|हाँ|जी)$/.test(t))return send('explore',choose('What would you like to do next?','Aap next kya karna chahenge?'))
 if(s.step==='explore'&&/^(no|nahi|नहीं)$/.test(t))return end(s.visit?'visit_requested':'acknowledged',thanks)
}
