let teams=[]
const snapshot=()=>structuredClone({data,teams})

function editTeam(old){
 const dialog=$('teamDialog'),input=$('teamName')
 $('teamTitle').textContent=old?'Edit group':'New group'
 input.value=old||''
 input.setCustomValidity('')
 input.oninput=()=>input.setCustomValidity('')
 $('deleteTeam').hidden=!old
 function apply(name){
  const previous=snapshot()
  if(!old)teams.push(name)
  else{
   if(openTeams.delete(old)&&name)openTeams.add(name)
   teams.splice(teams.indexOf(old),1,...(name?[name]:[]))
   for(const entry of data)if(entry.team===old)entry.team=name
  }
  dialog.close()
  persist(previous)
 }
 $('deleteTeam').onclick=()=>{
  if(confirm('Remove this group? All its folders and links will move to Ungrouped.'))apply('')
 }
 $('teamForm').onsubmit=e=>{
  e.preventDefault()
  const name=input.value.trim(),key=name.toLowerCase()
  if(!name||key==='ungrouped'||teams.some(t=>t!==old&&t.toLowerCase()===key)){
   input.setCustomValidity('Enter a unique group name other than Ungrouped.')
   return input.reportValidity()
  }
  apply(name)
 }
 dialog.showModal()
}
const openTeams=new Set()
function teamPanel(name,index,searching){
 const contents=document.createElement('div')
 contents.id='team-contents-'+index
 const panel=document.createElement('div')
 panel.className='team'
 panel.dataset.team=name
 if(teams.length){
  const header=document.createElement('div')
  header.className='row teamTitle'
  const title=document.createElement('h2')
  const toggle=document.createElement('button')
  toggle.className='teamToggle'
  toggle.innerHTML=icon('chevron')
  toggle.append(name||'Ungrouped')
  toggle.setAttribute('aria-controls',contents.id)
  function expand(open){
   contents.hidden=!open
   toggle.setAttribute('aria-expanded',open)
  }
  expand(searching||openTeams.has(name))
  toggle.onclick=()=>{
   expand(contents.hidden)
   if(!searching)contents.hidden?openTeams.delete(name):openTeams.add(name)
  }
  title.append(toggle)
  header.append(title)
  if(password&&name)header.append(action('dots','Edit group '+name,()=>editTeam(name)))
  panel.append(header)
 }
 panel.append(contents)
 return panel
}

async function moveEntry(item,team,anchor,after){
 if(item===anchor)return
 const previous=snapshot()
 data.splice(data.indexOf(item),1)
 item.team=team
 const index=anchor?data.indexOf(anchor)+Number(after):data.length
 data.splice(index,0,item)
 await persist(previous)
}

function dragHandle(item,section){
 const handle=action('grip','Drag to move '+item.name+' or use arrow keys',()=>{})
 handle.classList.add('grip')
 handle.onkeydown=async e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  const siblings=data.filter(d=>(d.team||'')===(item.team||''))
  const down=e.key==='ArrowDown'
  const anchor=siblings[siblings.indexOf(item)+(down?1:-1)]
  if(!anchor)return
  await moveEntry(item,item.team||'',anchor,down)
  document.querySelector('section[data-index="'+data.indexOf(item)+'"] .grip')?.focus()
 }
 handle.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  handle.setPointerCapture(e.pointerId)
  let target,frame,x=e.clientX,y=e.clientY
  function highlight(){
   target?.node.classList.remove('before','after','drop')
   target=null
   const hit=document.elementFromPoint(x,y)
   const panel=hit?.closest('.team')
   if(!panel)return
   const row=hit.closest('section')
   if(row===section)return
   const box=row?.getBoundingClientRect()
   const after=box&&y>box.top+box.height/2
   target={node:row||panel,team:panel.dataset.team,anchor:row&&data[row.dataset.index],after}
   target.node.classList.add(row?(after?'after':'before'):'drop')
  }
  function scroll(){
   const dy=y<50?-12:y>innerHeight-50?12:0
   if(dy){window.scrollBy(0,dy);highlight()}
   frame=requestAnimationFrame(scroll)
  }
  handle.onpointermove=event=>{
   x=event.clientX;y=event.clientY
   if(!frame&&Math.hypot(x-e.clientX,y-e.clientY)<5)return
   if(!frame){section.classList.add('moving');scroll()}
   highlight()
  }
  function finish(event){
   cancelAnimationFrame(frame)
   section.classList.remove('moving')
   target?.node.classList.remove('before','after','drop')
   handle.onpointermove=handle.onpointerup=handle.onlostpointercapture=null
   if(event.type==='pointerup'&&target)moveEntry(item,target.team,target.anchor,target.after)
  }
  handle.onpointerup=handle.onlostpointercapture=finish
 }
 return handle
}
