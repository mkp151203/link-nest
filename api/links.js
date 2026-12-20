const {timingSafeEqual}=require('node:crypto')
const key='linknest:directory'
const validName=n=>typeof n==='string' && n.trim() && n.length<=100
function validLink(link){
 if(!validName(link?.name)||typeof link.url!=='string')return false
 try{
  const u=new URL(link.url)
  return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password
 }catch{return false}
}
async function redis(...command){
 const env=process.env
 const response=await fetch(env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL,{
  method:'POST',headers:{Authorization:'Bearer '+(env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN),'Content-Type':'application/json'},
  body:JSON.stringify(command),signal:AbortSignal.timeout(7000)
 })
 const reply=await response.json()
 if(!response.ok||reply.error||!('result' in reply))throw Error()
 return reply.result
}
// Compare and save in one Redis operation so stale tabs cannot overwrite changes.
const save=`
local current=redis.call('GET',KEYS[1])
local version=0
if current then version=cjson.decode(current).version end
if version~=tonumber(ARGV[1]) then return 0 end
redis.call('SET',KEYS[1],ARGV[2])
return 1`
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 try{
  if(req.method==='GET'){
   const value=await redis('GET',key)
   return res.json(value?JSON.parse(value):{version:0,data:[]})
  }
  if(!['POST','PUT'].includes(req.method))return res.status(405).end()
  const secret=process.env.ADMIN_PASSWORD
  const expected=Buffer.from('Bearer '+secret),actual=Buffer.from(req.headers.authorization||'')
  if(!secret||actual.length!==expected.length||!timingSafeEqual(actual,expected))return res.status(401).end()
  if(req.method==='POST')return res.status(204).end()
  const {version,data,teams=[]}=req.body||{}
  if(!Array.isArray(teams)||!teams.every(validName)||new Set(teams).size!==teams.length)return res.status(400).end()
  const allowed=new Set([...teams,'',undefined])
  if(!Number.isSafeInteger(version)||!Array.isArray(data)||!data.every(g=>allowed.has(g?.team))||!data.every(g=>Array.isArray(g?.links)?validName(g.name)&&g.links.every(validLink):g?.links===undefined&&validLink(g)))return res.status(400).end()
  const document=JSON.stringify({version:version+1,data,teams})
  if(Buffer.byteLength(document)>500000)return res.status(413).end()
  const ok=await redis('EVAL',save,1,key,version,document)
  return res.status(ok?204:409).end()
 }catch{return res.status(503).json({error:'Storage unavailable'})}
}
