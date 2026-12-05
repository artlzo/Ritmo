// Ritmo — layouts. E · Studio is the default, on phones too (A–D are desktop only,
// >900px); the others stay one click away in ⋯ › Layout for comparing
// (A–D as first built: git tag layouts-abcd).
//   ?layout=current  the original toolbar, before the layouts work
//   ?layout=a  Sidebar: settings on the left, a playbar under the sheet, nothing on top
//   ?layout=b  Inspector: transport in the top bar, settings in a tabbed panel on the right
//   ?layout=c  Toolbar: one top bar — the transport, then the settings menus
//   ?layout=d  Library: grooves as small sheets on the left, the inspector on the right,
//              the playbar over the sheet, the song (a strip of its sections) under the grid
//   ?layout=e  Studio: A + C + D — folding sidebar (Groove, Practice, Library), the
//              playbar on top with Mixer ▾ after the metronome, the song strip under the grid
// Pick one from ⋯ › Layout (or add ?layout=… to the address). Each layout moves the existing controls (their ids and
// listeners travel with them), so nothing is wired twice. Switching reloads the
// page and carries the groove over in sessionStorage.
//
// The pieces they all share:
//   transport  Play, then one tray: − 80 BPM + · metronome (on/off + ▾ for the rate)
//   menus      quiet buttons with a ▾ that sit in a tray like a segmented control;
//              the one that's open is raised, like a selected segment
//   Copy image the one filled button (copying the notation is what Ritmo is for)
//   the grid   its own toolbar on top, one bar with it: fold the grid · the section's
//              name · undo · redo · Clear · Stickings · Toms · Metronome. Practice is permutations only.
//   details    the title (and author) as text with a pencil; both open a small modal
//   settings   the gear: one modal for Appearance, the layout options and the earlier layouts

const LAYOUTS=[{id:'current',nm:'Original'},{id:'a',nm:'Sidebar'},{id:'b',nm:'Inspector'},{id:'c',nm:'Toolbar'},{id:'d',nm:'Library'},{id:'e',nm:'Studio'}];
let LAYOUT='';

