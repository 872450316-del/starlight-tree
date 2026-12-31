// Match every gift to the original camera and chimes.
class ColorFlight {
  constructor(gift) {
    this.gift=gift;
    const random=Night.random(83124);
    this.sky=new MeteorField();
    this.dust=Array.from({length:198},()=>({
      along:random(), radius:random(), angle:random()*Night.tau,
      size:random(), light:random()
    }));
  }
  resize(b) {
    this.lead=null;
    const {w,h,cx,top,tall}=b;
    const {clamp,mix,smooth,palette}=Night;
    const portrait=1-smooth(.65,1.5,w/h);
    const scale=this.scale=clamp(Math.min(tall/520,w/560),.53,1.5);
    this.flights=this.gift.pickups.map(({light,beat,origin,side,duration},i)=>{
      const [id,height]=this.gift.drops[light], spec=Night.byKind.get(id);
      const direction=origin[0]<.5?1:-1, start=beat-duration;
      const x=cx+side*tall*.135,y=top+height*tall;
      const ox=(origin[0]-direction*portrait*.045)*w;
      const oy=Math.max(i%2?Math.min(84,h*.28):0,origin[1]*h);
      const bend=Math.min(tall*.13,oy*.48)*(1+.24*(i%3));
      const path=t=>{
        const u=smooth(start,beat,t),arc=Math.sin(Math.PI*u),drift=Math.min(t-start,0);
        return {
          x:mix(ox+direction*14*scale*drift,x,u)+direction*arc*(i%3-1)*21*scale,
          y:mix(oy+19*scale*drift,y,u)-arc*bend+10*scale*Math.sin(u*Night.tau)
        };
      };
      const ink=spec.pigment;
      return {id,start,beat,duration,i,path,side,light,ink,x,y,height,
        color:palette.indexOf(spec),
        slot:{...this.sky.byId.get(id),visible:true,depth:1.12,width:83*scale,
          height:38*scale,rotation:-direction*.54,ink}
      };
    });
    // Keep repeated paints distinct. At high counts the trails come in
    // close groups while the layer order and all final pigments survive.
    this.layers=this.gift.drops.map(([id,y,side],i)=>{
      const order=this.gift.events[i];
      const color=Night.palette.findIndex(v=>v.id===id);
      return {color,y,side,time:order.beat-.07,seed:(i*23+color*17)%104,
        from:{x:(cx+side*tall*.135)/w,y:(top+y*tall)/h}};
    });
  }
  stage(s,t,lead) {
    const {smooth}=Night;
    if (this.lead!==lead) {
      this.lead=lead;
      this.timedLayers=lead ? this.layers.map(d=>({...d,time:d.time+lead})) : this.layers;
    }
    s.drops=t<0 ? [] : t>=this.gift.timing.pickup ? this.timedLayers : this.timedLayers.filter(d=>d.time<=s.time);
    if (!s.decorating) return;
    s.streamLight=1-smooth(3.25,this.gift.timing.pickup,t);
    for (const f of this.flights) {
      if(t>=f.beat || t<f.start-1.32) continue;
      const point=f.path(s.motion<.5?f.beat:t);
      const focus=smooth(f.start-.31,f.start,t);
      const slot={...f.slot,...point,focus,alpha:smooth(f.start-1.32,f.start-.55,t)};
      if (s.motion<.5) slot.alpha*=.5*focus;
      s.items.push(slot);
      if(s.motion<.5) continue;
      if(t>=f.start) s.held={kind:f.id,id:slot.id,...point};
      else if(focus>.07&&!s.held) {s.hover=slot.id;s.hoverPoint=point}
    }
  }
  draw(ctx,b,s,t) {
    const end=this.gift.timing.pickup;
    if (t>=end+.24 || s.motion<.5) return;
    const {smooth,clamp,mix,pearl,glow,mote,glint}=Night;
    const {sin,cos,PI}=Math,k=this.scale;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=1-smooth(end-.08,end+.24,t);
    for (const f of this.flights) {
      const age=t-f.beat;
      if(t<f.start-.36 || age>1.28) continue;
      const pt=f.path(t),ink=f.ink;
      const flash=Math.exp(-((age/.13)**2));
      const shine=smooth(f.start-.34,f.start+.04,t)*(1-smooth(0,.43,age));
      glow(ctx,pt.x,pt.y,k*(102+63*flash),k*(72+60*flash),ink,.32*shine+.26*flash);
      glow(ctx,pt.x,pt.y,k*(66+58*flash),k*(3+3*flash),ink,.54*shine+.36*flash);
      glint(ctx,pt.x,pt.y,k*(16+12*flash),pearl,.94*shine,.14);
      if(t<f.start) continue;
      // Reconstruct the curved tail from time, so a pause, a rotation, or
      // a dropped frame never leaves a streak at an old screen coordinate.
      if(age<.55) {
        const head=clamp((t-f.start)/f.duration), fade=1-smooth(0,.54,age);
        const count=Math.ceil(head*clamp(b.w*.17,72,140));
        for(let j=0;j<count;j++){
          const u=head*j/count,v=(head-u)*f.duration/.49;
          if(v>1) continue;
          const p=f.path(f.start+f.duration*u);
          const amp=fade*(1-v)**1.14*(.61+.39*sin(u*22+f.i+age*8)**2);
          const dy=k*v*(sin(11*u+f.i*1.3)*14+v*16),x=p.x+k*cos(13*u+f.i)*8*v;
          mote(ctx,x,p.y+dy,21*k,ink,amp*.093);
          mote(ctx,x,p.y+dy,6*k,ink,amp*.57);
          if(j%4===0)glint(ctx,x+5*k*v,p.y+dy-13*k*v,k*(1.3+4*v),pearl,amp*.85,u*2);
        }
        for(const q of this.dust){
          const d=q.along, sample=t-d*.55;
          if(sample<f.start||sample>f.beat)continue;
          const pos=f.path(sample),angle=sample*14+q.angle+3*t;
          const rad=(3+23*d)*(q.radius+.16)*k;
          const x=pos.x+rad*cos(angle),y=pos.y+rad*sin(angle)+48*k*d*d;
          const size=(2.1+q.size**3*7)*k,light=(1-d)**1.53*(.89+.54*q.light);
          mote(ctx,x,y,size,q.light<.14?pearl:ink,light);
          if(q.size>.92)glint(ctx,x,y,size*.8,pearl,light*.82,angle*.04);
        }
      }
      if(age<=0)continue;
      const fade=smooth(0,.07,age)*(1-smooth(.36,1.28,age)),spread=smooth(.005,.605,age);
      glow(ctx,pt.x,pt.y,b.tall*(.07+spread*.16),b.tall*(.06+spread*.19),ink,.16*fade);
      // The grains wrap around the real cone as the dye travels into the tree.
      for(const q of this.dust){
        const drift=age*(.73+q.light*.46);
        const yy=clamp(f.height+(q.along-.5)*(.08+drift),.035,.98);
        const rad=b.tall*(.036+yy*.308)*(.64+.4*q.radius);
        const a=q.angle+drift*PI*2.1+f.i*3.619,z=sin(a);
        const x=mix(pt.x,b.cx+cos(a)*rad*b.xScale,spread);
        const y=mix(pt.y,b.top+b.tall*yy+z*rad*.105,spread);
        const light=fade*(.38+.68*q.light)*(.65+.35*z);
        mote(ctx,x,y,k*(3.3+9*q.size**3),ink,1.3*light);
        if(q.size>.93)glint(ctx,x,y,5.2*k,pearl,light,.28+q.angle);
      }
    }
    ctx.restore();
  }
}
