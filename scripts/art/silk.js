// Motion graphics: folds of coloured silk.
export const size = [1, 1];
export const set = {
  FAR: 24,
  exposure: 1.1,
  STEP: 0.42,
  STEPS: 260,
  SOFT: 0.25,
  colour: 1.12,
  BOUNCES: 4,
  lights: [
    [[-4, 5, 3], 1.6, [15, 14, 14]],
    [[4.5, 1, 3.5], 1.2, [16, 9, 7]],
  ],
};
export const code = `
#define SUN vec3(0,1,0)
#define SUNLIGHT vec3(0)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(0.,1.2,6.);at=vec3(0.,0.,0.);zoom=2.5;lens=.05;sharp=5.6;}
vec3 sky(vec3 d){return mix(vec3(.30,.22,.50),vec3(1.,.92,.95),smoothstep(-.4,.9,d.y+.3*d.x));}
float sheet(vec3 p,float i){float x=p.x*.85+p.z*.25;return .62*sin(x*1.05+i*.23+.5)+.30*sin(x*2.1-p.z*.9+i*.31)+.15*sin(p.z*1.9+x*.7+i*.4);}
vec2 map(vec3 p){vec2 h=vec2(1e3,0.);p.xy*=rot(.42);
 for(int i=0;i<13;i++){float f=float(i);float y=p.y-(f-6.)*.27-sheet(p,f)*(.7+.02*f);float ed=p.z-.9+.55*sin(p.x*.8+f*.5)+.12*f-.6;h=un(h,vec2(max(abs(y)-.012,ed)-.008,f+1.));}
 h.x*=.85;h=un(h,vec2(p.z+3.2,0.));return h;}
float bump(vec3 p,float id){return .0006*sin((p.x+p.y*.4)*190.);}
M mat(vec3 p,vec3 n,float id){float f=clamp((id-1.)/12.,0.,1.);if(id==0.)return paint(vec3(.10,.03,.30),.8,.2);
 vec3 c=f<.33?mix(vec3(.05,.03,.45),vec3(.36,.05,.88),f*3.):f<.66?mix(vec3(.36,.05,.88),vec3(.98,.16,.42),f*3.-1.):mix(vec3(.98,.16,.42),vec3(1.,.60,.18),f*3.-2.);
 return paint(c,.34,2.4);}
`;
