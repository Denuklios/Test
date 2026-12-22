// Neon-Ring: waechst, der helle Bogen zeigt den Akkustand, spiegelt sich im nassen Boden
vec3 ring(vec2 p, vec2 c, float r){
  vec2 q=p-c; float d=abs(length(q)-r);
  float an=fract(atan(q.x,q.y)/6.28318+1.0);
  float on=smoothstep(0.004,-0.004,an-lvl);
  vec3 col=vec3(0.0); vec3 hue=mix(c1,c2,0.5+0.5*sin(an*6.28318+t*2.0));
  col+=hue*(0.0035/(d+0.006))*(0.25+0.9*on);
  col+=vec3(1.0)*smoothstep(0.010,0.002,d)*on;
  col+=hue*smoothstep(0.006,0.0,abs(length(q)-r-0.035))*0.5;
  col+=hue*smoothstep(0.004,0.0,abs(length(q)-r+0.035))*0.35;
  // Lichtpunkt am Ende des Bogens
  float a=lvl*6.28318; vec2 tip=c+vec2(sin(a),cos(a))*r;
  col+=mix(c2,vec3(1.0),0.6)*(0.0012/(dot(p-tip,p-tip)+0.0008))*(0.8+0.2*sin(t*12.0));
  // Energie, die um den Ring zieht
  float e=fbm(vec2(cos(an*6.28318-t),sin(an*6.28318-t))*2.6+vec2(length(q)*16.0,0.0));
  col+=hue*smoothstep(0.55,0.85,e)*exp(-d*26.0)*on*1.4;
  return col;
}
vec3 scene(vec2 p){
  float r=0.20+0.19*lvl; vec2 c=vec2(0.0,A*0.56);
  float fl=A*0.56-0.43;
  vec3 col=mix(vec3(0.012,0.02,0.03),vec3(0.002,0.004,0.008),smoothstep(fl,A,p.y));
  float smk=fbm(p*3.0+vec2(t*0.15,-t*0.25)+fbm(p*5.0+t*0.1));
  if(p.y>fl){
    col+=ring(p,c,r);
    col+=mix(c1,c2,smk)*smoothstep(0.4,0.85,smk)*exp(-abs(p.y-fl)*4.0)*smoothstep(0.0,0.12,p.y-fl)*0.35*(0.3+lvl);
  } else {
    float depth=fl-p.y;
    vec2 m=vec2(p.x+(fbm(vec2(p.x*12.0,p.y*40.0-t*1.5))-0.5)*0.07*(0.4+depth*3.0), 2.0*fl-p.y+(noise(vec2(p.x*30.0,p.y*90.0+t*2.0))-0.5)*0.03);
    float wet=smoothstep(0.35,0.65,fbm(vec2(p.x*5.0,depth*14.0)));
    col+=ring(p,c,r)*exp(-depth*14.0);
    col+=ring(m,c,r)*(0.18+0.5*wet)*exp(-depth*1.8);
    col+=vec3(0.02,0.03,0.035)*fbm(vec2(p.x*30.0,p.y*80.0));
  }
  return col;
}
