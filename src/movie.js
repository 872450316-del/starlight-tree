// A single pass through the receiver renderer, with no browser UI or camera frames.
const movieFormat=window.MediaRecorder && MediaRecorder.isTypeSupported &&
  ['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2'].find(x=>MediaRecorder.isTypeSupported(x));
function canMakeMovie() {
  return !!(movieFormat && HTMLCanvasElement.prototype.captureStream &&
    (window.AudioContext||window.webkitAudioContext) &&
    (window.OfflineAudioContext||window.webkitOfflineAudioContext) && window.AbortController);
}
function movieCaption(ctx,studio,gift){
  const {width:w,height:h,ratio}=studio;
  const {to,wish,from}=gift.fields;
  ctx.save();
  const font=size=>'500 '+size+'px "Snowfall Serif","Songti SC",serif';
  ctx.fillStyle='#efdebc';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.shadowColor='#061222';
  ctx.shadowBlur=7;
  const text = [to?'致 '+to:'',wish,from?'— '+from:''].filter(Boolean).join('  ');
  let lines=[], size=w>h?18:16;
  do{
    lines=[];
    ctx.font=font(size);
    for(const line of text.split(/\r?\n/)){
      let part='';
      for(const char of line){
        if(ctx.measureText(part+char).width>w*.88){lines.push(part);part='';}
        part+=char;
      }
      if(part)lines.push(part);
    }
    if(lines.length*size*1.45<h*.21 || size<=12)break;
    --size;
  }while(true);
  ctx.restore();
  const count=Math.max(2,Math.floor(h*.18/(size*1.4)));
  const pages=Math.max(1,Math.ceil(lines.length/count));
  const duration=gift.timing.end+(pages===1 ? 2 : pages*4);
  const draw=(t,opacity)=>{
    ctx.save();
    ctx.scale(ratio,ratio);
    ctx.globalAlpha=opacity;
    ctx.fillStyle='#efdebc';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.shadowColor='#061222';
    ctx.shadowBlur=7;
    ctx.font=font(size);
    const page=Math.min(pages-1,Math.floor(Math.max(0,t-gift.timing.end)/4));
    const slice=lines.slice(page*count,(page+1)*count);
    const top=h*.94-Math.max(0,slice.length-1)*size*1.4;
    slice.forEach((line,i)=>ctx.fillText(line,w/2,top+i*size*1.4));
    ctx.restore();
  };
  return {draw,duration};
}
function createMovieStage(gift,wide){
  const canvas=()=>document.createElement('canvas');
  const studio={width:wide?960:540,height:wide?540:960,ratio:4/3,
    land:canvas(),photons:canvas(),air:canvas(),stage:document.createElement('div'),
    wish:document.createElement('p'), standby:document.createElement('div')};
  const draw=runFilm(gift,studio);
  const surface=canvas();
  surface.width=studio.width*studio.ratio;
  surface.height=studio.height*studio.ratio;
  const ctx=surface.getContext('2d',{alpha:false});
  const caption=movieCaption(ctx,studio,gift);
  return {surface,studio,duration:caption.duration,draw(t){
    const a=draw(t);
    for(const layer of [studio.land,studio.photons,studio.air])
      ctx.drawImage(layer,0,0,surface.width,surface.height);
    if(a>.001)caption.draw(t,a);
  }};
}
async function makeMovie(data,signal,report) {
  const context=new (window.AudioContext||window.webkitAudioContext)();
  let capture,recorder,source,dest;
  try{
    await context.resume();
    const gift=makeGift(data);
    const track=await renderScore();
    if(signal.aborted || document.hidden || !track.duration)throw Error('中断');
    const scene=createMovieStage(gift,innerWidth>innerHeight);
    scene.draw(0);
    capture=scene.surface.captureStream(30);
    dest=context.createMediaStreamDestination();
    source=context.createBufferSource();
    source.buffer=track;
    source.connect(dest);
    capture.addTrack(dest.stream.getAudioTracks()[0]);
    recorder=new MediaRecorder(capture,{mimeType:movieFormat,videoBitsPerSecond:6500000,audioBitsPerSecond:160000});
    const parts=[];
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
    await new Promise((resolve,reject)=>{
      let raf=0,timer=0,failed=false;
      function clean(){
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        signal.removeEventListener('abort',abort);
        document.removeEventListener('visibilitychange',visibility);
      }
      function abort(){failed=true;clean();reject(Error('录制中断'));}
      function visibility(){if(document.hidden)abort();}
      recorder.onerror=abort;
      recorder.onstop=()=>{clean();if(!failed)resolve();};
      signal.addEventListener('abort',abort,{once:true});
      document.addEventListener('visibilitychange',visibility);
      const end=scene.duration;
      timer=setTimeout(abort,1000*(end+25));
      let last=-1,progress=-1;
      let start;
      function next(){
        const t=Math.max(0,context.currentTime-start);
        if(t-last>=.031){
          try{scene.draw(t)}catch{abort();return;}
          const pct=Math.min(99,Math.floor(100*t/end));
          if(progress!==pct)report(progress=pct);
          last=t;
        }
        if(t>=end){recorder.stop();return;}
        raf=requestAnimationFrame(next);
      }
      try {
        recorder.start();
        start=context.currentTime+.045;
        source.start(start);
        next();
      } catch {abort();}
    });
    const file=new Blob(parts,{type:'video/mp4'});
    if (!file.size) throw Error('视频未保存');
    return file;
  }finally{
    if(recorder && recorder.state!=='inactive')recorder.stop();
    if(source)try{source.stop()}catch{}
    if(capture)capture.getTracks().forEach(t=>t.stop());
    if(dest)dest.stream.getTracks().forEach(t=>t.stop());
    await context.close().catch(()=>{});
  }
}