const lq=s=>document.querySelector(s);
function mk(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
const ico=(n,cls)=>`<svg class="ph${cls?' '+cls:''}"><use href="app/icons.svg#${n}"/></svg>`;
const CARET=ico('caret-down','ly-car');
const ctrlOf=sel=>lq(sel).closest('.tb-ctrl');

function wireLayouts(){
  restoreCarry();
  buildLayoutPicker();
  const q=layoutParam();
  if(q==='current'||!LAYOUTS.some(l=>l.id===q)||(innerWidth<=900&&q!=='e')) return; // only Studio has a phone version
  LAYOUT=q;
  document.body.classList.add('lay','lay-'+q);
  loadUi();
  layoutCommon();
  ({a:layoutA,b:layoutB,c:layoutC,d:layoutD,e:layoutE})[q]();
  gridExtras();
  buildSettings();
  applyUi();
  const _sync=syncControls; syncControls=function(){_sync();syncLayout()};
  syncLayout();
  if(typeof alignNotation==='function') requestAnimationFrame(alignNotation);
}

/* ─── switching ─── */
const DEFAULT_LAYOUT='e';
function layoutParam(){return new URLSearchParams(location.search).get('layout')||DEFAULT_LAYOUT}
function buildLayoutPicker(){
  const more=lq('#pop-more'),q=layoutParam();
  const box=mk('div','ly-pick');
  box.innerHTML='<div class="pop-div"></div><span class="pop-cap">Layout</span><div class="seg" id="segLayout">'+
    LAYOUTS.map(l=>`<button class="seg-b${l.id===q?' on':''}" type="button" data-lay="${l.id}">${l.nm}</button>`).join('')+'</div>';
  more.insertBefore(box,more.querySelector('.pop-div'));
  box.querySelectorAll('[data-lay]').forEach(b=>b.addEventListener('click',()=>{
    try{sessionStorage.setItem('ritmo.carry',JSON.stringify({S,t:lq('#titleIn').value,a:lq('#authorIn').value}))}catch(e){}
    const u=new URL(location.href);
    if(b.dataset.lay!==DEFAULT_LAYOUT) u.searchParams.set('layout',b.dataset.lay); else u.searchParams.delete('layout');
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
    if(open) keepInView(pop);
  });
}
// Turn an existing button into a tray button: icon · label · (dot when something in it is on) · ▾
function trayBtn(btn,icon,label,opts={}){
  btn.className='ly-ib ly-dd';
  btn.innerHTML=(icon?ico(icon):'')+(label!=null?`<span class="ly-lbl">${label}</span>`:'')+(opts.dot?'<span class="ly-dot"></span>':'')+(opts.caret===false?'':CARET);
  return btn;
}
let LY={};
function layoutCommon(){
  // Score title + author as text, with a pencil; both open the details modal
  LY.meta=mk('button','ly-meta');LY.meta.type='button';LY.meta.title='Edit title and author';
  LY.meta.innerHTML='<span class="ly-meta-txt"><span class="ly-meta-t"></span><span class="ly-meta-a"></span></span><span class="ly-meta-pen">'+ico('pencil-simple')+'</span>';
  LY.meta.addEventListener('click',openDetails);
  buildDetailsModal();
  ctrlOf('#detailsBtn').classList.add('ly-gone');
  // Transport: Play, then a tray: − 80 BPM + · metronome ▾
  LY.transport=mk('div','ly-transport');const tray=mk('div','ly-cap ly-tempo');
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
  tray.append(bpm,mk('span','ly-cap-sep'),LY.met);
  LY.transport.append(lq('#playBtn'),tray);
  // Swing (the tempo popover is gone)
  LY.swing=mk('div','ly-field');LY.swing.append(lq('#swingRow'),lq('#swingR'));
  ctrlOf('[data-pop="bpm"]').classList.add('ly-gone');
  // Output: Share ▾ (quiet) and Copy image (the one filled button)
  const cp=lq('#copyPngBtn');cp.className='ly-primary';cp.innerHTML=ico('image')+'<span>Copy image</span>';
  trayBtn(lq('#exportBtn'),'export','Share',{caret:false});lq('#exportBtn').classList.add('ly-outline');
  lq('#shareBtn').classList.add('ly-gone'); // no Copy link
  lq('#moreBtn').className='ly-ib ly-ghost ly-icon';
  // Settings: a gear beside ⋯ (it travels with it); D and E have the library elsewhere, so their ⋯ goes
  LY.gear=mk('button','ly-ib ly-ghost ly-icon',ico('gear-six'));LY.gear.type='button';LY.gear.id='settingsBtn';
  LY.gear.title='Settings';LY.gear.setAttribute('aria-label','Settings');LY.gear.setAttribute('aria-haspopup','dialog');
  LY.gear.addEventListener('click',e=>{e.stopPropagation();openSettings()});
  ctrlOf('#moreBtn').insertBefore(LY.gear,lq('#moreBtn'));
  if(LAYOUT==='d'||LAYOUT==='e') lq('#moreBtn').classList.add('ly-gone');
  ctrlOf('#toolsBtn').classList.add('ly-gone');
}
function syncLayout(){
  LY.metTog.classList.toggle('lit',S.met!=='off');
  const g=lq('#grooveDisp');if(g) g.textContent=S.tsNum+'/'+S.tsDen+' · '+subdivLabel();
  if(LY.refHist) LY.refHist();
  syncMeta();
  const mx=lq('#mixBtn');if(mx) mx.classList.toggle('lit',MIX_CH.some(c=>MUTE[c.id]||MIX[c.id]!==80));
  const sr=lq('#swingR');if(sr) paintRange(sr);
}
function lyBlock(title,...nodes){
  const b=mk('div','ly-blk');
  if(title) b.appendChild(mk('span','ly-blk-h',title));
  nodes.forEach(n=>b.appendChild(n));return b;
}
// The groove settings as panel blocks: Time signature, Subdivision, Swing
function groovePanel(){
  const ts=lq('#pop-groove [data-from="ts"]'),sd=lq('#pop-groove [data-from="subdiv"]');
  [ts,sd].forEach(s=>{s.className='ly-blk';const c=s.querySelector('.pop-cap');if(c)c.className='ly-blk-h'});
  if(!sd.querySelector('.ly-blk-h')) sd.insertBefore(mk('span','ly-blk-h','Subdivision'),sd.firstChild);
  return [ts,sd,lyBlock(null,LY.swing)];
}
// Practice = permutations. (Stickings are a grid row now: ＋ under the row labels.)
function practicePanels(){ return [asPanel(lq('#pop-perm'))]; }

/* ─── the grid toolbar ─── one bar on top of the grid, part of the same panel:
   fold the grid · the section's name (click to rename) · undo · redo · Clear ·
   then what you switch on and off: Stickings, Toms, Metronome. Play joins it on
   the left when Settings › Play button is "Grid toolbar". It replaces the Hide grid
   tab, the ＋ under the row labels and the undo/redo/Clear bits around the grid. */
function gridExtras(){
  // The Stickings and Toms rows' label menus get "Remove row"
  const _rm=showRowMenu;
  showRowMenu=function(e,inst,lbl){
    _rm(e,inst,lbl);
    const k=inst==='sticking'?'showStick':(inst==='tom1'||inst==='tom2')?'showToms':null;
    if(!k||!openRowMenu) return;
    openRowMenu.appendChild(mk('div','rm-div'));
    const b=mk('button','ctx-i rm-mut',k==='showToms'?'Remove toms':'Remove row');b.type='button';
    b.addEventListener('click',()=>{S[k]=false;syncAll();closeRowMenu()});
    openRowMenu.appendChild(b);
    keepInView(openRowMenu);
  };
  const gt=mk('div','gt');gt.id='gridTools';gt.setAttribute('role','toolbar');gt.setAttribute('aria-label','Grid');
  const dock=lq('#dock');dock.insertBefore(gt,dock.firstChild);LY.gt=gt;
  const btn=(icon,title,fn,label,cls)=>{
    const b=mk('button','gt-b'+(cls?' '+cls:''),ico(icon)+(label?`<span class="gt-lbl">${label}</span>`:''));
    b.type='button';b.title=title;b.setAttribute('aria-label',label||title);b.addEventListener('click',fn);return b};
  // fold · (Play) · the section's name
  const left=mk('div','gt-left');
  const fold=lq('#dockTab');fold.className='gt-b gt-fold';fold.innerHTML=ico('caret-down'); // keeps its id and listener (setGridHidden)
  fold.setAttribute('aria-label','Show or hide the grid');fold.setAttribute('aria-expanded',String(!gridHidden));
  LY.gtPlay=mk('div','gt-play');
  left.append(fold,LY.gtPlay);
  if(SONG){
    const nm=mk('button','gt-name','<span class="gt-name-t"></span>'+ico('pencil-simple'));nm.type='button';nm.title='Rename this section';
    const inp=mk('input','gt-name-in');inp.type='text';inp.hidden=true;inp.maxLength=40;inp.setAttribute('aria-label','Section name');
    nm.addEventListener('click',()=>{inp.value=SONG.sections[SONG.active].nm;nm.hidden=true;inp.hidden=false;inp.focus();inp.select()});
    const done=keep=>{if(inp.hidden) return;const v=inp.value.trim();inp.hidden=true;nm.hidden=false;
      if(keep&&v&&v!==SONG.sections[SONG.active].nm){SONG.sections[SONG.active].nm=v;storeSong();renderSong()}};
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true)}if(e.key==='Escape'){e.preventDefault();done(false)}});
    inp.addEventListener('blur',()=>done(true));
    left.append(nm,inp);LY.gtName=nm.querySelector('.gt-name-t');
  }
  // undo · redo · Clear
  const hist=mk('div','gt-grp');
  LY.undo=btn('arrow-counter-clockwise','Undo (⌘Z)',()=>undo());
  LY.redo=btn('arrow-clockwise','Redo (⌘Y)',()=>redo());
  hist.append(LY.undo,LY.redo,btn('trash','Clear all notes',()=>lq('#clearBtn').click(),'Clear'));
  // on / off: Stickings, Toms, Metronome
  const tog=mk('div','gt-grp');
  const t=(icon,label,title,fn)=>{const b=btn(icon,title,fn,label,'gt-tog');b.setAttribute('aria-pressed','false');tog.appendChild(b);return b};
  LY.gtStick=t('hand-tap','Stickings','Stickings row on / off',()=>{S.showStick=!S.showStick;syncAll()});
  LY.gtToms=t('circles-three','Toms','Toms rows on / off',()=>{S.showToms=!S.showToms;syncAll()});
  LY.gtMet=t('metronome','Metronome','Metronome on / off',()=>{S.met=S.met==='off'?metLastRate:'off';syncControls()});
  gt.append(left,hist,mk('span','gt-sep'),tog);
  LY.refHist=()=>{
    LY.undo.disabled=!undoStack.length;LY.redo.disabled=!redoStack.length;
    [[LY.gtStick,S.showStick],[LY.gtToms,S.showToms],[LY.gtMet,S.met!=='off']].forEach(([b,on])=>{b.classList.toggle('lit',on);b.setAttribute('aria-pressed',String(on))});
    if(LY.gtName&&SONG) LY.gtName.textContent=SONG.sections[SONG.active].nm;
  };
  // cell clicks push undo without a full sync
  document.addEventListener('pointerup',()=>setTimeout(LY.refHist));
  document.addEventListener('keyup',LY.refHist);
}

