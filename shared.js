export const $ = (selector,root=document)=>root.querySelector(selector)
export const $$ = (selector,root=document)=>[...root.querySelectorAll(selector)]
export const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const num = n=>String(n).padStart(2,'0')
export const img = (photo,size='small')=>'photos/'+photo.id+'-'+size+'.bin'
export function detailList(rows) {
  return '<dl>'+rows.filter(([,v])=>v).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
}
export function countryOptions(photos) {
  const counts=new Map()
  for (const {country} of photos) if(country) counts.set(country,(counts.get(country)||0)+1)
  return [...counts].sort(([a],[b])=>a.localeCompare(b))
}
export const groupsByCountry=c=>!!c && (c.byCountry || c.name.toLowerCase()==='landscape')
export const placeOf=p=>[...new Set([p.location,p.country].filter(Boolean))].join(', ')
export const brand = name=>'<span class="signature">'+esc(name)+'</span>'
const paths = {
  down:'M6 9l6 6 6-6',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',
  phone:'M6 3H3c-1 9 9 19 18 18v-5l-5-2-2 2c-2-1-5-4-6-6l2-2-2-5z',
  chat:'M3 19l1-4a9 9 0 1 1 5 5l-6 1zM8 11h.1m3.9 0h.1m3.9 0h.1',
  left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7', up:'M12 20V4m-7 7 7-7 7 7',
  back:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7', external:'M5 19 19 5M6 5h13v13',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  close:'m5 5 14 14m0-14L5 19', plus:'M4 12h16M12 4v16',
  info:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 11v5m0-9v.4',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 5h18M3 12h18M3 19h18',
  pin:'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  upload:'M4 15v5h16v-5M12 16V3M6 9l6-6 6 6', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
  folder:'M2 5h8l2 3h10v12H2z', tick:'m4 12 5 5L20 6',
  edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4', photo:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h.1',
  trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  star:'m12 2 3 6.5 7 .9-5.2 5.2 1.4 7-6.2-3.5-6.2 3.5 1.4-7L2 9.4l7-.9z',
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
  zoom:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6M10 7v6'
}
export const icon=(name,size=21)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
export function icons() {
  for (const el of $$('[data-icon]')) {
    el.innerHTML=icon(el.dataset.icon,el.dataset.size||21)
    if (el.ariaLabel) el.title=el.ariaLabel
  }
}
export function openDialog(dialog) {
  dialog.showModal()
  document.body.classList.add('modal')
  dialog.addEventListener('close',()=>document.body.classList.remove('modal'),{once:true})
}

export function bannerEligible(photo,collections) {
  return photo.width>photo.height && !collections.some(c=>/^portraits?$/i.test(c.name)&&photo.collections.includes(c.id))
}
