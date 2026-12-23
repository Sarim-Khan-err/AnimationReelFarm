// Anime: a summer sky over a hill, in flat tones like a painted background.
export const size = [1, 1];
export const set = { FAR: 90, exposure: 0.74, STEP: 0.62, STEPS: 200, BOUNCES: 1, vignette: 0.15, colour: 1.18 };
export const code = `
#define SUN normalize(vec3(.62,.62,.42))
#define SUNLIGHT vec3(0)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(0.,1.2,13.);at=vec3(0.,5.2,0.);zoom=1.95;lens=0.;sharp=20.;}
vec3 sky(vec3 d){float y=d.y;vec3 c=mix(vec3(.62,.90,1.),vec3(.16,.50,.95),smoothstep(-.02,.36,y));c=mix(c,vec3(.03,.17,.62),smoothstep(.28,.85,y));
 float w=fbm(vec2(d.x*2.4+y*1.4,y*13.-d.x*2.));c=mix(c,vec3(1.),smoothstep(.56,.66,w)*.35*smoothstep(.34,.5,y));return c;}
float puff(vec3 p,vec3 c,float r){return length(p-c)-r;}
float cloud(vec3 p){vec3 q=(p-vec3(.6,.2,-34.))/1.5;float d=1e3;
 for(int i=0;i<22;i++){float f=float(i);float t=h1(f*1.7+3.);float up=h1(f*2.9+1.);vec3 c=vec3((t-.5)*(15.-10.*up)+2.4*up,2.2+up*9.6,(h1(f*5.1)-.5)*3.);d=smin(d,puff(q,c,1.25+1.5*h1(f*7.7)*(1.15-up*.5)),.5);}
 d*=1.5;if(d<2.5){vec3 w=p*.52;float a=abs(2.*n3(w)-1.),b=abs(2.*n3(w*2.3+5.)-1.),c=abs(2.*n3(w*5.1+9.)-1.);d+=1.25*(a-.45)+.58*(b-.45)+.20*(c-.45);}
 return max(d*.62,3.2-p.y+.8*fbm(p.xz*.4));}
float far(vec3 p){vec3 q=p-vec3(-11.5,2.6,-46.);float d=1e3;for(int i=0;i<9;i++){float f=float(i);d=smin(d,puff(q,vec3((h1(f*3.3)-.5)*13.,1.+h1(f*4.7)*3.2,0.),1.+1.5*h1(f*2.1)),.8);}if(d<2.)d+=.8*(abs(2.*n3(p*.8)-1.)-.45)+.3*(abs(2.*n3(p*2.)-1.)-.45);return max(d*.7,3.2-p.y);}
float hill(vec2 p){return -.25+1.35*exp(-.018*(p.x-2.2)*(p.x-2.2)-.012*(p.y+1.)*(p.y+1.))+.10*sin(p.x*.7);}
vec2 map(vec3 p){
 float g=n2(vec2(p.x*17.+sin(p.x*3.)*2.,p.z*8.))*.17*(.5+n2(p.xz*1.3))+n2(vec2(p.x*41.,p.z*19.))*.07;vec2 h=vec2((p.y-hill(p.xz)-g)*.32,1.);
 h=un(h,vec2(cloud(p),2.));h=un(h,vec2(far(p),2.));
 h=un(h,vec2((p.y+.2-1.9*n2(vec2(p.x*.16+3.,1.))*smoothstep(-20.,-34.,p.z)-.5*fbm(p.xz*.8))*.5,3.));
 return h;}
vec3 toon(vec3 lit,vec3 mid,vec3 dim,float v){return mix(mix(dim,mid,smoothstep(.10,.16,v)),lit,smoothstep(.44,.52,v));}
M mat(vec3 p,vec3 n,float id){float v=dot(n,SUN)*.5+.5;v=v*v;vec3 c;
 if(id==2.){vec2 e=vec2(.34,0);bool f=p.z<-41.;vec3 g=f?n:normalize(vec3(cloud(p+e.xyy)-cloud(p-e.xyy),cloud(p+e.yxy)-cloud(p-e.yxy),cloud(p+e.yyx)-cloud(p-e.yyx)));v=dot(g,SUN)*.5+.5;v=v*v*1.02+.05*(fbm(p*1.1)-.5);c=mix(mix(vec3(.50,.68,.96),vec3(.80,.90,1.03),smoothstep(.16,.30,v)),vec3(1.13,1.10,1.05),smoothstep(.40,.56,v));c=mix(c,vec3(.62,.86,1.),smoothstep(7.5,2.6,p.y)*.65);}
 else if(id==1.){float b=n2(vec2(p.x*9.,p.z*3.))*.55+n2(p.xz*.8)*.6;float t=p.y-hill(p.xz);c=mix(vec3(.10,.36,.20),vec3(.27,.58,.20),smoothstep(.30,.95,b+t*1.5-.05));c=mix(c,vec3(.60,.80,.32),smoothstep(.95,1.35,b+t*2.2)*.8);vec2 f=floor(p.xz*vec2(7.,3.));if(h2(f)>.955&&t>.12)c=h2(f+3.)>.5?vec3(1.1,1.05,1.):vec3(1.1,.8,.2);}
 else if(id==3.)c=mix(vec3(.20,.50,.62),vec3(.32,.66,.72),smoothstep(.4,.6,fbm(p.xz*.9)));
 else{v=dot(n,SUN);c=id==4.?toon(vec3(1.,.80,.64),vec3(.95,.70,.55),vec3(.70,.46,.46),v+.2):id==5.?toon(vec3(1.1),vec3(.84,.90,1.02),vec3(.56,.66,.92),v+.25):id==6.?toon(vec3(.36,.17,.10),vec3(.22,.09,.07),vec3(.14,.06,.07),v+.2):id==7.?toon(vec3(1.1,.88,.48),vec3(.92,.68,.32),vec3(.66,.44,.28),v+.2):vec3(.80,.12,.16);}
 return M(vec3(0),1.,0.,0.,c*c*1.55);}
`;
