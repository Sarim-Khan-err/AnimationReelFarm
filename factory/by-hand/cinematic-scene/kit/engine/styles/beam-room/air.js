// What makes a beam of light visible: thin haze, slow wisps, steam above a cup, smoke in a bottle, and dust.
import * as THREE from 'three';
import { random } from './noise.js';

const PLUMES = 3;
// light that reaches a point: the pattern in front of the lamp, the shadow of the things, and the distance
const LIGHT = /* glsl */ `
  uniform sampler2D uShadow, uCookie; uniform mat4 uToLamp; uniform vec3 uLamp, uLampColor;
  float unpackDepth(vec4 v){ return dot(v, vec4(255./256., 255./65536., 255./16777216., 1./16777216.)); }
  vec3 lampAt(vec3 p){
    vec4 s = uToLamp*vec4(p,1.); if (s.w <= 0.) return vec3(0.); s.xyz /= s.w;
    if (s.x<.002||s.x>.998||s.y<.002||s.y>.998||s.z>1.) return vec3(0.);
    float seen = step(s.z-.0004, unpackDepth(texture2D(uShadow, s.xy)));
    vec3 l = uLamp-p; return uLampColor*texture2D(uCookie, s.xy).rgb*seen/dot(l,l); }`;

export function createAir(noise, lamp) {
  const vec = () => new THREE.Vector4();
  const shared = { uShadow: { value: null }, uCookie: { value: null }, uToLamp: { value: new THREE.Matrix4() }, uLamp: { value: new THREE.Vector3() }, uLampColor: { value: new THREE.Color() } };
  const pass = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: {
      ...shared, tScene: { value: null }, tDepth: { value: null }, uNoise: { value: noise }, uInverse: { value: new THREE.Matrix4() }, uWorld: { value: new THREE.Matrix4() },
      uTime: { value: 0 }, uSeed: { value: 0 }, uHaze: { value: 0.01 }, uWisps: { value: 0 }, uAmbient: { value: new THREE.Color() }, uAmount: { value: 1 },
      uAt: { value: Array.from({ length: PLUMES }, vec) }, uSize: { value: Array.from({ length: PLUMES }, vec) }, uTint: { value: Array.from({ length: PLUMES }, () => new THREE.Color()) }, uCount: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */ `
      precision highp float; precision highp sampler3D; in vec2 vUv; out vec4 result;
      uniform sampler2D tScene, tDepth; uniform sampler3D uNoise; uniform mat4 uInverse, uWorld; uniform float uTime, uSeed, uHaze, uWisps, uAmount; uniform vec3 uAmbient;
      uniform vec4 uAt[${PLUMES}], uSize[${PLUMES}]; uniform vec3 uTint[${PLUMES}]; uniform int uCount; ${LIGHT}
      float hash(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
      float phase(float c, float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
      float steam(vec3 p, vec4 at, vec4 size){ // at: position, kind. size: radius, height, amount, seed
        float h = (p.y-at.y)/size.y; if (h<0.||h>1.) return 0.;
        float t = uTime;
        if (at.w > .5) { // smoke that is shut in: thick, slow, turning
          vec2 c = p.xz-at.xz; float r = length(c)/size.x; if (r>1.) return 0.; float a = t*.12+h*1.4; c = mat2(cos(a),-sin(a),sin(a),cos(a))*c;
          vec3 q = vec3(c.x*.34, p.y*.2-t*.022, c.y*.34)+size.w; vec4 b = texture(uNoise,q*.6); vec4 n = texture(uNoise, q+(b.gar-.5)*.42);
          return size.z*smoothstep(1.,.72,r)*smoothstep(0.,.05,h)*smoothstep(1.,.75,h)*pow(smoothstep(.36,.78,n.r),1.6)*5.5; }
        vec2 sway = (texture(uNoise, vec3(h*.3-t*.03, .3+size.w, t*.011)).ra-.5)*vec2(3.4,2.4)*smoothstep(0.,.9,h)*size.y*.3;
        vec2 c = p.xz-at.xz-sway; float wide = size.x*(.8+1.5*h); float r = length(c)/wide; if (r>1.) return 0.;
        // thin sheets that fold: the narrow band where bent noise crosses its middle value
        vec3 q = vec3(c.x*.2, p.y*.1-t*.085, c.y*.2)+size.w; vec3 b = texture(uNoise, q*.8+vec3(0.,t*.01,0.)).arg; q += (b-.5)*vec3(.5,.3,.5);
        vec3 e = texture(uNoise, q*2.1).rag; q += (e-.5)*.07;
        float n = texture(uNoise,q).r; float sheet = pow(1.-min(1.,abs(n-.5)*7.5),2.5); float soft = smoothstep(.45,.8,n)*.14;
        return size.z*(sheet+soft)*pow(1.-r*r,2.)*smoothstep(0.,.05,h)*pow(1.-h,1.7)*1.5; }
      void main(){
        vec4 scene = texture(tScene,vUv); float z = texture(tDepth,vUv).r;
        vec4 v = uInverse*vec4(vUv*2.-1., z*2.-1., 1.); v.xyz /= v.w;
        vec3 from = (uWorld*vec4(0.,0.,0.,1.)).xyz, to = (uWorld*vec4(v.xyz,1.)).xyz, d = to-from; float far = min(length(d),60.); d = normalize(d);
        vec3 light = vec3(0.); float clear = 1.; float rnd = fract(hash(gl_FragCoord.xy)+uSeed);
        // haze through the whole room
        const int N = 20; float stepLong = far/float(N);
        for (int i=0;i<N;i++){ vec3 p = from+d*(float(i)+rnd)*stepLong; vec3 q = p*.021+vec3(uTime*.004,-uTime*.0015,uTime*.003); vec4 n = texture(uNoise,q);
          float dens = uHaze*(.35+1.5*smoothstep(.3,.75,n.r)) + uWisps*pow(smoothstep(.45,.85,texture(uNoise,p*vec3(.05,.1,.05)+(n.gar-.5)*.35-vec3(0.,uTime*.009,0.)).r),2.)*smoothstep(7.,0.,p.y);
          vec3 l = normalize(p-uLamp); light += clear*dens*stepLong*(lampAt(p)*phase(dot(l,-d),.62)*12.6+uAmbient); clear *= exp(-dens*stepLong*.55); }
        // steam and smoke, in small steps inside their own box
        for (int k=0;k<${PLUMES};k++){ if (k>=uCount) break; vec4 at=uAt[k], size=uSize[k]; float w = size.x*(at.w>.5?1.:2.6)+(at.w>.5?0.:size.y*.4);
          vec3 lo = (vec3(at.x-w,at.y,at.z-w)-from)/d, hi = (vec3(at.x+w,at.y+size.y,at.z+w)-from)/d; vec3 a=min(lo,hi), b=max(lo,hi);
          float t0=max(max(a.x,a.y),max(a.z,0.)), t1=min(min(b.x,b.y),min(b.z,far)); if (t1<=t0) continue;
          const int M = 18; float s=(t1-t0)/float(M); float through = 1.; vec3 add = vec3(0.);
          for (int i=0;i<M;i++){ vec3 p=from+d*(t0+(float(i)+rnd)*s); float dens = steam(p,at,size); if (dens<.001) continue; vec3 l=normalize(p-uLamp);
            add += through*dens*s*(lampAt(p)*(phase(dot(l,-d),.55)*7.+.25)+uAmbient*6.); through *= exp(-dens*s*.8); }
          light = light*through+add*uTint[k]; clear *= through; }
        result = vec4((scene.rgb*clear+light)*uAmount, 1.); }`,
  });

  // dust: points that drift in the beam. They are bright only where the light reaches them
  const count = 900;
  const rnd = random(12);
  const spots = new Float32Array(count * 3), kinds = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) { spots.set([rnd(), rnd(), rnd()], i * 3); kinds.set([rnd() ** 3, rnd(), rnd()], i * 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  geo.setAttribute('kind', new THREE.BufferAttribute(kinds, 3));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uTime: { value: 0 }, uBox: { value: new THREE.Vector4(0, 2, 0, 9) }, uDust: { value: 1 }, uFocus: { value: new THREE.Vector3(10, 0.1, 1) }, uTall: { value: 1920 }, uGap: { value: 6 } },
    vertexShader: /* glsl */ `attribute vec3 kind; varying vec3 vColor; uniform float uTime, uDust, uTall, uGap; uniform vec4 uBox; uniform vec3 uFocus; ${LIGHT}
      void main(){ vec3 p = position; float k = kind.y*6.283;
        p += vec3(.006*uTime*(kind.y-.35), .004*uTime*(kind.z-.42), .005*uTime*(kind.z-.5)); p += .012*vec3(sin(uTime*.5+k),sin(uTime*.37+k*2.),cos(uTime*.43+k*3.));
        vec3 edge = fract(p); p = uBox.xyz+(edge-vec3(.5,.0,.5))*uBox.w; edge = smoothstep(0.,.08,edge)*smoothstep(1.,.92,edge);
        vec4 v = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; float d = -v.z;
        float px = projectionMatrix[1][1]*uTall*.5; float real = px*(.004+.011*kind.x)/d; // the true size on the screen
        float blur = px*uFocus.y*abs(1./d-1./uFocus.x)*uGap; float size = max(1.5, sqrt(real*real+blur*blur));
        gl_PointSize = size*1.6; vec3 l = normalize(p-uLamp), e = normalize(p-cameraPosition); float forward = .25+2.4*pow(max(dot(l,-e),0.),4.);
        vColor = lampAt(p)*forward*uDust*(.4+kind.x*2.)*min(1.,real*real/(size*size)*1.8)*edge.x*edge.y*edge.z*smoothstep(1.5,3.,d); }`,
    fragmentShader: 'varying vec3 vColor; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vColor*smoothstep(1.,.15,r),1.); }',
  });
  const dust = new THREE.Points(geo, dustMat);
  dust.frustumCulled = false; dust.renderOrder = 5;

  return {
    pass, dust,
    follow(cookie, color) { // the lamp has moved: tell the haze and the dust
      shared.uShadow.value = lamp.shadow.map?.texture ?? null; shared.uCookie.value = cookie; shared.uToLamp.value.copy(lamp.shadow.matrix);
      lamp.getWorldPosition(shared.uLamp.value); shared.uLampColor.value.copy(color);
    },
    set({ haze = 0.003, wisps = 0, dust: much = 1 }, plumes, ambient) {
      const u = pass.uniforms;
      u.uHaze.value = haze; u.uWisps.value = wisps; u.uAmbient.value.copy(ambient); dustMat.uniforms.uDust.value = much; dust.visible = much > 0;
      u.uCount.value = Math.min(PLUMES, plumes.length);
      plumes.slice(0, PLUMES).forEach((p, i) => { u.uAt.value[i].set(...p.at, p.kind === 'inside' ? 1 : 0); u.uSize.value[i].set(p.radius, p.height, p.amount, i * 0.37 + 0.11); u.uTint.value[i].set(p.tint ?? '#ffffff'); });
    },
  };
}
