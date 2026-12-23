// 3D cartoons: the smooth, glossy shapes that such worlds are built from.
export const size = [1, 1];
export const set = {
  FAR: 24,
  exposure: 1.0,
  STEP: 0.8,
  STEPS: 200,
  BOUNCES: 4,
  vignette: 0.2,
  colour: 1.08,
  lights: [
    [[-4.2, 5.2, 4.6], 1.5, [24, 23, 22]],
    [[5.2, 2.2, 1.6], 1.2, [9, 10, 20]],
  ],
};
export const code = `
#define SUN vec3(0,1,0)
#define SUNLIGHT vec3(0)
void camera(out vec3 o,out vec3 at,out float zoom,out float lens,out float sharp){o=vec3(0.,1.7,8.2);at=vec3(0.,.02,0.);zoom=3.1;lens=.05;sharp=7.6;}
vec3 sky(vec3 d){return mix(vec3(.16,.16,.24),vec3(.55,.56,.68),smoothstep(-.2,.9,d.y));}
vec2 map(vec3 p){
 float back=smax(-(p.y+1.15),-(p.z+3.2),2.4);vec2 h=vec2(-back,1.);
 h=un(h,vec2(ball(p-vec3(-.62,-.20,.05),.95),2.));
 vec3 q=p-vec3(.98,-.38,-.35);q.xy*=rot(.5);q.yz*=rot(1.2);h=un(h,vec2(ring(q,.62,.27),3.));
 h=un(h,vec2(stick(p,vec3(.42,-.83,1.0),vec3(1.15,-.83,.72),.31),4.));
 h=un(h,vec2(ball(p-vec3(.42,1.02,-.50),.40),5.));
 q=p-vec3(-1.62,-.72,.95);q.xz*=rot(.5);h=un(h,vec2(box(q,vec3(.40),.13),3.));
 h=un(h,vec2(ball(p-vec3(-.42,-.90,1.42),.24),5.));
 q=p-vec3(1.72,.62,-1.1);h=un(h,vec2(can(q-vec3(0,-.65,0),.34,1.1,.12),2.));
 return h;}
M mat(vec3 p,vec3 n,float id){
 if(id==1.)return paint(vec3(.085,.075,.20),.95,0.);
 if(id==2.)return paint(vec3(.20,.12,.86),.18,1.);
 if(id==3.)return paint(vec3(.92,.90,.95),.16,1.);
 if(id==4.)return paint(vec3(.96,.30,.20),.18,1.);
 return M(vec3(.96,.72,.38),.12,1.,1.,vec3(0));}
`;
