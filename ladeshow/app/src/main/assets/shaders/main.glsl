void main(){
  A=res.y/res.x;
  vec2 p=vec2(gl_FragCoord.x-0.5*res.x, gl_FragCoord.y)/res.x;
  vec3 col=scene(p);
  vec2 v=gl_FragCoord.xy/res-0.5; v*=vec2(1.25,1.0);
  col*=1.0-0.5*dot(v,v);
  col*=1.0-0.6*off;
  col=col/(1.0+max(col-0.85,0.0)*0.6);
  col+=(hash(gl_FragCoord.xy+fract(t))-0.5)/255.0;
  gl_FragColor=vec4(col,1.0);
}
