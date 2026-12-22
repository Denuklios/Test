// Gewitter: je voller, desto mehr und dickere Blitze
float bolt(vec2 p, vec2 a, vec2 b, float seed, float amp){
  float h=(a.y-p.y)/(a.y-b.y); float hc=clamp(h,0.0,1.0);
  float x=mix(a.x,b.x,hc);
  x+=(fbm(vec2(hc*9.0,seed))-0.5)*amp+(noise(vec2(hc*55.0,seed*3.0))-0.5)*amp*0.13;
  return length(vec2(p.x-x,(h-hc)*(a.y-b.y)))+hc*0.0015;
}
vec3 scene(vec2 p){
  float T=t*2.2;
  vec3 col=mix(vec3(0.07,0.06,0.17),vec3(0.015,0.015,0.05),smoothstep(0.5,A,p.y));
  float cl=fbm(p*vec2(2.2,3.2)+vec2(t*0.12,0.0)+fbm(p*4.0-vec2(t*0.2,0.0)));
  float top=smoothstep(A*0.55,A*0.85,p.y);
  col=mix(col, vec3(0.05,0.045,0.11)+vec3(0.10,0.09,0.2)*smoothstep(0.45,0.8,cl), top*smoothstep(0.3,0.6,cl));
  float ground=0.62+fbm(vec2(p.x*3.0,2.0))*0.16;
  float flash=0.0; vec3 glowc=vec3(0.0); float core=0.0;
  for(int i=0;i<4;i++){
    float k=float(i);
    if(k>0.5+lvl*3.2) break;
    float period=0.55+0.23*k;
    float c=floor(T/period+k*0.37), a=fract(T/period+k*0.37);
    float on=(k<0.5?0.55:0.0)+exp(-a*5.0)*(0.65+0.35*step(0.5,noise(vec2(t*30.0,k))));
    if(on<0.04) continue;
    float sd=c*7.13+k*17.0;
    vec2 s0=vec2(k<0.5?0.02:(hash(vec2(sd,1.0))-0.5)*0.8, A*0.80);
    vec2 e=vec2(s0.x+(hash(vec2(sd,2.0))-0.5)*0.4, ground);
    float d=bolt(p,s0,e,sd,0.30);
    for(int j=0;j<3;j++){
      float f=float(j); float hs=0.18+0.22*f;
      float x=mix(s0.x,e.x,hs)+(fbm(vec2(hs*9.0,sd))-0.5)*0.30;
      vec2 b0=vec2(x,mix(s0.y,e.y,hs));
      vec2 b1=b0+vec2((mod(f,2.0)<0.5?1.0:-1.0)*(0.12+0.2*hash(vec2(sd,f))), -0.14-0.2*hash(vec2(f,sd)));
      d=min(d, bolt(p,b0,b1,sd+f*3.0,0.14)+0.0022);
    }
    float w=(0.6+0.8*lvl)*(k<0.5?1.0:0.7);
    core+=smoothstep(0.006*w,0.0005,d)*on*1.5;
    glowc+=vec3(0.45,0.38,1.0)*(0.006*w/(d+0.012))*on;
    flash+=on*(k<0.5?0.3:0.6)*exp(-a*9.0);
  }
  col+=vec3(0.28,0.24,0.55)*flash*(0.25+smoothstep(0.35,0.8,cl)*top*1.4);
  col+=glowc*step(ground-0.02,p.y)+vec3(0.95,0.93,1.0)*core;
  // Regen
  vec2 rp=rot(0.22)*p; vec2 g=vec2(rp.x*90.0, rp.y*7.0+t*16.0);
  float rn=step(0.93,hash(floor(g)))*smoothstep(0.25,0.0,abs(fract(g.x)-0.5))*sin(fract(g.y)*3.14159);
  col+=vec3(0.35,0.4,0.6)*rn*(0.12+0.3*lvl+flash*0.3);
  if(p.y<ground){
    col=vec3(0.008,0.009,0.022)+vec3(0.05,0.045,0.12)*flash*fbm(p*14.0);
    float water=smoothstep(0.02,-0.02,p.y-0.42-fbm(vec2(p.x*4.0,9.0))*0.08);
    float rip=sin(p.y*260.0-t*6.0+sin(p.x*30.0)*2.0)*0.5+0.5;
    col+=water*vec3(0.14,0.12,0.35)*(0.25+flash)*rip*exp(-abs(p.x)*3.0);
  }
  return col;
}
