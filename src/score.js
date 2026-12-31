// 礼物网页和 MP4 共用制作页已有的 Web Audio 配乐，无需外部音频文件。
async function renderScore() {
  const end = choreography.timing.end;
  const rate = 24000;
  const Render = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Render(1, Math.ceil(end * rate), rate);
  const music = new WinterMusic();
  music.ctx = ctx;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.58, 0);
  out.gain.setValueAtTime(0.58, end - 1.7);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  out.connect(ctx.destination);
  for (let i = 0; 0.05 + i * 0.77 < end; i++) {
    music.beat(out, i, 0.05 + i * 0.77);
  }
  return ctx.startRendering();
}

// 转成单声道 PCM，复用播放器的暂停、重播和声音同步逻辑。
function scoreUrl(buffer) {
  const samples = buffer.getChannelData(0);
  const bytes = 2 * samples.length;
  const data = new DataView(new ArrayBuffer(44 + bytes));
  const label = (i, word) => [...word].forEach((c,j) => data.setUint8(i+j,c.charCodeAt(0)));
  const u16 = (i, v) => data.setUint16(i,v,true);
  const u32 = (i, v) => data.setUint32(i,v,true);
  label(0,'RIFF');
  u32(4,36 + bytes);
  label(8,'WAVEfmt ');
  u32(16,16);
  u16(20,1);
  u16(22,1);
  u32(24,buffer.sampleRate);
  u32(28,buffer.sampleRate*2);
  u16(32,2);
  u16(34,16);
  label(36,'data');
  u32(40,bytes);
  for (let i = 0; i < samples.length; i++) {
    data.setInt16(44+2*i, Math.round(Night.clamp(samples[i],-1,1)*32767), true);
  }
  return URL.createObjectURL(new Blob([data],{type:'audio/wav'}));
}
