// Aquarium: Wasser steigt, mehr und groessere Fische
vec4 fish(vec2 p, vec2 pos, float s, float dir, vec3 base, float seed){
  vec2 q=(p-pos)/s; q.x*=dir;
  if(abs(q.x)>1.8||abs(q.y)>1.0) return vec4(0.0);
  q.y+=sin(q.x*2.2-t*9.0+seed)*0.10*smoothstep(0.6,-1.2,q.x);
  float body=(length(q*vec2(1.0,1.9))-1.0)*0.55;
  float tx=-(q.x+0.82);
  float tail=max(abs(q.y)-tx*0.85-0.04, max(-tx, tx-0.65+abs(q.y)*0.25));
  float fin=max(abs(q.x+0.1)-0.35+(q.y-0.45)*0.9, max(q.y-0.85, 0.3-q.y));
  float d=min(min(body,tail),fin);
  if(d>0.02) return vec4(0.0);
  float shade=0.55+0.6*clamp(q.y+0.5,0.0,1.0);
  vec3 col=base*shade;
  if(body>0.0) col=base*0.8*(0.8+0.3*sin(atan(q.y,q.x+0.6)*40.0));
  col=mix(col,vec3(0.98),smoothstep(0.12,0.08,abs(q.x-0.22+q.y*q.y*0.5))*step(body,0.0)*step(0.5,fract(seed)));
  col+=vec3(0.25)*smoothstep(0.55,0.75,noise(q*14.0))*step(body,0.0)*0.5;
  col+=vec3(0.6)*smoothstep(0.25,0.0,abs(q.y-0.22))*step(body,0.0)*0.25;
  float e=length(q-vec2(0.62,0.08));
  col=mix(col,vec3(1.0),smoothstep(0.15,0.13,e)); col=mix(col,vec3(0.02),smoothstep(0.09,0.07,e));
  return vec4(col, smoothstep(0.012,-0.012,d));
}
vec3 scene(vec2 p){
  float surf=A*(0.31+0.53*lvl)+sin(p.x*11.0+t*2.4)*0.014+sin(p.x*27.0-t*3.3)*0.006;
  vec3 air=mix(vec3(0.01,0.02,0.04),vec3(0.003,0.005,0.012),p.y/A);
  float depth=clamp((surf-p.y)/(A*0.7),0.0,1.0);
  vec3 col=mix(vec3(0.04,0.45,0.62),vec3(0.003,0.045,0.13),depth);
  // Sonnenstrahlen und Lichtnetz
  float ray=fbm(vec2((p.x+(p.y-surf)*0.35)*9.0, t*0.35));
  col+=vec3(0.25,0.6,0.65)*smoothstep(0.45,0.8,ray)*exp(-depth*2.2)*0.55;
  vec2 cp=p*9.0+vec2(fbm(p*4.0+t*0.3),fbm(p*4.0-t*0.25))*2.5;
  float ca=pow(1.0-abs(noise(cp)+noise(cp*1.3+t*0.4)-1.0),6.0);
  col+=vec3(0.3,0.75,0.8)*ca*0.18*exp(-depth*1.5);
  // Grund mit Steinen
  float sand=0.50+fbm(vec2(p.x*4.0,3.0))*0.16;
  // Seegras waechst mit
  for(int i=0;i<13;i++){
    float k=float(i); float bx=-0.5+k/12.0+(hash(vec2(k,1.0))-0.5)*0.05;
    float hh=(0.14+0.45*hash(vec2(k,2.0)))*(0.35+0.75*lvl);
    float u=(p.y-sand+0.08)/hh; if(u<0.0||u>1.0) continue;
    float x=bx+sin(t*1.5+k+u*3.5)*0.035*u;
    float d=abs(p.x-x)-0.014*(1.0-u)*(0.7+0.5*abs(sin(u*22.0+k)));
    col=mix(col, mix(vec3(0.01,0.12,0.07),vec3(0.12,0.55,0.22),u)*(0.7+0.3*hash(vec2(k,4.0))), fill(d));
  }
  if(p.y<sand){
    col=vec3(0.30,0.24,0.14)*(0.25+0.6*fbm(p*45.0))*(0.35+0.65*smoothstep(0.2,sand,p.y))+vec3(0.25,0.5,0.5)*ca*0.22;
  }
  for(int i=0;i<7;i++){
    float k=float(i); vec2 c=vec2(-0.45+k*0.15+hash(vec2(k,8.0))*0.05, sand-0.05+hash(vec2(k,9.0))*0.04);
    float rr=0.04+0.05*hash(vec2(k,7.0));
    vec2 q=(p-c)/vec2(rr*1.3,rr); if(dot(q,q)>1.8) continue;
    float d=length(q)-1.0+(fbm(q*2.0+k)-0.5)*0.5;
    col=mix(col, mix(vec3(0.05,0.06,0.09),vec3(0.25,0.2,0.28),clamp(q.y*0.7+0.5,0.0,1.0))*(0.6+0.8*fbm(q*6.0+k)), smoothstep(0.06,-0.06,d));
  }
  // Fische
  for(int i=0;i<9;i++){
    float k=float(i); if(k>1.5+7.5*lvl) break;
    float dir=mod(k,2.0)<0.5?1.0:-1.0;
    float x=fract(hash(vec2(k,11.0))+t*(0.05+0.08*hash(vec2(k,12.0))));
    if(dir<0.0) x=1.0-x;
    float y=min(sand+0.12+hash(vec2(k,13.0))*(A*0.45), surf-0.09)+sin(t*1.4+k)*0.02;
    vec3 fc=0.55+0.45*cos(6.28318*(hash(vec2(k,14.0))+vec3(0.0,0.33,0.67)));
    col=over(col, fish(p, vec2(x*1.5-0.75,y), (0.035+0.035*hash(vec2(k,15.0)))*(0.7+0.7*lvl), dir, fc, k*2.3+hash(vec2(k,16.0))));
  }
  // Blasen
  for(int i=0;i<22;i++){
    float k=float(i); float u=fract(hash(vec2(k,21.0))+t*(0.1+0.16*hash(vec2(k,22.0))));
    float y=sand+u*(surf-sand); float r=0.005+0.016*hash(vec2(k,23.0));
    vec2 bp=vec2((hash(vec2(k,24.0))-0.5)*0.95+sin(t*3.0+k)*0.012, y);
    float d=length(p-bp);
    col+=vec3(0.6,0.95,1.0)*(smoothstep(0.003,0.0,abs(d-r))*0.6+smoothstep(r*0.4,0.0,length(p-bp-vec2(-r,r)*0.35)))*step(y,surf-0.02);
  }
  col=mix(col,air+stars(p,70.0,0.98)*0.4,smoothstep(-0.003,0.003,p.y-surf));
  col+=vec3(0.7,0.97,1.0)*smoothstep(0.012,0.0,abs(p.y-surf))*0.8;
  return col;
}
