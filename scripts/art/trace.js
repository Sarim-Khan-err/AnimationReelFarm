// A small path tracer for the pictures of the categories. A scene is GLSL: shapes as distances, their materials and the
// light. Every frame adds one sample to each pixel, so the light becomes softer and the noise goes away.
const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const CORE = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform int F;uniform sampler2D P;out vec4 O;
uint S;
float rnd(){S=S*747796405u+2891336453u;uint w=((S>>((S>>28u)+4u))^S)*277803737u;w=(w>>22u)^w;return float(w)/4294967295.;}
#define PI 3.14159265
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ball(vec3 p,float r){return length(p)-r;}
float egg(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float box2(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float stick(vec3 p,vec3 a,vec3 b,float r){vec3 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r;}
float can(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float ring(vec3 p,float R1,float r){return length(vec2(length(p.xz)-R1,p.y))-r;}
float cone(vec3 p,float r,float h,float e){vec2 q=vec2(length(p.xz),p.y);vec2 n=normalize(vec2(h,r));return max(dot(q-vec2(0,h),n),-q.y)-e;}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
struct M{vec3 c;float r;float m;float k;vec3 e;}; // colour, roughness, metal, shine, light of its own
M paint(vec3 c,float r,float k){return M(c,r,0.,k,vec3(0));}
struct L{vec3 p;float r;vec3 c;};
`;

const TRACE = `
vec3 normal(vec3 p,float id,float e){vec2 k=vec2(1,-1)*e;
 #define G(o) (map(p+o).x+bump(p+o,id))
 return normalize(k.xyy*G(k.xyy)+k.yyx*G(k.yyx)+k.yxy*G(k.yxy)+k.xxx*G(k.xxx));}
vec2 march(vec3 o,vec3 d,float far){float t=0.,id=-1.;for(int i=0;i<STEPS;i++){vec2 h=map(o+d*t);id=h.y;if(h.x<.0004*(1.+t))break;t+=h.x*STEP;if(t>far)break;}
 return t>far?vec2(-1):vec2(t,id);}
bool dark(vec3 o,vec3 d,float far){float t=.004;for(int i=0;i<SHADOW;i++){float h=map(o+d*t).x;if(h<.0004)return true;t+=max(h*STEP,.002);if(t>far)return false;}return false;}
vec3 onBall(){float z=rnd()*2.-1.,a=rnd()*2.*PI;return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);}
vec3 look(vec3 o,vec3 d){
 vec3 sum=vec3(0),T=vec3(1);bool mirror=false,soft=false;float first=0.;
 for(int b=0;b<BOUNCES;b++){
  vec2 h=march(o,d,FAR);
  if(b>0&&mirror&&!soft)for(int i=0;i<LIGHTS;i++){L l=light(i);vec3 v=l.p-o;float q=dot(v,d);if(q>0.&&dot(v,v)-q*q<l.r*l.r&&(h.x<0.||q<h.x))sum+=T*min(l.c,vec3(14));}
  if(h.x<0.){vec3 s=sky(d);if(b>0)s=min(s,vec3(soft?2.5:6.));sum+=T*s;break;}
  vec3 p=o+d*h.x;
  if(b==0)first=h.x;
  if(b==0||mirror){vec4 a=air(o,d,h.x);sum+=T*a.rgb;T*=a.a;}
  vec3 n=normal(p,h.y,max(.0006,.0005*h.x));if(dot(n,d)>0.)n=normalize(n-1.02*dot(n,d)*d);
  M m=mat(p,n,h.y);sum+=T*m.e;
  float f=m.k*(.04+.96*pow(1.-clamp(-dot(n,d),0.,1.),5.))*(1.-.6*m.r);
  mirror=rnd()<mix(f,1.,m.m);
  if(mirror){d=normalize(reflect(d,n)+m.r*m.r*onBall()*rnd());if(dot(d,n)<0.)d=reflect(d,n);if(m.m>.5)T*=m.c;o=p+n*.003;}
  else{T*=m.c;soft=true;o=p+n*.003;
   vec3 sd=normalize(SUN+SOFT*onBall());float nl=dot(n,sd);
   if(nl>0.&&SUNLIGHT.x+SUNLIGHT.y>0.&&!dark(o,sd,FAR))sum+=T*SUNLIGHT*nl;
   if(LIGHTS>0){int i=min(int(rnd()*float(LIGHTS)),LIGHTS-1);L l=light(i);vec3 v=l.p+l.r*onBall()-o;float q=dot(v,v),e=sqrt(q);v/=e;nl=dot(n,v);
    if(nl>0.&&!dark(o,v,e))sum+=T*l.c*nl*min(l.r*l.r/q,1.)*float(LIGHTS);}
   d=normalize(n+onBall()*.999);}
  if(b>1){float q=max(T.x,max(T.y,T.z));if(rnd()>q)break;T/=q;}
 }
 return min(sum,vec3(7));}
void main(){
 S=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(F)*26699u|1u;rnd();rnd();
 vec2 u=(2.*(gl_FragCoord.xy+vec2(rnd(),rnd())-.5)-R)/R.y;
 vec3 o,at;float zoom,lens,sharp;camera(o,at,zoom,lens,sharp);
 vec3 w=normalize(at-o),x=normalize(cross(w,vec3(0,1,0))),y=cross(x,w);
 vec3 d=normalize(u.x*x+u.y*y+zoom*w);
 vec3 f=o+d*(sharp>0.?sharp:length(at-o))/dot(d,w);
 float a=rnd()*2.*PI,q=sqrt(rnd())*lens;o+=(cos(a)*x+sin(a)*y)*q;d=normalize(f-o);
 vec3 c=look(o,d);if(any(isnan(c))||any(isinf(c)))c=vec3(0);
 O=vec4(c,1)+(F>0?texelFetch(P,ivec2(gl_FragCoord.xy),0):vec4(0));}
`;

// Film-like: bright parts turn soft instead of flat white.
const SHOW = `#version 300 es
precision highp float;uniform vec2 R;uniform sampler2D P;uniform float E,V,C,N;out vec4 O;
vec3 at(ivec2 p){vec4 t=texelFetch(P,clamp(p,ivec2(0),ivec2(R)-1),0);vec3 c=t.rgb/t.a*E;return c/(1.+c);}
// Averages the pixels whose surroundings look alike, so noise goes and edges stay.
vec3 clean(ivec2 p){vec3 sum=vec3(0);float all=0.;for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){ivec2 q=ivec2(x,y);float d=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 e=at(p+ivec2(i,j))-at(p+q+ivec2(i,j));d+=dot(e,e);}
 float w=exp(-d/N-float(x*x+y*y)*.03);sum+=w*at(p+q);all+=w;}sum/=all;return sum/max(1.-sum,vec3(.02));}