// Panels shared by A, B and D
function sideShell(){
  const side=mk('aside','ly-side');
  lq('.app').insertBefore(side,lq('.app').firstChild); // in the page first, so lq() finds what moves in
  const head=mk('div','ly-side-head','<span class="logo">Ritmo</span>');
  head.appendChild(ctrlOf('#moreBtn'));
  const meta=mk('div','ly-side-meta');meta.appendChild(LY.meta);
  side.append(head,meta);
  return side;
}
// A sidebar section that folds: a header with a ▾, then its panels
function sideSec(name,open,nodes){
  const d=mk('details','ly-sec');d.open=open;
  d.appendChild(mk('summary','',`<span class="ly-sec-t">${name}</span>`+CARET));
  const body=mk('div','ly-sec-body');nodes.forEach(n=>body.appendChild(n));d.appendChild(body);return d;
}
function playbar(parent){
  const bar=mk('div','ly-playbar');parent.insertBefore(bar,parent.firstChild);LY.playbar=bar; // on top of the sheet (applyUi can move it)
  const out=mk('div','ly-out');out.append(ctrlOf('#exportBtn'),lq('#copyPngBtn'));
  bar.append(mk('div'),LY.transport,out);
}
function inspector(parent){
  const insp=mk('aside','ly-insp');parent.appendChild(insp);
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
function workColumn(){
  const main=lq('.main'),work=mk('div','ly-work');
  main.insertBefore(work,main.firstChild);work.append(lq('#notWrap'),lq('#dock'));
  return work;
}

/* ─── A · Sidebar + playbar ─── */
function layoutA(){
  const side=sideShell(),scroll=mk('div','ly-side-scroll');
  side.appendChild(scroll);
  scroll.append(sideSec('Groove',true,groovePanel()),sideSec('Practice',true,practicePanels()),sideSec('Mixer',true,[lq('#mixer')]));
  playbar(lq('.main')); // over the sheet: the transport in the middle, output on the right
}

/* ─── B · Inspector ─── */
function layoutB(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  top.insertBefore(LY.meta,tb);
  tb.insertBefore(LY.transport,tb.firstChild);
  ctrlOf('[data-pop="groove"]').classList.add('ly-gone'); // the Groove tab has it
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),ctrlOf('#moreBtn'));
  workColumn();
  inspector(lq('.main'));
}

