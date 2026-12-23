// Cinematic: someone walks along the edge of a dune while the sun goes down.
export const size = [4, 5];
export const set = {
  FAR: 220,
  exposure: 0.92,
  STEP: 0.6,
  STEPS: 280,
  SHADOW: 130,
  SOFT: 0.015,
  BOUNCES: 3,
  vignette: 0.8,
  colour: 1.08,
};
export const code = `
#define SUN normalize(vec3(-.86,.21,-.42))
#define SUNLIGHT vec3(7.2,3.5,1.35)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(2.6,3.1,13.);at=vec3(-.9,3.9,-10.);zoom=2.35;lens=.03;sharp=20.;}
float glow(vec3 d){return max(dot(d,SUN),0.);}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(1.5,.60,.26),vec3(.52,.30,.40),smoothstep(0.,.22,y));c=mix(c,vec3(.10,.13,.29),smoothstep(.15,.7,y));
 c+=vec3(1.6,.62,.2)*pow(glow(d),10.)*.7+vec3(3.,1.7,.8)*pow(glow(d),240.);
 vec2 q=vec2(d.x/(y+.16),1.5/(y+.16));float cl=smoothstep(.48,.80,fbm(q*vec2(1.1,.55)+3.))*smoothstep(.02,.14,y)*smoothstep(.75,.25,y);return mix(c,vec3(1.75,.68,.42),cl*.6);}
float path(float z){return 1.9*sin(z*.19+.25)+.55*sin(z*.41)+.02*z;}
float dune(vec2 p,float x0,float top){float s=p.x-x0;float a=top-.30*(sqrt(s*s+.05)-.2),b=top-.62*(sqrt(s*s+.012)-.1);return s<0.?a:b;}
float sand(vec2 p){
 float z=p.y,h=dune(p,path(z),2.55+.55*sin(z*.13+1.9)+.04*(-z)*.5);
 float f=dune(vec2(p.x*.8+p.y*.5,p.y),-34.+5.*sin(p.x*.06),7.2+1.6*sin(p.x*.07+1.));
 f=max(f,dune(vec2(-p.x*.35+p.y,p.x),-74.+6.*sin(p.x*.05+2.),11.+2.5*sin(p.x*.045)));
 float base=.5*n2(p*.12)+.2;return -smin(-smin(h,99.,.1),-smin(max(f,base),99.,.1),.7);}
vec2 map(vec3 p){vec2 h=vec2(p.y-sand(p.xz),1.);
 vec3 m=vec3(path(-6.5)-.06,0.,-6.5);vec3 q=p-vec3(m.x,sand(m.xz)-.03,m.z);float far=length(q-vec3(0,.6,0))-1.3;if(far<.2){q/=.92;
  float d=stick(q,vec3(-.06,.0,.10),vec3(0.,.5,0.),.045);d=min(d,stick(q,vec3(.05,.02,-.14),vec3(.01,.5,0.),.045));
  float coat=stick(q,vec3(0,.52,0),vec3(0,.94,0),.095);coat=smin(coat,egg(q-vec3(.07,.52,.03),vec3(.15,.34,.15)),.14);
  coat=smin(coat,stick(q,vec3(-.13,.86,0),vec3(-.17,.55,.05),.035),.05);
  float scarf=max(abs(q.z-.05*sin(q.x*9.))-.03,length(vec2(max(abs(q.x-.36)-.24,0.),q.y-1.0-.06*sin(q.x*11.)))-.05);
  h=un(h,vec2(min(d,coat)*.8,2.));h=un(h,vec2(ball(q-vec3(-.01,1.14,0),.085)*.8,2.));h=un(h,vec2(scarf*.5,3.));}
 else h=un(h,vec2(far+.1,2.));
 return h;}
float bump(vec3 p,float id){if(id!=1.)return 0.;float w=fbm(p.xz*.6)*6.;float f=exp(-.06*max(13.-p.z,0.));return f*.012*sin(p.z*8.+p.x*5.+w)+.003*f*n2(p.xz*34.);}
M mat(vec3 p,vec3 n,float id){if(id==1.)return paint(vec3(.74,.42,.21)*(.94+.1*n2(p.xz*3.)),.9,.12);if(id==3.)return paint(vec3(.70,.05,.03),.8,.1);return paint(vec3(.05,.045,.055),.8,.2);}
vec4 air(vec3 o,vec3 d,float t){float f=1.-exp(-.0085*(t<0.?0.:t));vec3 c=mix(vec3(1.05,.50,.27),vec3(2.0,.95,.36),pow(glow(d),6.));return vec4(c*f,1.-f);}
`;
