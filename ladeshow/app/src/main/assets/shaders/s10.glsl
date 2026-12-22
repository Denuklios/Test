// Zeichenregen: je voller, desto dichter; der Akku-Kern waechst
float glyph(vec2 f, float seed){
  vec2 g=floor(f*vec2(5.0,7.0)); if(g.x<0.0||g.x>4.0||g.y<0.0||g.y>6.0) return 0.0;
  float m=g.x<2.5?g.x:4.0-g.x; if(fract(seed*7.0)<0.5) m=g.x;
  vec2 c=fract(f*vec2(5.0,7.0))-0.5;
  return step(0.55,hash(vec2(m,g.y)+seed*31.0))*smoothstep(0.55,0.3,max(abs(c.x),abs(c.y)));
}
vec3 rain(vec2 p, float cols, float speed, float bright, float seed){
  float w=1.0/cols; float i=floor((p.x+0.5)/w);
  float h=hash(vec2(i,seed));
  if(h>0.35+0.65*lvl) return vec3(0.0);
  float ch=w*1.35; float row=floor(p.y/ch);
  float head=fract(h*7.0+t*speed*(0.5+hash(vec2(i,seed+2.0))))*(A/ch+22.0);
  float dist=row-(A/ch+8.0-head);
  if(dist<0.0||dist>18.0) return vec3(0.0);
  float id=hash(vec2(i,row)+floor(t*(dist<1.0?14.0:2.0)+h*9.0)*0.31);
  float g=glyph(vec2(fract((p.x+0.5)/w)*1.25-0.12, fract(p.y/ch)*1.2-0.1), id);
  float f=1.0-dist/18.0;
  vec3 c=dist<1.0?vec3(0.85,1.0,0.9):vec3(0.1,0.95,0.35)*f*f;
  return c*g*bright+vec3(0.0,0.2,0.06)*f*f*bright*0.18;
}
vec3 scene(vec2 p){
  vec3 col=vec3(0.0,0.012,0.006);
  col+=rain(p,42.0,0.20,0.35,3.0);
  col+=rain(p*1.0+vec2(0.013,0.0),26.0,0.28,0.75,11.0);
  col+=rain(p+vec2(0.031,0.0),16.0,0.36,1.0,23.0);
  vec2 c=vec2(0.0,A*0.54); vec2 q=p-c;
  float R=0.10+0.22*lvl;
  float hx=max(abs(q.x)*0.866+abs(q.y)*0.5, abs(q.y));
  col*=1.0-0.85*smoothstep(R*1.5,R*0.8,hx);
  col+=vec3(0.1,1.0,0.4)*(0.004/(abs(hx-R)+0.006))*(0.8+0.2*sin(t*5.0));
  col+=vec3(0.1,1.0,0.4)*smoothstep(0.003,0.0,abs(hx-R*1.22))*0.5*step(0.4,fract(atan(q.y,q.x)*3.0+t));
  if(hx<R){
    float n=fbm(q*14.0/(0.4+lvl)+vec2(t*0.3,-t*1.4));
    col+=vec3(0.05,0.8,0.3)*smoothstep(0.45,0.8,n)*(1.0-hx/R)*1.6;
    col+=vec3(0.6,1.0,0.7)*exp(-dot(q,q)/(R*R)*9.0)*0.7;
    float line=smoothstep(0.35,0.5,abs(fract(q.y*55.0-t*3.0)-0.5));
    col+=vec3(0.0,0.25,0.08)*line*0.4;
  }
  return col;
}
