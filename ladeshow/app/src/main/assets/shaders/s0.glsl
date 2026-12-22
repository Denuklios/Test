// Energie-Kugel: Glaskugel, die waechst und sich mit wirbelnder Fluessigkeit fuellt
vec3 scene(vec2 p){
  vec2 c=vec2(0.0,A*0.54); float r=0.20+0.19*lvl;
  vec2 q=p-c; float d=length(q);
  vec3 col=vec3(0.006,0.012,0.022)+stars(p,60.0,0.975)*0.5;
  col+=c1*exp(-max(d-r,0.0)*7.0)*0.28*(0.85+0.15*sin(t*3.0))*(0.3+lvl);
  // Energiefaeden ringsum
  float an=atan(q.y,q.x);
  float ray=fbm(vec2(an*4.0+sin(t*0.4), d*6.0-t*2.2));
  col+=mix(c1,c2,ray)*pow(smoothstep(0.45,0.85,ray),2.0)*smoothstep(r+0.22*(0.3+lvl),r,d)*step(r,d)*1.6;
  if(d<r){
    vec2 n=q/r; float z=sqrt(1.0-dot(n,n));
    vec2 sp=n/(0.55+z*0.75);
    vec2 w=rot(t*0.5+length(sp)*3.0)*sp;
    float f=fbm(w*2.6+vec2(fbm(w*3.0+t*0.4), fbm(w*3.0-t*0.3))*1.6);
    float level=-1.0+2.0*(0.06+0.9*lvl)+sin(n.x*4.0+t*2.6)*0.05+sin(n.x*9.0-t*4.0)*0.025;
    float liq=smoothstep(0.02,-0.02,n.y-level);
    vec3 in_=vec3(0.01,0.03,0.05)+c2*f*0.10;
    vec3 lq=mix(c1*0.25, c2, smoothstep(0.3,0.75,f))+vec3(1.0)*smoothstep(0.68,0.9,f)*0.8;
    lq+=c1*exp(-length(n-vec2(0.0,-0.2))*2.5)*0.6;
    in_=mix(in_,lq,liq);
    in_+=vec3(1.0)*liq*smoothstep(0.035,0.0,abs(n.y-level))*0.7;
    // Blasen
    for(int i=0;i<16;i++){
      float k=float(i); float yy=-0.95+fract(hash(vec2(k,1.0))+t*(0.12+0.2*hash(vec2(k,2.0))))*1.9;
      vec2 bp=vec2((hash(vec2(k,3.0))-0.5)*1.4+sin(t*3.0+k)*0.04, yy);
      float br=0.015+0.05*hash(vec2(k,4.0));
      float bd=length(n-bp);
      if(yy<level) in_+=vec3(0.7,0.95,1.0)*(smoothstep(0.012,0.0,abs(bd-br))*0.7+smoothstep(br*0.4,0.0,length(n-bp-vec2(-br*0.35,br*0.35))));
    }
    float fres=pow(1.0-z,2.5);
    in_+=mix(c2,vec3(1.0),0.4)*fres*1.1;
    in_+=vec3(1.0)*pow(max(dot(normalize(vec3(n,z)),normalize(vec3(-0.5,0.6,0.62))),0.0),60.0)*0.9;
    col=mix(col,in_,fill(d-r));
  }
  col+=c2*smoothstep(0.006,0.0,abs(d-r))*0.6;
  // Spiegelung unten
  float yb=c.y-r-0.09;
  col+=c1*exp(-length(vec2(q.x*2.2,(p.y-yb)*14.0)))*0.5*(0.3+lvl);
  return col;
}
