const test=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/links')
test('public reads, protected writes and stale saves',async t=>{
 let stored=null
 process.env.ADMIN_PASSWORD='test-only'
 t.mock.method(global,'fetch',async (_,options)=>{
  const [cmd,,,key,version,value]=JSON.parse(options.body)
  if(cmd==='GET')return Response.json({result:stored})
  if(cmd!=='EVAL'||key!=='linknest:directory')throw Error()
  if((JSON.parse(stored)?.version??0)!==version)return Response.json({result:0})
  stored=value
  return Response.json({result:1})
 })
 async function request(method,body,password=''){
  const response={code:200,setHeader(){},status(code){this.code=code;return this},end(){return this.code},json(value){return value}}
  return handler({method,body,headers:{authorization:'Bearer '+password}},response)
 }
 const doc={version:0,data:[{name:'Experience Catalogue',links:[{name:'Main',url:'https://example.org'}]}]}
 doc.data.push({name:'Standalone',url:'https://example.net',symbol:'star',color:2})
 assert.equal(await request('PUT',doc),401)
 doc.teams=["Design"]
 doc.data[0].team="Unknown"
 assert.equal(await request("PUT",doc,"test-only"),400)
 doc.data[0].team="Design"
 assert.equal(await request('POST',null,'test-only'),204)
 assert.equal(await request('PUT',doc,'test-only'),204)
 assert.equal(await request('PUT',doc,'test-only'),409)
 assert.deepEqual(await request('GET'),{...doc,version:1})
 doc.data[1].url='javascript:void(0)'
 assert.equal(await request('PUT',doc,'test-only'),400)
 doc.data.pop()
 doc.data[0].links[0].url='javascript:void(0)'
 assert.equal(await request('PUT',doc,'test-only'),400)
})
