// Claymation: balls of clay, each pressed with a thumb.
export const size = [1, 1];
export const set = {
  FAR: 20,
  exposure: 1.0,
  STEP: 0.7,
  STEPS: 200,
  BOUNCES: 3,
  vignette: 0.2,
  colour: 1.08,
  lights: [[[-4.6, 5.4, 1.6], 0.9, [44, 40, 35]]],
};
export const code = `
#define SUN vec3(0,1,0)
#define SUNLIGHT vec3(0)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(0.,7.4,4.3);at=vec3(0.,.1,.05);zoom=3.55;lens=.12;sharp=8.4;}
vec3 sky(vec3 d){return vec3(.30,.32,.38);}
vec2 cell(vec2 p){return clamp(floor(p/1.12+.5),vec2(-3),vec2(3));}
float lump(vec3 p,vec2 k){float r=h2(k+7.),a=h2(k+2.)*6.3;vec3 q=p-vec3(k.x*1.12+.05*(r-.5),.34,k.y*1.12+.05*(h2(k+4.)-.5));q.xz*=rot(a);
 float d=egg(q,vec3(.50,.36+.03*r,.48));float t=egg(q-vec3(.03,.40,.02),vec3(.27,.17,.33));d=smax(d,-t,.10);
 d+=.018*(fbm(q*3.1+r*9.)-.5)+.006*(n3(q*13.)-.5);
 vec2 u=q.xz-vec2(.03,.02);float inside=smoothstep(.04,-.05,t);d+=inside*.0045*sin(length(u*vec2(1.25,1.)+vec2(0,.05))*105.+3.*n2(u*9.));return d;}
vec2 map(vec3 p){vec2 h=vec2(p.y+.004*fbm(p.xz*5.),1.);vec2 k=cell(p.xz);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=k+vec2(i,j);if(max(abs(c.x),abs(c.y))<3.5)h=un(h,vec2(lump(p,c),10.+floor(h2(c*3.1+5.)*4.99)));}return h;}
M mat(vec3 p,vec3 n,float id){vec3 c=vec3(.13,.13,.15);
 if(id==10.)c=vec3(.78,.27,.16);if(id==11.)c=vec3(.90,.62,.25);if(id==12.)c=vec3(.86,.78,.66);if(id==13.)c=vec3(.16,.38,.40);if(id==14.)c=vec3(.48,.17,.15);
 c*=.90+.2*fbm(p*4.);return paint(c,id==1.?.8:.52,id==1.?.15:.42);}
`;
