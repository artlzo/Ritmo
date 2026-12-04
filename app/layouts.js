// Ritmo — Layout explorations (dawgie branch). Three ways to group the controls,
// on desktop (>900px) only; phones keep the shipped layout.
//   ?layout=a  Sidebar: settings on the left, a small playbar under the sheet, nothing on top
//   ?layout=b  Inspector: transport in the top bar, settings in a tabbed panel on the right
//   ?layout=c  Toolbar: one top bar, controls in labelled groups
// Pick one from ⋯ › Layout. Each layout moves the existing controls (their ids and
// listeners travel with them), so nothing is wired twice. Switching reloads the
// page and carries the groove over in sessionStorage.

const LAYOUTS=[{id:'',nm:'Current'},{id:'a',nm:'Sidebar'},{id:'b',nm:'Inspector'},{id:'c',nm:'Toolbar'}];
let LAYOUT='';

const lq=s=>document.querySelector(s);
function mk(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
const ico=(n,cls)=>`<svg class="ph${cls?' '+cls:''}"><use href="app/icons.svg#${n}"/></svg>`;
const ctrlOf=sel=>lq(sel).closest('.tb-ctrl');

function wireLayouts(){
  restoreCarry();
  buildLayoutPicker();
  const q=new URLSearchParams(location.search).get('layout')||'';
  if(!LAYOUTS.some(l=>l.id===q)||!q||innerWidth<=900) return;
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
    try{sessionStorage.setItem('ritmo.carry',JSON.stringify({S,t:lq('#titleIn').value,a:lq('#authorIn').value,mix:{v:MIX,m:MUTE}}))}catch(e){}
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

/* ─── pieces the three layouts share ─── */
// A popover's contents shown in place, as a panel
function asPanel(pop){pop.classList.add('pnl');pop.querySelectorAll('.pop-back').forEach(b=>b.remove());return pop;}
// Own popover trigger (wirePopovers() ran before these buttons existed)
function wirePop(btn){
  btn.addEventListener('click',e=>{
    e.stopPropagation();
    const id=btn.dataset.pop,pop=document.getElementById('pop-'+id),open=!pop.classList.contains('open');
    closePops(open?id:null);pop.classList.toggle('open',open);btn.classList.toggle('on',open);
  });
}
let LY={};
function layoutCommon(){
  // Score title + author, in place of the ⓘ button
  const t=lq('#titleIn'),a=lq('#authorIn');
  t.placeholder='Untitled groove';a.placeholder='Add author';
  LY.meta=mk('div','ly-meta');LY.meta.append(t,a);
  ctrlOf('#detailsBtn').classList.add('ly-gone');
  // Tempo: the − 80 + stepper as its own control
  LY.bpm=mk('div','ly-bpm');
  const row=lq('#pop-bpm .pop-row');LY.bpm.appendChild(row);
  row.insertBefore(mk('span','ly-bpm-u','BPM'),row.querySelector('#bpmUp'));
  // Swing, now that the tempo popover is gone
  LY.swing=mk('div','ly-field');LY.swing.append(lq('#swingRow'),lq('#swingR'));
  // Metronome: an on/off toggle + a ▾ for the rate (the met section leaves the 4/4 popover)
  const metPop=lq('#pop-met'),metSec=lq('#pop-groove [data-from="met"]');
  while(metSec.firstChild) metPop.appendChild(metSec.firstChild);
  metSec.remove();
  metPop.querySelector('.pop-row-between .pop-cap').textContent='Metronome';
  LY.met=mk('div','tb-ctrl ly-split');
  LY.metTog=mk('button','ly-tg','<svg class="ph"><use href="app/icons.svg#metronome"/></svg><span class="ly-lbl">Metronome</span>');
  LY.metTog.type='button';LY.metTog.title='Metronome on / off';
  LY.metTog.addEventListener('click',()=>{S.met=S.met==='off'?metLastRate:'off';syncControls()});
  const car=mk('button','ly-tg ly-car-btn',ico('caret-down','ly-car'));car.type='button';car.dataset.pop='met';car.title='Metronome rate';
  wirePop(car);
  LY.met.append(LY.metTog,car,metPop);
  ctrlOf('#metBtn').classList.add('ly-gone');
  // Toms: a switch row
  LY.toms=lq('#tlToms').closest('label');LY.toms.className='perm-opt ly-toms';LY.toms.firstChild.textContent='Show toms';
  // Clear all: to the ⋯ menu
  const clr=lq('#tlClear');clr.className='pop-act';
  const lib=lq('#pop-more .ly-pick');const acts=mk('div','pop-acts ly-more-acts');acts.appendChild(clr);
  lq('#pop-more').insertBefore(mk('div','pop-div'),lib);lq('#pop-more').insertBefore(acts,lib);
  // Copy image: labelled — it's the one thing Ritmo is for
  const cp=lq('#copyPngBtn');cp.className='ly-dd';cp.innerHTML=ico('image')+'<span>Copy image</span>';
  // Export → Share ▾
  const ex=lq('#exportBtn');ex.className='ly-dd';ex.innerHTML=ico('export')+'<span>Share</span>'+ico('caret-down','ly-car');
  // The ⋯ tools menu has nothing left in it once everything has a home
  ctrlOf('#toolsBtn').classList.add('ly-gone');
}
function syncLayout(){
  const on=S.met!=='off';
  LY.metTog.classList.toggle('on',on);
  const g=lq('#grooveDisp');if(g) g.textContent=S.tsNum+'/'+S.tsDen+' · '+subdivLabel();
  const mx=lq('#mixBtn');if(mx) mx.classList.toggle('lit',MIX_CH.some(c=>MUTE[c.id]||MIX[c.id]!==80));
}
// A titled block inside a panel
function lyBlock(title,...nodes){
  const b=mk('div','ly-blk');
  if(title) b.appendChild(mk('span','ly-blk-h',title));
  nodes.forEach(n=>b.appendChild(n));return b;
}
// The groove settings, the practice tools and the mixer, as panels
function groovePanel(){
  const ts=lq('#pop-groove [data-from="ts"]'),sd=lq('#pop-groove [data-from="subdiv"]');
  [ts,sd].forEach(s=>{s.classList.add('ly-blk');const c=s.querySelector('.pop-cap');if(c)c.className='ly-blk-h'});
  // subdivision lost its title when it moved in with the time signature
  if(!sd.querySelector('.ly-blk-h')) sd.insertBefore(mk('span','ly-blk-h','Subdivision'),sd.firstChild);
  return [lyBlock(null,LY.swing),ts,sd,lyBlock(null,LY.toms)];
}
function practicePanels(){ return [asPanel(lq('#pop-stick')),asPanel(lq('#pop-perm'))]; }
function mixerPanel(){ return lq('#mixer'); }

/* ─── A · Sidebar + playbar ─── settings on the left; under the sheet a small
   playbar (Play, tempo, metronome, Copy image); nothing across the top. */
function layoutA(){
  const side=mk('aside','ly-side');
  lq('.app').insertBefore(side,lq('.app').firstChild); // in the page first, so lq() still finds what moves into it
  const head=mk('div','ly-side-head','<span class="logo">Ritmo</span>');
  const ex=lq('#exportBtn');ex.className='topbtn';ex.innerHTML=ico('export');ex.title='Share & export';
  const acts=mk('div','ly-side-acts');acts.append(ctrlOf('#exportBtn'),ctrlOf('#moreBtn'));
  head.appendChild(acts);
  const meta=mk('div','ly-side-meta');meta.appendChild(LY.meta);
  const scroll=mk('div','ly-side-scroll');
  const sec=(name,open,nodes)=>{
    const d=mk('details','ly-sec');d.open=open;
    d.appendChild(mk('summary','',`<span>${name}</span>`+ico('caret-down','ly-car')));
    const body=mk('div','ly-sec-body');nodes.forEach(n=>body.appendChild(n));d.appendChild(body);return d;
  };
  scroll.append(sec('Groove',true,groovePanel()),sec('Practice',true,practicePanels()),sec('Mixer',true,[mixerPanel()]));
  side.append(head,meta,scroll);
  // the playbar
  const bar=mk('div','ly-playbar');
  const mid=mk('div','ly-grp');mid.append(lq('#playBtn'),LY.bpm,LY.met);
  const right=mk('div','ly-grp ly-end');right.append(lq('#copyPngBtn'));
  bar.append(mk('div','ly-grp'),mid,right);
  lq('.main').appendChild(bar);
}

/* ─── B · Inspector ─── transport in the middle of the top bar, the title on the
   left, every setting in a tabbed panel on the right (Groove · Practice · Mix). */
function layoutB(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  top.insertBefore(LY.meta,tb);
  const grp=mk('div','ly-grp');grp.append(lq('#playBtn'),LY.bpm,LY.met);tb.insertBefore(grp,tb.firstChild);
  [ctrlOf('[data-pop="bpm"]'),ctrlOf('[data-pop="groove"]')].forEach(c=>c.classList.add('ly-gone'));
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),lq('.tb-actions').firstChild);
  // the inspector
  const main=lq('.main'),work=mk('div','ly-work');
  main.insertBefore(work,main.firstChild);work.append(lq('#notWrap'),lq('#dock'));
  const insp=mk('aside','ly-insp');main.appendChild(insp);
  const tabs=mk('div','seg ly-tabs');
  const panes=[['Groove',groovePanel()],['Practice',practicePanels()],['Mix',[mixerPanel()]]];
  const body=mk('div','ly-insp-body');
  panes.forEach(([nm,nodes],i)=>{
    const b=mk('button','seg-b'+(i?'':' on'),nm);b.type='button';tabs.appendChild(b);
    const p=mk('div','ly-pane'+(i?'':' on'));nodes.forEach(n=>p.appendChild(n));body.appendChild(p);
    b.addEventListener('click',()=>{
      tabs.querySelectorAll('.seg-b').forEach((x,j)=>x.classList.toggle('on',j===i));
      body.querySelectorAll('.ly-pane').forEach((x,j)=>x.classList.toggle('on',j===i));
    });
  });
  insp.append(mk('div','ly-insp-head'),body);insp.firstChild.appendChild(tabs);
}

