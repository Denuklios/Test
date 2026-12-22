// Planeten: die Sonne waechst, Planeten kreisen
vec3 scene(vec2 p){
  vec2 c=vec2(0.0,A*0.54);
  vec3 col=vec3(0.004,0.004,0.016)+stars(p,60.0,0.96)+stars(p+3.0,130.0,0.975)*0.5;
  col+=vec3(0.10,0.04,0.16)*smoothstep(0.45,0.8,fbm(p*2.2+vec2(t*0.02,1.0)))*0.8;
  vec2 q=rot(-0.28)*(p-c);
  float tilt=0.46;
  float R=0.065+0.10*lvl;
  float orbit=length(vec2(q.x,q.y/tilt));
  for(int i=0;i<5;i++){
    float k=float(i); float o=0.21+k*0.082;
    col+=vec3(0.35,0.5,0.85)*smoothstep(0.0032,0.0,abs(orbit-o))*0.22;
  }
  // Sonne
  float d=length(q);
  float an=atan(q.y,q.x);
  float cor=fbm(vec2(an*5.0+sin(t*0.3), d*14.0-t*1.3));
  col+=vec3(1.0,0.48,0.08)*exp(-max(d-R,0.0)*(16.0-7.0*lvl))*(0.35+1.0*cor)*step(R*0.9,d);
  col+=vec3(1.0,0.35,0.05)*exp(-d*4.5)*0.35*(0.3+lvl);
  if(d<R){
    vec2 n=q/R; float z=sqrt(max(0.0,1.0-dot(n,n)));
    vec2 s=n/(0.6+z*0.7);
    float g=fbm(s*5.0+vec2(fbm(s*7.0+t*0.5),fbm(s*7.0-t*0.4))*1.8+vec2(t*0.2,0.0));
    vec3 sun=mix(vec3(0.85,0.18,0.0),vec3(1.0,0.66,0.06),smoothstep(0.3,0.6,g));
    sun=mix(sun,vec3(1.0,0.96,0.7),smoothstep(0.62,0.85,g));
    sun*=0.75+0.45*z;
    col=mix(col,sun,fill(d-R));
  }
  // Planeten
  for(int i=0;i<5;i++){
    float k=float(i); float o=0.21+k*0.082;
    float a=t*(0.95/(1.0+k*0.55))+k*2.1+0.7;
    vec2 pp=vec2(cos(a)*o, sin(a)*o*tilt);
    float r=(k<0.5?0.014:k<1.5?0.023:k<2.5?0.026:k<3.5?0.045:0.033)*(0.7+0.45*lvl);
    if(sin(a)>0.0 && d<R) continue;
    vec2 rel=q-pp; vec3 l=vec3(-pp/max(length(pp),0.01), sin(a)*0.9+0.25);
    if(length(rel)<r*2.6){
      vec3 base=k<0.5?vec3(0.6,0.55,0.5):k<1.5?vec3(0.95,0.7,0.35):k<2.5?vec3(0.15,0.42,0.95):k<3.5?vec3(0.85,0.65,0.45):vec3(0.82,0.72,0.48);
      float tex=fbm(rel/r*2.0+vec2(t*0.35+k*5.0,k));
      if(k>1.5&&k<2.5) base=mix(base,vec3(0.2,0.6,0.25),smoothstep(0.5,0.58,tex));
      if(k>1.5&&k<2.5) base=mix(base,vec3(0.95),smoothstep(0.55,0.75,fbm(rel/r*3.5+t*0.5)));
      if(k>2.5) base*=0.75+0.45*sin(rel.y/r*11.0+tex*4.0);
      col=over(col, ball(q,pp,r,base,l));
      if(k>3.5){
        vec2 rr=rot(0.3)*rel; float e=length(vec2(rr.x,rr.y*3.2))/r;
        float ring=smoothstep(1.35,1.45,e)*smoothstep(2.3,2.15,e)*(0.5+0.5*sin(e*26.0));
        if(rr.y<0.0||length(rel)>r) col=mix(col,vec3(0.9,0.82,0.62),ring*0.85);
      }
    }
  }
  // Komet
  float u=fract(t*0.13+0.2);
  vec2 head=vec2(-0.7+1.4*u, A*0.80-0.35*u);
  vec2 tail=head+vec2(-0.22,0.055);
  float h=clamp(dot(p-head,tail-head)/dot(tail-head,tail-head),0.0,1.0);
  float cd=length(p-head-(tail-head)*h);
  col+=vec3(0.6,0.85,1.0)*(0.0012/(cd+0.002))*(1.0-h)*smoothstep(0.03,0.0,cd)*lvl;
  return col;
}
