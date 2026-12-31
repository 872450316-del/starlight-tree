// A small population of the spiral's stars gathers into one three-dimensional
// cloud. The same grains then retain their relative positions in smaller
// groups, travelling down through the snow. There is no heart image or stroke.
class HeartRain {
  constructor(photons,timing) {
    const start=timing.full+timing.reveal;
    this.gather=timing.heartFull-start;
    this.release=timing.release-start;
    this.end=timing.settled-start;
    const rng=Night.random(241224);
    this.cloud=photons.skyOrbits;
    this.pink=[255,125,160];
    this.blush=[255,183,197];
    this.pearl=[255,234,218];
    this.tints=[this.pink,this.blush,[255,157,184],[213,186,232],this.pearl];
    this.lights=this.tints.map(ink=>this.makeLight(ink));
    // Slow, offset paths. Each row specifies side, depth, release delay,
    // duration, and wind phase in the galaxy's own local frame.
    this.paths=[
      [-.34,.48,.08,4.99,1.2],[.27,.86,.28,4.43,4.6],
      [-.13,.96,.67,4.73,2.3],[.39,.34,.85,4.32,5.8],
      [.055,.61,1.0,5.44,.8],[-.28,.25,1.32,5.14,3.6],
      [.21,.52,1.77,4.95,1.3],[-.065,.39,2.08,5.03,4.9],
      [.36,.19,2.56,4.54,2.1],
    ];
    this.lastDrop=4.08+Math.max(...this.paths.map(([, ,delay,duration])=>delay+duration));
    const jitter=()=>rng()+rng()+rng()-1.5;
    this.stars=Array.from({length:5900},(_,i)=>{
      // Round Bézier lobes, a gentle cleft and a tapered lower point.
      // Fold this profile around the volume and feather the silhouette.
      const u=rng(), t=u<.486?u/.486:(u-.486)/.514, q=1-t;
      const mirror=rng()<.5?-1:1;
      const x=mirror*(u<.486 ? 3*q*q*t*.165+3*q*t*t*.50+t*t*t*.50 :
        q*q*q*.50+3*q*q*t*.50+3*q*t*t*.224);
      const y=u<.486 ? -.203*q*q*q-3*q*q*t*.535-3*q*t*t*.43-t*t*t*.16 :
        -.16*q*q*q+3*q*q*t*.056+3*q*t*t*.268+t*t*t*.442;
      const ell=rng();
      const phi=(rng()-.5)*Math.PI;
      const band=ell<.43?0:ell<.81?1:2;
      const rim=.986+.010*Math.sin(u*21+mirror*.4)+.006*Math.cos(u*58);
      const r=band===0 ? Math.sqrt(rng()) : band===1 ?
        rim*(1-.075*Math.sin(phi)**2)+jitter()*.055 : 1.013+jitter()*.336;
      const z=Math.sin(phi)*Math.sqrt(Math.max(0,1-r*r*.91))*.26;
      let index;
      do {
        index=(photons.skyStart+Math.floor(rng()*WinterSky.extra))*4;
      }while(this.cloud[index]>.59 || this.cloud[index+3]<0);
      const salt=rng();
      const ink=salt<.32?0:salt<.56?1:salt<.82?2:salt<.93?3:4;
      const strength=rng(), radius=rng();
      return {
        x:x*r+.008*jitter(), y:y*r+.008*jitter(), z,
        index, ink, band, magnitude:(.30+.66*strength)*(band===2?.61:1),
        radius:1.9+2.33*radius**2+4.3*radius**24,
        flare:radius>.985&&strength>.39, skew:jitter(), drift:rng()-.5,
        dust:i%7===0, lane:i%this.paths.length, phase:rng()*Night.tau, lag:rng(),
        speed:.85+rng()*2.15
      };
    });
    this.point={};
  }
  makeLight(ink) {
    const tile=Night.layer();
    tile.width=tile.height=48;
    const c=tile.getContext('2d');
    const g=c.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,Night.rgba(ink,1));
    g.addColorStop(.14,Night.rgba(ink,.88));
    g.addColorStop(.27,Night.rgba(ink,.51));
    g.addColorStop(.5,Night.rgba(ink,.123));
    g.addColorStop(1,Night.rgba(ink,0));
    c.fillStyle=g; c.fillRect(0,0,48,48);
    return tile;
  }
  draw(ctx,box,state,age) {
    if (age<=0 || age>=this.end) return;
    const {w,h}=box, {smooth,mix,clamp,mote,glow,glint}=Night;
    const calm=state.motion<.5;
    // Three stages of the heart animation. Only advance the paths
    // faster; shimmer, breathing and 3D rotation keep their natural speeds.
    const t=calm ? 2.74 : age<this.gather ? 1.96*age/this.gather :
      age<this.release ? mix(1.96,4.02,(age-this.gather)/(this.release-this.gather)) :
      mix(4.02,this.lastDrop,(age-this.release)/(this.end-this.release));
    const drift=calm ? 2.74 : age;
    const cam=WinterSky.view(box,state);
    const span=Math.min(w*.50,h*.447);
    const size=clamp(span/194,.62,2.5);
    const formation=smooth(.04,1.96,t), departure=smooth(4.02,6.29,t);
    const breath=calm?0:Math.sin(2.22*drift-.4);
    const fade=calm?smooth(0,this.gather,age)*(1-smooth(this.release,this.end,age)):smooth(0,.52,t);
    const cx=w*mix(.50,cam.x,.35);
    const cy=h*mix(.39,cam.y,.47)-span*.035;
    const alpha=fade*formation*(1-departure);
    const pulse=span*(1+.025*breath);
    const roll=-.066+.054*Math.sin(drift*.77);
    const tilt=.17*Math.sin(drift*.91+.55)+.12*Math.sin(cam.turn);
    const cs=Math.cos(tilt), sn=Math.sin(tilt);
    const co=Math.cos(roll), si=Math.sin(roll);
    const spin=drift*.61;
    const sweep=drift*1.15;
    const amp=Math.min(w*.92,h*1.21);
    const groups=this.paths.map(([aim,z,delay,duration,phase])=>{
      const sec=t-4.08-delay;
      const split=smooth(0,1.69,sec);
      const f=clamp(sec/duration);
      const fall=.26*f+.74*f*f;
      const x=cx+amp*(aim*(.71+.33*f)+.052*Math.sin(phase+f*5.6));
      const y=cy+span*(.20*Math.sin(phase)+.16)+fall*(h*.963-cy);
      const width=span*(.111+.124*z)*(1-.21*f);
      const turn=.38*Math.sin(phase+f*5.1);
      return {x,y,z,width,split,f,co:Math.cos(turn),si:Math.sin(turn),
        disperse:smooth(.65,1,f),light:1-smooth(.66,.99,f)};
    });
    ctx.save();
    if (alpha>.001) {
      ctx.globalCompositeOperation='source-over';
      glow(ctx,cx,cy,span*1.32,span*1.14,[7,13,31],alpha*.68);
    }
    ctx.globalCompositeOperation='lighter';
    if (alpha>.001) {
      // Keep the gold nucleus visible between the pink, softly lit lobes.
      glow(ctx,cx,cy,pulse*.83,pulse*.66,this.pink,alpha*.12);
      for(const side of [-1,1]){
        glow(ctx,cx+side*pulse*.242,cy-pulse*.164,pulse*.316,pulse*.258,this.blush,alpha*.14);
      }
    }
    const dust=this.point;
    for(const p of this.stars) {
      const g=groups[p.lane];
      if (g.light<=0)continue;
      const pull=smooth(.63*p.lag,1.15+.83*p.lag,t);
      const split=p.dust?smooth(3.78,5.25,t):g.split;
      const phase=p.phase+drift*p.speed;
      const sparkle=(.5+.5*Math.sin(phase))**5;
      const cloudX=p.x*cs+p.z*sn;
      const depth=p.z*cs-p.x*sn;
      const floatX=.008*Math.sin(spin+p.phase), floatY=.009*Math.cos(.81*drift+p.phase);
      const perspective=1/(1-.35*depth);
      const dx=(cloudX*co-p.y*si+floatX)*perspective;
      const dy=(cloudX*si+p.y*co+floatY)*perspective;
      let x=cx+pulse*dx, y=cy+pulse*dy;
      if (pull<1 || p.dust) {
        WinterSky.project(box,cam,this.cloud,p.index,dust);
        const a=1-pull, twist=Math.sin(Math.PI*a);
        const ox=dust.x-cx,oy=dust.y-cy;
        x=mix(x,dust.x,a)-oy*.47*twist;
        y=mix(y,dust.y,a)+ox*.37*twist;
        if (p.dust) {
          x=mix(x,dust.x,split);
          y=mix(y,dust.y,split)+span*p.lag*.21*Math.sin(split*Math.PI);
        }
      }
      let small=0;
      if (split>0 && !p.dust) {
        const k=split;
        const spread=g.disperse;
        const xx=(p.x*g.co-p.y*g.si)+.028*Math.sin(phase);
        const yy=(p.y*g.co+p.x*g.si)+.027*Math.cos(phase);
        const twirl=Math.sin(k*Math.PI);
        const ux=g.x+(xx+spread*p.drift*3.2)*g.width;
        const uy=g.y+(yy+spread*(p.skew-.78*p.lag)*1.23)*g.width;
        x=mix(x,ux,k)+pulse*twirl*(.19*p.skew-.29*dy);
        y=mix(y,uy,k)+pulse*twirl*(.28*dx+.15*p.drift);
        small=k;
      }
      if (x<-15 || y<-15 || x>w+15 || y>h+15)continue;
      const sheen=Math.max(0, Math.cos(sweep*3-dx*5+dy*3))**8;
      const gleam=(.70+.60*sparkle+.42*sheen)*(1+depth*.61);
      const light=fade*p.magnitude*gleam*(.19+.81*pull)*g.light
        *(p.dust?1-split:1)*mix(1.11,.94,small);
      if (light<.008)continue;
      const radius=p.radius*size*(.98+.26*sparkle)*mix(1.48,.68+.19*g.z,small);
      ctx.globalAlpha=clamp(light);
      ctx.drawImage(this.lights[p.ink],x-radius*.5,y-radius*.5,radius,radius);
      if (p.band!==2 && p.lag>.53) {
        // Fine, drifting dust has a broader scattering lobe than the stars.
        const haze=radius*(3.4+.93*p.skew);
        ctx.globalAlpha=clamp(light*.105*(1-.26*small));
        ctx.drawImage(this.lights[p.ink<3?0:1],x-haze*.5,y-haze*.5,haze,haze);
      }
      if (p.flare) {
        const tint=this.tints[p.ink];
        mote(ctx,x,y,radius*3.6,tint,light*.23);
        mote(ctx,x,y,radius*.95,this.pearl,light*(.64+.83*sparkle));
        if(sparkle>.32)glint(ctx,x,y,radius*(.72+.69*sparkle),this.blush,light*sparkle,.15);
      }
    }
    ctx.restore();
  }
}
