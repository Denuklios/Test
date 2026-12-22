// Herz: waechst mit dem Akku und schlaegt
float beat(float x){ float a=fract(x/0.95); return exp(-sq((a-0.10)*11.0))+0.6*exp(-sq((a-0.34)*11.0)); }
float heart(vec2 p){
  p.x=abs(p.x);
  if(p.y+p.x>1.0) return sqrt(dot(p-vec2(0.25,0.75),p-vec2(0.25,0.75)))-sqrt(2.0)/4.0;
  return sqrt(min(dot(p-vec2(0.0,1.0),p-vec2(0.0,1.0)), dot(p-0.5*max(p.x+p.y,0.0),p-0.5*max(p.x+p.y,0.0))))*sign(p.x-p.y);
}
vec3 scene(vec2 p){
  float b=beat(t)*(1.0-off);
  float S=(0.34+0.36*lvl)*(1.0+0.07*b);
  vec2 c=vec2(0.0,A*0.55);
  vec2 q=(p-c)/S+vec2(0.0,0.55);
  float d=heart(q);
  vec3 col=vec3(0.03,0.004,0.012);
  col+=vec3(0.75,0.04,0.10)*exp(-max(d,0.0)*4.5)*(0.22+0.55*b)*(0.4+lvl);
  // Schockwellen bei jedem Schlag
  float a=fract(t/0.95);
  col+=vec3(1.0,0.15,0.2)*smoothstep(0.018,0.0,abs(d-a*0.8))*(1.0-a)*0.6;
  // aufsteigende Lichtfunken
  for(int i=0;i<26;i++){
    float k=float(i); float u=fract(hash(vec2(k,1.0))+t*(0.08+0.12*hash(vec2(k,2.0))));
    vec2 sp=vec2((hash(vec2(k,3.0))-0.5)*0.95+sin(t+k)*0.03, A*0.25+u*A*0.62);
    float dd=length(p-sp);
    col+=vec3(1.0,0.35,0.3)*(0.000035/(dd*dd+0.00012))*sin(u*3.14159)*0.45*lvl;
  }
  if(d<0.01){
    float inner=clamp(-d*3.2,0.0,1.0);
    float z=sqrt(inner);
    vec2 n2=vec2(heart(q+vec2(0.01,0.0))-d, heart(q+vec2(0.0,0.01))-d)*100.0;
    vec3 n=normalize(vec3(n2*(1.0-z), z+0.15));
    float dif=max(dot(n,normalize(vec3(-0.45,0.6,0.65))),0.0);
    vec2 w=(q-vec2(0.0,0.55))*3.0;
    float f=fbm(w+vec2(fbm(w*1.7+t*0.35),fbm(w*1.7-t*0.3))*2.0);
    float vein=pow(1.0-abs(f-0.5)*2.0,7.0);
    vec3 h=vec3(0.45,0.0,0.05)*(0.35+dif)+vec3(0.8,0.05,0.08)*f*0.7;
    h+=vec3(1.0,0.55,0.15)*vein*(0.4+1.2*b+0.5*lvl);
    h+=vec3(1.0,0.3,0.25)*pow(1.0-z,3.0)*0.9;
    h+=vec3(1.0,0.95,0.95)*pow(dif,28.0)*0.85;
    h*=1.0+0.35*b;
    col=mix(col,h,smoothstep(0.006,-0.006,d));
  }
  return col;
}