/* ─── C · Toolbar ─── the transport tray, then a tray of settings menus */
function layoutC(){
  const tb=lq('#toolbar'),top=lq('#topbar');
  // logo + title in one left cell, so the toolbar stays centered whatever the title's length
  const left=mk('div','ly-top-left');top.insertBefore(left,tb);left.append(top.querySelector('.logo'),LY.meta);
  // 4/4 · 1/16 ▾ : time signature, subdivision, swing
  const grC=ctrlOf('[data-pop="groove"]'),grB=grC.querySelector('[data-pop]'),disp=lq('#grooveDisp');
  grB.className='ly-ib ly-dd';grB.textContent='';grB.append(disp);grB.insertAdjacentHTML('beforeend',CARET);
  disp.className='ly-lbl';
  const pg=lq('#pop-groove');
  const swing=mk('div','grv-sec');swing.appendChild(LY.swing);pg.appendChild(swing);
  // Practice ▾ = the permutations popover
  const permC=ctrlOf('#permBtn');permC.classList.remove('m-ghost');
  trayBtn(lq('#permBtn'),'graduation-cap','Practice',{dot:true});lq('#permBtn').title='Permutations';
  lq('#pop-perm .pop-back')?.remove();
  // Mixer ▾
  const mxC=lq('#mixCtrl');mxC.classList.remove('m-hide');
  trayBtn(lq('#mixBtn'),'sliders-horizontal','Mixer',{caret:false});
  const settings=mk('div','ly-cap');settings.append(grC,permC,mxC);
  tb.append(LY.transport,settings);
  lq('.tb-actions').insertBefore(lq('#copyPngBtn'),ctrlOf('#moreBtn'));
}

/* ─── D · Library ─── saved and example grooves as small sheets on the left
   (like the Glaze sidebar), the inspector on the right, the playbar over the sheet */
function layoutD(){
  const side=sideShell();side.classList.add('ly-libside');
  side.appendChild(libraryPanel());
  const work=workColumn();
  songStrip(work);
  playbar(work);
  inspector(lq('.main'));
  // the ⋯ menu's library is now the sidebar
  const lib=lq('#sec-library'),cap=lib.previousElementSibling,div=cap&&cap.previousElementSibling;
  [lib,cap,div].forEach(n=>n&&n.classList.add('ly-gone'));
}

/* ─── E · Studio ─── A, C and D together: the sidebar folds into Groove, Practice
   and Library; the playbar on top has the Mixer ▾ right after the metronome (as C
   does); the song strip from D sits under the grid */
function layoutE(){
  const side=sideShell(),scroll=mk('div','ly-side-scroll');side.appendChild(scroll);
  LY.saveInList=true;
  const lib=libraryPanel(),libSec=sideSec('Library',true,[lib]);
  lib.querySelector('.ly-lib-head').remove();
  // Metronome: on/off is in the grid toolbar; what it clicks on is a sidebar section
  LY.met.querySelector('.ly-car-btn').remove();
  LY.met.previousElementSibling.remove();LY.met.remove();
  const metPop=asPanel(LY.met.querySelector('#pop-met'));
  metPop.querySelector('.pop-cap').textContent='Click';
  metPop.insertBefore(mk('span','ly-blk-h','Clicks on'),metPop.querySelector('#segMetRate'));
  scroll.append(sideSec('Groove',true,groovePanel()),sideSec('Metronome',true,[metPop]),sideSec('Practice',false,practicePanels()),libSec);
  const main=lq('.main');
  playbar(main);
  // the playbar's left end: show the sidebar (when it's folded away), undo · redo
  const left=lq('.ly-playbar').firstElementChild;left.className='ly-pb-left';
  const open=mk('button','ly-ib ly-icon ly-ghost ly-side-open',ico('sidebar-simple'));open.type='button';open.title='Show the sidebar';
  const hide=mk('button','ly-ib ly-icon ly-ghost',ico('sidebar-simple'));hide.type='button';hide.title='Hide the sidebar';
  lq('.ly-side-head').insertBefore(hide,lq('.ly-side-head').lastChild);
  const setSide=off=>{document.body.classList.toggle('side-off',off);try{localStorage.setItem('ritmo.sideOff',off?'1':'')}catch(e){}
    if(typeof alignNotation==='function') requestAnimationFrame(alignNotation)};
  // on a phone the sidebar is a drawer over the page instead
  const phone=()=>matchMedia('(max-width:900px)').matches;
  const drawer=on=>{document.body.classList.toggle('side-m',on);if(on) closePops(null)};
  const scrim=mk('div','ly-scrim');document.body.appendChild(scrim);scrim.addEventListener('click',()=>drawer(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('side-m')) drawer(false)});
  open.addEventListener('click',()=>phone()?drawer(true):setSide(false));
  hide.addEventListener('click',()=>phone()?drawer(false):setSide(true));
  open.setAttribute('aria-label','Show the sidebar');hide.setAttribute('aria-label','Hide the sidebar');
  let off=false;try{off=localStorage.getItem('ritmo.sideOff')==='1'}catch(e){}
  if(off) document.body.classList.add('side-off');
  left.append(open); // (undo · redo are in the grid toolbar)
  const mxC=lq('#mixCtrl');mxC.classList.remove('m-hide');
  trayBtn(lq('#mixBtn'),'sliders-horizontal','Mixer',{caret:false});
  lq('.ly-playbar .ly-tempo').append(mk('span','ly-cap-sep'),mxC);
  songStrip(main);
  // the ⋯ menu's library is now the sidebar
  const l2=lq('#sec-library'),cap=l2.previousElementSibling,div=cap&&cap.previousElementSibling;
  [l2,cap,div].forEach(n=>n&&n.classList.add('ly-gone'));
}

