// Ritmo — Layout explorations (dawgie branch). Three ways to group the controls,
// on desktop (>900px) only; phones keep the shipped layout.
//   ?layout=a  Sidebar: settings on the left, a playbar under the sheet, nothing on top
//   ?layout=b  Inspector: transport in the top bar, settings in a tabbed panel on the right
//   ?layout=c  Toolbar: one top bar — the transport, then the settings menus
// Pick one from ⋯ › Layout. Each layout moves the existing controls (their ids and
// listeners travel with them), so nothing is wired twice. Switching reloads the
// page and carries the groove over in sessionStorage.
//
// The pieces all three share:
//   transport  one tray: Play · − 80 BPM + · metronome (on/off + ▾ for the rate)
//   menus      quiet buttons with a ▾ that sit in a tray like a segmented control;
//              the one that's open is raised, like a selected segment
//   Copy image the one filled button (copying the notation is what Ritmo is for)

const LAYOUTS=[{id:'',nm:'Current'},{id:'a',nm:'Sidebar'},{id:'b',nm:'Inspector'},{id:'c',nm:'Toolbar'}];
let LAYOUT='';

const lq=s=>document.querySelector(s);
function mk(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
const ico=(n,cls)=>`<svg class="ph${cls?' '+cls:''}"><use href="app/icons.svg#${n}"/></svg>`;
const CARET=ico('caret-down','ly-car');
const ctrlOf=sel=>lq(sel).closest('.tb-ctrl');

function wireLayouts(){
  restoreCarry();
  buildLayoutPicker();
  const q=new URLSearchParams(location.search).get('layout')||'';
  if(!q||!LAYOUTS.some(l=>l.id===q)||innerWidth<=900) return;
  LAYOUT=q;
  document.body.classList.add('lay','lay-'+q);
  layoutCommon();
  ({a:layoutA,b:layoutB,c:layoutC})[q]();
  const _sync=syncControls; syncControls=function(){_sync();syncLayout()};
  syncLayout();
  if(typeof alignNotation==='function') requestAnimationFrame(alignNotation);
}

/* ─── switching ─── */
function buildLayoutPicker(){
  const more=lq('#pop-more'),q=new URLSearchParams(location.search).get('layout')||'';
  const box=mk('div','ly-pick');
  box.innerHTML='<div class="pop-div"></div><span class="pop-cap">Layout</span><div class="seg" id="segLayout">'+
    LAYOUTS.map(l=>`<button class="seg-b${l.id===q?' on':''}" type="button" data-lay="${l.id}">${l.nm}</button>`).join('')+'</div>';
  more.insertBefore(box,more.querySelector('.pop-div'));
  box.querySelectorAll('[data-lay]').forEach(b=>b.addEventListener('click',()=>{
    try{sessionStorage.setItem('ritmo.carry',JSON.stringify({S,t:lq('#titleIn').value,a:lq('#authorIn').value}))}catch(e){}
    const u=new URL(location.href);
    if(b.dataset.lay) u.searchParams.set('layout',b.dataset.lay); else u.searchParams.delete('layout');
    location.href=u.toString();
  }));
}
function restoreCarry(){
  let d=null;try{d=JSON.parse(sessionStorage.getItem('ritmo.carry')||'null');sessionStorage.removeItem('ritmo.carry')}catch(e){}
  if(!d) return;
  Object.assign(S,d.S);lq('#titleIn').value=d.t||'';lq('#authorIn').value=d.a||'';
  setBpm(S.bpm);syncAll();
}

/* ─── shared pieces ─── */
// A popover's contents shown in place, as a panel
function asPanel(pop){pop.classList.add('pnl');pop.querySelectorAll('.pop-back').forEach(b=>b.remove());return pop;}
// Popover trigger for buttons made here (wirePopovers() ran before they existed)
function wirePop(btn){
  btn.addEventListener('click',e=>{
    e.stopPropagation();
    const id=btn.dataset.pop,pop=document.getElementById('pop-'+id),open=!pop.classList.contains('open');
    closePops(open?id:null);pop.classList.toggle('open',open);btn.classList.toggle('on',open);
  });
}
// Turn an existing button into a tray button: icon · label · (dot when something in it is on) · ▾
function trayBtn(btn,icon,label,opts={}){
  btn.className='ly-ib ly-dd';
  btn.innerHTML=(icon?ico(icon):'')+(label!=null?`<span class="ly-lbl">${label}</span>`:'')+(opts.dot?'<span class="ly-dot"></span>':'')+CARET;
  return btn;
}
let LY={};
function layoutCommon(){
  // Score title + author, in place of the ⓘ button
  const t=lq('#titleIn'),a=lq('#authorIn');
  t.placeholder='Untitled groove';a.placeholder='Add author';
  t.setAttribute('aria-label','Title');a.setAttribute('aria-label','Author');
  LY.meta=mk('div','ly-meta');LY.meta.append(t,a);
  ctrlOf('#detailsBtn').classList.add('ly-gone');
  // Transport tray: Play · − 80 BPM + · metronome ▾
  LY.transport=mk('div','ly-cap ly-transport');
  const bpm=mk('div','ly-bpm'),row=lq('#pop-bpm .pop-row');
  ['#bpmDn','#bpmV','#bpmUp'].forEach(id=>bpm.appendChild(row.querySelector(id)));
  bpm.insertBefore(mk('span','ly-bpm-u','BPM'),bpm.querySelector('#bpmUp'));
  bpm.querySelector('#bpmDn').innerHTML=ico('minus');bpm.querySelector('#bpmUp').innerHTML=ico('plus');
  bpm.querySelector('#bpmDn').title='Slower';bpm.querySelector('#bpmUp').title='Faster';
  row.remove();
  // Metronome: the 4/4 popover's metronome section becomes the ▾'s popover
  const metPop=lq('#pop-met'),metSec=lq('#pop-groove [data-from="met"]');
  while(metSec.firstChild) metPop.appendChild(metSec.firstChild);
  metSec.remove();
  LY.met=mk('div','tb-ctrl ly-split');
  LY.metTog=mk('button','ly-ib ly-icon',ico('metronome'));LY.metTog.type='button';LY.metTog.title='Metronome on / off';
  LY.metTog.addEventListener('click',()=>{S.met=S.met==='off'?metLastRate:'off';syncControls()});
  const car=mk('button','ly-ib ly-car-btn',CARET);car.type='button';car.dataset.pop='met';car.title='Metronome rate';
  wirePop(car);
  LY.met.append(LY.metTog,car,metPop);
  ctrlOf('#metBtn').classList.add('ly-gone');
  LY.transport.append(lq('#playBtn'),bpm,mk('span','ly-cap-sep'),LY.met);
  // Swing (the tempo popover is gone)
  LY.swing=mk('div','ly-field');LY.swing.append(lq('#swingRow'),lq('#swingR'));
  ctrlOf('[data-pop="bpm"]').classList.add('ly-gone');
  // Toms: a switch row
  LY.toms=lq('#tlToms').closest('label');LY.toms.className='ly-row';LY.toms.firstChild.textContent='Show toms';
  // Clear all → the ⋯ menu
  const clr=lq('#tlClear');clr.className='pop-act';
  const pick=lq('#pop-more .ly-pick'),acts=mk('div','pop-acts ly-more-acts');acts.appendChild(clr);
  lq('#pop-more').insertBefore(mk('div','pop-div'),pick);lq('#pop-more').insertBefore(acts,pick);
  // Output: Share ▾ (quiet) and Copy image (the one filled button)
  const cp=lq('#copyPngBtn');cp.className='ly-primary';cp.innerHTML=ico('image')+'<span>Copy image</span>';
  trayBtn(lq('#exportBtn'),'export','Share');lq('#exportBtn').classList.add('ly-ghost');
  lq('#moreBtn').className='ly-ib ly-ghost ly-icon';
  ctrlOf('#toolsBtn').classList.add('ly-gone');
}
function syncLayout(){
  LY.metTog.classList.toggle('lit',S.met!=='off');
  const g=lq('#grooveDisp');if(g) g.textContent=S.tsNum+'/'+S.tsDen+' · '+subdivLabel();
  const mx=lq('#mixBtn');if(mx) mx.classList.toggle('lit',MIX_CH.some(c=>MUTE[c.id]||MIX[c.id]!==80));
  const sr=lq('#swingR');if(sr) paintRange(sr);
}
function lyBlock(title,...nodes){
  const b=mk('div','ly-blk');
  if(title) b.appendChild(mk('span','ly-blk-h',title));
  nodes.forEach(n=>b.appendChild(n));return b;
}
// The groove settings as panel blocks: Time signature, Subdivision, Swing, toms
function groovePanel(){
  const ts=lq('#pop-groove [data-from="ts"]'),sd=lq('#pop-groove [data-from="subdiv"]');
  [ts,sd].forEach(s=>{s.className='ly-blk';const c=s.querySelector('.pop-cap');if(c)c.className='ly-blk-h'});
  if(!sd.querySelector('.ly-blk-h')) sd.insertBefore(mk('span','ly-blk-h','Subdivision'),sd.firstChild);
  return [ts,sd,lyBlock(null,LY.swing),lyBlock(null,LY.toms)];
}
function practicePanels(){ return [asPanel(lq('#pop-stick')),asPanel(lq('#pop-perm'))]; }

/* ─── A · Sidebar + playbar ─── */
function layoutA(){
  const side=mk('aside','ly-side');
  lq('.app').insertBefore(side,lq('.app').firstChild); // in the page first, so lq() finds what moves in
  const head=mk('div','ly-side-head','<span class="logo">Ritmo</span>');
  head.appendChild(ctrlOf('#moreBtn'));
  const meta=mk('div','ly-side-meta');meta.appendChild(LY.meta);
  const scroll=mk('div','ly-side-scroll');
  const sec=(name,open,nodes)=>{
    const d=mk('details','ly-sec');d.open=open;
    d.appendChild(mk('summary','',`<span>${name}</span>`+CARET));
    const body=mk('div','ly-sec-body');nodes.forEach(n=>body.appendChild(n));d.appendChild(body);return d;
  };
  side.append(head,meta,scroll);
  scroll.append(sec('Groove',true,groovePanel()),sec('Practice',true,practicePanels()),sec('Mixer',true,[lq('#mixer')]));
  // the playbar: the transport in the middle, output on the right
  const bar=mk('div','ly-playbar');lq('.main').appendChild(bar);
  const out=mk('div','ly-out');out.append(ctrlOf('#exportBtn'),lq('#copyPngBtn'));
  bar.append(mk('div'),LY.transport,out);
}

/* ─── B · Inspector ─── */
function layoutB(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  top.insertBefore(LY.meta,tb);
  tb.insertBefore(LY.transport,tb.firstChild);
  ctrlOf('[data-pop="groove"]').classList.add('ly-gone'); // the Groove tab has it
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),ctrlOf('#moreBtn'));
  const main=lq('.main'),work=mk('div','ly-work');
  main.insertBefore(work,main.firstChild);work.append(lq('#notWrap'),lq('#dock'));
  const insp=mk('aside','ly-insp');main.appendChild(insp);
  const head=mk('div','ly-insp-head'),tabs=mk('div','seg ly-tabs'),body=mk('div','ly-insp-body');
  head.appendChild(tabs);insp.append(head,body);
  [['Groove',groovePanel()],['Practice',practicePanels()],['Mix',[lq('#mixer')]]].forEach(([nm,nodes],i)=>{
    const b=mk('button','seg-b'+(i?'':' on'),nm);b.type='button';tabs.appendChild(b);
    const p=mk('div','ly-pane'+(i?'':' on'));nodes.forEach(n=>p.appendChild(n));body.appendChild(p);
    b.addEventListener('click',()=>{
      tabs.querySelectorAll('.seg-b').forEach((x,j)=>x.classList.toggle('on',j===i));
      body.querySelectorAll('.ly-pane').forEach((x,j)=>x.classList.toggle('on',j===i));
    });
  });
}

