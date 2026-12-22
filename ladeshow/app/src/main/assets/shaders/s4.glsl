// Galaxie: waechst und dreht sich
vec3 scene(vec2 p){
  vec2 c=vec2(0.0,A*0.55); vec2 q=rot(0.35)*(p-c); q.y*=1.35;
  float S=0.30+0.34*lvl;
  float r=length(q)/S; float an=atan(q.y,q.x);
  vec3 col=vec3(0.004,0.005,0.014)+stars(p,55.0,0.955)+stars(p*1.0+7.0,120.0,0.97)*0.6;
  float neb=fbm(p*2.5+vec2(t*0.03,0.0));
  col+=vec3(0.08,0.03,0.14)*smoothstep(0.45,0.85,neb)*0.7;
  if(r<1.9){
    float tw=an+log(r+0.03)*2.9-t*0.55;
    vec2 sw=vec2(cos(tw),sin(tw))*(0.8+r*1.6);
    float n=fbm(sw*2.6+r*2.0), n2=fbm(sw*7.0-r*3.0);
    float arms=pow(0.5+0.5*cos(tw*2.0+(n-0.5)*2.6),2.2);
    float disc=exp(-r*r*1.7);
    vec3 blue=mix(vec3(0.20,0.34,0.95),vec3(0.55,0.75,1.0),n);
    col+=blue*arms*disc*(0.35+1.6*n2*n2)*1.3;
    col+=vec3(0.45,0.16,0.35)*smoothstep(0.55,0.8,n2)*arms*disc;
    col*=1.0-0.55*smoothstep(0.55,0.75,fbm(sw*4.5+9.0))*disc*(1.0-exp(-r*r*12.0));
    // junge Sterne in den Armen
    vec2 g=rot(-t*0.3)*q/S*38.0; float h=hash(floor(g));
    col+=vec3(0.85,0.92,1.0)*step(0.86,h)*smoothstep(0.35,0.0,length(fract(g)-0.5))*arms*disc*(0.7+0.5*sin(t*4.0+h*60.0));
    col+=vec3(1.0,0.82,0.52)*exp(-r*r*26.0)*1.5+vec3(1.0,0.95,0.82)*exp(-r*r*240.0)*1.4;
    col+=vec3(0.9,0.55,0.3)*exp(-r*5.0)*0.45;
  }
  return col;
}
