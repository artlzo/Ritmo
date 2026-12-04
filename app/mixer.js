// Ritmo — Mixer: a fader and a mute button per voice (hi-hat, snare, kick, toms,
// metronome). The levels and routing live in app/audio.js (MIX, applyMix).

function buildMixer(){
  const box=document.getElementById('mixer');
  box.innerHTML=MIX_CH.map(c=>`<div class="mix-row" data-ch="${c.id}">
    <button class="mix-mute" type="button"><svg class="ph"><use href="app/icons.svg#speaker-high"/></svg></button>
    <span class="mix-lbl">${c.nm}</span>
    <input type="range" class="rng mix-rng" min="0" max="100" value="${MIX[c.id]}" aria-label="${c.nm} volume">
    <span class="mix-v">${MIX[c.id]}</span></div>`).join('');
  box.querySelectorAll('.mix-row').forEach(row=>{
    const ch=row.dataset.ch,nm=MIX_CH.find(c=>c.id===ch).nm;
    const rng=row.querySelector('.mix-rng'),val=row.querySelector('.mix-v'),mute=row.querySelector('.mix-mute');
    const sync=()=>{
      const off=!!MUTE[ch]||MIX[ch]===0;
      val.textContent=MIX[ch];row.classList.toggle('muted',off);
      mute.querySelector('use').setAttribute('href','app/icons.svg#'+(off?'speaker-slash':'speaker-high'));
      mute.title=(MUTE[ch]?'Unmute ':'Mute ')+nm;
      if(typeof LAYOUT!=='undefined'&&LAYOUT) syncLayout();
    };
    rng.addEventListener('input',()=>{MIX[ch]=+rng.value;if(MIX[ch]>0)MUTE[ch]=false;applyMix();saveMix();sync()});
    mute.addEventListener('click',()=>{MUTE[ch]=!MUTE[ch];applyMix();saveMix();sync()});
    sync();
  });
}
