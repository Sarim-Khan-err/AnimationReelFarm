// Paper cutouts: a sea and a low sun from layers of cut paper.
export const size = [1, 1];
export const set = {
  FAR: 30,
  exposure: 1.0,
  STEP: 0.72,
  STEPS: 200,
  SOFT: 0.12,
  colour: 1.12,
  lights: [[[1.05, 1.55, -5.55], 0.45, [30, 20, 9]]],
};
export const code = `
#define SUN normalize(vec3(-.5,.75,.72))
#define SUNLIGHT vec3(2.3,2.1,1.85)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(0.,.35,8.5);at=vec3(0.,.05,0.);zoom=2.75;lens=.05;sharp=9.;}
vec3 sky(vec3 d){return vec3(.62,.70,.85)*.95;}
float wave(float x,float i){float s=x*(1.55+.12*i)+i*2.1;float c=sin(s);return .17*(1.-pow(abs(c),.8))*2.-.17+.05*sin(x*.8+i);}
float curl(vec2 p,float i){return p.y-wave(p.x,i);}
float cut(vec3 p,float d2,float z){return max(d2*.72,abs(p.z-z)-.016)-.004;}
vec2 map(vec3 p){vec2 h=vec2(p.z+6.4,20.);
 // sky: rings around the sun
 vec2 s=p.xy-vec2(1.05,1.55);for(int i=0;i<5;i++){float f=float(i);float r=.52+f*.50+.03*sin(5.*atan(s.y,s.x)+f*2.);h=un(h,vec2(cut(p,r-length(s),-5.9+f*.34),10.+f));}
 h=un(h,vec2(cut(p,length(s)-.40,-6.2),9.));
 // clouds
 for(int i=0;i<2;i++){float f=float(i);vec2 c=p.xy-vec2(-1.25+f*2.75,1.15-f*.62);float d=min(min(length(c)-.27,length(c-vec2(.31,-.05))-.2),min(length(c+vec2(.33,.06))-.19,box2(c+vec2(0,.14),vec2(.48,.09))));h=un(h,vec2(cut(p,d,-3.6+f*.75),15.));}
 // the sea, eight sheets
 for(int i=0;i<8;i++){float f=float(i);h=un(h,vec2(cut(p,curl(p.xy-vec2(0,.02-f*.29),f),-2.5+f*.42),1.+f));}
 return h;}
float bump(vec3 p,float id){return .0022*fbm(p*vec3(34.,34.,8.))+.0009*n3(p*120.);}
M mat(vec3 p,vec3 n,float id){vec3 c=vec3(.9);
 if(id<9.){float f=(id-1.)/7.;c=mix(vec3(.38,.72,.75),vec3(.035,.13,.30),pow(f,.8));if(abs(n.z)<.5)c=mix(c,vec3(.95),.35);}
 else if(id==9.)c=vec3(1.,.72,.22);else if(id<15.){float f=(id-10.)/4.;c=mix(vec3(1.,.63,.30),vec3(.93,.34,.32),f);c=mix(c,vec3(.62,.30,.50),smoothstep(.5,1.,f)*.55);}
 else if(id==15.)c=vec3(.97,.90,.84);else if(id==16.)c=vec3(.93,.23,.13);else if(id==17.)c=vec3(.97,.95,.90);else c=vec3(1.,.8,.45);
 return paint(c*(.95+.08*n3(p*40.)),.95,.12);}
`;
