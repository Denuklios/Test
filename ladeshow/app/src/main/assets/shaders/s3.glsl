// Feuerwerk ueber der Stadt: je voller, desto mehr und groessere Raketen
vec3 hue(float h){ return 0.55+0.45*cos(6.28318*(h+vec3(0.0,0.33,0.67))); }
vec3 works(vec2 p, float water){
  vec3 col=vec3(0.0);
  for(int i=0;i<6;i++){
    float k=float(i);
    if(k>1.0+lvl*5.0) break;
    float period=1.5+0.5*hash(vec2(k,9.0));
    float tt=t/period+k*0.29+0.45; float cy=floor(tt), a=fract(tt);
    float s=cy*13.7+k*3.1;
    vec2 c=vec2((hash(vec2(s,1.0))-0.5)*0.72, A*(0.56+0.20*hash(vec2(s,2.0))));
    float R=(0.11+0.20*lvl)*(0.7+0.5*hash(vec2(s,4.0)));
    vec3 h=hue(hash(vec2(s,3.0)));
    if(a<0.25){
      float u=a/0.25; vec2 head=vec2(c.x, mix(0.75,c.y,1.0-(1.0-u)*(1.0-u)));
      float d=seg(p,head,head-vec2(0.0,0.10*(1.0-u)+0.01));
      col+=vec3(1.0,0.8,0.5)*(0.0007/(d+0.001))*smoothstep(0.1,0.0,d);
      continue;
    }
    float u=(a-0.25)/0.75; vec2 q=p-c;
    if(length(q)>R+0.22) continue;
    float ex=1.0-exp(-u*4.0); float fade=pow(1.0-u,1.4);
    col+=h*exp(-dot(q,q)/(R*R)*2.0)*0.22*fade;
    float an=atan(q.y,q.x); float rr=length(q+vec2(0.0,u*u*0.09));
    float n=34.0;
    for(int l=0;l<2;l++){
      float fl=float(l);
      float cell=floor(an/6.28318*n+fl*0.5);
      float ca=(cell+0.5-fl*0.5)/n*6.28318;
      float pr=R*ex*(1.0-fl*0.42)*(0.82+0.36*hash(vec2(cell,s+fl)));
      vec2 dir=vec2(cos(ca),sin(ca));
      vec2 pos=dir*pr-vec2(0.0,u*u*0.09);
      float d=seg(q,pos,pos-dir*0.05*(1.0-u)*R*3.0);
      float tw=0.7+0.3*sin(t*30.0+cell*5.0);
      col+=mix(h,vec3(1.0),fl*0.5)*(0.0016/(d+0.0022))*fade*tw*smoothstep(0.07,0.0,d);
      col+=vec3(1.0)*smoothstep(0.004,0.0,length(q-pos))*fade;
    }
  }
  return col*2.2;
}
vec3 scene(vec2 p){
  float hz=0.82;
  vec3 col=mix(vec3(0.06,0.05,0.13),vec3(0.004,0.006,0.022),smoothstep(hz,A*0.9,p.y))+stars(p,80.0,0.97)*0.6*step(hz+0.3,p.y);
  if(p.y>hz){
    col+=works(p,0.0);
    float id=floor((p.x+0.5)*17.0); float bh=hz+0.04+0.17*hash(vec2(id,3.0))*hash(vec2(id,7.0))+0.03;
    if(p.y<bh){
      col=vec3(0.012,0.012,0.028);
      vec2 g=vec2(fract((p.x+0.5)*17.0*4.0), fract(p.y*75.0));
      float lit=step(0.62,hash(floor(vec2((p.x+0.5)*68.0, p.y*75.0))));
      col+=vec3(1.0,0.72,0.35)*lit*step(0.25,g.x)*step(g.x,0.75)*step(0.3,g.y)*step(g.y,0.72)*0.75;
    }
  } else {
    float depth=hz-p.y;
    float w=(fbm(vec2(p.x*9.0,p.y*60.0-t*2.0))-0.5)*0.09*(0.3+depth*2.0);
    vec2 m=vec2(p.x+w, hz+depth*1.15);
    vec3 r=works(m,1.0);
    float id=floor((m.x+0.5)*68.0);
    r+=vec3(1.0,0.66,0.3)*step(0.6,hash(vec2(id,11.0)))*exp(-depth*5.0)*0.45;
    float rip=0.45+0.55*sin(p.y*230.0-t*5.0+fbm(p*20.0)*5.0);
    col=vec3(0.006,0.01,0.03)+r*rip*0.65*exp(-depth*1.2);
  }
  return col;
}
