// Retro-Sonne: geht auf und wird groesser
vec3 scene(vec2 p){
  float hz=A*0.40;
  float R=0.17+0.20*lvl; vec2 c=vec2(0.0, hz-R*0.5+(R*1.55)*lvl);
  vec3 col;
  if(p.y>=hz){
    col=mix(vec3(0.62,0.08,0.45),vec3(0.16,0.02,0.33),smoothstep(hz,hz+0.55,p.y));
    col=mix(col,vec3(0.015,0.006,0.07),smoothstep(hz+0.5,A,p.y));
    col+=stars(p,65.0,0.965)*smoothstep(hz+0.35,hz+0.8,p.y);
    col+=vec3(0.4,0.1,0.5)*smoothstep(0.45,0.8,fbm(p*vec2(2.0,6.0)+vec2(t*0.08,0.0)))*0.35;
    float d=length(p-c);
    col+=vec3(1.0,0.25,0.5)*exp(-max(d-R,0.0)*7.0)*0.55*(0.4+lvl);
    float u=(p.y-c.y)/R;
    float gap=fract(u*7.0+t*0.7); float stripe=u<0.15?step(gap,0.06+(0.15-u)*0.42):0.0;
    vec3 sun=mix(vec3(1.0,0.08,0.55),vec3(1.0,0.9,0.2),clamp(u*0.62+0.55,0.0,1.0));
    col=mix(col,sun,fill(d-R)*(1.0-stripe));
    // Berge mit Neonkante
    float ax=abs(p.x);
    float mh=hz+smoothstep(0.02,0.30,ax)*(0.05+0.20*fbm(vec2(p.x*7.0,4.0))+0.06*abs(fract(p.x*4.7)-0.5));
    if(p.y<mh){
      col=vec3(0.035,0.008,0.09);
      col+=vec3(0.25,0.15,0.6)*smoothstep(0.05,0.0,abs(fract(p.x*13.0+(p.y-hz)*9.0)-0.5))*0.35;
    }
    col+=vec3(0.25,0.9,1.0)*smoothstep(0.006,0.0,abs(p.y-mh))*0.9;
    // Palmen
    for(int s=0;s<2;s++){
      float sd=s==0?-1.0:1.0; float x=sd*p.x;
      float H=(0.36+0.10*float(s))*(0.65+0.45*lvl);
      float u2=(p.y-hz)/H;
      float tx=0.42-u2*u2*0.07;
      float d2=1.0; if(u2>0.0&&u2<1.0) d2=abs(x-tx)-0.011+u2*0.004;
      vec2 top=vec2(0.35, hz+H);
      for(int l=0;l<7;l++){
        float a=float(l)/6.0*4.2-0.55+sin(t*1.6+float(l)+float(s))*0.07;
        vec2 q=rot(-a)*(vec2(x,p.y)-top); float v=q.x/(0.20*(0.6+0.4*lvl));
        if(v<0.0||v>1.0) continue;
        float yy=q.y+v*v*0.075*sign(cos(a)+0.001);
        d2=min(d2, abs(yy)-0.030*sin(v*3.14159)*(0.45+0.55*step(0.35,fract(v*16.0))));
      }
      col=mix(col,vec3(0.012,0.0,0.03),fill(d2));
    }
  } else {
    float z=1.0/(hz-p.y+0.015);
    float gx=abs(fract(p.x*z*1.3)-0.5), gz=abs(fract(z*0.22+t*(0.5+0.9*lvl))-0.5);
    float lx=smoothstep(0.012*z,0.0,0.5-gx), lz=smoothstep(0.02*z,0.0,0.5-gz);
    col=vec3(0.03,0.004,0.07);
    col+=vec3(0.95,0.12,0.85)*max(lx,lz)*smoothstep(0.0,0.12,hz-p.y);
    float refl=exp(-abs(p.x)*5.5/(0.5+lvl))*(0.6+0.4*sin(p.y*220.0+t*5.0));
    col+=vec3(1.0,0.35,0.4)*refl*exp(-(hz-p.y)*3.5)*0.45*lvl;
    col+=vec3(0.9,0.25,0.7)*exp(-(hz-p.y)*16.0)*0.6;
  }
  col+=vec3(1.0,0.6,0.9)*smoothstep(0.004,0.0,abs(p.y-hz));
  return col;
}
