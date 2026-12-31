import {collection} from './unlock.js'
import { bannerEligible, $, $$, icon, icons, img, esc, num, brand, openDialog, detailList, countryOptions, groupsByCountry, placeOf } from './shared.js'
let lib, slides=[], index=0, filter='', filtered=[], sequence=[], current=0
let list=false, zoomed=false, country=''
const hero=$('#hero'), gallery=$('#gallery'), viewer=$('#viewer'), about=$('#about'), contact=$('#contact')
icons()
const memberships=p=>lib.collections.filter(c=>p.collections.includes(c.id)).map(c=>c.name).join(', ')
function taken(p) {
  const stamp=p.capture?.taken
  if (!stamp || stamp.slice(0,4)!==p.year) return p.year
  const date=new Date(stamp.slice(0,10)+'T12:00:00Z')
  if (Number.isNaN(date.valueOf())) return p.year
  return date.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
}
function photo(p,size='small',lazy=false) {
  return '<img data-photo="'+img(p,size)+'" width="'+p.width+'" height="'+p.height+'" alt="'+esc(p.alt||memberships(p)||'Photograph')+'" '+(lazy?'loading="lazy"':'')+'>'
}
function feature(delta=0) {
  if (!slides.length) return
  index=(index+slides.length+delta)%slides.length
  const p=slides[index], area=$('#heroPhoto')
  area.ariaLabel='View featured photograph '+(index+1)
  const last=area.lastElementChild
  const image=new Image()
  image.alt=p.alt||memberships(p)||'Photograph'
  image.fetchPriority='high'
  image.style.objectPosition='50% '+p.focus+'%'
  image.onload=()=>{
    if (image!==area.lastElementChild) return
    image.classList.add('ready')
    setTimeout(()=>{if (last) last.remove()},650)
  }
  image.dataset.photo=img(p,'large')
  area.append(image)
  while (area.children.length>2) area.firstElementChild.remove()
  $('#place').innerHTML=[placeOf(p)?icon('pin',17)+esc(placeOf(p)):esc(memberships(p)),esc(taken(p))].filter(Boolean).join('<i></i>')
  $('#position').textContent=num(index+1)
  $('#total').textContent=num(slides.length)
  $('.bar span').style.width=((index+1)*100/slides.length)+'%'
  $('.pager').hidden=slides.length<2
}
function render() {
  const matching=lib.photos.filter(p=>!filter||p.collections.includes(filter))
  const options=groupsByCountry(lib.collections.find(c=>c.id===filter))?countryOptions(matching):[]
  const countries=$('#countries')
  countries.hidden=!options.length
  if(!options.some(([name])=>name===country)) country=''
  const restoreFocus=countries.contains(document.activeElement)
  countries.innerHTML=[['',matching.length],...options].map(([name,n])=>
    '<button data-country="'+esc(name)+'" aria-label="'+esc(name||'All countries')+'" aria-pressed="'+(country===name)+'">'+esc(name||'All countries')+' <small>'+n+'</small></button>').join('')
  if(restoreFocus) countries.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  filtered=country?matching.filter(p=>p.country===country):matching
  $('#amount').textContent=filtered.length
  for (const el of $$('.filters button')) el.setAttribute('aria-pressed',el.dataset.id===filter)
  $('#grid').setAttribute('aria-pressed',!list)
  $('#list').setAttribute('aria-pressed',list)
  gallery.classList.toggle('list',list)
  gallery.innerHTML=filtered.map((p,i)=>{
    const place=placeOf(p)
    const label='View photograph '+(i+1)+(p.alt?', '+p.alt:'')
    return '<button class="tile" data-index="'+i+'" aria-label="'+esc(label)+'"><span class="print">'+photo(p,'small',i>=6)+'</span>'+
      '<span class="tile-subject">'+esc(memberships(p))+'</span><span class="tile-meta">'+esc(place)+'</span>'+
      '<span class="tile-year">'+esc(taken(p))+'</span><span class="tile-icon">'+icon('external')+'</span></button>'
  }).join('') || '<p class="empty">No photographs on display yet.</p>'
  arrangeRows()
}
// Pick row breaks that keep heights close to the target, preserving capture order.
let previousWidth=0
function arrangeRows(){
  const width=gallery.clientWidth
  previousWidth=width
  if(list || !width || !filtered.length)return
  const gap=parseFloat(getComputedStyle(gallery).columnGap)
  const target=width<560?width*.59:width<960?width*.338:width*.246
  const ratios=filtered.map(p=>p.width/p.height)
  const tiles=$$('.tile',gallery)
  const cost=[],next=[]
  cost[tiles.length]=0
  for(let i=tiles.length-1;i>=0;i--){
    cost[i]=Infinity
    let sum=0
    for(let j=i;j<Math.min(i+7,tiles.length);j++){
      sum+=ratios[j]
      const height=(width-gap*(j-i))/sum
      const scale=height/target
      const score=(j===tiles.length-1 && scale>1?Math.min(.42,(scale-1)**2):Math.log(scale)**2)+cost[j+1]
      if(score<cost[i]){cost[i]=score;next[i]=j+1}
    }
  }
  const fragment=document.createDocumentFragment()
  for(let i=0;i<tiles.length;i=next[i]){
    const row=document.createElement('div')
    row.className='photo-row'
    for(let j=i;j<next[i];j++){
      tiles[j].style.flexGrow=ratios[j]
      tiles[j].style.maxWidth=i===tiles.length-1?target*1.4*ratios[j]+'px':''
      row.append(tiles[j])
    }
    fragment.append(row)
  }
  gallery.replaceChildren(fragment)
}
new ResizeObserver(()=>{if(previousWidth!==gallery.clientWidth)arrangeRows()}).observe(gallery)
function setZoom(value, point) {
  zoomed=value
  const canvas=$('#canvas')
  canvas.classList.toggle('zoomed',zoomed)
  const btn=$('#zoom')
  btn.ariaLabel=btn.title=zoomed?'Zoom out':'Zoom in'
  btn.innerHTML=icon(zoomed?'shrink':'zoom')
  if (zoomed) {
    const rect=canvas.getBoundingClientRect()
    const x=point?(point.clientX-rect.x)/rect.width:0.5
    const y=point?(point.clientY-rect.y)/rect.height:0.5
    canvas.scrollTo(canvas.scrollWidth*x-rect.width/2,canvas.scrollHeight*y-rect.height/2)
  } else canvas.scrollTo(0,0)
}
function details(show) {
  $('#notes').hidden=!show
  $('#details').setAttribute('aria-pressed',show)
}
function browse(delta) {
  setZoom(false)
  current=(current+delta+sequence.length)%sequence.length
  const p=sequence[current]
  $('#canvas').innerHTML=photo(p,'large')
  $('#page').textContent=num(current+1)+'   /   '+num(sequence.length)
  $('#previousPhoto').hidden=$('#nextPhoto').hidden=sequence.length===1
  const exposure=p.capture?.exposure && p.capture.summary===p.settings ?
    Object.entries(p.capture.exposure) : [['Exposure',p.settings]]
  const rows=[['Location',placeOf(p)],['Taken',taken(p)],['Camera',p.camera],['Lens',p.lens],...exposure]
  $('#notes').classList.toggle('full-exposure',exposure.length===4)
  $('#notes').innerHTML=(p.description?'<p>'+esc(p.description)+'</p>':'')+detailList(rows)+
    (p.source?'<a class="sample" href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">Sample by '+esc(p.credit)+' on Unsplash '+icon('external',14)+'</a>':'')
  $('#notes').scrollTop=0
}
function show(seq,i) {
  current=i
  sequence=seq
  details(true)
  browse(0)
  openDialog(viewer)
}
function swipe(el,move) {
  let start
  el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
  el.addEventListener('touchend',e=>{
    if (!start || (viewer.open && zoomed)) return
    const dx=e.changedTouches[0].clientX-start.clientX
    const dy=e.changedTouches[0].clientY-start.clientY
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx>0?-1:1)
    start=null
  },{passive:true})
}
function renderContact({name,email,phone}) {
  const international=phone?.replace(/[^+0-9]/g,'')
  const digits=international?.slice(1)
  const display=international?.match(/^\+40(7\d{2})(\d{3})(\d{3})$/)
  const local=display?'0'+display.slice(1).join(' '):phone
  const links=[]
  if(email)links.push(['mail','Email',email,'mailto:'+email])
  if(international){
    links.push(['phone','Call',local,'tel:'+international])
    links.push(['chat','WhatsApp',phone,'https://wa.me/'+digits])
  }
  $('#contactOpen').hidden=!links.length
  $('#contactHeading').textContent=name
  for (const container of $$('.contact-links')){
    container.hidden=!links.length
    container.innerHTML=links.map(([symbol,label,value,url])=>
      '<a href="'+esc(url)+'"'+(symbol==='chat'?' target="_blank" rel="noopener noreferrer"':'')+'>'+
      icon(symbol,20)+'<span><small>'+label+'</small>'+esc(value)+'</span>'+icon('external',16)+'</a>').join('')
  }
}
function setup(data) {
  lib=data
  const eligible=lib.photos.filter(p=>bannerEligible(p,lib.collections))
  slides=eligible.filter(p=>p.featured).sort((a,b)=>a.featured-b.featured)
  if (!slides.length) slides=eligible.slice(0,1)
  index=0
  document.title=lib.name+' — Photography'
  $('#hero h1').textContent=document.title
  $('#mast').classList.toggle('long-name',lib.name.length>9)
  $('.brand').innerHTML=brand(lib.name)+'<span class="wordmark">Photography</span>'
  $('#aboutTitle').textContent=lib.name
  $('#about p').textContent=lib.bio
  $('#aboutPhoto').innerHTML=slides.length?photo(slides[0]):''
  $('#aboutPhoto').hidden=!slides.length
  renderContact(lib)
  $('#credit').textContent=lib.photos.some(p=>p.source)?'Sample photographs from Unsplash · Credits in photo details':'© '+new Date().getFullYear()+' '+lib.name
  hero.hidden=!slides.length
  document.body.classList.toggle('plain',hero.hidden)
  $('#heroPhoto').replaceChildren()
  feature()
  if (!lib.collections.some(c=>c.id===filter)) filter=''
  $('.filters').innerHTML=[{id:'',name:'All'},...lib.collections].map(c=>{
    const countries=groupsByCountry(c)&&lib.photos.some(p=>p.country&&p.collections.includes(c.id))
    return '<button data-id="'+c.id+'"'+(countries?' aria-controls="countries"':'')+'>'+esc(c.name)+(countries?icon('down',14):'')+'</button>'
  }).join('')
  render()
}
$('.filters').onclick=e=>{
  const btn=e.target.closest('button')
  if (btn) {filter=btn.dataset.id;country='';render()}
}
$('#countries').onclick=e=>{
  const btn=e.target.closest('button')
  if(btn){country=btn.dataset.country;render()}
}
$('#grid').onclick=()=>{list=false;render()}
$('#list').onclick=()=>{list=true;render()}
gallery.onclick=e=>{
  const tile=e.target.closest('button')
  if (tile) show(filtered,+tile.dataset.index)
}
$('#prev').onclick=()=>feature(-1)
$('#next').onclick=()=>feature(1)
$('#heroPhoto').onclick=$('#info').onclick=()=>show(slides,index)
$('#aboutOpen').onclick=()=>openDialog(about)
$('#contactOpen').onclick=()=>openDialog(contact)
for (const el of [about,viewer,contact]) {
  $('.close',el).onclick=()=>el.close()
  el.addEventListener('click',e=>{if(e.target===el) el.close()})
}
$('#previousPhoto').onclick=()=>browse(-1)
$('#nextPhoto').onclick=()=>browse(1)
$('#details').onclick=()=>details($('#notes').hidden)
$('#zoom').onclick=()=>setZoom(!zoomed)
$('#canvas').onclick=e=>setZoom(!zoomed,e)
swipe($('#heroPhoto'),feature)
swipe($('#canvas'),browse)
document.addEventListener('keydown',e=>{
  if (about.open || contact.open || e.altKey || e.ctrlKey || e.metaKey) return
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
  if (dir && viewer.open && !zoomed) browse(dir)
  else if (dir && !viewer.open && hero.getBoundingClientRect().bottom>100) feature(dir)
})
const fullscreen=$('#fullscreen')
fullscreen.onclick=async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
    else if (slides.length) show(slides,index)
  } catch { if(slides.length) show(slides,index) }
}
document.onfullscreenchange=()=>{
  fullscreen.innerHTML=icon(document.fullscreenElement?'shrink':'expand')
  fullscreen.ariaLabel=fullscreen.title=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen'
}
async function load() {
  try {
    const data=collection()
    if (JSON.stringify(data)!==JSON.stringify(lib)) {
      if (viewer.open) viewer.close()
      setup(data)
      fullscreen.hidden=!document.fullscreenEnabled&&!slides.length
    }
  } catch {
    if (!lib) {hero.hidden=true;gallery.innerHTML='<p class="empty">Gallery unavailable. <a href="/">Try again</a></p>'}
  }
}
load()
window.addEventListener('focus',load)