/* ─── C · Toolbar ─── the transport tray, then a tray of settings menus */
function layoutC(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  top.insertBefore(LY.meta,tb);
  // 4/4 · 1/16 ▾ : time signature, subdivision, swing, toms
  const grC=ctrlOf('[data-pop="groove"]'),grB=grC.querySelector('[data-pop]'),disp=lq('#grooveDisp');
  grB.className='ly-ib ly-dd';grB.textContent='';grB.append(disp);grB.insertAdjacentHTML('beforeend',CARET);
  disp.className='ly-lbl';
  const pg=lq('#pop-groove');
  const swing=mk('div','grv-sec');swing.appendChild(LY.swing);pg.appendChild(swing);
  const toms=mk('div','grv-sec');toms.appendChild(LY.toms);pg.appendChild(toms);
  // Practice ▾ → Stickings › / Permutations ›
  const toolsC=ctrlOf('#toolsBtn');toolsC.classList.remove('ly-gone');
  trayBtn(lq('#toolsBtn'),'graduation-cap','Practice',{dot:true});lq('#toolsBtn').title='Stickings & permutations';
  lq('#pop-tools .pop-div')?.remove();
  [ctrlOf('#stickBtn'),ctrlOf('#permBtn')].forEach(c=>toolsC.appendChild(c));
  // Mixer ▾
  const mxC=lq('#mixCtrl');mxC.classList.remove('m-hide');
  trayBtn(lq('#mixBtn'),'sliders-horizontal','Mixer',{dot:true});
  const settings=mk('div','ly-cap');settings.append(grC,toolsC,mxC);
  tb.append(LY.transport,settings);
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),ctrlOf('#moreBtn'));
}
