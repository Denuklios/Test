// Warp-Tunnel: je voller, desto schneller und heller
vec3 scene(vec2 p){
  vec2 c=vec2(sin(t*0.7)*0.03, A*0.53+cos(t*0.9)*0.03);
  vec2 q=p-c; float r=length(q)+0.0001; float a=atan(q.y,q.x)/6.28318+0.5;
  float depth=0.22/r; float speed=t*(0.7+1.6*lvl);
  vec3 col=vec3(0.004,0.004,0.02);
  float tw=a+depth*0.06+t*0.03;
  float n=fbm(vec2(fract(tw)*14.0, depth*1.6+speed*1.2));
  float n0=fbm(vec2(fract(tw+0.5)*14.0, depth*1.6+speed*1.2));
  n=mix(n,n0,smoothstep(0.12,0.0,min(fract(tw),1.0-fract(tw))));
  col+=mix(c1,vec3(0.35,0.2,0.95),0.5+0.5*sin(depth*2.0+t))*pow(n,3.0)*2.6*smoothstep(0.02,0.35,r)*(0.4+0.8*lvl);
  for(int l=0;l<3;l++){
    float fl=float(l); float N=60.0+fl*34.0;
    float cell=floor(a*N); float h=hash(vec2(cell,fl*7.0+1.0));
    if(h>0.35+0.6*lvl) continue;
    float z=fract(depth*(0.35+fl*0.1)+speed*(0.5+h)+h*9.0);
    float x=abs(fract(a*N)-0.5)/N*6.28318*r;
    float streak=smoothstep(0.0,0.05,z)*smoothstep(0.35+0.35*lvl,0.05,z);
    col+=mix(c2,vec3(1.0),h)*smoothstep(0.0022+0.002*r,0.0,x)*streak*smoothstep(0.03,0.25,r)*1.5;
  }
  float ring=smoothstep(0.06,0.0,abs(fract(depth*0.7+speed*0.9)-0.5));
  col+=c2*ring*smoothstep(0.05,0.3,r)*0.16;
  float R=0.015+0.07*lvl*(1.0+0.1*sin(t*8.0));
  col+=vec3(0.85,0.95,1.0)*(R*R/(r*r+R*R*0.45))*0.75;
  col+=c2*(R*0.35/(abs(q.y)+0.004))*exp(-abs(q.x)*7.0)*0.25;
  return col;
}
