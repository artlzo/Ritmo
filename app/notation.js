// Ritmo — Notation: Ritmo state -> Groove Scribe URL -> engine ABC -> SVG, and lining the staff up with the grid.

/* ═══ ENGINE ADAPTER — render notation via GrooveScribe (groove_utils) ═══ */
const GU=new GrooveUtils();
// Ritmo note id -> GrooveScribe URL letter (nothing lost)
const H_MAP={x:'x',X:'X',o:'o',cr:'c',rd:'r',rb:'b'};   // closed/accent/open/crash/ride/bell
const S_MAP={o:'o',O:'O',g:'g',x:'x',z:'b'};            // normal/accent/ghost/cross-stick/buzz
const K_MAP={o:'o',f:'x'};                              // kick / hi-hat-foot -> splash
const T_MAP={o:'o'};
const STK_MAP={R:'R',L:'L'};
function encVoice(arr,map){return '|'+arr.map(v=>(v&&map[v])?map[v]:'-').join('')+'|';}
function stateToGrooveUrl(){
  const p=S.pattern;
  let u='?TimeSig='+S.tsNum+'/'+S.tsDen+'&Div='+S.div+'&measures='+S.measures+'&tempo='+S.bpm+'&swing='+S.swing;
  u+='&H='+encVoice(p.hihat,H_MAP)+'&S='+encVoice(p.snare,S_MAP)+'&K='+encVoice(p.kick,K_MAP);
  if(S.showToms) u+='&T1='+encVoice(p.tom1,T_MAP)+'&T4='+encVoice(p.tom2,T_MAP);
  if(S.showStick) u+='&Stickings='+encVoice(p.sticking,STK_MAP);
  // Score details -> engine renders Title (T:) and Author (C:) onto the sheet
  const title=(document.getElementById('titleIn').value||'').trim();
  const author=(document.getElementById('authorIn').value||'').trim();
  if(title) u+='&Title='+encodeURIComponent(title);
  if(author) u+='&Author='+encodeURIComponent(author);
  return u;
}
// Size the page for ONE staff line: joinMeasureLines puts up to measuresPerLine()
// measures per line, so the widest line has min(measures, mpl) measures.
// The engine's SVG comes out exactly renderWidth CSS px wide, so render at the
// size we want to show — no browser rescaling, which kept shrinking the music.
// Desktop (grid on one line): the staff lines up with the grid under it — it
// starts at the first cell and a measure of staff is as wide as a measure of
// cells (see gridGeom / alignNotation). Otherwise (phone, View mode) a measure
// gets at least 600px (more for 32nds), capped at the container width.
const MEASURE_PX=600;
function notationAvail(){return Math.min(1200,mainInnerWidth())||MEASURE_PX+40} // .notation-wrap max-width
// Two measures per line? When lined up with the grid: if two grid measures fit
// on screen (the staff then matches the grid's first two measures). Otherwise
// the usual readable-width rule.
function twoPerLine(g){return g?g.left+gridLineWidth(g,2)<=g.right+1:40+2*480<=notationAvail()}
// Where the grid's cells sit: left edge of the first cell, width of one
// measure of cells, gap between measures. null when there's nothing to line
// up with: View mode (no grid), or a phone, where one measure of cells is
// wider than the screen — the notation then fills the screen width instead.
function gridGeom(){
  if(document.body.classList.contains('view-mode')) return null;
  const row=document.querySelector('#gridWrap .g-row');if(!row) return null;
  const bt=row.querySelectorAll('.g-beat'),n=S.tsNum;if(bt.length<n) return null;
  const gw=document.getElementById('gridWrap'),sl=gw.scrollLeft;
  const a=bt[0].getBoundingClientRect(),b=bt[n-1].getBoundingClientRect();
  const m=document.querySelector('.main'),right=m.getBoundingClientRect().right-parseFloat(getComputedStyle(m).paddingRight);
  if(b.right+sl>right+1) return null; // first measure doesn't fit on screen
  return {left:a.left+sl,measW:b.right-a.left,
    sep:bt.length>n?bt[n].getBoundingClientRect().left-b.right:32,
    right,                                        // right edge of the page content
    scrolls:gw.scrollWidth>gw.clientWidth+1}; // grid wider than the screen (several measures)
}
function gridLineWidth(g,k){return k*g.measW+(k-1)*g.sep}
function notationWidth(){
  const measuresOnLine=Math.min(S.measures,measuresPerLine()),g=gridGeom();
  if(g) return Math.round(gridLineWidth(g,measuresOnLine));
  const perMeasure=Math.max(MEASURE_PX,spm()*24);
  return Math.max(280,Math.min(notationAvail(),40+measuresOnLine*perMeasure));
}
// Pin the notation's left edge to the grid's first cell, so its measures sit
// over the grid's. Exception: when the grid scrolls (several measures) and the
// notation is one measure per line, center it on the page instead.
function alignNotation(){
  const w=document.getElementById('notWrap'),g=gridGeom();
  if(!g){w.style.width=w.style.marginLeft=w.style.alignSelf=w.style.maxWidth='';return}
  w.style.maxWidth='none'; // two grid measures can be wider than the default 1200px cap
  // as wide as what was rendered (normal score or permutation sheet)
  const svgW=[...w.querySelectorAll('svg')].reduce((mx,sv)=>Math.max(mx,sv.width.baseVal.value),0);
  w.style.width=Math.round(svgW)+'px';
  // one measure per line under a scrolling grid: center it (pinned left it looks shifted)
  if(g.scrolls&&!(spm()<32&&twoPerLine(g))){w.style.alignSelf='center';w.style.marginLeft='';return}
  const m=document.querySelector('.main'),ml=m.getBoundingClientRect().left+parseFloat(getComputedStyle(m).paddingLeft);
  w.style.alignSelf='flex-start';
  w.style.marginLeft=Math.round(g.left-ml)+'px';
}

