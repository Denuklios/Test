// Herz: bleibt gleich gross, fuellt sich mit dem Akku und schlaegt
float beat(float x){ float a=fract(x/0.95); return exp(-sq((a-0.10)*11.0))+0.6*exp(-sq((a-0.34)*11.0)); }
float heart(vec2 p){
  p.x=abs(p.x);
  if(p.y+p.x>1.0) return sqrt(dot(p-vec2(0.25,0.75),p-vec2(0.25,0.75)))-sqrt(2.0)/4.0;
  return sqrt(min(dot(p-vec2(0.0,1.0),p-vec2(0.0,1.0)), dot(p-0.5*max(p.x+p.y,0.0),p-0.5*max(p.x+p.y,0.0))))*sign(p.x-p.y);
}
vec3 scene(vec2 p){
  float b=beat(t)*(1.0-off);
  float S=0.66*(1.0+0.05*b);
  vec2 c=vec2(0.0,A*0.54);
  vec2 q=(p-c)/S+vec2(0.0,0.55);
  float d=heart(q);
  vec3 col=vec3(0.03,0.004,0.012);
  col+=vec3(0.75,0.04,0.10)*exp(-max(d,0.0)*4.5)*(0.10+0.55*lvl+0.35*b*lvl);
  // Schockwellen bei jedem Schlag
  float a=fract(t/0.95);
  col+=vec3(1.0,0.15,0.2)*smoothstep(0.014,0.0,abs(d-a*0.7))*(1.0-a)*0.5*lvl;
  if(d<0.01){
    float inner=clamp(-d*3.2,0.0,1.0);
    float z=sqrt(inner);
    vec2 n2=vec2(heart(q+vec2(0.01,0.0))-d, heart(q+vec2(0.0,0.01))-d)*100.0;
    vec3 n=normalize(vec3(n2*(1.0-z), z+0.15));
    float dif=max(dot(n,normalize(vec3(-0.45,0.6,0.65))),0.0);
    // leeres Glas
    vec3 h=vec3(0.075,0.012,0.028)*(0.6+dif);
    // Fuellstand mit Wellen
    float wave=sin(q.x*9.0+t*2.6)*0.022+sin(q.x*17.0-t*3.7)*0.011;
    float level=-0.03+1.17*lvl+wave*smoothstep(0.0,0.08,lvl)*smoothstep(1.0,0.9,lvl);
    float liq=smoothstep(0.006,-0.006,q.y-level);
    vec2 w=(q-vec2(0.0,0.55))*3.0;
    float f=fbm(w+vec2(fbm(w*1.7+t*0.35),fbm(w*1.7-t*0.3))*2.0+vec2(0.0,-t*0.2));
    float vein=pow(1.0-abs(f-0.5)*2.0,7.0);
    vec3 lq=vec3(0.55,0.0,0.06)*(0.55+0.8*dif)+vec3(0.85,0.06,0.09)*f*0.7;
    lq+=vec3(1.0,0.5,0.15)*vein*(0.25+0.8*b);
    lq*=1.0+0.3*b;
    // Blasen in der Fluessigkeit
    for(int i=0;i<14;i++){
      float k=float(i); float u=fract(hash(vec2(k,1.0))+t*(0.14+0.2*hash(vec2(k,2.0))));
      vec2 bp=vec2((hash(vec2(k,3.0))-0.5)*0.75+sin(t*3.0+k)*0.02, u*max(level,0.05));
      float br=0.008+0.022*hash(vec2(k,4.0));
      float bd=length(q-bp);
      lq+=vec3(1.0,0.65,0.65)*(smoothstep(0.006,0.0,abs(bd-br))*0.6+smoothstep(br*0.5,0.0,length(q-bp-vec2(-br,br)*0.35))*0.8);
    }
    h=mix(h,lq,liq);
    // helle Oberflaeche
    h+=vec3(1.0,0.55,0.5)*smoothstep(0.022,0.0,abs(q.y-level))*0.85*step(0.01,lvl);
    h+=vec3(1.0,0.3,0.3)*pow(1.0-z,3.0)*0.8;
    h+=vec3(1.0,0.95,0.95)*pow(dif,28.0)*0.85;
    col=mix(col,h,smoothstep(0.006,-0.006,d));
  }
  // Glasrand
  col+=vec3(1.0,0.35,0.4)*smoothstep(0.012,0.0,abs(d))*0.75;
  return col;
}
