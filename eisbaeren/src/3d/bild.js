// Bildausgabe: Mehrfachabtastung in ein Ziel mit hohem Farbumfang, Lichthof heller Flächen, Randabdunklung, Filmkorn, Tonwertkurve.
import * as THREE from 'three';

export function bildkette(renderer, { hof = true, proben = 4 } = {}) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera(), sz = new THREE.Scene(), netz = new THREE.Mesh(geo); netz.frustumCulled = false; sz.add(netz);
  const vs = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
  const M = (u, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, ...o });
  const halb = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const haupt = new THREE.WebGLRenderTarget(4, 4, { ...halb, depthBuffer: true, samples: proben }), stufen = hof ? [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, halb)) : [];
  const runter = M({ t: { value: null }, p: { value: new THREE.Vector2() }, erst: { value: 0 } }, `uniform sampler2D t; uniform vec2 p; uniform float erst; varying vec2 vU; vec3 q(vec2 o){ vec3 c=min(texture2D(t,vU+o*p).rgb,vec3(24.)); if(erst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); c/=1.+l*.06; } return c; }
    void main(){ gl_FragColor=vec4(q(vec2(0.))*.25+(q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)))*.125+(q(vec2(-2.,0.))+q(vec2(2.,0.))+q(vec2(0.,-2.))+q(vec2(0.,2.)))*.0625,1.); }`);
  const rauf = M({ t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }, `uniform sampler2D t; uniform vec2 p; uniform float k; varying vec2 vU; vec3 q(float a,float b){ return texture2D(t,vU+vec2(a,b)*p).rgb; }
    void main(){ gl_FragColor=vec4((q(0.,0.)*4.+(q(-1.,0.)+q(1.,0.)+q(0.,-1.)+q(0.,1.))*2.+q(-1.,-1.)+q(1.,-1.)+q(-1.,1.)+q(1.,1.))/16.*k,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
  const ende = M({ t: { value: haupt.texture }, h: { value: hof ? stufen[0].texture : null }, uHof: { value: hof ? .55 : 0 }, uZeit: { value: 0 }, uRand: { value: .32 }, uKorn: { value: .018 }, uSeit: { value: 1 } }, `uniform sampler2D t,h; uniform float uHof,uZeit,uRand,uKorn,uSeit; varying vec2 vU; float z(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uZeit)*43758.5453); }
    void main(){ vec3 c=texture2D(t,vU).rgb; if(uHof>0.) c+=texture2D(h,vU).rgb*uHof; vec2 d=(vU-.5)*vec2(min(uSeit,1.3),1.); c*=1.-uRand*smoothstep(.25,.95,length(d)*1.25); gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(z(gl_FragCoord.xy)-.5)*uKorn; }`);
  const mal = (mat, ziel, leer = true) => { netz.material = mat; renderer.setRenderTarget(ziel); if (leer) renderer.clear(); renderer.render(sz, cam); };
  return { ende: ende.uniforms, haupt,
    groesse(w, h) { haupt.setSize(w, h); ende.uniforms.uSeit.value = w / h; stufen.forEach((s, i) => s.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); },
    zeichne(szene, kamera, zeit) {
      const auto = renderer.autoClear; renderer.setRenderTarget(haupt); renderer.autoClear = true; renderer.render(szene, kamera);
      if (hof) { renderer.autoClear = false; let v = haupt; stufen.forEach((s, i) => { runter.uniforms.t.value = v.texture; runter.uniforms.p.value.set(1 / v.width, 1 / v.height); runter.uniforms.erst.value = i ? 0 : 1; mal(runter, s); v = s; }); for (let i = stufen.length - 1; i > 0; i--) { rauf.uniforms.t.value = stufen[i].texture; rauf.uniforms.p.value.set(1 / stufen[i].width, 1 / stufen[i].height); rauf.uniforms.k.value = .85; mal(rauf, stufen[i - 1], false); } }
      renderer.autoClear = auto; ende.uniforms.uZeit.value = zeit % 7; mal(ende, null); renderer.autoClear = auto;
    } };
}
/** Spiegelbild einer waagerechten Ebene y = hoehe in ein kleines Ziel. Zeichnet nur Ebene 1 der Szene. */
export function spiegel(renderer, breite) {
  const rt = new THREE.WebGLRenderTarget(breite, breite / 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), cam = new THREE.PerspectiveCamera(), m = new THREE.Matrix4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), d = new THREE.Vector3(), o = new THREE.Vector3(); cam.layers.set(1);
  return { textur: rt.texture, matrix: m, zeichne(szene, k, hoehe = 0) {
    const seit = k.aspect; const h = Math.round(breite / Math.max(.6, seit)); if (rt.height !== h) rt.setSize(breite, h);
    cam.position.copy(k.position); cam.position.y = 2 * hoehe - k.position.y; k.getWorldDirection(d); d.y *= -1; o.set(0, 1, 0).applyQuaternion(k.quaternion); o.y *= -1; cam.up.copy(o); cam.lookAt(d.add(cam.position)); cam.projectionMatrix.copy(k.projectionMatrix); cam.projectionMatrixInverse.copy(k.projectionMatrixInverse); cam.near = k.near; cam.far = k.far; cam.updateMatrixWorld();
    m.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const alt = renderer.getRenderTarget(), bg = szene.background; szene.background = null; const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0x05070c, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(szene, cam); renderer.setRenderTarget(alt); renderer.setClearColor(cc, ca); szene.background = bg;
  } };
}