vec3 film(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;
 c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);
 return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=clean(ivec2(gl_FragCoord.xy));
 vec2 u=gl_FragCoord.xy/R-.5;c*=1.-V*dot(u,u);c=clamp(film(c),0.,1.);
 float g=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(g),c,C);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 O=vec4(c+(h(gl_FragCoord.xy)-.5)*.012,1);}`;

const NEEDED = {
  STEPS: 160,
  SHADOW: 70,
  STEP: 0.9,
  BOUNCES: 5,
  FAR: 60,
  SOFT: 0.05,
};
const NONE = {
  'float bump(': 'float bump(vec3 p,float id){return 0.;}',
  'vec4 air(': 'vec4 air(vec3 o,vec3 d,float t){return vec4(0,0,0,1);}',
};

// lights: [[[x, y, z], size, [r, g, b]]]
const lamps = (lights) =>
  lights
    .map(([at, size, colour], i) => {
      const [p, c] = [at, colour].map((three) => three.map((n) => n.toFixed(3)).join());
      return `if(i==${i})return L(vec3(${p}),${size.toFixed(3)},vec3(${c}));`;
    })
    .join('');

export function trace({
  code,
  width,
  height,
  samples,
  exposure = 1,
  vignette = 0.35,
  colour = 1.05,
  smooth = 0.02,
  lights = [],
  ...set
}) {
  const canvas = new OffscreenCanvas(width, height);
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  gl.getExtension('EXT_color_buffer_float');
  const program = (fragment) => {
    const made = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const about = gl.getShaderInfoLog(shader);
        const line = Number(/0:(\d+)/.exec(about)?.[1]);
        throw new Error(`${about}\n${text.split('\n')[line - 1]}`);
      }
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    return made;
  };
  const values = Object.entries({ ...NEEDED, ...set, LIGHTS: lights.length }).map(([name, value]) => {
    const number = ['STEPS', 'SHADOW', 'BOUNCES', 'LIGHTS'].includes(name) ? value : Number(value).toFixed(4);
    return `#define ${name} ${number}`;
  });
  const lamp = `L light(int i){${lamps(lights)}return L(vec3(0),0.,vec3(0));}`;
  const rest = Object.entries(NONE).flatMap(([start, line]) => (code.includes(start) ? [] : [line]));
  const tracer = program([CORE, ...values, lamp, code, ...rest, TRACE].join('\n'));
  const shower = program(SHOW);
  const buffers = [0, 1].map(() => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, frame };
  });
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, width, height);
  gl.enable(gl.SCISSOR_TEST);
  const ROWS = 8; // small pieces, so the computer stays usable
  const set1 = (p, name, kind, ...v) => gl[`uniform${kind}`](gl.getUniformLocation(p, name), ...v);
  const wait = new Uint8Array(4);
  return (async () => {
    for (let i = 0; i < samples; i++) {
      gl.useProgram(tracer);
      set1(tracer, 'R', '2f', width, height);
      set1(tracer, 'F', '1i', i);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[i % 2].frame);
      gl.bindTexture(gl.TEXTURE_2D, buffers[(i + 1) % 2].texture);
      for (let row = 0; row < ROWS; row++) {
        gl.scissor(0, Math.floor((row * height) / ROWS), width, Math.ceil(height / ROWS) + 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
      if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
      if (i % 16 === 15) await new Promise((done) => setTimeout(done));
    }
    gl.useProgram(shower);
    gl.scissor(0, 0, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, buffers[(samples - 1) % 2].texture);
    set1(shower, 'R', '2f', width, height);
    set1(shower, 'E', '1f', exposure);
    set1(shower, 'V', '1f', vignette);
    set1(shower, 'C', '1f', colour);
    set1(shower, 'N', '1f', smooth);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, wait);
    return canvas;
  })();
}
