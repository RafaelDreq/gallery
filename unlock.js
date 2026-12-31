const secret=location.hash.slice(1)
const cover=document.querySelector('#locked')
const encoder=new TextEncoder()
let key
async function openFile(path){
  const res=await fetch('./'+path,{referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('Missing file')
  const bytes=new Uint8Array(await res.arrayBuffer())
  return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:encoder.encode(path)},key,bytes.slice(12))
}
const cache=new Map()
async function loadImage(image){
  const path=image.dataset.photo
  if(!path)return
  if(!cache.has(path))cache.set(path,openFile(path).then(bytes=>URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))))
  try{image.src=await cache.get(path)}
  catch{cache.delete(path);image.alt='Image unavailable. Refresh to retry.'}
}
const lazy=new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    lazy.unobserve(entry.target)
    loadImage(entry.target)
  }
},{rootMargin:'550px'})
function images(node){
  if(node.nodeType!==1)return []
  return node.matches('img[data-photo]')?[node]:node.querySelectorAll('img[data-photo]')
}
let data
async function unlock(){
  if(!/^[A-Za-z0-9_-]{43}$/.test(secret))return
  const raw=Uint8Array.from(atob(secret.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
  key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
  data=JSON.parse(new TextDecoder().decode(await openFile('collection.bin')))
  new MutationObserver(changes=>{
    for(const c of changes){
      for(const node of c.removedNodes)for(const im of images(node))lazy.unobserve(im)
      for(const node of c.addedNodes)for(const im of images(node)){
        if(im.hasAttribute('src'))continue
        if(im.loading==='lazy')lazy.observe(im)
        else loadImage(im)
      }
    }
  }).observe(document.body,{childList:true,subtree:true})
  document.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(!a)return
    const to=a.getAttribute('href')
    if(to==='./'||to==='#work'||to==='#mast'){
      e.preventDefault()
      if(to==='#work')document.querySelector('#work').scrollIntoView()
      else window.scrollTo(0,0)
    }
  })
  await import('./app.js')
  document.body.classList.remove('waiting')
  cover.remove()
}
export function collection(){return data}
window.addEventListener('hashchange',()=>location.reload())
unlock().catch(()=>{cover.querySelector('p').textContent='Check the full link or try again later.'})
