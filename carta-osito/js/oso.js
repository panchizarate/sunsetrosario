// El osito: volúmenes con pelo por capas (shell fur). Todo procedural, sin modelos externos.
window.crearOso = function (T, CAPAS) {
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // --- Textura de mechones: R = altura del pelo, G = tono de cada pelo, B-A = dirección ---
  const N = 256, CEL = 46, px = new Uint8Array(N * N * 4);
  let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const pelos = Array.from({ length: CEL * CEL }, (_, i) => ({
    x: ((i % CEL) + .5 + (rnd() - .5) * .9) / CEL * N, y: ((i / CEL | 0) + .5 + (rnd() - .5) * .9) / CEL * N, a: .5 + rnd() * .5, t: rnd()
  }));
  const R = N / CEL * .86;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let mejor = 0, tono = 0;
    const cx = x / N * CEL | 0, cy = y / N * CEL | 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const p = pelos[((cy + j + CEL) % CEL) * CEL + (cx + i + CEL) % CEL];
      let dx = Math.abs(p.x - x), dy = Math.abs(p.y - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy);
      const h = p.a * (1 - Math.hypot(dx, dy) / R);
      if (h > mejor) { mejor = h; tono = p.t; }
    }
    const u = x / N * Math.PI * 2, v = y / N * Math.PI * 2, k = (y * N + x) * 4;
    px[k] = mejor * 255; px[k + 1] = tono * 255;
    px[k + 2] = 127 + 60 * Math.sin(u + 2 * Math.sin(v)) + 60 * Math.sin(3 * v + u * 2);
    px[k + 3] = 127 + 60 * Math.cos(v + 2 * Math.sin(u)) + 60 * Math.cos(3 * u - v * 2);
  }
  const mechones = new T.DataTexture(px, N, N);
  mechones.wrapS = mechones.wrapT = T.RepeatWrapping; mechones.magFilter = T.LinearFilter;
  mechones.minFilter = T.LinearMipmapLinearFilter; mechones.generateMipmaps = true; mechones.anisotropy = 4; mechones.needsUpdate = true;

  const comun = {
    uTex: { value: mechones }, uTime: { value: 0 }, uLuz: { value: V(1.9, 1.9, 2.7) }, uFuegos: { value: new T.Color(0, 0, 0) },
    uOcl: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -9, 0, .01)) }
  };
  const material = (o) => new T.ShaderMaterial({
    uniforms: Object.assign({
      uLargo: { value: o.largo }, uA: { value: new T.Color(o.a) }, uB: { value: new T.Color(o.b || o.a) }, uYo: { value: o.yo ?? -1 }
    }, comun),
    alphaToCoverage: true,
    vertexShader: `
      attribute float capa; attribute vec2 dato; // dato.x = parche, dato.y = largo relativo
      uniform float uLargo,uTime,uYo; uniform vec4 uOcl[6];
      varying vec3 vP,vN,vNo,vW; varying float vH,vM,vAO;
      void main(){
        float parche=smoothstep(-.02,.06,dato.x);
        vP=position; vNo=normal; vH=capa; vM=dato.x;
        vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 peinado=vec3(sin(w.y*5.+w.x*3.)*.22,-.62,cos(w.x*5.+w.z*2.)*.2);
        peinado.x+=sin(uTime*1.3+w.y*2.+w.x)*.09;
        w.xyz+=normalize(n+peinado*capa*.8)*uLargo*dato.y*mix(1.,.42,parche)*capa;
        vN=n; vW=w.xyz; vAO=1.;
        for(int i=0;i<6;i++){ if(float(i)==uYo) continue;
          vec3 d=uOcl[i].xyz-w.xyz; float r=uOcl[i].w, l=length(d);
          vAO*=1.-.72*clamp(dot(n,d/l)*.6+.4,0.,1.)*clamp(r*r/(l*l),0.,1.); }
        vAO*=.55+.45*smoothstep(0.,.5,w.y+.12*n.y);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      uniform sampler2D uTex; uniform vec3 uA,uB,uLuz,uFuegos;
      varying vec3 vP,vN,vNo,vW; varying float vH,vM,vAO;
      void main(){
        vec3 a=abs(vNo); vec2 uv=a.z>a.x&&a.z>a.y?vP.xy:(a.x>a.y?vP.zy+.31:vP.xz+.67);
        float densidad=1.12; uv*=densidad;
        vec2 gx=dFdx(uv),gy=dFdy(uv); float g=max(dot(gx,gx),dot(gy,gy)); if(g>.0016){gx*=0.;gy*=0.;}
        vec2 mech=textureGrad(uTex,uv*.37,gx*.37,gy*.37).ba-.5;
        vec4 t=textureGrad(uTex,uv+mech*vH*.055,gx,gy);
        float alfa=1.;
        if(vH>.001){ float d=max(fwidth(t.r),.02); alfa=smoothstep(vH*.93-d,vH*.93+d,t.r); if(alfa<.08) discard; }
        float parche=smoothstep(-.012,.012,vM+(t.g-.5)*.02);
        vec3 base=mix(uA,uB,parche);
        base*=mix(.86,1.14,t.g)*(1.+(mech.x+mech.y)*.22);
        float costura=smoothstep(.03,.0,abs(vM)); base*=1.-.3*costura;
        float raiz=mix(.30,1.12,pow(vH,.75));
        vec3 n=normalize(vN+vec3(mech.x,mech.y,0.)*.55), v=normalize(cameraPosition-vW);
        vec3 L=uLuz-vW; float dist=length(L); L/=dist;
        float calida=pow(clamp(dot(n,L)*.62+.38,0.,1.),1.35)*7.2/(dist*dist*.55+1.);
        vec3 lunaDir=normalize(vec3(-.75,.8,-.55));
        float luna=clamp(dot(n,lunaDir)*.6+.4,0.,1.); luna*=luna;
        float borde=pow(1.-clamp(dot(vN,v),0.,1.),2.6)*(.35+.65*vH);
        vec3 h=normalize(L+v); float brillo=pow(clamp(dot(n,h),0.,1.),14.)*vH*vH*.22;
        vec3 luz=vec3(1.,.74,.47)*calida + vec3(.42,.72,.86)*(.17+luna*.55) + vec3(1.,.58,.53)*.13*(1.-n.y*.5) + uFuegos*(.35+.65*clamp(n.y*.5+.5,0.,1.));
        vec3 c=base*luz*raiz*vAO;
        c+=(vec3(.75,.9,.95)*.5*(.4+.6*luna)+uFuegos*.5)*borde*(base*.6+.2)*vAO + vec3(1.,.8,.55)*brillo*base;
        gl_FragColor=vec4(c,alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  // Esfera deformada + atributos por vértice, repetida en CAPAS capas.
  const mallas = [];
  function pelo(rx, ry, rz, o) {
    const g0 = new T.SphereGeometry(1, 40, 28), pos = g0.attributes.position, p = V();
    const d = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i); const u = p.clone();
      d[i * 2] = o.parche ? o.parche(u) : -1; d[i * 2 + 1] = o.rel ? o.rel(u) : 1;
      p.set(p.x * rx, p.y * ry, p.z * rz); if (o.forma) o.forma(p, u);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    g0.computeVertexNormals();
    // Las normales de la costura del polo quedan partidas: se promedian con las de la elipse.
    const no = g0.attributes.normal, fila = 41;
    for (let j = 0; j <= 28; j++) { const a = j * fila, b = a + 40; p.fromBufferAttribute(no, a).add(V().fromBufferAttribute(no, b)).normalize(); no.setXYZ(a, p.x, p.y, p.z); no.setXYZ(b, p.x, p.y, p.z); }
    const g = new T.InstancedBufferGeometry(); g.index = g0.index; g.setAttribute('position', pos); g.setAttribute('normal', no);
    g.setAttribute('dato', new T.BufferAttribute(d, 2));
    g.setAttribute('capa', new T.InstancedBufferAttribute(Float32Array.from({ length: CAPAS }, (_, i) => i / (CAPAS - 1)), 1));
    g.instanceCount = CAPAS;
    const m = new T.Mesh(g, material(o)); m.frustumCulled = false; mallas.push(m); return m;
  }
  const S = T.MathUtils.smoothstep;
  const MIEL = '#c07a36', CLARO = '#f0cd9c', oso = new T.Group(), torso = new T.Group(); oso.add(torso);

  const panza = pelo(.63, .74, .55, { a: MIEL, b: CLARO, largo: .1, yo: 1,
    forma: (p, u) => { const k = 1 + .13 * S(-u.y, -.3, .9) - .2 * S(u.y, .1, 1); p.x *= k; p.z *= k; },
    parche: u => u.z > 0 ? .56 - Math.hypot(u.x * 1.02, u.y + .1) : -1 });
  panza.position.y = .72; torso.add(panza);

  // Cabeza
  const cabeza = new T.Group(); cabeza.position.set(0, 1.36, .06); torso.add(cabeza);
  const craneo = pelo(.68, .575, .575, { a: MIEL, largo: .105, yo: 0,
    forma: (p, u) => { p.x *= 1 + .07 * S(-u.y, -.2, .8); p.z += .03 * S(-u.y, 0, 1); },
    rel: u => { const o = Math.min(Math.hypot(u.x - .37, u.y - .12), Math.hypot(u.x + .37, u.y - .12)); return u.z > 0 ? .28 + .72 * S(o, .06, .3) : 1; } });
  craneo.position.y = .36; cabeza.add(craneo);
  const hocico = pelo(.3, .235, .24, { a: CLARO, largo: .05, rel: u => .45 + .55 * S(Math.hypot(u.x, u.y - .3), .2, .7) });
  hocico.position.set(0, .2, .5); cabeza.add(hocico);
  const orejas = [-1, 1].map(s => {
    const e = pelo(.235, .235, .115, { a: MIEL, b: CLARO, largo: .08, parche: u => u.z > 0 ? .56 - Math.hypot(u.x, u.y + .06) : -1 });
    e.position.set(s * .5, .8, .0); e.rotation.set(-.08, s * .3, -s * .42); cabeza.add(e); return e;
  });

  // Ojos, nariz y boca bordada
  const vidrio = new T.MeshPhysicalMaterial({ color: '#160a06', roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
  const chispa = new T.MeshBasicMaterial({ color: '#fff4e6' }), esf = new T.SphereGeometry(1, 24, 18);
  const ojos = [-1, 1].map(s => {
    const o = new T.Group(), b = new T.Mesh(esf, vidrio); b.scale.set(.078, .084, .05); o.add(b);
    const c = new T.Mesh(esf, chispa); c.scale.set(.021, .024, .01); c.position.set(.024, .032, .044); o.add(c);
    const c2 = new T.Mesh(esf, chispa); c2.scale.setScalar(.009); c2.position.set(-.026, -.026, .045); o.add(c2);
    o.position.set(s * .25, .435, .56); o.rotation.y = s * .36; o.rotation.x = -.1; cabeza.add(o); return o;
  });
  const nariz = new T.Mesh(esf, new T.MeshPhysicalMaterial({ color: '#2a120c', roughness: .42, sheen: 1, sheenColor: new T.Color('#a05a40'), clearcoat: .35 }));
  nariz.scale.set(.1, .068, .055); nariz.position.set(0, .3, .755); cabeza.add(nariz);
  const hilo = new T.MeshStandardMaterial({ color: '#2a120c', roughness: .7 });
  const puntada = (pts, r = .0115) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, r, 8), hilo); cabeza.add(m); };
  puntada([V(0, .25, .785), V(0, .2, .79), V(0, .165, .785)]);
  for (const s of [-1, 1]) puntada([V(0, .165, .785), V(s * .05, .125, .775), V(s * .105, .118, .75), V(s * .15, .15, .715)]);

  // Moño
  const raso = new T.MeshPhysicalMaterial({ color: '#c4183a', roughness: .55, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color('#ff8a98') });
  const mono = new T.Group(); mono.position.set(0, 1.1, .66); mono.rotation.x = -.3; mono.scale.setScalar(1.35); torso.add(mono);
  for (const s of [-1, 1]) {
    const g = new T.SphereGeometry(1, 28, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (x + 1) / 2, arr = 1 + .07 * Math.sin(Math.atan2(y, z) * 7) * (1 - t); p.setXYZ(i, x * .17, y * .155 * (.34 + .66 * t) * arr, z * .075 * (.6 + .4 * t) * arr); }
    g.computeVertexNormals();
    const l = new T.Mesh(g, raso); l.position.x = s * .175; l.rotation.z = s < 0 ? Math.PI - .12 : .12; mono.add(l);
    const c = new T.Mesh(new T.CapsuleGeometry(.05, .16, 4, 12), raso); c.scale.z = .3; c.position.set(s * .075, -.15, -.005); c.rotation.z = s * .38; mono.add(c);
  }
  const nudo = new T.Mesh(esf, raso); nudo.scale.set(.062, .072, .06); nudo.position.z = .02; mono.add(nudo);

  // Brazos: apuntan de hombro a pata y se estiran un poco, como un peluche.
  const LARGO = .8;
  const brazos = [-1, 1].map(s => {
    const b = new T.Group(); b.position.set(s * .57, 1.06, .16); torso.add(b);
    const m = pelo(.19, .47, .19, { a: '#ad6829', b: CLARO, largo: .085, forma: (p, u) => { const k = 1 + .2 * S(-u.y, .2, .8) - .12 * S(u.y, .3, 1); p.x *= k; p.z *= k; p.y -= .36; },
      parche: u => u.y < -.45 && u.z > 0 ? .3 - Math.hypot(u.x, u.y + .86) : -1 });
    b.add(m); return b;
  });

  // Patas
  const piernas = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(s * .36, .27, .16); g.rotation.y = s * .5; oso.add(g);
    const m = pelo(.27, .25, .5, { a: MIEL, largo: .085 }); m.position.z = .32; g.add(m);
    const pie = pelo(.265, .33, .2, { a: MIEL, b: CLARO, largo: .075, parche: u => u.z > 0 ? .66 - Math.hypot(u.x * 1.05, u.y) : -1 });
    pie.position.set(0, .07, .76); pie.rotation.x = -.16; g.add(pie); g.pie = pie;
    // almohadillas bordadas en la planta
    const alm = new T.MeshStandardMaterial({ color: '#b5673d', roughness: .95 });
    [[0, -.07, .085, .07], [-.1, .075, .034, .04], [0, .115, .036, .043], [.1, .075, .034, .04]].forEach(([x, y, a, b]) => { const q = new T.Mesh(esf, alm); q.scale.set(a, b, .018); q.position.set(x, y, .222 - y * y * .5); pie.add(q); });
    return g;
  });

  // Gorrito de cumple
  const gorro = new T.Group(); gorro.position.set(.17, .88, .04); gorro.rotation.z = -.24; gorro.scale.setScalar(.001); cabeza.add(gorro);
  { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffd3cf'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#d1203f';
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(i * 32 + (j % 2) * 16, j * 27 + 14, 6, 8, 0, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    const k = new T.Mesh(new T.ConeGeometry(.21, .46, 40, 1, true), new T.MeshStandardMaterial({ map: t, roughness: .7, side: T.DoubleSide })); k.position.y = .23; gorro.add(k);
    const pom = pelo(.05, .05, .05, { a: '#fff2ea', largo: .06 }); pom.position.y = .47; gorro.add(pom);
    const aro = pelo(.215, .03, .215, { a: '#fff2ea', largo: .05 }); aro.position.y = .01; gorro.add(aro); }

  // --- Animación ---
  const e = { cab: V(.3, 0, 0), incl: .1, izq: V(-.2, .5, 1), der: V(.4, .4, .95), gorro: 0, ojos: 1, salto: 0, rol: 0 };
  const obj = { cab: V(.3, 0, 0), incl: .1, izq: V(-.2, .5, 1), der: V(.4, .4, .95), gorro: 0, ojos: 1, salto: 0, rol: 0 };
  const ABAJO = V(0, -1, 0), tmp = V(), q = new T.Quaternion();
  let parpadeo = 2;
  function apuntar(b, meta) {
    tmp.copy(meta).sub(oso.position); tmp.applyAxisAngle(V(1, 0, 0), -torso.rotation.x); tmp.applyAxisAngle(V(0, 0, 1), -torso.rotation.z); tmp.sub(b.position);
    const l = tmp.length(); q.setFromUnitVectors(ABAJO, tmp.normalize()); b.quaternion.copy(q); b.scale.y = T.MathUtils.clamp(l / LARGO, .8, 1.5);
  }
  function actualizar(dt, t) {
    const k = 1 - Math.exp(-dt * 7), k2 = 1 - Math.exp(-dt * 16);
    e.cab.lerp(obj.cab, k); e.incl += (obj.incl - e.incl) * k; e.izq.lerp(obj.izq, k2); e.der.lerp(obj.der, k2);
    e.gorro += (obj.gorro - e.gorro) * k; e.ojos += (obj.ojos - e.ojos) * k2; e.salto += (obj.salto - e.salto) * k; e.rol += (obj.rol - e.rol) * k;
    const resp = Math.sin(t * 1.9) * .012, br = Math.abs(Math.sin(t * 5.2)) * e.salto;
    oso.position.y = br * .13; oso.scale.set(1 - br * .015, 1 + resp + br * .03, 1 - br * .015);
    torso.rotation.x = e.incl; torso.rotation.z = Math.sin(t * 1.1) * .012 + e.rol;
    cabeza.rotation.set(e.cab.x + Math.sin(t * 1.3) * .012, e.cab.y, e.cab.z + Math.sin(t * .8) * .018);
    orejas.forEach((o, i) => { o.rotation.z = (i ? -.42 : .42) + Math.sin(t * 5.2 + i) * .07 * e.salto + Math.sin(t * .9 + i) * .02; });
    apuntar(brazos[0], e.izq); apuntar(brazos[1], e.der);
    piernas.forEach((p, i) => { p.pie.rotation.z = Math.sin(t * 1.4 + i * 1.7) * .07 * (1 + e.salto * 2); });
    parpadeo -= dt; let ab = e.ojos; if (parpadeo < .13) ab = Math.min(ab, .1); if (parpadeo < 0) parpadeo = 1.8 + Math.random() * 3.6;
    ojos.forEach(o => { o.scale.y = ab; });
    gorro.scale.setScalar(Math.max(.001, e.gorro)); gorro.visible = e.gorro > .02;
    comun.uTime.value = t;
    oso.updateMatrixWorld(true);
    const oc = comun.uOcl.value, pon = (i, m, r) => { m.getWorldPosition(tmp); oc[i].set(tmp.x, tmp.y, tmp.z, r); };
    pon(0, craneo, .58); pon(1, panza, .62);
    brazos.forEach((b, i) => { tmp.set(0, -.7, 0); b.localToWorld(tmp); oc[2 + i].set(tmp.x, tmp.y, tmp.z, .17); });
    pon(4, piernas[0].pie, .22); pon(5, piernas[1].pie, .22);
  }
  function capas(n) { mallas.forEach(m => { const a = m.geometry.attributes.capa; for (let i = 0; i < a.count; i++) a.setX(i, i / (n - 1)); a.needsUpdate = true; m.geometry.instanceCount = n; }); }
  return { grupo: oso, cabeza, torso, brazos, obj, e, comun, actualizar, capas };
};
