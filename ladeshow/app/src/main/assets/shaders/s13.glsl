// Tannenbaum: immer gleich gross, die Lichter gehen mit dem Akku von unten nach oben an, bei voll der Stern
vec3 scene(vec2 p){
  float base=0.78;
  vec3 col=mix(vec3(0.10,0.17,0.34),vec3(0.008,0.012,0.045),smoothstep(0.7,A*0.85,p.y));
  col+=stars(p,75.0,0.965)*smoothstep(1.0,1.5,p.y);
  col+=vec3(0.95,0.95,0.85)*(fill(length(p-vec2(0.31,A*0.76))-0.045)*(0.8+0.3*fbm(p*40.0)));
  col+=vec3(0.3,0.4,0.65)*exp(-length(p-vec2(0.31,A*0.76))*9.0)*0.7;
  // Wald hinten
  for(int l=0;l<2;l++){
    float fl=float(l); float n=11.0-fl*4.0;
    float i=floor(p.x*n); float h=hash(vec2(i,fl+3.0));
    float th=0.17+0.17*h+fl*0.05; float y=(p.y-(base+0.12-fl*0.09))/th;
    float w=(1.0-y)*(0.6+0.4*(1.0-fract(y*7.0)))*th*0.24;
    float d=abs(p.x-(i+0.5)/n)-w;
    if(y<1.0) col=mix(col, mix(vec3(0.045,0.085,0.18),vec3(0.018,0.038,0.09),fl), max(fill(d), step(y,0.0)));
  }
  float S=1.0; float H=A*0.40; float W=0.37;
  float power=lvl*(1.0-off);
  col+=vec3(1.0,0.66,0.25)*exp(-length((p-vec2(0.0,base+H*(0.08+0.36*lvl)))*vec2(1.6,1.0))*3.4)*0.34*power;
  // Schnee am Boden
  float gl=base+0.02+sin(p.x*5.0+1.0)*0.022;
  if(p.y<gl){
    float d=(gl-p.y);
    col=mix(vec3(0.72,0.80,0.96),vec3(0.07,0.11,0.24),smoothstep(0.0,0.65,d))*(0.85+0.25*fbm(p*vec2(12.0,30.0)));
    col+=vec3(1.0,0.62,0.22)*exp(-length((p-vec2(0.0,base-0.04))*vec2(1.4,4.0))*3.0)*0.55*power;
    col+=vec3(1.0)*step(0.988,noise(p*240.0))*step(0.6,sin(t*3.0+p.x*90.0))*0.5;
  }
  // Stamm
  col=mix(col, vec3(0.20,0.10,0.04)*(0.4+1.0*smoothstep(0.03,-0.03,p.x)), fill(max(abs(p.x)-0.030*S, max(base-0.04-p.y, p.y-base-0.08*S))));
  // Zweige in Etagen, unten zuerst
  float y=(p.y-base-0.045*S)/H;
  for(int i=0;i<7;i++){
    float k=float(i); float y0=k*0.125; float y1=y0+0.30;
    float u=(y-y0)/(y1-y0); float wd=W*(1.0-k*0.115);
    float droop=pow(abs(p.x)/wd,2.0)*0.16;
    float uu=u+droop*0.9-0.14;
    if(uu<-0.35||uu>1.0) continue;
    float needle=(noise(vec2(p.x*150.0, p.y*60.0+k))-0.5)*0.30+(noise(vec2(p.x*55.0+k, p.y*55.0))-0.5)*0.34;
    float jag=abs(fract(p.x/S*17.0+k*0.37)-0.5)*0.22;
    float edge=abs(p.x)-wd*pow(max(1.0-uu,0.0),1.15)*(1.0+needle*0.55);
    float low=(-uu*(y1-y0)*H)+(jag-0.05+needle*0.5)*0.05*S;
    float d=max(edge,low);
    if(d<0.004){
      float light=clamp(uu*1.3+0.1,0.0,1.0);
      float tex=fbm(vec2(p.x*75.0+sign(p.x)*p.y*55.0, p.y*75.0));
      vec3 g=mix(vec3(0.008,0.055,0.04),vec3(0.04,0.30,0.14),tex*(1.35-light*0.5));
      g*=0.55+0.8*smoothstep(W,-W,p.x)*0.6+0.45*(1.0-light);
      float snow=smoothstep(0.50,0.68,fbm(vec2(p.x*24.0,p.y*55.0+k*3.0))+smoothstep(0.35,0.0,uu)*0.18-0.02)*smoothstep(0.5,0.05,uu);
      g=mix(g,vec3(0.80,0.87,1.0)*(0.75+0.35*tex),snow*0.85);
      col=mix(col,g,smoothstep(0.004,-0.002,d));
    }
  }
  // Lichterketten
  vec3 pal[4];
  pal[0]=vec3(1.0,0.25,0.22); pal[1]=vec3(1.0,0.78,0.25); pal[2]=vec3(0.3,0.65,1.0); pal[3]=vec3(1.0,0.4,0.85);
  // fill: bis zu dieser Hoehe (0..0.9 der Baumhoehe) brennen die Lichter
  float fill_=0.04+0.90*lvl;
  for(int i=0;i<8;i++){
    float k=float(i); float hh=0.07+k*0.11;
    float wd=W*(0.90-k*0.104);
    float tilt=(mod(k,2.0)<0.5?1.0:-1.0)*0.025;
    float x=p.x/wd;
    float ly=base+0.045+H*(hh+x*tilt+x*x*0.035);
    float lineOn=smoothstep(-0.01,0.01,fill_-hh-0.02);
    if(abs(x)<1.0) col+=vec3(0.75,0.6,0.25)*smoothstep(0.0028,0.0,abs(p.y-ly))*(0.16+0.36*lineOn);
    float n=max(2.0,10.0-k);
    float cell=floor((x*0.5+0.5)*n);
    for(int j=-1;j<=1;j++){
      float cc=cell+float(j); if(cc<0.0||cc>n-1.0) continue;
      float lx=((cc+0.5)/n-0.5)*2.0;
      float lh=hh+lx*tilt+lx*lx*0.035;
      vec2 lp=vec2(lx*wd, base+0.045+H*lh-0.007);
      float d=length(p-lp);
      if(d>0.11) continue;
      float on=smoothstep(-0.008,0.008,fill_-lh)*step(0.001,lvl)*(1.0-off);
      int ci=int(mod(cc+k,4.0));
      vec3 lc=ci==0?pal[0]:ci==1?pal[1]:ci==2?pal[2]:pal[3];
      float tw=0.80+0.20*sin(t*4.0+cc*2.1+k*1.3);
      col+=lc*(0.00017/(d*d+0.00013))*tw*on*0.8*smoothstep(0.11,0.03,d);
      col=mix(col,mix(lc*0.16,mix(lc,vec3(1.0),0.6*tw),on),fill(d-0.009));
    }
    // Christbaumkugeln zwischen den Ketten
    if(mod(k,2.0)<0.5){
      float m=floor(k*0.5);
      for(int j=0;j<3;j++){
        float fj=float(j); if(fj>2.0-floor(m*0.5)) break;
        float bx=(fj-(2.0-floor(m*0.5))*0.5)*0.55+(hash(vec2(m,fj))-0.5)*0.22;
        vec2 bp=vec2(bx*wd, base+0.045+H*(hh+0.06));
        vec3 bc=mod(m+fj,3.0)<0.5?vec3(0.85,0.05,0.08):mod(m+fj,3.0)<1.5?vec3(0.95,0.68,0.12):vec3(0.75,0.82,0.95);
        float lit=smoothstep(-0.03,0.03,fill_-hh-0.06)*(1.0-off);
        col=over(col, ball(p,bp,0.019,bc*(0.35+0.65*lit),vec3(-0.4,0.55,0.7)));
      }
    }
  }
  // Stern
  vec2 sp=vec2(0.0,base+0.045*S+H*1.05);
  vec2 s=rot(sin(t*0.8)*0.08)*(p-sp); float sa=atan(s.x,s.y); float sr=length(s);
  float m=abs(mod(sa+0.6283,1.2566)-0.6283);
  float star=sr*cos(m)-0.048*S*0.5/(0.5*cos(m)+0.69*sin(m)+0.0001)*0.62;
  float bright=smoothstep(0.95,0.99,lvl)*(1.0-off);
  col+=vec3(1.0,0.85,0.4)*(0.0016/(sr*sr+0.006))*bright*(0.8+0.2*sin(t*5.0));
  col+=vec3(1.0,0.9,0.55)*(0.0006/(abs(s.x)+0.002))*exp(-abs(s.y)*16.0)*bright*0.6;
  col+=vec3(1.0,0.9,0.55)*(0.0006/(abs(s.y)+0.002))*exp(-abs(s.x)*16.0)*bright*0.6;
  col=mix(col,mix(vec3(0.45,0.38,0.2),vec3(1.0,0.90,0.45),bright),fill(star));
  // Geschenke
  for(int i=0;i<4;i++){
    float k=float(i); float gx=k<0.5?-0.27:k<1.5?-0.15:k<2.5?0.14:0.27;
    float gw=(k<0.5||k>2.5)?0.050:0.033, gh=(k<0.5||k>2.5)?0.085:0.060;
    vec2 o=p-vec2(gx,base-0.06-mod(k,2.0)*0.015);
    if(abs(o.x)>gw+0.02||o.y<-0.02||o.y>gh+0.04) continue;
    vec3 gc=k<0.5?vec3(0.75,0.06,0.10):k<1.5?vec3(0.10,0.30,0.75):k<2.5?vec3(0.08,0.52,0.30):vec3(0.45,0.15,0.65);
    float d=max(abs(o.x)-gw, max(-o.y, o.y-gh));
    vec3 g=gc*(0.55+0.75*smoothstep(gw,-gw,o.x));
    if(abs(o.x)<0.008||abs(o.y-gh*0.72)<0.006) g=vec3(1.0,0.82,0.35);
    col=mix(col,g,fill(d));
    float bow=min(abs(length((o-vec2(-0.015,gh+0.010))*vec2(1.0,1.5))-0.013), abs(length((o-vec2(0.015,gh+0.010))*vec2(1.0,1.5))-0.013))-0.004;
    col=mix(col,vec3(1.0,0.82,0.35),fill(bow));
  }
  // Schnee faellt
  for(int l=0;l<3;l++){
    float fl=float(l); float sc=9.0+fl*7.0;
    vec2 g=p*sc; g.y+=t*(1.0+fl*0.25); g.x+=sin(g.y*0.8+fl*3.0)*0.35+fl*4.3;
    vec2 id=floor(g); float h=hash(id+fl*19.0);
    if(h<0.62) continue;
    vec2 o=vec2(hash(id+2.0),hash(id+5.0))-0.5;
    col+=vec3(0.85,0.9,1.0)*smoothstep(0.11,0.0,length(fract(g)-0.5-o*0.65))*(0.9-fl*0.22);
  }
  return col;
}
