// Rakete: steigt hoeher, Flamme und Rauch werden groesser
vec3 scene(vec2 p){
  vec3 col=mix(vec3(0.42,0.18,0.18),vec3(0.04,0.09,0.24),smoothstep(0.35,A*0.45,p.y));
  col=mix(col,vec3(0.004,0.008,0.028),smoothstep(A*0.45,A*0.85,p.y));
  col+=stars(p+vec2(0.0,t*0.06),70.0,0.965)*smoothstep(A*0.35,A*0.6,p.y);
  float base=A*(0.29+0.25*lvl)+sin(t*3.0)*0.008;
  float S=0.070+0.020*lvl;
  vec2 q=p-vec2(sin(t*41.0)*0.0015*lvl, base);
  // Abgasstrahl
  float power=(0.25+0.75*lvl)*(1.0-off);
  if(q.y<0.0){
    float u=-q.y/(0.25+0.45*power);
    float w=S*(0.42+u*1.0)+0.004;
    float n=fbm(vec2(q.x*34.0, q.y*14.0+t*14.0));
    float n2=fbm(vec2(q.x*14.0, q.y*6.0+t*8.0));
    float x=q.x+(n2-0.5)*0.07*u;
    float f=clamp(1.0-abs(x)/w+(n-0.5)*1.1-u*0.75,0.0,1.0)*step(u,1.6)*step(0.02,power);
    vec3 fc=mix(vec3(0.9,0.18,0.0),vec3(1.0,0.62,0.08),smoothstep(0.1,0.45,f));
    fc=mix(fc,vec3(1.0,0.97,0.85),smoothstep(0.45,0.85,f));
    col=mix(col,fc,smoothstep(0.02,0.3,f));
    col+=fc*smoothstep(0.6,1.0,f)*0.3;
  }
  col+=vec3(1.0,0.45,0.08)*exp(-length((q+vec2(0.0,0.08))*vec2(1.6,1.0))*6.0)*0.8*power*(0.9+0.2*noise(vec2(t*22.0,1.0)));
  // Rumpf
  vec2 r=q/S;
  if(abs(r.x)<1.8&&r.y>-0.5&&r.y<6.2){
    float w=r.y<3.6?0.55:0.55*sqrt(max(0.0,1.0-pow((r.y-3.6)/2.2,2.0)));
    float dBody=max(abs(r.x)-w, max(-r.y, r.y-5.8));
    float fin=max(abs(r.x)-1.45+r.y*0.55, max(-r.y-0.35, r.y-1.7));
    fin=max(fin, -(abs(r.x)-0.45));
    col=mix(col,vec3(0.72,0.06,0.05)*(0.4+0.8*smoothstep(1.5,-1.5,r.x+0.3)),fill(fin*S));
    float x=clamp(r.x/max(w,0.01),-1.0,1.0);
    vec3 n=vec3(x,0.0,sqrt(1.0-x*x));
    float dif=max(dot(n,normalize(vec3(-0.55,0.0,0.75))),0.0);
    vec3 body=vec3(0.80,0.83,0.90)*(0.18+0.95*dif)+vec3(1.0)*pow(dif,24.0)*0.35;
    body+=vec3(1.0,0.42,0.1)*exp(-r.y*1.0)*0.55*power;
    if(r.y>4.6) body*=vec3(0.95,0.12,0.10);
    body*=1.0-0.55*smoothstep(0.05,0.0,abs(r.y-1.25))-0.55*smoothstep(0.05,0.0,abs(r.y-4.6));
    col=mix(col,body,fill(dBody*S));
    float win=length(r-vec2(0.0,3.3));
    col=mix(col,vec3(0.55,0.58,0.66),fill((win-0.34)*S));
    col=mix(col,vec3(0.05,0.2,0.4)+vec3(0.5,0.8,1.0)*smoothstep(0.25,0.0,length(r-vec2(-0.08,3.38))),fill((win-0.24)*S));
    col=mix(col,vec3(0.2,0.2,0.24),fill(max(abs(r.x)-0.3-(-r.y)*0.35, max(r.y, -r.y-0.35))*S));
  }
  // Rauchwolken am Boden
  for(int i=0;i<16;i++){
    float k=float(i); float side=mod(k,2.0)<0.5?1.0:-1.0;
    float u=fract(hash(vec2(k,1.0))+t*0.16);
    vec2 c=vec2(side*(0.02+u*0.55), 0.55+hash(vec2(k,2.0))*0.07+u*0.06);
    float R=(0.05+0.13*u)*(0.45+0.75*lvl);
    vec2 d=(p-c)/R; if(dot(d,d)>2.3) continue;
    float m=smoothstep(1.0,0.45,length(d)+(fbm(d*2.0+k-t*0.6)-0.5)*1.1);
    vec3 sc=mix(vec3(0.13,0.11,0.14),vec3(0.95,0.55,0.28),exp(-length(c-vec2(0.0,0.6))*4.0)*power);
    sc*=0.65+0.55*clamp(d.y*0.5+0.5,0.0,1.0);
    col=mix(col,sc,m*(1.0-u*0.8));
  }
  if(p.y<0.52) col=mix(vec3(0.015,0.012,0.018),col,smoothstep(0.34,0.52,p.y));
  return col;
}
