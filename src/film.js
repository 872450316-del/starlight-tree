function runFilm(gift, studio=null) {
  const $ = id => studio ? studio[id] : document.getElementById(id);
  const stage = $('stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {clamp, smooth, mix} = Night;
  const flight = new ColorFlight(gift);
  const scene = new SnowScene($('land'), $('photons'), $('air'));
  const sky = new GalaxyExperience(stage);
  const hearts = new HeartRain(scene.photon,gift.timing);
  const player = studio ? {phoneSafari:0} : window.winterPlayer;
  const {pickup, camera, tree, expand, full, spread, reveal, settled, returned}=gift.timing;
  // Map the 9 second camera path onto the gift timeline. Interpolate
  // the same knots and slopes for both the camera and the existing fireworks.
  const slopes=camera.slice(1).map(([t,k],i)=>(k-camera[i][1])/(t-camera[i][0]));
  const velocity=camera.map((_,i)=>!i ? slopes[0] : i===slopes.length ?
    slopes[i-1] : 2/(1/slopes[i-1]+1/slopes[i]));
  function cameraClock(t) {
    const i=camera.findIndex(point=>point[0]>t);
    if (i===0) return t-pickup;
    if (i<0) {
      const [end,k]=camera[camera.length-1];
      return k+t-end;
    }
    const [a,k]=camera[i-1], [b,z]=camera[i], span=b-a, u=(t-a)/span;
    return mix(k,z,u*u*(3-2*u))+span*u*(1-u)*(velocity[i-1]*(1-u)-velocity[i]*u);
  }
  const wish = $('wish');
  let w=0, h=0, scale=0;
  let time=0, last=null, raf=0, paused=false, pageAway=false;
  let scatter=0, open=false, auto=true, drag=null, spin=0;
  let angle=gift.angle, skyTurn=0;
  let clearFrame=true, started=false, interactive=false;
  const inactive=()=>document.hidden || pageAway;

  // The painting, controls and hit area keep their original coordinates.
  // Only the background can extend into Safari's translucent surroundings.
  const fitChrome=player.phoneSafari>=26 ? safariBackground() : null;
  function safariBackground() {
    const root=document.documentElement;
    const layered=player.phoneSafari===26;
    const strips=[];
    root.classList.add('safari-tab');
    if (layered) {
      for (let i=0;i<2;i++) {
        const strip=document.createElement('canvas');
        strip.className='scenery-edge';
        strip.setAttribute('aria-hidden','true');
        document.body.insertBefore(strip,stage);
        strips.push(strip);
      }
    }
    // Read the original sky and water once per size, never from the GPU
    // particle canvas, and never in the playback loop.
    function tint(src, y, property) {
      const sample=src.getContext('2d').getImageData(0,y,src.width,1).data;
      const median=[0,1,2].map(channel=>{
        const values=[];
        for (let i=channel;i<sample.length;i+=32) values.push(sample[i]);
        return values.sort((a,b)=>a-b)[values.length>>1];
      });
      root.style.setProperty(property,'rgb('+median.join(',')+')');
    }
    let previous=null, pad=0;
    return (width,height,src)=>{
      if (window.visualViewport && Math.abs(window.visualViewport.scale-1)>.01) return;
      const full=width>height ? Math.min(screen.width,screen.height) : Math.max(screen.width,screen.height);
      const gap=layered ? Math.max(0,Math.ceil(Math.min(full-height,height/3))) : 0;
      const key=[width,height,src.width,src.height,gap].join('/');
      if (previous!==key) {
        previous=key;
        try {
          tint(src,0,'--sky-edge');
          tint(src,src.height-1,'--water-edge');
        } catch { /* A privacy setting may disable pixel reads. */ }
        pad=gap;
        // Safari 26 can sample scrollable content outside a fixed scene.
        // Safari 27 instead samples fixed layers. Keep those tabs unscrolled.
        root.classList.toggle('edge-depth',pad>0);
        strips.forEach((strip,i)=>{
          strip.hidden=!pad;
          if (!pad) return;
          strip.width=width;
          strip.height=pad;
          strip.style.height=pad+'px';
          strip.style.top=(i ? pad+height : 0)+'px';
          const ink=strip.getContext('2d');
          if (!ink) return;
          // The landscape contains no lettering, tree, deer or controls.
          const span=Math.max(1,Math.round(src.height*Math.min(i ? .08 : .1,pad/height)));
          ink.setTransform(1,0,0,-1,0,pad);
          ink.drawImage(src,0,i ? src.height-span : 0,src.width,span,0,0,width,pad);
        });
      }
      if (pad && Math.abs(window.scrollY-pad)>1) window.scrollTo(0,pad);
    };
  }

  function fit() {
    // The webview can update its visible bounds separately from the layout
    // viewport. Keep the fixed backdrop edge-to-edge without cancelling zoom.
    const view=window.visualViewport;
    const sameAxis=view && (view.width>view.height)===(window.innerWidth>window.innerHeight);
    const bounds=sameAxis && Math.abs(view.scale-1)<.01 ? view : null;
    stage.style.minWidth=bounds ? Math.ceil(bounds.width)+'px' : '';
    stage.style.minHeight=bounds ? Math.ceil(bounds.height)+'px' : '';
    const rect=stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr=Math.min(window.devicePixelRatio||1, 2, Math.sqrt(2200000/(rect.width*rect.height)));
    if (rect.width===w && rect.height===h && scale===dpr) {
      if (fitChrome) fitChrome(w,h,scene.emptyForest);
      return;
    }
    w=rect.width;
    h=rect.height;
    scale=dpr;
    scene.resize(w,h,scale,.5);
    if (fitChrome) fitChrome(w,h,scene.emptyForest);
    flight.resize(scene.box);
    clearFrame=true;
    schedule();
  }
  function schedule() {
    if (!raf && !inactive() && (!paused || clearFrame)) raf=requestAnimationFrame(frame);
  }
  function resetDrag() {
    drag=null;
    spin=0;
    sky.reset();
  }
  function setOpen(value) {
    resetDrag();
    open=value;
  }
  function restart() {
    time=scatter=skyTurn=0;
    last=null;
    angle=gift.angle;
    scene.lastTime=0;
    scene.flow=null;
    scene.skyClock=0;
    scene.keepsakeScatter=0;
    setOpen(false);
    auto=true;
    interactive=false;
    clearFrame=true;
  }
  function render(delta) {
    const k=cameraClock(time);
    // Preserve reduced motion, with the same musical cues in both modes.
    // During the opening use absolute times, so a late frame never changes
    // the end of a transition. Manual toggles retain their original easing.
    if (auto) {
      // Move the same particles back onto the lit tree after the final
      // falling heart. Use score time so the close survives missed frames.
      const inGalaxy=time>=expand && time<settled;
      if (open!==inGalaxy) setOpen(inGalaxy);
      scatter=smooth(expand,full,time)*(1-smooth(settled,returned,time));
      if (time>=returned) auto=false;
    } else {
      const rate=4.4/(reduced.matches ? .86 : spread);
      scatter=mix(scatter,open ? 1 : 0,1-Math.exp(-delta*rate));
      if (scatter<.001 && !open) scatter=0;
      if (scatter>.9995 && open) scatter=1;
    }
    if (open && !drag && !reduced.matches) {
      skyTurn+=spin*delta;
      spin*=Math.exp(-7.4*delta);
    }
    const state={
      time, growth:smooth(0,9,k),
      crown:time<pickup ? null : {x:.5,y:.09,time:time-k},
      angle, tone:gift.star, skyTurn, scatter, drops:[], expanded:open, tide:sky.tide,
      motion:reduced.matches ? .2 : 1, decorating:time<pickup, streamLight:0, galaxyMode:gift.galaxyMode,
      items:[], ornaments:gift.ornaments, fires:[], trail:[]
    };
    flight.stage(state,time,0);
    scene.draw(state);
    flight.draw(scene.ctx,scene.box,state,time);
    sky.draw(scene,state);
    // Keep the one-time coda on the score clock, even across dropped frames.
    const heartAge=time-full-reveal;
    if (open) hearts.draw(scene.ctx,scene.box,state,heartAge);
    const visible=smooth(tree+.05,tree+.78,time)*(1-smooth(expand-.55,expand+.04,time));
    const finalWish=smooth(settled+.32,returned,time)*(1-smooth(.05,.55,scatter));
    wish.style.opacity=Math.max(visible,finalWish).toFixed(3);
    // Replaying is available from the start. Interacting with the galaxy
    // still unlocks at the original reveal, independently of the buttons.
    if (time>=returned) interactive=true;
    if (!studio) {
      const show=time>=returned && !open && scatter<.1;
      $('read-letter').hidden=!show || !gift.hasMore;
      wish.style.pointerEvents=show && gift.hasMore ? 'auto' : 'none';
    }
    if (!started) {
      $('standby').hidden=true;
      started=true;
    }
    clearFrame=false;
  }
  if (studio) {
    scene.resize(studio.width,studio.height,studio.ratio,.5);
    flight.resize(scene.box);
    return seconds=>{
      const dt=Math.max(0,seconds-time);
      time=seconds;
      render(dt);
      return Number(wish.style.opacity);
    };
  }
  function frame(now) {
    raf=0;
    if (inactive() || !w || !h) return;
    const elapsed=last===null ? 0 : (now-last)/1000;
    if (last!==null && !clearFrame && elapsed < (reduced.matches ? .05 : .015)) return schedule();
    // The clock advances only while the first frame and the page are visible.
    // Returning from another WeChat view must never skip the tree or the reveal.
    const delta=paused ? 0 : Math.max(0,elapsed);
    last=now;
    // Use elapsed time before permission and while muted. Once audible,
    // follow the decoder even across long frames; bound only the physics.
    const advance=paused ? 0 : player.follow(time,delta);
    time+=advance;
    render(Math.min(.16,advance));
    schedule();
  }
  function setPaused(value) {
    paused=value;
    last=null;
    if (paused) {
      resetDrag();
      cancelAnimationFrame(raf);
      raf=0;
    }
    schedule();
  }
  function visibility(hidden) {
    pageAway=hidden;
    last=null;
    if (inactive()) {
      cancelAnimationFrame(raf);
      raf=0;
      resetDrag();
    } else {
      fit();
      schedule();
    }
  }
  let viewportFrame=0, settleTimer=0;
  function onViewport() {
    if (viewportFrame) return;
    viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;fit();});
  }
  function settleViewport() {
    onViewport();
    clearTimeout(settleTimer);
    settleTimer=setTimeout(onViewport,300);
  }
  window.addEventListener('resize',onViewport);
  window.addEventListener('orientationchange',settleViewport);
  window.addEventListener('pageshow',settleViewport);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize',onViewport);
    window.visualViewport.addEventListener('scroll',onViewport);
  }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage);
  function redrawMotion() { clearFrame=true; schedule(); }
  if (reduced.addEventListener) reduced.addEventListener('change',redrawMotion);
  else if (reduced.addListener) reduced.addListener(redrawMotion);

  // The premiere runs unattended. Once the tree returns the recipient
  // can still rotate the sky, gather stardust, or tap to revisit the tree.
  stage.onpointerdown=e=>{
    if (e.target.closest('#wish') && gift.hasMore) return;
    if (!e.isPrimary || e.button!==0 || paused || !interactive || drag) return;
    e.preventDefault();
    // An intentional gesture takes over; auto-close must not fight a drag.
    auto=false;
    const x=e.clientX, y=e.clientY;
    drag={id:e.pointerId,x,y,origin:x,moved:false};
    if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
    spin=0;
    if (open) sky.press(x,y);
  };
  stage.onpointermove=e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const x=e.clientX, y=e.clientY;
    if (open) sky.point(x,y);
    if (!drag.moved && Math.hypot(x-drag.origin,y-drag.y)<7) return;
    drag.moved=true;
    if (!sky.tide.held) {
      sky.cancelWait();
      const step=(x-drag.x)/w*2.55;
      if (open) { skyTurn+=step; spin=clamp(step*16,-1.2,1.2); }
      else angle+=step;
    }
    drag.x=x;
  };
  stage.onpointerup=e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const click=!drag.moved && Math.hypot(e.clientX-drag.origin,e.clientY-drag.y)<9;
    drag=null;
    if (!sky.release('pointer') && click) setOpen(!open);
  };
  stage.onlostpointercapture=stage.onpointercancel=e=>{
    if (drag && drag.id===e.pointerId) resetDrag();
  };
  stage.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('blur',resetDrag);
  fit();
  player.attach({setPaused, restart, visibility, duration:gift.timing.end, position:()=>time, interacting:()=>interactive});
}
