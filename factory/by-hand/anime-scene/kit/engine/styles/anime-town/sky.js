// The painted sky: a four-colour gradient, the sun, thin streaks, painted clouds, stars and one shooting star.
// It also owns the sun and the sky light, so that the town and the sky always agree.
import * as THREE from 'three';
import { pile, paintCloud } from './clouds.js';
import { LOOKS, sunVector } from './looks.js';

const MOST = 7; // clouds in one sky

export function createSky({ scene, renderer, sunDir, rng, noOutline, quality }) {
  const make = (kind, seed, size) => paintCloud(renderer, pile(kind, rng(seed)), { seed, ...size });
  const textures = {
    tower: make('tower', 11, { width: 3072, height: 3072, aspect: 1 }),
    tower2: make('tower', 29, { width: 2048, height: 2048, aspect: 1 }),
    bank: make('bank', 5, { width: 3072, height: 1024, aspect: 3 }),
    small: make('small', 8, { width: 1536, height: 768, aspect: 2 }),
  };
  const names = Object.keys(textures);
  const blank = () => new THREE.Vector4();
  const uniforms = {
    uTime: { value: 0 }, uSun: { value: sunDir }, uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() }, uWarm: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
    uCloud: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uStars: { value: 0 }, uGlow: { value: 1 },
    uShoot: { value: new THREE.Vector4(0, 0, 0, -1) }, // azimuth, height (radians), angle, 0 to 1 while it falls
    uCount: { value: 0 }, uBox: { value: Array.from({ length: MOST }, blank) }, uKind: { value: Array.from({ length: MOST }, blank) },
    ...Object.fromEntries(names.map((name, i) => [`uTex${i}`, { value: textures[name] }])),
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      #define MOST ${MOST}
      varying vec3 vDir; uniform float uTime, uStars, uGlow; uniform vec3 uSun, uZenith, uMid, uHorizon, uWarm, uFog, uCloud[4];
      uniform vec4 uBox[MOST], uKind[MOST], uShoot; uniform int uCount; uniform sampler2D uTex0, uTex1, uTex2, uTex3;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s+=a*vn(p); p=m*p; a*=.5; } return s; }
      vec4 pick(int k, vec2 uv, vec2 dx, vec2 dy){ if(k==0) return textureGrad(uTex0,uv,dx,dy); if(k==1) return textureGrad(uTex1,uv,dx,dy); if(k==2) return textureGrad(uTex2,uv,dx,dy); return textureGrad(uTex3,uv,dx,dy); }
      vec3 paint(float lit){ // four flat colours. Hard steps on the light side, a softer one in the shade
        float w = fwidth(lit)*1.2 + .004;
        vec3 c = mix(uCloud[3], uCloud[2], smoothstep(.36-.05,.36+.05,lit));
        c = mix(c, uCloud[1], smoothstep(.55-w-.012,.55+w+.012,lit));
        return mix(c, uCloud[0], smoothstep(.735-w,.735+w,lit)); }
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uHorizon, uMid, smoothstep(0.,.3,h)); col = mix(col, uZenith, smoothstep(.2,.92,h));
        float sd = max(dot(d,uSun),0.);
        col = mix(col, uWarm, pow(sd,4.)*(1.-smoothstep(0.,.55,h))*.6*uGlow);
        col += uWarm*(pow(sd,24.)*.22 + pow(sd,260.)*.8)*uGlow + vec3(1.,.96,.88)*smoothstep(.99935,.99965,sd)*2.4*step(.01,uGlow)*(1.-uStars);
        float az = atan(-d.x,-d.z), el = asin(clamp(h,-1.,1.));
        if (uStars > 0.){ // round stars in three sizes, more of them along a soft band
          vec2 g = vec2(az*cos(el), el); float band = smoothstep(.42,.0,abs(g.y-.62-g.x*.35+(.12*fbm(g*3.)-.06)));
          for(int i=0;i<3;i++){ float s = 46.+float(i)*58.; vec2 q=g*s, id=floor(q), f=fract(q)-.5; float r=h21(id+float(i)*7.1);
            float on = step(1.-(.045+.13*band)*(1.-float(i)*.12), r); vec2 o=(vec2(h21(id+3.3),h21(id+8.8))-.5)*.6;
            float tw = .72+.28*sin(uTime*(1.2+3.*r)+r*50.); col += mix(vec3(.72,.82,1.),vec3(1.,.9,.78),h21(id+1.7))*on*tw*smoothstep(.17-.03*float(i),.02,length(f-o))*(1.25-.33*float(i))*uStars*smoothstep(.02,.25,h); }
          col += vec3(.20,.24,.48)*band*(.35+.65*fbm(g*6.))*uStars*.5; }
        // thin high streaks that the wind has pulled long
        vec2 cq = vec2(az*1.4+uTime*.0022, el*9.+az*.9); float cir = smoothstep(.54,.72,fbm(cq*vec2(1.,1.)+4.)*.8+fbm(cq*vec2(3.,2.4)+9.)*.32)*smoothstep(.16,.4,h)*(1.-smoothstep(.75,1.,h));
        col = mix(col, uCloud[1], cir*.5*(1.-uStars*.7));
        // painted clouds, the far ones first
        for(int i=0;i<MOST;i++){ if(i>=uCount) break; vec4 b=uBox[i], k=uKind[i];
          float da = az-(b.x+uTime*k.z); da = mod(da+3.14159265,6.2831853)-3.14159265;
          vec2 uv = vec2(.5-da*cos(el*.55)/b.z, (el-b.y)/b.w); if(k.y<0.) uv.x=1.-uv.x;
          vec2 dx = dFdx(uv), dy = dFdy(uv); // taken here, or the border of the box would show as a thin line
          if(uv.x<=.001||uv.x>=.999||uv.y<=.001||uv.y>=.999) continue;
          // the edge lives a little, very slowly
          uv += (vec2(vn(uv*9.+uTime*.05),vn(uv*9.+31.-uTime*.04))-.5)*.0042;
          vec4 t = pick(int(k.x+.5), uv, dx, dy); if(t.a<.02) continue;
          float lit = t.r/t.a, edge = t.g/t.a;
          float back = pow(sd,7.); // light through the thin edge, when the sun stands behind the cloud
          vec3 c = paint(lit); c = mix(c, uCloud[0]*1.15, edge*back*.7); c += uWarm*pow(sd,10.)*.08*uGlow;
          float foot = 1.-smoothstep(.0,.34,uv.y); c = mix(c, col, clamp(foot*.85 + k.w,0.,1.)); // the foot sinks into the haze
          col = mix(col, c, smoothstep(.25,.75,t.a)); }
        if (uShoot.w>=0. && uShoot.w<=1.){ // one shooting star: a thin line with a bright head
          vec2 p = vec2((az-uShoot.x)*cos(el), el-uShoot.y), dir = vec2(cos(uShoot.z),sin(uShoot.z)); float along = dot(p,dir), off = abs(dot(p,vec2(-dir.y,dir.x)));
          float head = uShoot.w*.34, tail = head-.16*sin(uShoot.w*3.14159); float on = smoothstep(tail,head,along)*step(along,head);
          col += vec3(.85,.93,1.)*on*smoothstep(.0026,.0004,off)*2.6*sin(uShoot.w*3.14159) + vec3(.8,.9,1.)*smoothstep(.009,.0,length(p-dir*head))*2.*sin(uShoot.w*3.14159); }
        col = mix(col, uFog, 1.-smoothstep(-.1,.015,h));
        gl_FragColor = vec4(col,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 64, 32), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.name = 'sky';
  noOutline(mesh); scene.add(mesh);

  const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  const size = quality.shadowMap, reach = quality.shadowSize;
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 620 });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow, { bias: -0.00035, normalBias: 0.035, radius: 1.4 });
  sun.shadow.camera.layers.enableAll();
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.FogExp2('#ffffff', 0.003);

  let look = LOOKS.day;
  // clouds: [{ kind, at: [azimuth, height of the foot], size: [width, height], flip, drift, haze }] in degrees, the far ones first
  function set(name, clouds, over = {}) {
    look = { ...LOOKS[name], ...over };
    sunVector(look.sun, sunDir);
    uniforms.uZenith.value.set(look.zenith); uniforms.uMid.value.set(look.mid); uniforms.uHorizon.value.set(look.horizon);
    uniforms.uWarm.value.set(look.warm); uniforms.uFog.value.set(look.fog); uniforms.uStars.value = look.stars; uniforms.uGlow.value = look.glow;
    look.cloud.forEach((c, i) => uniforms.uCloud.value[i].set(c));
    const rad = Math.PI / 180;
    clouds.slice(0, MOST).forEach((c, i) => {
      uniforms.uBox.value[i].set(c.at[0] * rad, c.at[1] * rad, c.size[0] * rad, c.size[1] * rad);
      uniforms.uKind.value[i].set(names.indexOf(c.kind), c.flip ? -1 : 1, (c.drift ?? 0.12) * rad, c.haze ?? 0);
    });
    uniforms.uCount.value = Math.min(MOST, clouds.length);
    sun.color.set(look.sunColor); sun.intensity = look.sunPower;
    hemi.color.set(look.skyLight); hemi.groundColor.set(look.groundLight); hemi.intensity = look.ambient;
    scene.fog.color.set(look.fog); scene.fog.density = look.fogDensity;
    return look;
  }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), at = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function update(t, camera) {
    uniforms.uTime.value = t;
    mesh.position.copy(camera.position);
    camera.getWorldDirection(ahead); ahead.y = 0; ahead.normalize();
    at.copy(camera.position).addScaledVector(ahead, reach * 0.45);
    // move the shadow in whole steps, or its edges would crawl
    const step = (2 * reach) / size;
    X.crossVectors(sunDir, up).normalize(); Y.crossVectors(X, sunDir).normalize();
    const x = Math.round(at.dot(X) / step) * step, y = Math.round(at.dot(Y) / step) * step, z = at.dot(sunDir);
    at.copy(X).multiplyScalar(x).addScaledVector(Y, y).addScaledVector(sunDir, z);
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(sunDir, 300); sun.target.updateMatrixWorld();
  }
  return { mesh, sun, hemi, uniforms, set, update, get look() { return look; } };
}
