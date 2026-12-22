float gro;
const vec2 F = vec2(0.0, 0.66);   // Fuss des Feuers
float flick;

vec3 sky(vec2 p){
  vec3 c = mix(vec3(0.055,0.095,0.18), vec3(0.006,0.012,0.040), smoothstep(0.8,2.1,p.y));
  vec2 g = p*90.0; vec2 id=floor(g); float h=hash(id);
  if(h>0.965){ vec2 o=vec2(hash(id+3.1),hash(id+7.7))-0.5; float d=length(fract(g)-0.5-o*0.6);
    c += vec3(0.8,0.86,1.0)*smoothstep(0.16,0.0,d)*(0.5+0.5*sin(t*2.5+h*60.0))*(h-0.965)*28.0; }
  c += vec3(0.05,0.06,0.10)*smoothstep(0.55,0.85,fbm(p*3.0+vec2(1.0,4.0)))*smoothstep(1.2,1.9,p.y);
  return c;
}
// Reihe Tannen als Silhouette
float pines(vec2 p, float n, float base, float hgt, float seed){
  float a=0.0;
  for(int k=-1;k<=1;k++){
    float i=floor(p.x*n)+float(k);
    float h=hash(vec2(i,seed)); float cx=(i+0.5+(h-0.5)*0.7)/n;
    float th=hgt*(0.55+0.75*hash(vec2(i,seed+9.0)));
    float y=(p.y-base)/th; if(y>1.0) continue;
    float saw=fract(y*11.0+h*7.0);
    float w=(1.0-y)*(0.55+0.45*(1.0-saw))*th*0.24 + 0.002;
    w*=0.82+0.36*noise(vec2(p.y*140.0,i*3.0+seed));
    a=max(a, smoothstep(0.004,-0.002,abs(p.x-cx)-w));
  }
  return max(a, smoothstep(0.003,-0.003,p.y-base));
}
vec4 stone(vec2 p, vec2 c, vec2 r, float seed){
  vec2 q=(p-c)/r;
  if(dot(q,q)>2.2) return vec4(0.0);
  float d=length(q) - 1.0 + (fbm(q*2.2+seed)-0.5)*0.45;
  if(d>0.04) return vec4(0.0);
  float z=sqrt(max(0.0,1.0-min(dot(q,q),1.0)));
  vec3 n=normalize(vec3(q.x,q.y,z+0.25));
  n.xy += (vec2(fbm(q*5.0+seed),fbm(q*5.0+seed+4.0))-0.5)*0.7; n=normalize(n);
  vec3 l=normalize(vec3(F.x-c.x, F.y+0.12-c.y, (c.y<F.y? -0.02:0.22)));
  float dif=max(dot(n,l),0.0);
  float rough=0.55+0.7*fbm(q*7.0+seed*2.0);
  vec3 col=vec3(0.16,0.14,0.13)*rough*(0.16 + dif*3.4*flick*vec3(1.0,0.55,0.25));
  col += vec3(0.02,0.035,0.07)*max(n.y,0.0)*rough;
  return vec4(col, smoothstep(0.04,-0.04,d));
}
vec4 logg(vec2 p, vec2 a, vec2 b, float r, float seed){
  vec2 ab=b-a; float L=length(ab); vec2 dir=ab/L, nor=vec2(-dir.y,dir.x);
  float u=dot(p-a,dir), v=dot(p-a,nor);
  float rr=r*(1.0+(noise(vec2(u*30.0,seed))-0.5)*0.25);
  float d=length(vec2(u-clamp(u,0.0,L), v))-rr;
  if(d>0.003) return vec4(0.0);
  float s=clamp(v/rr,-1.0,1.0); float round_=sqrt(max(0.0,1.0-s*s));
  float bark=fbm(vec2(u*26.0, asin(s)*5.0+seed));
  float ridge=smoothstep(0.35,0.65,fbm(vec2(u*14.0+seed, asin(s)*11.0)));
  vec3 col=vec3(0.11,0.055,0.028)*(0.35+1.3*bark)*(0.5+0.8*ridge);
  float near=exp(-length(p-F-vec2(0.0,0.06))*4.5);
  col*= 0.25+0.75*round_;
  col+= col*near*flick*vec3(7.0,3.2,1.2);
  // Glut in den Rissen
  float cr=fbm(vec2(u*34.0, v*60.0+seed)+vec2(t*0.25,0.0));
  float hot=smoothstep(0.52,0.70,cr)*exp(-length((p-F)*vec2(1.0,1.6))*7.0);
  float pulse=0.7+0.3*sin(t*5.0+cr*40.0+seed);
  col+=vec3(2.4,0.75,0.09)*hot*pulse*1.6;
  // Schnittflaeche
  float e=length(vec2((u-L)*1.7, v))/rr;
  if(e<1.0){ float ring=0.5+0.5*sin(e*24.0+fbm(p*90.0)*4.0);
    col=vec3(0.34,0.19,0.08)*(0.55+0.45*ring)*(0.35+near*flick*2.2); }
  return vec4(col, smoothstep(0.003,-0.001,d));
}
// eine Flammenschicht
float flame(vec2 p, vec2 o, float W, float H, float sp, float seed){
  vec2 q=p-o; float h=q.y/H;
  if(h<-0.15||h>1.35||abs(q.x)>W*2.2) return 0.0;
  float w1=fbm(vec2(q.x*5.0+seed, q.y*3.2-t*sp*1.1));
  float w2=fbm(vec2(q.x*11.0-seed, q.y*7.0-t*sp*2.3));
  float x=q.x + ((w1-0.5)*0.20 + (w2-0.5)*0.08)*smoothstep(0.0,0.7,h) + sin(t*1.7+seed+q.y*6.0)*0.018*h;
  float n=fbm(vec2(x*9.0/(0.6+W*3.0)+seed, q.y*4.2-t*sp*2.0));
  float n2=fbm(vec2(x*22.0, q.y*11.0-t*sp*4.0+seed));
  float width=W*(1.0-0.72*clamp(h,0.0,1.0))*smoothstep(-0.18,0.22,h);
  float shape=1.0-abs(x)/max(width,0.001);
  float f=shape*0.85 + (n-0.5)*2.4*(0.35+h) + (n2-0.5)*0.9*h - h*0.95 + 0.12;
  return clamp(f,0.0,1.0)*smoothstep(-0.12,0.06,h);
}
vec3 fireColor(float f){
  vec3 c=vec3(0.55,0.03,0.0)*smoothstep(0.02,0.22,f);
  c=mix(c, vec3(1.0,0.28,0.01), smoothstep(0.18,0.42,f));
  c=mix(c, vec3(1.0,0.62,0.06), smoothstep(0.42,0.66,f));
  c=mix(c, vec3(1.0,0.90,0.48), smoothstep(0.68,0.90,f));
  c=mix(c, vec3(1.0,0.98,0.86), smoothstep(0.90,1.0,f));
  return c;
}

