// 3D explainers: inside a mechanical watch.
export const size = [4, 5];
export const set = {
  lights: [
    [[-3.5, 5, -2.5], 1.3, [20, 18.5, 17]],
    [[4, 4, 2], 1, [11, 13, 17]],
    [[-1, 6, 4], 0.8, [12, 11, 10]],
  ],
  SOFT: 0.02,
  FAR: 30,
  STEP: 0.8,
  exposure: 1.15,
  STEPS: 190,
};
export const code = `
#define SUN normalize(vec3(.4,.8,.3))
#define SUNLIGHT vec3(0)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(-1.9,3.5,3.3);at=vec3(.12,.05,.1);zoom=2.5;lens=.055;sharp=0.;}
vec3 sky(vec3 d){return mix(vec3(.05,.055,.07),vec3(.55,.6,.7),smoothstep(-.2,1.,d.y))*(.6+.4*smoothstep(.2,.25,abs(sin(d.x*3.))));}
float gear(vec3 p,float r,float n,float h,float spokes,float hub){
 float a=atan(p.z,p.x),l=length(p.xz),t=clamp(sin(a*n)*2.2,-1.,1.)*.5+.5;
 float d=l-(r-.075+t*.075);
 float in1=r-.2;if(spokes>0.){float s=PI*2./spokes,b=mod(a,s)-s*.5;vec2 q=l*vec2(cos(b),sin(b));
  float hole=max(max(l-in1,hub+.05-l),-(abs(abs(b)-s*.5)*l-.045));d=smax(d,-hole,.02);}
 return max(d*.75,abs(p.y)-h)-.006;}
float screw(vec3 p,float r,float a){float d=can(p,r,.045,.014);p.xz*=rot(a);return max(d,-box(p-vec3(0,.05,0),vec3(r*1.2,.022,r*.12),.002));}
vec2 map(vec3 p){
 vec2 h=vec2(p.y+.32,0.);
 // the plate, with a round well for the wheel
 float plate=box(p-vec3(-.9,-.1,-1.35),vec3(1.5,.12,1.),.05);
 plate=max(plate,-(length(p.xz-vec2(.55,-.35))-1.12));
 h=un(h,vec2(plate,1.));
 float br=box((p-vec3(1.75,-.08,1.2))*mat3(.8,0,.6,0,1,0,-.6,0,.8),vec3(.95,.12,.42),.1);h=un(h,vec2(br,1.));
 h=un(h,vec2(gear(p-vec3(-1.12,.12,.55),1.02,46.,.035,5.,.2),2.));
 h=un(h,vec2(gear(p-vec3(-1.12,.0,.55),.3,14.,.12,0.,0.),3.));
 h=un(h,vec2(gear((p-vec3(-.05,-.13,1.33)),.62,30.,.03,4.,.14),2.));
 h=un(h,vec2(gear((p-vec3(-1.0,.02,-1.2)),.5,22.,.04,0.,0.)+.0,3.));
 // the balance: a heavy ring, two arms, small weights and the hair spring
 vec3 q=p-vec3(.55,.2,-.35);q.xz*=rot(.5);
 float b=max(abs(length(q.xz)-.93)-.05,abs(q.y)-.055)-.012;
 b=min(b,max(box(q,vec3(.93,.028,.055),.01),length(q.xz)-.93));
 float an=atan(q.z,q.x),st=PI/8.,bb=mod(an+st*.5,st)-st*.5;vec2 w=length(q.xz)*vec2(cos(bb),sin(bb));
 b=min(b,length(vec3(w.x-1.0,q.y,w.y))-.05);
 h=un(h,vec2(b,2.));
 float l=length(q.xz),turn=an/(2.*PI),sp=(l-.16)/.072-turn;float s=abs(fract(sp)-.5);
 float hs=max(max((.5-s)*.072-.004,abs(q.y-.12)-.022),max(l-.6,.14-l));
 h=un(h,vec2(hs*.8,4.));
 h=un(h,vec2(can(q-vec3(0,.08,0),.11,.13,.02),3.));
 // the bridge over it, with its ruby
 vec3 g=p-vec3(1.25,.46,-1.05);g.xz*=rot(-.785);
 float br2=smin(box(g,vec3(.95,.055,.17),.05),can(g-vec3(-1.0,0.,0.),.24,.055,.03),.2);
 br2=smin(br2,can(g-vec3(.75,0.,0.),.4,.055,.03),.2);h=un(h,vec2(br2,1.));
 vec3 c=p-vec3(.55,.52,-.35);
 h=un(h,vec2(ring(c,.125,.034),2.));h=un(h,vec2(egg(c,vec3(.1,.045,.1)),5.));
 vec3 j=p-vec3(-1.12,.17,.55);h=un(h,vec2(ring(j,.13,.03),2.));h=un(h,vec2(egg(j,vec3(.105,.05,.105)),5.));
 h=un(h,vec2(screw(p-vec3(1.6,.53,-1.6),.17,.4),6.));h=un(h,vec2(screw(p-vec3(1.93,.53,-1.55),.0,.4),6.));
 h=un(h,vec2(screw(p-vec3(-.35,.05,-1.9),.16,1.1),6.));h=un(h,vec2(screw(p-vec3(-1.95,.05,-.75),.16,2.),6.));
 h=un(h,vec2(screw(p-vec3(1.55,.07,1.05),.16,.8),6.));
 vec3 k=p-vec3(-1.75,.06,-1.75);h=un(h,vec2(ring(k,.13,.03),2.));h=un(h,vec2(egg(k,vec3(.105,.05,.105)),5.));
 return h;}
float bump(vec3 p,float id){return id==1.?.0012*sin(dot(p.xz,vec2(.8,.6))*26.):0.;}
M mat(vec3 p,vec3 n,float id){
 if(id==0.)return M(vec3(.10,.11,.13),.45,1.,1.,vec3(0));
 if(id==1.){float s=.5+.5*sin(dot(p.xz,vec2(.8,.6))*26.);return M(mix(vec3(.62,.64,.68),vec3(.82,.83,.86),s),.32,1.,1.,vec3(0));}
 if(id==2.)return M(vec3(.98,.70,.36),.26,1.,1.,vec3(0));
 if(id==3.)return M(vec3(.93,.62,.42),.3,1.,1.,vec3(0));
 if(id==4.)return M(vec3(.25,.42,.95),.18,1.,1.,vec3(0));
 if(id==5.)return paint(vec3(.75,.01,.06),.05,2.6);
 return M(vec3(.16,.28,.85),.16,1.,1.,vec3(0));}
`;
