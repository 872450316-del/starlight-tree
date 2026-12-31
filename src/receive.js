function showGift(gift) {
  const byId=id=>document.getElementById(id);
  const {to,from,wish}=gift.fields;
  document.title=to?'送给'+to+'的圣诞树':'送给你的圣诞树';
  byId('wish').textContent=gift.line;
  byId('recipient').textContent=to?'致 '+to:'';
  byId('message').textContent=wish;
  byId('signature').textContent=from?'— '+from:'';
  if(gift.photo) {
    byId('picture').src=gift.photo;
    byId('picture').hidden=false;
  }
  const note=byId('note');
  const more=byId('read-letter');
  more.textContent=gift.photo?'查看照片和祝福':'读完整祝福';
  more.onclick=()=>{ note.hidden=false; byId('dismiss').focus(); };
  byId('wish').onclick=()=>{ if(!more.hidden)more.click(); };
  const hide=()=>{note.hidden=true;more.focus()};
  byId('dismiss').onclick=hide;
  note.onclick=e=>{if(e.target===note)hide()};
  document.addEventListener('keydown',e=>{if(!note.hidden&&e.key==='Escape')hide()});
  const caption=byId('wish');
  const measure=()=>{
    gift.hasMore=!!gift.photo || caption.scrollHeight>caption.clientHeight+1;
  };
  measure();
  if(document.fonts)document.fonts.ready.then(measure);
  window.addEventListener('resize',measure);
  if (window.ResizeObserver)new ResizeObserver(measure).observe(caption);
  runFilm(gift);
}
