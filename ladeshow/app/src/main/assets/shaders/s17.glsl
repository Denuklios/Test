// Lavalampe: je voller, desto mehr Lava
vec3 scene(vec2 p){
  float y0=0.74, y1=A*0.73;
  float u=(p.y-y0)/(y1-y0);
  float W=mix(0.20,0.10,u)+0.05*sin(u*3.14159);
  vec3 col=vec3(0.008,0.008,0.016)+mix(c1,c2,0.5)*exp(-length((p-vec2(0.0,A*0.5))*vec2(1.7,1.0))*3.2)*0.30*(0.35+lvl)*(1.0-off);
  if(u>0.0&&u<1.0){
    float x=p.x/W;
    float in_=fill(abs(p.x)-W);
    if(in_>0.0){
      vec3 liq=mix(vec3(0.02,0.02,0.07),c1*0.30,exp(-u*2.0));
      // Lava: weiche Klumpen, die verschmelzen
      float f=0.0;
      float fillh=0.035+0.075*lvl;
      f+=fillh*fillh/(sq(p.y-y0+0.02+0.012*sin(p.x*30.0+t*1.7))*3.0+p.x*p.x*0.06+0.0004);
      f+=0.0007/(sq(p.y-y1-0.012)*1.2+p.x*p.x*0.05+0.0003);
      for(int i=0;i<8;i++){
        float k=float(i); if(k>1.5+6.5*lvl) break;
        float ph=t*(0.28+0.22*hash(vec2(k,1.0)))*1.6+hash(vec2(k,2.0))*6.28;
        float v=0.5-0.5*cos(ph);
        vec2 c=vec2((hash(vec2(k,3.0))-0.5)*0.17*(1.0-v*0.5)+sin(t*0.6+k*2.0)*0.018, mix(y0+0.04,y1-0.06,v));
        float r=(0.024+0.033*hash(vec2(k,4.0)))*(0.65+0.55*lvl);
        vec2 d=p-c; d.y/=1.0+0.55*abs(sin(ph));
        f+=r*r/(dot(d,d)+0.0002);
      }
      float m=smoothstep(0.92,1.08,f);
      vec3 lava=mix(mix(c2,c1,u), vec3(1.0), smoothstep(1.3,4.0,f)*0.45);
      lava*=0.75+0.4*exp(-u*1.6)+0.25*smoothstep(1.8,1.0,f);
      liq=mix(liq,lava,m);
      liq+=c2*smoothstep(0.35,1.0,f)*(1.0-m)*0.35;
      // Glas
      liq*=0.45+0.62*sqrt(max(0.0,1.0-x*x));
      liq+=vec3(1.0)*smoothstep(0.10,0.0,abs(x+0.62))*0.20+vec3(1.0)*smoothstep(0.05,0.0,abs(x-0.75))*0.09;
      liq+=c2*pow(abs(x),8.0)*0.35;
      col=mix(col,liq,in_);
    }
  }
  // Metallkappe und Sockel
  float mw=-1.0;
  if(p.y>=y1&&p.y<y1+0.14) mw=mix(0.10,0.035,(p.y-y1)/0.14);
  if(p.y<=y0&&p.y>y0-0.09) mw=mix(0.115,0.20,(y0-p.y)/0.09);
  if(p.y<=y0-0.09&&p.y>y0-0.26) mw=mix(0.09,0.175,(y0-0.09-p.y)/0.17);
  if(mw>0.0){
    float x=p.x/mw;
    float brush=0.9+0.2*noise(vec2(p.x*400.0,p.y*8.0));
    vec3 me=vec3(0.30,0.32,0.38)*(0.15+1.1*sqrt(max(0.0,1.0-x*x)))*brush;
    me+=vec3(0.9)*pow(max(0.0,1.0-abs(x+0.45)*3.0),3.0)*0.55;
    me+=mix(c1,c2,0.5)*exp(-min(abs(p.y-y0),abs(p.y-y1))*30.0)*0.6*(1.0-off);
    col=mix(col,me,fill(abs(p.x)-mw));
  }
  // Tisch mit Spiegelung
  float tb=y0-0.26;
  if(p.y<tb){
    float d=tb-p.y;
    col=vec3(0.035,0.018,0.010)*(0.5+1.0*fbm(vec2(p.x*5.0,p.y*60.0)));
    col+=mix(c1,c2,0.5)*exp(-length(vec2(p.x*4.0,d*5.0)))*0.45*(0.3+lvl)*(1.0-off);
  }
  return col;
}
