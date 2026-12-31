// Reconstruct the actual paint sequence on the four musical accents.
function makeGift(record) {
  const saved=TreeLetter.unpack(record);
  if (record.v!==6 || saved.drops.length!==record.d.length ||
      record.d.length>4096 || record.o.length!==saved.ornaments.length ||
      record.p!==saved.photo || saved.tone!==record.t) throw Error('这份圣诞树数据不完整。');
  const drops=record.d.map(([id,y,side=0])=>[id,y,Number.isFinite(side)?Night.clamp(side,-1,1):0]);
  const cues=choreography.pickups;
  const size=drops.length;
  const events=drops.map(([id,y,side],light)=>{
    let index;
    if (size<=4) index=([[],[1],[0,2],[0,1,3],[0,1,2,3]])[size][light];
    else index=light*3/(size-1);
    const left=Math.floor(index), right=Math.ceil(index);
    const beat=Night.mix(cues[left].beat,cues[right].beat,index-left);
    const cue=cues[light%cues.length];
    return {...cue,light,side,beat,duration:cue.duration*Math.min(1,Math.sqrt(5/size))};
  });
  // With a very dense tree, group the flights into short waves; every
  // paint is still applied in sequence rather than resetting to a sample.
  const pickups=events.length<=12 ? events :
    Array.from({length:12},(_,i)=>({...events[Math.round(i*(size-1)/11)],duration:.54}));
  const {to,wish,from}=saved.fields;
  const line=[to?'致 '+to:'',wish,from?'— '+from:''].filter(Boolean).join('  ');
  const hasMore=!!saved.photo || Array.from(line).length>30 || /[\r\n]/.test(line);
  return {...saved, drops,events,pickups,star:saved.tone,timing:choreography.timing,line,hasMore};
}