/* ═══ NOTATION — engine ABC → SVG ═══ */

// createABCFromGrooveData ends EVERY measure with "|\n" — a hard line break, so
// abc2svg gives each measure its own staff line. The legacy app instead joins
// measures with an ABC continuation ("\\\n") and only breaks every
// numberOfMeasuresPerLine (2, or 1 for 32nds+). Mirror that here by rewriting
// the measure-line endings inside each voice block. (groove_writer.js:2890)
// 2 measures per line like the legacy app (1 for 32nds+), but only when two
// measures still get a readable width — on a phone it's one per line.
function measuresPerLine(){
  if(spm()>=32) return 1;
  const g=gridGeom();
  return twoPerLine(g)?2:1;
}
function joinMeasureLines(abc,mpl){
  if(mpl<=1) return abc;
  const lines=abc.split('\n');
  let k=-1; // music-line index within the current voice block
  const isMusic=l=>/\|\s*$/.test(l)&&!/^[%A-Za-z]:/.test(l)&&l.charAt(0)!=='%';
  for(let i=0;i<lines.length;i++){
    if(/^V:/.test(lines[i])){k=-1;continue}
    if(!isMusic(lines[i])) continue;
    k++;
    // continue this line onto the next unless it ends the group of mpl,
    // ends the tune (||), or is the block's last music line
    if(k%mpl===mpl-1) continue;
    if(/\|\|\s*$/.test(lines[i])) continue;
    let j=i+1; while(j<lines.length&&!isMusic(lines[j])&&!/^V:/.test(lines[j]))j++;
    if(j<lines.length&&isMusic(lines[j])) lines[i]=lines[i].replace(/\s*$/,'')+'\\';
  }
  return lines.join('\n');
}
function renderNotation(){
  try{
    let abc;
    if(permActive()) abc=permutationABC();
    else{
      abc=GU.createABCFromGrooveData(GU.getGrooveDataFromUrlString(stateToGrooveUrl()),notationWidth());
      abc=joinMeasureLines(abc,measuresPerLine());
    }
    document.getElementById('notArea').innerHTML=GU.renderABCtoSVG(abc).svg;
    alignNotation();
  }catch(e){document.getElementById('notArea').innerHTML='<div style="color:#b00;padding:8px;font-size:12px">notation error: '+(e&&e.message||e)+'</div>';}
}
