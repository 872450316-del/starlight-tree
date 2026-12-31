// 没有音频 API 时仍可查看礼物、暂停和重播。
function silentPlayer() {
  const pause = document.getElementById('pause');
  const replay = document.getElementById('replay');
  document.getElementById('sound').hidden = true;
  return {
    phoneSafari: 0,
    bind() {},
    follow: (t,step) => step,
    attach(api) {
      let paused = false;
      function set(value) {
        paused = value;
        api.setPaused(paused);
        pause.classList.toggle('stopped', paused);
        pause.title = paused ? '继续播放' : '暂停';
        pause.setAttribute('aria-label', pause.title);
      }
      pause.onclick = () => set(!paused);
      replay.onclick = () => { api.restart(); set(false); };
      document.addEventListener('visibilitychange',() => api.visibility(document.hidden));
    }
  };
}

async function openGift() {
  const standby = document.getElementById('standby');
  let gift;
  try {
    gift = makeGift(SnowLetter.read());
  } catch {
    document.getElementById('player').hidden = true;
    standby.textContent = '这份圣诞树链接不完整，请让朋友重新复制分享链接。';
    return;
  }
  try {
    const buffer = await renderScore();
    window.winterPlayer = startPlayer(scoreUrl(buffer));
  } catch {
    window.winterPlayer = silentPlayer();
  }
  window.winterPlayer.bind();
  showGift(gift);
}
openGift().catch(() => {
  document.getElementById('player').hidden = true;
  document.getElementById('standby').textContent = '暂时无法播放，请用新版浏览器打开。';
});

// 同一标签页粘贴另一份礼物时，浏览器只会更新井号后的内容。
if (document.getElementById('tree-data').textContent.trim()==='null') {
  window.addEventListener('hashchange', () => location.reload());
}
