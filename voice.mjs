// Preflight uses only local audio levels. Release capture before Bolna opens its own track.
const $=id=>document.getElementById(id)
let cleanup,expiry=0,lastDevice=''
export const micReady=()=>Date.now()<expiry && $('device').value===lastDevice
export const audioSettings=()=>({echoCancellation:true,autoGainControl:true,noiseSuppression:true,...($('device').value?{deviceId:{exact:$('device').value}}:{})})
export function invalidate(msg='Check your mic before starting.'){
 expiry=0;cleanup?.();$('level').value=0;$('inputState').textContent=msg
}
export async function checkMic(redraw){
 invalidate('Allow the microphone, then say “Hello Priya” at your usual volume.')
 if(!navigator.mediaDevices?.getUserMedia){invalidate('Microphone access unavailable. Open the local link in Edge or Chrome.');return}
 const selected=$('device').value
 let stream,ctx,timer,dead=false
 const done=()=>{
  dead=true;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{});cleanup=null
  $('probe').disabled=false;$('device').disabled=false
 }
 cleanup=done
 $('probe').disabled=true;$('device').disabled=true
 try{
  ctx=new AudioContext()
  await ctx.resume()
  if(dead)return
  stream=await navigator.mediaDevices.getUserMedia({audio:audioSettings(),video:false})
  if(dead){stream.getTracks().forEach(t=>t.stop());return}
  const track=stream.getAudioTracks()[0],list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput')
  if(dead)return
  $('device').replaceChildren(new Option('Default microphone',''))
  list.forEach((d,i)=>{if(d.deviceId)$('device').add(new Option(d.label||'Mic '+(i+1),d.deviceId))})
  $('device').value=selected||track.getSettings().deviceId||''
  const source=ctx.createMediaStreamSource(stream),meter=ctx.createAnalyser()
  meter.fftSize=2048;source.connect(meter)
  const samples=new Float32Array(meter.fftSize)
  let hits=0
  const since=performance.now()
  $('inputState').textContent='Speak now • Say “Hello Priya” and watch the green bar.'
  timer=setInterval(()=>{
   if(dead)return
   meter.getFloatTimeDomainData(samples)
   const rms=Math.sqrt(samples.reduce((tot,v)=>tot+v*v,0)/samples.length)
   $('level').value=Math.min(1,rms*12)
   if(rms>0.009&&!track.muted&&track.readyState==='live')hits++
   if(hits>=5&&performance.now()-since>1000){
    lastDevice=$('device').value;expiry=Date.now()+300000
    $('inputState').textContent='Sound detected • Start the call and speak after the greeting.'
    done();redraw()
   }else if(performance.now()-since>=6500){
    invalidate('No sound detected. Unmute your headset, choose another input and check again. No credits used.');redraw()
   }
  },65)
 }catch(e){
  if(dead)return
  invalidate(({NotAllowedError:'Mic blocked. Allow microphone access in the address bar and Windows privacy settings.',NotFoundError:'No microphone found. Connect an input device.',NotReadableError:'Mic unavailable. Close other recording apps and try again.',OverconstrainedError:'Device unavailable. Choose the default microphone.'})[e.name]||'Could not test this input. Try Edge or Chrome.')
  redraw()
 }
}
export function playLine(l,lang,done){
 if(!window.speechSynthesis){done?.(false);return}
 const u=new SpeechSynthesisUtterance(l.text)
 const client=l.role==='user'
 const voices=speechSynthesis.getVoices().filter(v=>v.localService)
 const target=/[\u0900-\u097f]/.test(l.text)?'hi-IN':'en-IN'
 const same=voices.filter(v=>v.lang.toLowerCase()===target.toLowerCase())
 const pool=same.length?same:voices.filter(v=>v.lang.startsWith('en'))
 u.voice=pool.find(v=>client?/ravi|david|mark|male\b/i.test(v.name)&&!/female/i.test(v.name):/heera|zira|kalpana|female/i.test(v.name))||pool[client?1:0]||pool[0]||null
 u.lang=u.voice?.lang||target;u.pitch=client?0.88:1.04;u.rate=client?1:0.96
 let finished=false
 const stop=ok=>{if(!finished){finished=true;done?.(ok)}}
 u.onend=()=>stop(true);u.onerror=()=>stop(false)
 speechSynthesis.speak(u)
}