// My grooves live in localStorage; the examples are LIB (library.js)
const SAVED_KEY='ritmo.saved';
function savedGrooves(){try{return JSON.parse(localStorage.getItem(SAVED_KEY)||'[]')}catch(e){return []}}
function storeGrooves(a){try{localStorage.setItem(SAVED_KEY,JSON.stringify(a))}catch(e){}}
function grooveNow(){
  return {nm:lq('#titleIn').value.trim(),au:lq('#authorIn').value.trim(),ts:S.tsNum+'-'+S.tsDen,div:S.div,bpm:S.bpm,swing:S.swing,
    measures:S.measures,stick:S.showStick,toms:S.showToms,p:JSON.parse(JSON.stringify(S.pattern))};
}
function loadSaved(g){
  pushUndo();
  const [n,d]=g.ts.split('-').map(Number);S.tsNum=n;S.tsDen=d;S.div=g.div;S.measures=g.measures||1;S.swing=g.swing||0;
  setBpm(g.bpm);
  INSTS.forEach(i=>{S.pattern[i.id]=(g.p[i.id]||[]).slice()});resizePattern();
  S.showStick=!!g.stick;S.showToms=!!g.toms;
  lq('#titleIn').value=g.nm||'';lq('#authorIn').value=g.au||'';
  syncAll();
}

// A small sheet: the groove's first measure, rendered by the engine
const THUMB_GU=new GrooveUtils();
const thumbCache={};
function thumbSvg(g){
  const p=g.p,len=(p.hihat||p.snare||p.kick||[]).length,ns=Math.round(len/(g.measures||1));
  const v=(k,map)=>encVoice((p[k]||[]).slice(0,ns).concat(Array(Math.max(0,ns-(p[k]||[]).length)).fill(0)),map);
  let u='?TimeSig='+g.ts.replace('-','/')+'&Div='+g.div+'&measures=1&tempo='+g.bpm+'&swing=0&H='+v('hihat',H_MAP)+'&S='+v('snare',S_MAP)+'&K='+v('kick',K_MAP);
  if(g.toms) u+='&T1='+v('tom1',T_MAP)+'&T4='+v('tom2',T_MAP);
  if(g.stick) u+='&Stickings='+v('sticking',STK_MAP);
  if(thumbCache[u]) return thumbCache[u];
  let svg='';
  try{
    svg=THUMB_GU.renderABCtoSVG(THUMB_GU.createABCFromGrooveData(THUMB_GU.getGrooveDataFromUrlString(u),460)).svg;
    // scale to the card: give each <svg> a viewBox from its own size
    svg=svg.replace(/<svg([^>]*?)width="([\d.]+)(?:px)?"([^>]*?)height="([\d.]+)(?:px)?"/g,(m,a,w,b,h)=>/viewBox/.test(m)?m:`<svg${a}width="${w}"${b}height="${h}" viewBox="0 0 ${w} ${h}"`);
  }catch(e){svg='';}
  return thumbCache[u]=svg;
}
const subName=d=>({4:'Quarters',8:'8ths',16:'16ths',32:'32nds',12:'8th triplets',24:'16th triplets',48:'32nd triplets'})[d]||d;

function libraryPanel(){
  const wrap=mk('div','ly-lib');
  const head=mk('div','ly-lib-head','<span>Library</span>');
  LY.save=mk('button','ly-ib ly-save',ico('bookmark-simple')+'<span>Save</span>');LY.save.type='button';
  LY.save.title='Save this groove to My grooves';
  LY.save.addEventListener('click',saveCurrent);
  head.appendChild(LY.save);
  LY.libList=mk('div','ly-lib-list');
  wrap.append(head,LY.libList);
  renderLibList();
  return wrap;
}
function saveCurrent(){
  const all=savedGrooves(),g=grooveNow();
  const at=LY.active&&LY.active.startsWith('my:')?all.findIndex(x=>'my:'+x.id===LY.active):-1;
  if(at>=0){g.id=all[at].id;g.nm=g.nm||all[at].nm;all[at]=g;}
  else{g.id=Date.now().toString(36);g.nm=g.nm||'Groove '+(all.length+1);all.unshift(g);LY.active='my:'+g.id;}
  storeGrooves(all);renderLibList();
  LY.save.querySelector('span').textContent='Saved';clearTimeout(LY.saveT);
  LY.saveT=setTimeout(()=>{LY.save.querySelector('span').textContent='Save'},1400);
}
function libCard(key,g,num,opts={}){
  const c=mk('div','ly-card'+(LY.active===key?' on':''));c.tabIndex=0;c.setAttribute('role','button');
  const sheet=mk('div','ly-card-sheet',thumbSvg(g));
  const cap=mk('div','ly-card-cap');
  cap.append(mk('span','ly-card-nm',g.nm),mk('span','ly-card-meta',`${g.ts.replace('-','/')} · ${subName(g.div)} · ${g.bpm} BPM`+((g.measures||1)>1?` · ${g.measures} bars`:'')));
  c.append(mk('span','ly-card-n',num),sheet,cap);
  const load=()=>{LY.active=key;opts.load();renderLibList()};
  c.addEventListener('click',e=>{if(!e.target.closest('.ly-card-more'))load()});
  c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();load()}});
  if(opts.menu){
    const m=mk('button','ly-card-more',ico('dots-three'));m.type='button';m.title='More';
    m.addEventListener('click',e=>{e.stopPropagation();cardMenu(m,opts.menu)});
    c.appendChild(m);
  }
  return c;
}
function cardMenu(btn,items){
  closeRowMenu();
  const m=mk('div','row-menu open');
  items.forEach(([lb,fn,cls])=>{const b=mk('button','ctx-i'+(cls?' '+cls:''),lb);b.type='button';b.addEventListener('click',()=>{closeRowMenu();fn()});m.appendChild(b)});
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(),h=m.offsetHeight,w=m.offsetWidth;
  m.style.left=Math.min(r.left,innerWidth-w-8)+'px';
  // under the button, or above it when there's no room below (the song strip is at the bottom)
  m.style.top=(r.bottom+4+h>innerHeight-8?r.top-4-h:r.bottom+4)+'px';
  openRowMenu=m;
}
function renderLibList(){
  const L=LY.libList;if(!L) return;L.innerHTML='';
  const grp=(nm,n)=>{const h=mk('div','ly-lib-grp',`<span>${nm}</span>`+(n!=null?`<span class="ly-lib-ct">${n}</span>`:''));L.appendChild(h)};
  const mine=savedGrooves();
  grp('My grooves',mine.length||null);
  if(LY.saveInList) L.lastChild.appendChild(LY.save); // E: Save on the My grooves line
  if(!mine.length) L.appendChild(mk('div','ly-lib-empty','Save the groove you’re working on and it shows up here.'));
  mine.forEach((g,i)=>L.appendChild(libCard('my:'+g.id,g,i+1,{load:()=>loadSaved(g),menu:[
    ['Save changes here',()=>{LY.active='my:'+g.id;saveCurrent()}],
    ['Delete',()=>{storeGrooves(savedGrooves().filter(x=>x.id!==g.id));if(LY.active==='my:'+g.id)LY.active=null;renderLibList()},'rm-danger']]})));
  Object.entries(LIB).forEach(([gn,items])=>{
    grp(gn,null);
    Object.entries(items).forEach(([nm,d],i)=>L.appendChild(libCard('lib:'+gn+'/'+nm,Object.assign({nm},d),i+1,{load:()=>loadLib(d)})));
  });
}

