// Toy worlds: a city block as an architect's model, seen through a lens that makes it small.
export const size = [1, 1];
export const set = {
  FAR: 40,
  exposure: 1.0,
  STEP: 0.72,
  STEPS: 240,
  SOFT: 0.08,
  BOUNCES: 4,
  vignette: 0.15,
  colour: 1.06,
};
export const code = `
#define SUN normalize(vec3(-.62,.66,.30))
#define SUNLIGHT vec3(3.5,3.0,2.4)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(7.4,8.2,7.4);at=vec3(.1,.35,.1);zoom=4.3;lens=.30;sharp=12.6;}
vec3 sky(vec3 d){return vec3(.50,.62,.84)*.95;}
vec2 map(vec3 p){
 vec2 c=floor(p.xz/1.0);vec2 h=vec2(p.y,1.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 k=c+vec2(i,j);vec3 q=p-vec3(k.x+.5,0.,k.y+.5);
  if(mod(k.x+30.,4.)==3.||mod(k.y+30.,5.)==4.){continue;}
  float r=h2(k+3.),s=h2(k*1.7+9.);
  if(r>.86){h=un(h,vec2(box(q-vec3(0,.03,0),vec3(.44,.04,.44),.03),2.));for(int t=0;t<3;t++){float a=h2(k+float(t)*5.);vec3 u=q-vec3(.26*cos(a*6.3+float(t)*2.1),.0,.26*sin(a*6.3+float(t)*2.1));h=un(h,vec2(stick(u,vec3(0),vec3(0,.2,0),.018),5.));h=un(h,vec2(ball(u-vec3(0,.30,0),.12+.05*a),3.));}}
  else{float w=.34+.09*s,tall=.28+1.55*r*r*r+.30*s;float d=box(q-vec3(0,tall,0),vec3(w,tall,.34+.09*h2(k+11.)),.018);
   vec3 g=q;float f=.17;g.y=mod(g.y,f)-f*.5;float cut=max(abs(g.y)-.035,-(w-.055-min(abs(q.x),1.)));
   float ledge=max(d+.0,-(max(abs(g.y)-.045,-(tall*2.-.14-q.y))));
   h=un(h,vec2(ledge*.8,s>.80?6.:4.));h=un(h,vec2(d+.028,7.));
   if(s>.4)h=un(h,vec2(box(q-vec3(.08,tall*2.+.05,.05),vec3(.10,.06,.08),.01),4.));}
 }
 return h;}
M mat(vec3 p,vec3 n,float id){
 if(id==1.){vec2 a=abs(fract(p.xz)-.5);float line=step(abs(fract(p.x*2.)-.5),.24);bool rx=mod(floor(p.x)+30.,4.)==3.,rz=mod(floor(p.z)+30.,5.)==4.;vec3 c=vec3(.80,.77,.72);if(rx||rz){c=vec3(.30,.31,.35);if(rx&&!rz&&a.x<.018&&fract(p.z*2.)<.5)c=vec3(.9);if(rz&&!rx&&a.y<.018&&fract(p.x*2.)<.5)c=vec3(.9);}return paint(c,.8,.15);}
 if(id==2.)return paint(vec3(.36,.56,.24),.9,.1);if(id==3.)return paint(vec3(.16,.40,.20),.85,.15);if(id==5.)return paint(vec3(.45,.30,.2),.9,.1);
 if(id==6.)return paint(vec3(.93,.36,.22),.55,.35);if(id==7.)return paint(vec3(.16,.22,.32),.12,1.);
 return paint(vec3(.92,.88,.81),.6,.3);}
`;
