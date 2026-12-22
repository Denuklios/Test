precision highp float;
uniform vec2 res;
uniform float t;      // Sekunden
uniform float lvl;    // 0..1: Akkustand, läuft beim Anstecken hoch
uniform float off;    // 0..1: Kabel ab
uniform vec3 c1;
uniform vec3 c2;
float A;              // Hoehe / Breite

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return v; }
float fbm3(vec2 p){ float v=0.0,a=0.55; for(int i=0;i<3;i++){ v+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return v; }
float sq(float x){ return x*x; }
mat2 rot(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0)); }
float fill(float d){ return smoothstep(0.0025,-0.0025,d); }
vec3 over(vec3 c, vec4 s){ return mix(c,s.rgb,s.a); }
// funkelnde Sterne
vec3 stars(vec2 p, float dens, float amount){
  vec2 g=p*dens; vec2 id=floor(g); float h=hash(id);
  if(h<amount) return vec3(0.0);
  vec2 o=vec2(hash(id+3.1),hash(id+7.7))-0.5; float d=length(fract(g)-0.5-o*0.6);
  return vec3(0.8,0.86,1.0)*smoothstep(0.17,0.0,d)*(0.55+0.45*sin(t*2.5+h*90.0))*(0.4+0.6*hash(id+1.3));
}
// Kugel mit Licht von der Seite
vec4 ball(vec2 p, vec2 c, float r, vec3 col, vec3 l){
  vec2 q=(p-c)/r; float d=dot(q,q); if(d>1.1) return vec4(0.0);
  vec3 n=vec3(q, sqrt(max(0.0,1.0-d)));
  float dif=max(dot(n,normalize(l)),0.0);
  vec3 o=col*(0.12+dif)+vec3(1.0)*pow(dif,30.0)*0.35;
  return vec4(o, fill((length(q)-1.0)*r));
}