/* ─── D · the song strip ─── the song's sections (Verse, Chorus…) in the order
   you play them, as small sheets in a row above the playbar. The grid edits the
   section that's selected: every edit is saved into it. Click another to edit that.
   Saved in localStorage 'ritmo.song'. */
const SONG_KEY='ritmo.song',SEC_NAMES=['Verse','Chorus','Bridge','Outro'];
let SONG=null;
const grooveOnly=()=>{const g=grooveNow();delete g.nm;delete g.au;return g};
function storeSong(){try{localStorage.setItem(SONG_KEY,JSON.stringify(SONG))}catch(e){}}
function songStrip(parent){
  try{SONG=JSON.parse(localStorage.getItem(SONG_KEY)||'null')}catch(e){SONG=null}
  if(!SONG||!SONG.sections||!SONG.sections.length) SONG={active:0,sections:[{id:'s1',nm:'Verse',g:grooveOnly()}]};
  SONG.active=Math.min(SONG.active||0,SONG.sections.length-1);
  const strip=mk('div','ly-song');parent.appendChild(strip);
  LY.song=strip;
  openSection(SONG.active,true);
  // every edit lands in the selected section
  const _rn=renderNotation;renderNotation=function(){_rn();songCommitSoon()};
  // tempo and swing don't redraw the notation: save those too
  const _sb=setBpm;setBpm=function(v){_sb(v);songCommitSoon()};
  LY.swing.querySelector('#swingR').addEventListener('input',songCommitSoon); // (not lq: in D it isn't on the page yet)
}
function songCommitSoon(){clearTimeout(LY.songT);LY.songT=setTimeout(songCommit,120)}
function songCommit(){
  if(!SONG||LY.songLoading) return;
  const sec=SONG.sections[SONG.active],g=grooveOnly();
  if(JSON.stringify(g)===JSON.stringify(sec.g)) return;
  sec.g=g;storeSong();
  const card=LY.song.querySelectorAll('.ly-sc')[SONG.active];
  if(card) card.querySelector('.ly-sc-sheet').innerHTML=thumbSvg(g);
}
function openSection(i,first){
  if(!first) songCommit(); // on page load the grid holds the default groove, not this section's: don't save it over the section
  SONG.active=i;storeSong();
  const g=SONG.sections[i].g;
  LY.songLoading=true;
  if(!first||JSON.stringify(g)!==JSON.stringify(grooveOnly())){
    const [n,d]=g.ts.split('-').map(Number);S.tsNum=n;S.tsDen=d;S.div=g.div;S.measures=g.measures||1;S.swing=g.swing||0;
    setBpm(g.bpm);
    INSTS.forEach(x=>{S.pattern[x.id]=(g.p[x.id]||[]).slice()});resizePattern();
    S.showStick=!!g.stick;S.showToms=!!g.toms;
    undoStack=[];redoStack=[]; // undo stays inside one section
    syncAll();
  }
  LY.songLoading=false;
  renderSong();
}
function renderSong(){
  const L=LY.song;L.innerHTML='';
  const fold=songFolded();L.classList.toggle('fold',fold);
  const head=mk('button','ly-song-head',`<span class="ly-song-t">Song${ico('caret-down','ly-car')}</span><span class="ly-song-n">${SONG.sections.length} section${SONG.sections.length>1?'s':''}</span>`);
  head.type='button';head.title=fold?'Show the sections as sheets':'Fold the sections to a row of names';head.setAttribute('aria-expanded',String(!fold));
  head.addEventListener('click',()=>{try{localStorage.setItem(SONG_FOLD_KEY,fold?'':'1')}catch(e){}renderSong();if(typeof alignNotation==='function') requestAnimationFrame(alignNotation)});
  const row=mk('div','ly-song-row');
  L.append(head,row);
  SONG.sections.forEach((sec,i)=>{
    const c=mk('div','ly-sc'+(i===SONG.active?' on':''));c.tabIndex=0;c.setAttribute('role','button');
    const top=mk('div','ly-sc-top');
    const nm=mk('span','ly-sc-nm',sec.nm);
    top.append(mk('span','ly-sc-i',String(i+1)),nm);
    const more=mk('button','ly-card-more ly-sc-more',ico('dots-three'));more.type='button';more.title='Section options';
    c.append(top,mk('div','ly-sc-sheet',thumbSvg(sec.g)),more);
    c.addEventListener('click',e=>{if(e.target.closest('.ly-sc-more')||nm.isContentEditable) return;if(i!==SONG.active) openSection(i)});
    c.addEventListener('keydown',e=>{if(nm.isContentEditable) return;if(e.key==='Enter'){e.preventDefault();openSection(i)}});
    nm.addEventListener('dblclick',()=>renameSection(nm,i));
    const n=SONG.sections.length;
    more.addEventListener('click',e=>{e.stopPropagation();cardMenu(more,[
      ['Rename',()=>renameSection(nm,i)],
      ['Duplicate',()=>addSection(i,true)],
      ...(i>0?[['Move left',()=>moveSection(i,-1)]]:[]),
      ...(i<n-1?[['Move right',()=>moveSection(i,1)]]:[]),
      ...(n>1?[['Delete',()=>deleteSection(i),'rm-danger']]:[])])});
    row.appendChild(c);
  });
  const add=mk('button','ly-sc-add',ico('plus')+'<span>Section</span>');add.type='button';add.title='Add a section: a copy of the selected one, to change';
  add.addEventListener('click',()=>addSection(SONG.active,false));
  row.appendChild(add);
  const on=row.querySelector('.ly-sc.on');if(on) on.scrollIntoView({block:'nearest',inline:'nearest'});
  if(LY.refHist) LY.refHist(); // the grid toolbar shows the section's name
}
// Sections fold to one slim row of names (localStorage 'ritmo.songFold')
const SONG_FOLD_KEY='ritmo.songFold';
function songFolded(){try{return localStorage.getItem(SONG_FOLD_KEY)==='1'}catch(e){return false}}
function nextSecName(){const used=SONG.sections.map(s=>s.nm);return SEC_NAMES.find(n=>!used.includes(n))||'Section '+(SONG.sections.length+1)}
function addSection(from,dup){
  songCommit();
  const src=SONG.sections[from];
  const sec={id:'s'+Date.now().toString(36),nm:dup?src.nm+' 2':nextSecName(),g:JSON.parse(JSON.stringify(src.g))};
  SONG.sections.splice(from+1,0,sec);storeSong();openSection(from+1);
}
function moveSection(i,d){
  const a=SONG.sections,[x]=a.splice(i,1);a.splice(i+d,0,x);
  if(SONG.active===i) SONG.active=i+d; else if(SONG.active===i+d) SONG.active=i;
  storeSong();renderSong();
}
function deleteSection(i){
  SONG.sections.splice(i,1);
  if(SONG.active===i){storeSong();openSection(Math.max(0,i-1));return}
  if(SONG.active>i) SONG.active--;
  storeSong();renderSong();
}
function renameSection(el,i){
  el.contentEditable='true';el.focus();
  const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);
  const done=keep=>{el.contentEditable='false';const v=el.textContent.trim();
    if(keep&&v) SONG.sections[i].nm=v;storeSong();renderSong()};
  el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();el.blur()}if(e.key==='Escape'){el.textContent=SONG.sections[i].nm;el.blur()}});
  el.addEventListener('blur',()=>done(true),{once:true});
}

