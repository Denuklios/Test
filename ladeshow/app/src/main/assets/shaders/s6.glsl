// Pflanze: waechst mit dem Akku, ab 80 % blueht sie
vec4 leaf(vec2 p, vec2 base, float ang, float len){
  if(len<0.004) return vec4(0.0);
  vec2 q=rot(-ang)*(p-base); float u=q.x/len;
  if(u<0.0||u>1.0) return vec4(0.0);
  float bend=u*u*0.16*len; float v=(q.y+bend*(cos(ang)>0.0?1.0:-1.0))/len;
  float w=0.27*sin(pow(u,0.75)*3.14159)*(1.0-u*0.25);
  float d=(abs(v)-w)*len; if(d>0.004) return vec4(0.0);
  float side=clamp(v/max(w,0.001),-1.0,1.0);
  vec3 col=mix(vec3(0.02,0.16,0.05),vec3(0.20,0.55,0.12),0.5+0.5*side*sign(cos(ang))+0.25*(u-0.5));
  col*=0.8+0.35*noise(q*180.0);
  col+=vec3(0.22,0.35,0.08)*smoothstep(0.05,0.0,abs(side))*0.7;
  col+=vec3(0.12,0.22,0.05)*smoothstep(0.06,0.0,abs(fract(u*6.0-abs(side)*1.6)-0.5))*0.6;
  col+=vec3(0.5,0.8,0.5)*pow(max(side*sign(cos(ang)),0.0),4.0)*0.25;
  return vec4(col, fill(d));
}
vec3 scene(vec2 p){
  float base=0.82;
  vec3 col=mix(vec3(0.012,0.04,0.03),vec3(0.002,0.008,0.012),smoothstep(base,A,p.y));
  col+=vec3(0.05,0.12,0.05)*smoothstep(0.45,0.8,fbm(p*3.5+vec2(t*0.04,0.0)))*0.7;
  for(int i=0;i<14;i++){ float k=float(i); vec2 bp=vec2((hash(vec2(k,1.0))-0.5)*1.1, A*(0.35+0.55*hash(vec2(k,2.0))));
    col+=vec3(0.15,0.35,0.12)*smoothstep(0.09,0.02,length(p-bp))*0.16*(0.7+0.3*sin(t+k)); }
  float g=0.16+0.84*lvl; float H=A*0.36*g;
  float sway=sin(t*1.1)*0.02;
  vec2 tip=vec2(sway, base+H);
  col+=vec3(0.35,0.55,0.2)*exp(-length(p-tip)*4.0)*0.28;
  // Stiel
  float u=clamp((p.y-base)/H,0.0,1.0);
  float sx=sway*u*u+sin(u*3.0)*0.012;
  float sd=abs(p.x-sx)-(0.012-0.006*u)*(0.5+lvl);
  if(p.y>base&&p.y<base+H) col=mix(col,mix(vec3(0.08,0.25,0.06),vec3(0.3,0.55,0.15),smoothstep(-0.008,0.008,p.x-sx)),fill(sd));
  for(int i=0;i<9;i++){
    float k=float(i); float h=0.12+0.095*k;
    float grow=smoothstep(h*0.95, h*0.95+0.22, lvl+0.12);
    float side=mod(k,2.0)<0.5?1.0:-1.0;
    vec2 b=vec2(sway*h*h+sin(h*3.0)*0.012, base+H*h);
    float ang=(side>0.0?0.45:3.14159-0.45)+side*sin(t*1.6+k*1.7)*0.06;
    col=over(col, leaf(p,b,ang,(0.30-0.014*k)*grow*(0.55+0.45*g)));
  }
  // Knospe und Bluete
  float bloom=smoothstep(0.62,0.95,lvl);
  float R=0.03+0.14*bloom;
  for(int l=0;l<2;l++){
    float fl=float(l);
    vec2 q=rot(fl*0.63+sin(t*0.8)*0.06)*(p-tip);
    float r=length(q); if(r>R*1.2) continue;
    float an=atan(q.y,q.x); float pet=abs(cos(an*2.5));
    float edge=R*(1.0-fl*0.38)*(mix(0.35,1.0,bloom))*(0.55+0.45*pow(pet,0.45));
    vec3 pc=mix(vec3(1.0,0.55,0.75),vec3(1.0,0.94,0.96),r/edge+fl*0.15);
    pc*=0.75+0.35*pet+0.1*noise(q*200.0);
    col=mix(col,pc,fill(r-edge));
  }
  col=over(col, ball(p,tip,0.012+0.022*bloom,vec3(1.0,0.72,0.1),vec3(-0.4,0.6,0.7)));
  // Topf
  float py=(p.y-(base-0.20))/0.20;
  if(py>0.0&&py<1.0){
    float w=0.12+0.05*py; float x=p.x/w;
    float m=fill(abs(p.x)-w);
    vec3 pot=vec3(0.45,0.18,0.10)*(0.2+1.0*sqrt(max(0.0,1.0-x*x)))*(0.85+0.3*fbm(p*40.0));
    pot*=1.0+0.5*smoothstep(0.82,0.86,py)-0.4*smoothstep(0.80,0.82,py)*step(py,0.82);
    col=mix(col,pot,m);
  }
  col*=1.0-0.6*exp(-length(vec2(p.x*4.0,(p.y-base+0.215)*30.0)));
  // Gluehwuermchen
  for(int i=0;i<22;i++){
    float k=float(i); if(k>6.0+16.0*lvl) break;
    vec2 f=vec2((hash(vec2(k,5.0))-0.5)*0.9+sin(t*0.7+k)*0.07, base+hash(vec2(k,6.0))*A*0.42+cos(t*0.9+k*2.0)*0.05);
    float d=length(p-f);
    col+=vec3(0.85,1.0,0.35)*(0.00005/(d*d+0.00012))*(0.5+0.5*sin(t*3.0+k*4.0))*0.7;
  }
  return col;
}
