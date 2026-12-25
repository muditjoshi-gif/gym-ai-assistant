import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
const port=4178,host='127.0.0.1',url='http://'+host+':'+port+'/'
const types={'/coach.mjs':'text/javascript','/voice.mjs':'text/javascript','/upgrade.css':'text/css','/':'text/html','/style.css':'text/css','/members.mjs':'text/javascript','/flow.mjs':'text/javascript','/app.mjs':'text/javascript','/Priya.txt':'text/plain'}
const server=createServer(async(req,res)=>{
 if(req.headers.host!==host+':'+port||req.method!=='GET'||!Object.hasOwn(types,req.url)){res.writeHead(404);res.end();return}
 try{
 const file=await readFile(new URL('.'+(req.url==='/'?'/index.html':req.url),import.meta.url))
 res.writeHead(200,{'Content-Type':types[req.url]+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self' https://cdn.jsdelivr.net/gh/bolna-ai/web-call@v3.2.0/dist/bolna-web-call.min.js; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.bolna.ai https://*.bolna.ai wss:; img-src 'self' data:; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
 res.end(file)
 }catch{res.writeHead(500);res.end('Missing application file')}
})
function open(){console.log('Udaan Fitness   '+url+'   Keep this window open.');if(process.argv.includes('--open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})}
server.on('error',async err=>{
 if(err.code==='EADDRINUSE'&&(await (await fetch(url)).text()).includes('Udaan Fitness · Priya'))open()
 else throw err
})
server.listen(port,host,open)
