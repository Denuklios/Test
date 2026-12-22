// Polarlicht: waechst in die Hoehe und wird heller
vec3 aurora(vec2 p){
  vec3 col=vec3(0.0);
  for(int i=0;i<4;i++){
    float k=float(i); if(k>0.6+lvl*3.4) break;
    float x=p.x*(1.4+k*0.35)+k*3.7;
    float y0=A*(0.50+0.055*k)+(fbm3(vec2(x*1.6+t*0.16,k))-0.5)*0.42+sin(x*3.0+t*0.5)*0.035;
    float d=p.y-y0;
    float H=(0.14+0.55*lvl)*(0.5+0.9*fbm3(vec2(x*4.0-t*0.22,k+5.0)));
    float body=d>0.0?exp(-d/(H*0.42)):exp(d*55.0);
    float rays=0.35+0.65*pow(fbm3(vec2(p.x*34.0+k*9.0+sin(p.y*3.0+t)*0.8, t*0.55-p.y*0.6)),2.0)*2.2;
    vec3 c=mix(vec3(0.12,1.0,0.52),vec3(0.55,0.22,0.95),smoothstep(0.02,H*0.8,d));
    c=mix(c,vec3(0.1,0.75,1.0),0.35+0.35*sin(x*2.0+t*0.3+k));
    col+=c*body*rays*(0.55-0.07*k)*(0.45+0.75*lvl);
  }
  return col;
}
float ridge(float x){ return A*0.33+0.17*abs(fbm(vec2(x*2.6,1.3))-0.5)*2.0+0.09*exp(-sq((x+0.17)*6.0))+0.12*exp(-sq((x-0.28)*7.0))+0.02*fbm(vec2(x*22.0,2.0)); }
vec3 skyc(vec2 p){
  vec3 col=mix(vec3(0.02,0.07,0.13),vec3(0.003,0.006,0.026),smoothstep(A*0.35,A*0.9,p.y));
  return col+stars(p,75.0,0.96)+aurora(p)*(1.0-0.75*off);
}
vec3 scene(vec2 p){
  float lake=A*0.335;
  vec3 col;
  float water=step(p.y,lake);
  vec2 q=p;
  if(water>0.5){ q.y=2.0*lake-p.y; q.x+=(fbm(vec2(p.x*8.0,p.y*55.0-t*1.2))-0.5)*0.05*(0.3+(lake-p.y)*3.0); }
  float m=ridge(q.x);
  col=skyc(q);
  if(q.y<m){
    float snow=smoothstep(0.075,0.0,m-q.y+(fbm(q*vec2(26.0,14.0))-0.5)*0.11);
    float side=smoothstep(-0.004,0.004,ridge(q.x+0.012)-m);
    col=vec3(0.008,0.018,0.034)+vec3(0.13,0.30,0.34)*snow*(0.35+0.75*side)*(0.4+0.7*lvl);
  }
  if(water>0.5){
    col*=0.55; col+=vec3(0.005,0.018,0.03);
    col+=vec3(0.15,0.6,0.5)*smoothstep(0.75,1.0,noise(vec2(p.x*14.0,p.y*140.0-t*3.0)))*0.12*lvl;
  }
  col+=vec3(0.2,0.45,0.5)*smoothstep(0.004,0.0,abs(p.y-lake))*0.4;
  return col;
}