/* ─── C · Grouped toolbar ─── one top bar: title on the left; in the middle
   Play | Groove | Practice | Mixer, each a labelled group; Copy · Share · ⋯ on the right.
   Everything that opens a menu is an outlined button with a ▾. */
function layoutC(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  top.insertBefore(LY.meta,tb);
  const sep=()=>mk('span','ly-sep');
  // Play group: Play · 80 BPM ▾ (tempo + swing) · Metronome ▾
  const bpmC=ctrlOf('[data-pop="bpm"]'),bpmB=bpmC.querySelector('[data-pop]');
  bpmB.className='ly-dd';
  [...bpmB.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});bpmB.appendChild(mk('span','','BPM'));bpmB.appendChild(mk('span','',ico('caret-down','ly-car')).firstChild);
  const pb=lq('#pop-bpm');pb.insertBefore(LY.bpm.firstChild,pb.firstChild);  // stepper back where it was
  pb.insertBefore(mk('span','pop-cap','Tempo'),pb.firstChild);
  pb.appendChild(LY.swing);
  pb.querySelector('.ly-bpm-u')?.remove();
  LY.metTog.querySelector('.ly-lbl').remove();
  const g1=mk('div','ly-grp');g1.append(lq('#playBtn'),bpmC,LY.met);
  // Groove group: 4/4 · 1/16 ▾ (time signature, subdivision, toms)
  const grC=ctrlOf('[data-pop="groove"]'),grB=grC.querySelector('[data-pop]');
  grB.className='ly-dd';grB.appendChild(mk('span','',ico('caret-down','ly-car')).firstChild);
  const tomsSec=mk('div','grv-sec');tomsSec.appendChild(LY.toms);lq('#pop-groove').appendChild(tomsSec);
  const g2=mk('div','ly-grp');g2.append(grC);
  // Practice group: Practice ▾ → Stickings › / Permutations ›
  const toolsC=ctrlOf('#toolsBtn');toolsC.classList.remove('ly-gone');
  const tB=lq('#toolsBtn');tB.className='ly-dd';tB.innerHTML=ico('graduation-cap')+'<span>Practice</span>'+ico('caret-down','ly-car');tB.title='Stickings & permutations';
  lq('#pop-tools .pop-div')?.remove();
  [ctrlOf('#stickBtn'),ctrlOf('#permBtn')].forEach(c=>toolsC.appendChild(c));
  const g3=mk('div','ly-grp');g3.append(toolsC);
  // Mixer
  const mxC=lq('#mixCtrl');mxC.classList.remove('m-hide');
  const mB=lq('#mixBtn');mB.className='ly-dd';mB.innerHTML=ico('sliders-horizontal')+'<span>Mixer</span>'+ico('caret-down','ly-car');
  const g4=mk('div','ly-grp');g4.append(mxC);
  tb.append(g1,sep(),g2,sep(),g3,sep(),g4);
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),lq('.tb-actions').firstChild);
}