/* ─── layout options (Studio) ─── where the playbar, Play and the song's sections
   sit. Settings › Layout switches them live; saved in localStorage 'ritmo.ui'.
   For comparing, the address can set them too: ?pb=bottom&play=grid&sec=top */
const UI_KEY='ritmo.ui',UI={pb:'top',play:'bar',sec:'below'};
const UI_OPTS={
  pb:  {nm:'Playbar',       opts:[['top','Top'],['bottom','Bottom']]},
  play:{nm:'Play button',   opts:[['bar','In the playbar'],['grid','In the grid toolbar']]},
  sec: {nm:'Song sections', opts:[['below','Below the grid'],['top','Under the playbar']]}};
function loadUi(){
  try{Object.assign(UI,JSON.parse(localStorage.getItem(UI_KEY)||'{}'))}catch(e){}
  const q=new URLSearchParams(location.search);
  Object.keys(UI_OPTS).forEach(k=>{
    const ok=v=>UI_OPTS[k].opts.some(o=>o[0]===v);
    if(ok(q.get(k))) UI[k]=q.get(k);
    if(!ok(UI[k])) UI[k]=UI_OPTS[k].opts[0][0];
  });
}
function setUi(k,v){UI[k]=v;try{localStorage.setItem(UI_KEY,JSON.stringify(UI))}catch(e){}applyUi()}
function syncUiSegs(){document.querySelectorAll('[data-ui] .seg-b').forEach(b=>b.classList.toggle('on',UI[b.parentNode.dataset.ui]===b.dataset.v))}
function applyUi(){
  syncUiSegs();
  if(LAYOUT!=='e') return;
  const main=lq('.main'),order=[];
  if(UI.pb==='top') order.push(LY.playbar);
  if(UI.sec==='top') order.push(LY.song);
  order.push(lq('#notWrap'),lq('#dock'));
  if(UI.sec==='below') order.push(LY.song);
  if(UI.pb==='bottom') order.push(LY.playbar);
  order.forEach(n=>main.appendChild(n));
  document.body.classList.toggle('pb-bottom',UI.pb==='bottom');
  document.body.classList.toggle('sec-top',UI.sec==='top');
  document.body.classList.toggle('play-grid',UI.play==='grid');
  const play=lq('#playBtn');
  if(UI.play==='grid') LY.gtPlay.appendChild(play); else LY.transport.insertBefore(play,LY.transport.firstChild);
  closePops(null);
  if(typeof alignNotation==='function') requestAnimationFrame(alignNotation);
}

