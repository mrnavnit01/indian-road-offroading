import {createServer} from 'node:http'
import {randomInt,randomUUID} from 'node:crypto'
import {WebSocketServer,WebSocket} from 'ws'
const http=createServer((_,res)=>res.end('Rampur rooms online'))
const server=new WebSocketServer({server:http,maxPayload:2048,perMessageDeflate:false})
const rooms=new Map(),alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function code(){
 let value=''
 do {value='';for(let i=0;i<4;i++)value+=alphabet[randomInt(alphabet.length)]}while(rooms.has(value))
 return value
}
function send(client,obj){
 if(client.readyState===WebSocket.OPEN&&client.bufferedAmount<32768)client.send(JSON.stringify(obj))
}
function relay(client,obj){
 const data=JSON.stringify(obj)
 for(const peer of client.room??[])if(peer!==client&&peer.readyState===WebSocket.OPEN&&peer.bufferedAmount<32768)peer.send(data)
}
const clean=(s,n)=>String(s??'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,n)
server.on('connection',c=>{
 c.id=randomUUID();c.alive=true;c.count=0;c.last=Date.now()
 const expire=setTimeout(()=>{if(!c.room)c.close(1008)},12000)
 c.on('error',()=>c.terminate())
 c.on('pong',()=>{c.alive=true})
 c.on('message',(data,binary)=>{
  if(binary)return
  const t=Date.now()
  if(t-c.last>=1000){c.last=t;c.count=0}
  if(++c.count>38)return c.close(1008)
  let m
  try{m=JSON.parse(data.toString())}catch{return}
  if(!m||typeof m!=='object')return
  if(!c.room){
   if(m.type!=='create'&&m.type!=='join')return
   if(rooms.size>=500&&m.type==='create')return c.close(1008,'Server full')
   const key=m.type==='create'?code():clean(m.code,4).toUpperCase()
   const map=Number.isInteger(m.map)&&m.map>=0&&m.map<5?m.map:1
   if(m.type==='create'){const group=new Set();group.map=map;rooms.set(key,group)}
   const room=rooms.get(key)
   if(!room||room.size>=8)return c.close(1008,room?'Room full':'Unknown room')
   if(room.map!==map)return c.close(1008,'Choose the same map as host')
   clearTimeout(expire);c.name=clean(m.name,16)||'Driver';c.key=key;c.room=room
   room.add(c);send(c,{type:'room',code:key})
   for(const peer of room)if(peer.state)send(c,peer.state)
   return
  }
  if(m.type==='chat'&&Number.isInteger(m.index)&&m.index>=0&&m.index<5&&t-(c.chat||0)>900){
   c.chat=t;relay(c,{type:'chat',id:c.id,index:m.index});return
  }
  const v=m.v
  if(m.type!=='state'||!Array.isArray(v)||v.length!==13||!v.every(Number.isFinite))return
  if(!Number.isInteger(v[0])||v[0]<0||v[0]>35||Math.abs(v[1])>800||Math.abs(v[3])>800||Math.abs(v[2])>240||v.some(n=>Math.abs(n)>16777215))return
  c.state={type:'state',id:c.id,name:c.name,v,plate:clean(m.plate,16)}
  relay(c,c.state)
 })
 c.on('close',()=>{
  clearTimeout(expire)
  if(!c.room)return
  c.room.delete(c);relay(c,{type:'leave',id:c.id})
  if(!c.room.size)rooms.delete(c.key)
 })
})
setInterval(()=>{for(const c of server.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},25000).unref()
http.listen(Number(process.env.PORT||3001),'0.0.0.0')
