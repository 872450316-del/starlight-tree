// One audio element for autoplay, the host callback and the controls.
function startPlayer(preferred) {
  const $ = id => document.getElementById(id);
  const music=document.createElement('audio');
  music.id='score';
  music.preload='auto';
  music.loop=false;
  music.hidden=true;
  music.setAttribute('playsinline','');
  music.setAttribute('webkit-playsinline','');
  document.body.prepend(music);
  let stage, sound, pause, tip;
  let visuals=null, paused=false, muted=false, away=false;
  let state='idle', generation=0, locked=false;
  let hasPlayed=false;
  let playbackEpoch=0, host=null, hostEpoch=-1, requests=0;
  let retry=0, canPlaySeen=false, readySeen=false;
  let openingAt=null, firstFrame=true, noteTimer=0, noteShown=false;
  const inWeChatView=/MicroMessenger/i.test(navigator.userAgent);
  // Only a regular iPhone Safari tab. Embedded browsers, especially
  // WeChat, own their autoplay grant and their own viewport.
  const ua=navigator.userAgent;
  const safari=!inWeChatView && !window.WeixinJSBridge && !navigator.standalone &&
    /iPhone|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) &&
    ua.match(/Version\/(\d+).*Mobile\/\S+ Safari\//);
  const phoneSafari=safari ? Number(safari[1]) : 0;
  let waitingForScene=false;
  // A native ready event can arrive mid-document. Use its play permission
  // synchronously, but keep the decoder at the first sample until the scene
  // exists. No pause, mute, new element or second permission request.
  function holdOpening() {
    if (visuals || waitingForScene || hasPlayed || music.currentTime>0) return;
    try {
      music.playbackRate=0;
      waitingForScene=music.playbackRate===0;
      if (!waitingForScene) music.playbackRate=1;
    } catch { /* Engines without zero rate retain the native play request. */ }
  }
  function releaseOpening() {
    if (!waitingForScene) return;
    waitingForScene=false;
    music.playbackRate=1;
  }
  const inactive=()=>document.hidden || away;
  // The interactive galaxy outlives the score. Only Replay begins a new run.
  let finished=false;
  const enabled=()=>!finished && !muted && !paused && !inactive();
  const pictureTime=()=>visuals ? visuals.position() : 0;
  function draw() {
    if (!sound) return;
    const pending=!muted && state==='blocked';
    const label=muted ? '开启音乐' : state==='failed' ? '重试音乐' :
      pending ? '自动播放受限，轻触画面听音乐' : '关闭音乐';
    sound.title=label;
    sound.setAttribute('aria-label',label);
    // A refused autoplay request is different from turning music off.
    // Only an actual playing event may start the moving level bars.
    sound.setAttribute('aria-pressed',muted ? 'false' : pending || state==='failed' ? 'mixed' : 'true');
    sound.classList.toggle('sounding',enabled() && state==='playing' && !music.paused && !music.muted && music.volume>0);
    if (!pending || !enabled()) {
      clearTimeout(noteTimer);
      noteTimer=0;
    } else if (!noteTimer && !noteShown && visuals) {
      // Allow time for the host callback without flashing a permission hint.
      noteTimer=setTimeout(()=>{
        if (state!=='blocked' || !enabled()) return;
        noteShown=true;
        tip.textContent='轻触画面听音乐';
        tip.hidden=false;
        if (!phoneSafari) noteTimer=setTimeout(draw,3500);
      },inWeChatView && !readySeen && !host ? 2000 : 1200);
    }
    // In Safari, keep the existing hint available while the score can
    // still join. Never ask for another tap after a successful start.
    const message=enabled() && state==='failed' ? '轻触重试音乐' :
      phoneSafari && pending && enabled() && noteShown ? '轻触画面听音乐' : '';
    if (tip.textContent!==message) tip.textContent=message;
    tip.hidden=!message;
    pause.classList.toggle('stopped',paused);
    pause.title=paused ? '继续播放' : '暂停';
    pause.setAttribute('aria-label',pause.title);
  }
  function stop() {
    clearTimeout(retry);
    playbackEpoch++;
    generation++;
    music.autoplay=false;
    music.pause();
    releaseOpening();
    draw();
  }
  function finish() {
    if (finished) return;
    finished=true;
    locked=false;
    state='ended';
    stop(); // invalidate outstanding host callbacks, requests
  }
  function atEnd() {
    return music.ended || (visuals && pictureTime()>=visuals.duration && !locked);
  }
  function select(file) {
    clearTimeout(retry);
    playbackEpoch++;
    generation++;
    locked=false;
    canPlaySeen=false;
    state='idle';
    music.src=file;
    // Explicitly start a fresh resource selection before requesting play.
    // Never call load() to retry the same in-flight play promise.
    music.load();
  }
  // While audible, the decoder owns time. Bind once per audible session.
  // A waiting -> playing transition or a long frame must never move the playhead.
  function join() {
    if (locked || !enabled() || music.paused || !visuals) return;
    const length=music.duration;
    if (!(length>0 && isFinite(length))) return;
    const time=pictureTime(), target=time, heard=music.currentTime;
    if (target>=length) return finish();
    locked=true;
    const gap=Math.abs(target-heard);
    // An early host grant may precede the first draw on a slow download.
    // Let the first frame take the decoder position; never repeat the opening.
    if (firstFrame || heard>time || gap<.075) return;
    // Only join late sound once. Make the lock visible before the seek:
    // some WebViews synchronously signal another waiting/playing pair.
    for (const ranges of [music.buffered,music.seekable]) {
      for (let i=0;i<ranges.length;i++) {
        if (target<ranges.start(i) || target>ranges.end(i)) continue;
        try { music.currentTime=target; return; } catch { break; }
      }
    }
    // A sequential-only decoder cannot jump ahead. If still in the
    // introduction, let the existing choreography start on the actual note.
    if (time>heard+.12 && time<length && !visuals.interacting()) visuals.restart();
  }
  function follow(time,step) {
    // Even without sound permission, subsequent taps should only interact
    // with the galaxy once the original film duration has elapsed.
    if (!finished && atEnd()) finish();
    if (finished) return step;
    if (firstFrame && !paused) {
      if (state==='playing') join();
      firstFrame=false;
    }
    // Draw the existing opening and enable its controls immediately.
    // Preserve the first notes and the four pickups when the WeChat bridge
    // or the first packet is late. Never hold for a refused host request,
    // a manual mute, or indefinitely while offline.
    if (openingAt===null) openingAt=performance.now();
    if (!locked && enabled() && time===0) {
      const age=performance.now()-openingAt;
      const wechat=inWeChatView || readySeen || !!window.WeixinJSBridge;
      const awaitingBridge=inWeChatView && !readySeen && !host && !hasPlayed;
      if (state==='blocked' && awaitingBridge && age<1900) return 0;
      if (state==='loading' && (!music.paused || awaitingBridge) &&
          age<(wechat && !hasPlayed ? 3000 : 400)) return 0;
    }
    if (!locked || !enabled() || music.paused) return step;
    if (music.seeking || music.readyState<2) return 0;
    const duration=music.duration, at=music.currentTime;
    if (!isFinite(at) || !(duration>0 && isFinite(duration))) return step;
    return Math.max(0,at-time);
  }
  function failed() {
    if (finished || state==='failed') return;
    releaseOpening();
    locked=false;
    generation++;
    state='failed';
    music.autoplay=false;
    draw();
  }
  function start(early=false) {
    if (!enabled() || (!visuals && !early)) return;
    if (atEnd()) return finish();
    if (state==='failed') select(preferred);
    if (state==='playing' && !music.paused) return;
    if (!visuals && early) holdOpening();
    const ticket=++generation;
    state='loading';
    draw();
    function rejected(error) {
      if (ticket!==generation || !enabled() || !music.paused) return;
        if (error.name==='NotSupportedError' || music.error) return failed();
      locked=false;
      state='blocked';
      draw();
    }
    try {
      music.autoplay=true;
      const promise=music.play();
      if (promise) promise.catch(rejected);
    } catch(e) { rejected(e); }
  }
  music.addEventListener('error',()=>{if(music.error)failed();});
  music.addEventListener('playing',()=>{
    if (!enabled()) return stop();
    if (music.paused) return;
    hasPlayed=true;
    // A host can grant playback only once. Never revoke that grant while
    // the canvas code downloads. The first frame owns the initial sync.
    join();
    clearTimeout(retry);
    state='playing';
    draw();
  });
  music.addEventListener('waiting',()=>{
    if (!music.paused && enabled() && state==='playing') {state='loading';draw();}
  });
  music.addEventListener('ended',()=>{if (music.ended) finish();});
  music.addEventListener('pause',()=>{
    if (music.ended) return finish();
    if (enabled() && music.paused && (state==='playing'||state==='loading')) {locked=false;state='blocked';draw();}
  });
  function setPaused(value) {
    paused=value;
    if (visuals) visuals.setPaused(paused);
    if (enabled()) start();
    else stop();
    draw();
  }
  function replay() {
    clearTimeout(retry);
    playbackEpoch++;
    if (visuals) visuals.restart();
    if (finished) state='idle';
    finished=false;
    firstFrame=true;
    openingAt=null;
    locked=enabled() && !music.paused && state==='playing';
    if (music.readyState>0) {
      try { music.currentTime=0; } catch { locked=false; }
    }
    setPaused(false);
    // A host can still require its callback on an explicit replay.
    // Do not touch an already-running element or override a manual mute.
    if (music.paused && enabled()) requestNativeStart();
  }
  function bind() {
    stage=$('stage');
    sound=$('sound');
    pause=$('pause');
    tip=$('sound-tip');
    $('replay').onclick=replay;
    pause.onclick=()=>setPaused(!paused);
    sound.onclick=()=>{
      if (finished) {
        // Change the preference for the next replay, never replay the music alone.
        muted=!muted;
        music.muted=muted;
        draw();
        return;
      }
      if (!muted && state!=='blocked' && state!=='failed') {
        locked=false;
        muted=true;
        music.muted=true;
        state='idle';
        stop();
      } else {
        muted=false;
        music.muted=false;
        if (paused) { state='idle'; draw(); }
        else start();
      }
    };
    function unlock() {
      const pending=!hasPlayed && state==='loading' && music.readyState<2;
      if (enabled() && state!=='failed' && (music.paused || state==='blocked' || pending)) start(true);
    }
    stage.addEventListener('pointerup',unlock,{passive:true});
    stage.addEventListener('touchend',unlock,{passive:true});
    stage.addEventListener('click',unlock);
    draw();
  }
  // Keep the host call synchronous. A pre-injected bridge can be a
  // placeholder, lose its first callback or become usable only at canplay.
  // Limit requests per actual bridge and playback epoch, including retries.
  function canTryNative() {
    return enabled() && (!locked || music.paused) && state!=='failed' && (state!=='playing' || music.paused);
  }
  function requestNativeStart(reason='initial') {
    // A pre-existing bridge needs no permission-bearing event stack.
    // Preload the track immediately but request its callback when the scene
    // is attached. A real host-ready event still receives a synchronous play.
    if (!visuals && reason!=='ready') return;
    const bridge=window.WeixinJSBridge;
    if (!canTryNative() || !bridge || typeof bridge.invoke!=='function') return;
    if (host!==bridge || hostEpoch!==playbackEpoch) {
      host=bridge;
      hostEpoch=playbackEpoch;
      requests=0;
      clearTimeout(retry);
    }
    // Keep one request for the actual host event, even after a stale
    // pre-injected placeholder has already consumed its retries.
    const firstReady=reason==='ready' && !readySeen;
    if (firstReady) readySeen=true;
    if ((!firstReady && requests>=3) || (requests && reason==='initial')) return;
    if (requests && reason==='media' && !music.paused && state!=='blocked') return;
    const epoch=playbackEpoch, ticket=++requests;
    let delivered=false;
    clearTimeout(retry);
    try {
      // No network details or identifiers are read or stored.
      bridge.invoke('getNetworkType',{},()=>{
        if (delivered) return;
        delivered=true;
        if (epoch===playbackEpoch && bridge===window.WeixinJSBridge && canTryNative())
          start(true);
      });
    } catch { /* a newly injected bridge may not yet accept calls */ }
    if (ticket<3 && epoch===playbackEpoch && canTryNative()) {
      retry=setTimeout(()=>{
        if (epoch!==playbackEpoch || ticket!==requests || !canTryNative()) return;
        // A pending callback must not consume all future opportunities.
        // Stop on an explicit denial from an already ready host.
        if (!delivered || bridge!==window.WeixinJSBridge)
          requestNativeStart('missing');
      },ticket===1 ? 450 : 1250);
    }
  }
  function onWeChatReady() {
    if (!canTryNative()) return;
    start(true);
    requestNativeStart('ready');
  }
  document.addEventListener('WeixinJSBridgeReady',onWeChatReady,true);
  window.addEventListener('WeixinJSBridgeReady',e=>{
    if (e.target===window) onWeChatReady();
  },true);
  document.addEventListener('DOMContentLoaded',()=>requestNativeStart());
  music.addEventListener('canplay',()=>{
    if (canPlaySeen) return;
    canPlaySeen=true;
    requestNativeStart('media');
  });
  function visibility() {
    if (visuals) visuals.visibility(inactive());
    if (!enabled()) stop();
    else {
      if (music.paused && state!=='failed') {
        locked=false;
        start();
      }
      requestNativeStart();
    }
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>{away=true;visibility();});
  window.addEventListener('pageshow',()=>{away=false;visibility();});
  music.defaultMuted=false;
  music.muted=false;
  // Use one locally rendered track for the entire animation.
  music.autoplay=false;
  select(preferred);
  requestNativeStart();
  // Check for late injection and replacement, including bridges which
  // publish no readiness event. Do not repeat calls on an unchanged host.
  if (inWeChatView) {
    for (const delay of [120,400,1000,2400,5000])
      setTimeout(()=>requestNativeStart(),delay);
  }
  return {
    bind,
    phoneSafari,
    attach(api) {
      visuals=api;
      releaseOpening();
      visuals.setPaused(paused);
      if (state==='idle' || (state==='blocked' && music.paused)) start();
      requestNativeStart();
    },
    replay,
    follow
  };
}