/* ─── settings: one modal for every setting ─── Appearance, the layout options
   (Studio) and the earlier layouts (desktop). It used to be the ⋯ popover. */
function buildSettings(){
  const ov=mk('div','ly-modal-ov ly-set-ov');ov.hidden=true;
  const m=mk('div','ly-modal ly-settings');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','lySetT');
  m.appendChild(mk('div','ly-modal-h','Settings'));m.firstChild.id='lySetT';
  const fld=(lbl,node)=>{const l=mk('div','ly-fld');l.append(mk('span','ly-fld-l',lbl),node);return l};
  // Appearance: the real System / Light / Dark control (wireTheme's listeners travel with it)
  const theme=lq('#segTheme'),cap=theme.previousElementSibling;
  if(cap&&cap.classList.contains('pop-cap')) cap.remove();
  const div=theme.nextElementSibling;if(div&&div.classList.contains('pop-div')) div.remove();
  m.appendChild(fld('Appearance',theme));
  if(LAYOUT==='e'){
    m.append(mk('div','ly-set-h','Layout'),mk('p','ly-modal-p ly-set-p','Try where things sit. Changes show right away and are remembered.'));
    Object.entries(UI_OPTS).forEach(([k,o])=>{
      const seg=mk('div','seg');seg.dataset.ui=k;
      o.opts.forEach(([v,nm])=>{const b=mk('button','seg-b',nm);b.type='button';b.dataset.v=v;b.addEventListener('click',()=>setUi(k,v));seg.appendChild(b)});
      m.appendChild(fld(o.nm,seg));
    });
  }
  // the earlier layouts (desktop only; switching reloads the page)
  const pick=lq('.ly-pick');
  if(pick){
    pick.querySelectorAll('.pop-div,.pop-cap').forEach(n=>n.remove());
    pick.className='ly-fld ly-pick';pick.insertBefore(mk('span','ly-fld-l','Earlier layouts'),pick.firstChild);
    m.appendChild(pick);
  }
  const done=mk('button','ly-primary ly-modal-done','Done');done.type='button';
  const foot=mk('div','ly-modal-f');foot.appendChild(done);m.appendChild(foot);
  ov.appendChild(m);document.body.appendChild(ov);LY.settings=ov;
  const close=()=>{ov.hidden=true;if(LY.gear&&LY.gear.offsetParent) LY.gear.focus()};
  done.addEventListener('click',close);
  ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  ov.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
}
function openSettings(){
  closePops(null);document.body.classList.remove('side-m'); // on a phone the drawer closes first
  LY.settings.hidden=false;syncUiSegs();
  (LY.settings.querySelector('.seg-b.on')||LY.settings.querySelector('button')).focus();
}

/* ─── score details: a small modal ─── */
function buildDetailsModal(){
  const t=lq('#titleIn'),a=lq('#authorIn');
  t.placeholder='Untitled groove';a.placeholder='Author';
  const ov=mk('div','ly-modal-ov');ov.hidden=true;
  const m=mk('div','ly-modal');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','lyDetT');
  m.innerHTML='<div class="ly-modal-h" id="lyDetT">Score details</div><p class="ly-modal-p">Shown on the sheet and on the image you copy.</p>';
  const f=(lbl,inp)=>{const l=mk('label','ly-fld');l.appendChild(mk('span','ly-fld-l',lbl));l.appendChild(inp);return l};
  const done=mk('button','ly-primary ly-modal-done','Done');done.type='button';
  const foot=mk('div','ly-modal-f');foot.appendChild(done);
  m.append(f('Title',t),f('Author',a),foot);ov.appendChild(m);document.body.appendChild(ov);
  LY.modal=ov;
  const close=()=>{ov.hidden=true;syncMeta();LY.meta.focus()};
  done.addEventListener('click',close);
  ov.addEventListener('mousedown',e=>{if(e.target===ov)close()});
  ov.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'||(e.key==='Enter'&&e.target.tagName==='INPUT')){e.preventDefault();close()}}); // preventDefault: or the Enter also clicks the title button that gets focus, reopening this
  [t,a].forEach(i=>i.addEventListener('input',syncMeta));
}
function openDetails(){closePops(null);LY.modal.hidden=false;const t=lq('#titleIn');t.focus();t.select()}
function syncMeta(){
  if(!LY.meta) return;
  const t=lq('#titleIn').value.trim(),a=lq('#authorIn').value.trim();
  const tt=LY.meta.querySelector('.ly-meta-t'),aa=LY.meta.querySelector('.ly-meta-a');
  tt.textContent=t||'Untitled groove';tt.classList.toggle('ly-ph',!t);
  aa.textContent=a||'Add an author';aa.classList.toggle('ly-ph',!a);
}
