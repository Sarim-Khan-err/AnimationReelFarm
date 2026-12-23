// Draws one frame in five steps: 1 shapes and depth, 2 colour, 3 glow, 4 light shafts, 5 lines and grade.
// Steps 1, 2 and 3 and the line finder started from src/core/renderer.js of sakuragaoka-station (MIT, see third_party).
// Ours: the light shafts, the colour step for each time of day, and the thicker line that a phone needs.
import * as THREE from 'three';

const FULL = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createPipeline(renderer, width, height) {
  const half = THREE.HalfFloatType;
  const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const target = (div, options = {}) => new THREE.WebGLRenderTarget(Math.ceil(width / div), Math.ceil(height / div), { type: half, ...options });
  const colour = target(1, { samples: 4 });
  const shape = target(1, nearest);
  const [near1, near2, wide1, wide2, ray1, ray2] = [target(4), target(4), target(16), target(16), target(4), target(4)];

  const shapeMat = new THREE.ShaderMaterial({
    uniforms: { uFar: { value: 1 } }, side: THREE.DoubleSide,
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN; varying float vD;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vN = normalize(transformedNormal); vD = -mvPosition.z; }`,
    fragmentShader: 'uniform float uFar; varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD/uFar); }',
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(triangle);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const screen = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false });

  const bright = screen({ tSrc: { value: colour.texture } }, `uniform sampler2D tSrc; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tSrc,vUv).rgb; float l = max(c.r,max(c.g,c.b)); float s = clamp(l-.5,0.,1.); s = s*s/2.; gl_FragColor = vec4(min(c*max(s,l-1.)/max(l,1e-4),vec3(8.)),1.); }`);
  const blur = screen({ tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec3 s = texture2D(tSrc,vUv).rgb*.227; s += (texture2D(tSrc,vUv+uDir*1.3846).rgb+texture2D(tSrc,vUv-uDir*1.3846).rgb)*.3162; s += (texture2D(tSrc,vUv+uDir*3.2308).rgb+texture2D(tSrc,vUv-uDir*3.2308).rgb)*.0703; gl_FragColor = vec4(s,1.); }`);
  // light shafts: keep only the sky near the sun, then smear it away from the sun, twice
  const mask = screen({ tSrc: { value: colour.texture }, tShape: { value: shape.texture }, uSun: { value: new THREE.Vector2() }, uAsp: { value: width / height } }, `uniform sampler2D tSrc,tShape; uniform vec2 uSun; uniform float uAsp; varying vec2 vUv;
    void main(){ float sky = step(.55, texture2D(tShape,vUv).a); float d = length((vUv-uSun)*vec2(uAsp,1.)); vec3 c = min(texture2D(tSrc,vUv).rgb,vec3(1.6)); gl_FragColor = vec4(c*sky*exp(-d*d*3.2),1.); }`);
  const smear = screen({ tSrc: { value: null }, uSun: { value: new THREE.Vector2() }, uLen: { value: 1 } }, `uniform sampler2D tSrc; uniform vec2 uSun; uniform float uLen; varying vec2 vUv;
    void main(){ vec2 st = (uSun-vUv)*uLen/16.; vec2 p = vUv; vec3 s = vec3(0.); float w = 1., n = 0.; for(int i=0;i<16;i++){ s += texture2D(tSrc,p).rgb*w; n += w; w *= .93; p += st; } gl_FragColor = vec4(s/n,1.); }`);
  const grade = screen({
    tColor: { value: colour.texture }, tShape: { value: shape.texture }, tNear: { value: near2.texture }, tWide: { value: wide2.texture }, tRay: { value: ray2.texture },
    uRes: { value: new THREE.Vector2(width, height) }, uFar: { value: 1 }, uPx: { value: Math.max(1, height / 1250) }, uLine: { value: new THREE.Color('#2a2344') },
    uBloom: { value: 0.3 }, uShaft: { value: 0 }, uShaftTint: { value: new THREE.Color() }, uExposure: { value: 1 }, uShadow: { value: new THREE.Vector3(1, 1, 1) }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uLand: { value: new THREE.Vector3(1, 1, 1) }, uTime: { value: 0 }, uRain: { value: 0 },
  }, `uniform sampler2D tColor,tShape,tNear,tWide,tRay; uniform vec2 uRes; uniform float uFar,uPx,uBloom,uShaft,uExposure,uSat,uTime,uRain; uniform vec3 uLine,uShaftTint,uShadow,uLight,uLand; varying vec2 vUv;
    float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    float drops(vec2 p, float size, float speed, float seed){ // one curtain of rain: long thin streaks that lean with the wind
      p.x += p.y*.12; p *= vec2(size, size*.07); float lane = floor(p.x); p.y += uTime*speed*(.8+.4*hash(vec2(lane,seed)))+hash(vec2(lane,seed+3.))*20.;
      vec2 f = fract(p)-.5; float on = step(.62, hash(vec2(lane, floor(p.y)+seed*7.))); return on*smoothstep(.09,.0,abs(f.x))*smoothstep(.5,.1,abs(f.y)); }
    void main(){
      vec2 px = uPx/uRes; vec3 col = texture2D(tColor,vUv).rgb;
      // the line: where the depth jumps or the surface turns
      vec4 c = texture2D(tShape,vUv), l = texture2D(tShape,vUv-vec2(px.x,0.)), r = texture2D(tShape,vUv+vec2(px.x,0.)), u = texture2D(tShape,vUv+vec2(0.,px.y)), d = texture2D(tShape,vUv-vec2(0.,px.y));
      float d0 = c.a*uFar, dm = min(min(l.a,r.a),min(u.a,d.a))*uFar; float i0 = 1./max(d0,.05);
      float lap = max(abs(1./max(l.a*uFar,.05)+1./max(r.a*uFar,.05)-2.*i0), abs(1./max(u.a*uFar,.05)+1./max(d.a*uFar,.05)-2.*i0))/i0;
      float e = max(smoothstep(.06,.18,lap), smoothstep(.1,.25,(d0-dm)/max(dm,.05)));
      vec3 n = c.rgb*2.-1.; float t = 1.-min(min(dot(n,l.rgb*2.-1.),dot(n,r.rgb*2.-1.)),min(dot(n,u.rgb*2.-1.),dot(n,d.rgb*2.-1.)));
      e = max(e, smoothstep(.3,.65,t)*.85)*(1.-smoothstep(35.,190.,min(d0,dm)));
      col = mix(col, mix(col*vec3(.42,.38,.5), uLine, .4), e*.85); // a darker, cooler version of the colour, never black
      col *= mix(uLand, vec3(1.), step(.55,c.a));
      vec3 ray = texture2D(tRay,vUv).rgb;
      col += texture2D(tNear,vUv).rgb*uBloom + texture2D(tWide,vUv).rgb*uBloom*.45 + ray*uShaftTint*uShaft;
      if (uRain > 0.) { vec2 p = vUv*vec2(uRes.x/uRes.y,1.); float far = min(1., d0/30.);
        col += vec3(.62,.72,.95)*uRain*(drops(p,34.,3.4,1.)*.2 + drops(p,58.,4.4,2.)*.13*far + drops(p,96.,5.2,3.)*.09*far); col += vec3(.05,.07,.12)*uRain*far*.5; }
      col *= uExposure;
      vec3 over = max(col-.78,0.); col = min(col,vec3(.78)) + .22*(1.-exp(-over/.22));
      float L = lum(col);
      col *= mix(vec3(1.), uShadow, (1.-smoothstep(.05,.5,L))*.8); col *= mix(vec3(1.), uLight, smoothstep(.45,1.,L));
      col = max(mix(vec3(lum(col)), col, uSat),0.);
      vec2 q = (vUv-.5)*vec2(uRes.x/uRes.y,1.); col *= 1.-.2*smoothstep(.35,.8,length(q));
      col = mix(col*12.92, 1.055*pow(col,vec3(1./2.4))-.055, step(.0031308,col));
      gl_FragColor = vec4(col+(hash(vUv*uRes+fract(uTime))-.5)/255.*1.5,1.);
    }`);

  const pass = (mat, to) => { quad.material = mat; renderer.setRenderTarget(to); renderer.render(quadScene, quadCamera); };
  const soften = (from, to, x, y) => { blur.uniforms.tSrc.value = from.texture; blur.uniforms.uDir.value.set(x / to.width, y / to.height); pass(blur, to); };
  const at = new THREE.Vector3();
  const clearShape = new THREE.Color(0.5, 0.5, 1);

  function render(scene, camera, sunDir, look, t) {
    shapeMat.uniforms.uFar.value = grade.uniforms.uFar.value = camera.far;
    const fog = scene.fog;
    scene.fog = null; scene.overrideMaterial = shapeMat;
    renderer.shadowMap.autoUpdate = false;
    camera.layers.set(0);
    renderer.setRenderTarget(shape); renderer.setClearColor(clearShape, 1); renderer.clear(); renderer.render(scene, camera);
    scene.fog = fog; scene.overrideMaterial = null;
    camera.layers.enableAll();
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(colour); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    pass(bright, near1);
    soften(near1, near2, 1, 0); soften(near2, near1, 0, 1); soften(near1, near2, 1.6, 0); soften(near2, near1, 0, 1.6); soften(near1, near2, 1, 0);
    soften(near2, wide1, 1, 0); soften(wide1, wide2, 0, 1); soften(wide2, wide1, 1.7, 0); soften(wide1, wide2, 0, 1.7);
    // where the sun stands on the screen. Shafts fade out when it is far outside the picture
    at.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera);
    const x = at.x * 0.5 + 0.5, y = at.y * 0.5 + 0.5;
    const outside = Math.max(0, Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5);
    const power = at.z < 1 ? look.shafts * Math.max(0, 1 - outside * 1.6) : 0;
    grade.uniforms.uShaft.value = power;
    if (power > 0) {
      mask.uniforms.uSun.value.set(x, y); smear.uniforms.uSun.value.set(x, y);
      pass(mask, ray1);
      smear.uniforms.tSrc.value = ray1.texture; smear.uniforms.uLen.value = 0.85; pass(smear, ray2);
      smear.uniforms.tSrc.value = ray2.texture; smear.uniforms.uLen.value = 0.12; pass(smear, ray1);
      soften(ray1, ray2, 1, 0);
    }
    const g = grade.uniforms;
    g.uShaftTint.value.set(look.sunColor); g.uBloom.value = look.bloom; g.uExposure.value = look.exposure; g.uSat.value = look.saturation;
    g.uShadow.value.set(...look.shadowTint); g.uLight.value.set(...look.lightTint); g.uLand.value.set(...look.land); g.uTime.value = t; g.uRain.value = look.rain ?? 0;
    pass(grade, null);
  }
  return { render };
}