vec3 scene(vec2 p){
  p = F + (p - F - vec2(0.0,0.05))/1.22;
  gro=mix(0.30,1.38,lvl);
  flick=0.82+0.3*noise(vec2(t*7.0,0.5))+0.12*noise(vec2(t*17.0,3.0));
  flick*=mix(0.5,1.12,lvl);
  vec3 col=sky(p);
  float glowF=exp(-length((p-F-vec2(0.0,0.2))*vec2(1.4,1.0))*3.2)*flick;
  // Wald
  col=mix(col, vec3(0.022,0.042,0.082)+vec3(0.05,0.018,0.004)*glowF, pines(p,9.0,0.86,0.46,2.0));
  col=mix(col, vec3(0.006,0.011,0.022)+vec3(0.10,0.035,0.007)*glowF*(0.5+fbm(p*30.0)), pines(p,5.0,0.80,0.62,5.0));
  // dicke Staemme links und rechts
  for(int s=0;s<2;s++){
    float sx= s==0 ? -0.43 : 0.45;
    float w=0.052-0.008*p.y + (noise(vec2(p.y*9.0,float(s)))-0.5)*0.008;
    float x=p.x-sx-0.01*sin(p.y*2.0+float(s)*3.0);
    float m=smoothstep(0.003,-0.003,abs(x)-w)*step(0.62,p.y);
    float side= s==0 ? smoothstep(-w,w,x) : smoothstep(w,-w,x);
    float bk=fbm(vec2(x*120.0,p.y*16.0+float(s)*9.0));
    vec3 tc=vec3(0.008,0.008,0.012)+vec3(0.55,0.22,0.06)*side*side*flick*exp(-length(p-F)*1.7)*smoothstep(0.3,0.75,bk);
    col=mix(col,tc,m);
  }
  // Boden
  if(p.y<0.86){
    float m=smoothstep(0.86,0.80,p.y+ (fbm(p*14.0)-0.5)*0.05);
    vec2 g=vec2(p.x/(1.0-p.y*0.75), 1.0/(1.04-p.y*0.75));
    float tex=fbm(g*vec2(38.0,60.0));
    float needles=smoothstep(0.62,0.9,noise(g*vec2(160.0,70.0)+fbm(g*30.0)*4.0));
    float li=exp(-length((p-F)*vec2(1.0,2.1))*3.4)*flick;
    vec3 gc=vec3(0.030,0.020,0.014)*(0.3+1.5*tex)+vec3(0.55,0.22,0.06)*li*(0.15+1.3*tex*tex+needles*0.9)
            +vec3(0.006,0.010,0.022)*tex;
    col=mix(col,gc,m);
  }
  col+=vec3(0.55,0.19,0.035)*glowF*0.55;
  // hintere Steine
  for(int i=0;i<6;i++){
    float a=3.14159*(0.12+0.76*float(i)/5.0);
    col=over(col, stone(p, F+vec2(cos(a)*0.29, sin(a)*0.075+0.005), vec2(0.062,0.042)*(0.85+0.3*hash(vec2(float(i),2.0))), float(i)*7.3));
  }
  // Glutbett
  vec2 eq=(p-F)*vec2(1.0,3.2);
  float bed=smoothstep(0.24,0.05,length(eq));
  float coal=fbm(p*vec2(55.0,90.0)+vec2(0.0,t*0.2));
  col=mix(col, vec3(0.05,0.015,0.008)+vec3(1.9,0.55,0.05)*smoothstep(0.46,0.75,coal)*(0.7+0.3*sin(t*3.0+coal*50.0)), bed);
  // hintere Scheite
  col=over(col, logg(p, F+vec2(-0.22,0.015), F+vec2(0.05,0.20), 0.030, 1.0));
  col=over(col, logg(p, F+vec2(0.23,0.02), F+vec2(-0.04,0.22), 0.028, 4.0));
  // Flammen
  float f1=flame(p, F+vec2(0.0,0.015), 0.20*mix(0.6,1.15,lvl), 0.66*gro, 1.35, 1.0);
  float f2=flame(p, F+vec2(-0.075,0.01), 0.11*mix(0.6,1.15,lvl), 0.42*gro, 1.7, 8.0);
  float f3=flame(p, F+vec2(0.08,0.01), 0.10*mix(0.6,1.15,lvl), 0.46*gro, 1.6, 15.0);
  float f=max(f1,max(f2*0.95,f3*0.95));
  vec3 fc=fireColor(f);
  float al=smoothstep(0.02,0.45,f);
  col=col*(1.0-al*0.8) + fc*al*1.08;
  col+=fc*smoothstep(0.6,1.0,f)*0.25;
  // vordere Scheite
  col=over(col, logg(p, F+vec2(-0.25,-0.035), F+vec2(0.10,0.055), 0.033, 2.0));
  col=over(col, logg(p, F+vec2(0.24,-0.04), F+vec2(-0.09,0.045), 0.034, 6.0));
  // kleine Zuengeln vor den Scheiten
  float f4=flame(p, F+vec2(0.01,-0.005), 0.085*mix(0.6,1.1,lvl), 0.24*mix(0.5,1.1,lvl), 2.1, 23.0);
  col+=fireColor(f4)*smoothstep(0.05,0.5,f4)*0.85;
  // vordere Steine
  for(int i=0;i<7;i++){
    float a=3.14159*(1.06+0.88*float(i)/6.0);
    col=over(col, stone(p, F+vec2(cos(a)*0.31, sin(a)*0.105+0.005), vec2(0.070,0.050)*(0.85+0.3*hash(vec2(float(i),5.0))), float(i)*3.7+40.0));
  }
  // Rauch
  float sm=fbm(vec2(p.x*4.0+sin(p.y*3.0-t)*0.3, p.y*3.0-t*0.55));
  float cone=smoothstep(0.28,0.0,abs(p.x-sin(p.y*2.0+t*0.4)*0.07)-(p.y-1.1)*0.16)*smoothstep(1.05,1.45,p.y)*smoothstep(2.2,1.5,p.y);
  col+=vec3(0.10,0.08,0.075)*smoothstep(0.45,0.85,sm)*cone*0.8;
  // Funken
  for(int i=0;i<70;i++){
    float k=float(i);
    if(k>8.0+62.0*lvl) break;
    float life=1.1+1.6*hash(vec2(k,1.0));
    float tt=t/life+hash(vec2(k,2.0)); float c=floor(tt), a=fract(tt);
    float r1=hash(vec2(k,c+3.0)), r2=hash(vec2(k,c+11.0));
    vec2 pos=F+vec2((r1-0.5)*0.22, 0.08);
    pos+=vec2((r2-0.5)*0.35*a + sin(a*9.0+k)*0.035*a, a*(0.45+0.9*r2)*gro);
    vec2 vel=vec2(cos(a*9.0+k)*0.35, 1.0); vel=normalize(vel);
    vec2 dd=p-pos; float along=dot(dd,vel), across=dot(dd,vec2(-vel.y,vel.x));
    float d=length(vec2(along*0.35, across));
    float br=(1.0-a)*smoothstep(0.0,0.08,a)*(0.6+0.4*sin(t*20.0+k*7.0));
    col+=vec3(1.0,0.55,0.14)*br*(smoothstep(0.0035,0.0,d)*1.6+0.0000025/(d*d+0.00004)*0.5);
  }
  // Vignette und weiche Ueberstrahlung
  col+=vec3(0.30,0.10,0.02)*exp(-length((p-F-vec2(0.0,0.17))*vec2(1.6,1.0))*6.0)*flick;
  return col;
}
