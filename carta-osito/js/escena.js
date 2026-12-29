// La playa de noche, los fuegos, el sobre y la cámara.
window.crearEscena = function (lienzo, nombre) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), S = T.MathUtils.smoothstep;
  const movil = Math.min(innerWidth, innerHeight) < 700, CAPAS = movil ? 24 : 32;
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  if (!r.capabilities.isWebGL2) throw new Error('Hace falta WebGL 2');
  let dpr = Math.min(devicePixelRatio || 1, movil ? 2 : 1.75);
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 120);
  const fuegosLuz = new T.Color(0, 0, 0);

  const RUIDO = `
    float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.2)*.08;}`;

  // --- Cielo y mar (un solo plano de fondo) ---
  const cieloU = { uT: { value: 0 }, uHor: { value: .5 }, uAsp: { value: 1 }, uF: { value: fuegosLuz }, uFug: { value: new T.Vector4(0, 0, -1, 1) }, uCor: { value: new T.Vector4(0, 0, .05, 0) }, uCorV: { value: 0 } };
  const cielo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: cieloU, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 u;uniform float uT,uHor,uAsp,uCorV;uniform vec3 uF;uniform vec4 uFug,uCor;${RUIDO}
      const vec2 K[11]=vec2[11](vec2(0.,-1.),vec2(-.55,-.45),vec2(-.98,.1),vec2(-.95,.62),vec2(-.5,.9),vec2(0.,.5),vec2(.45,.88),vec2(.93,.66),vec2(1.,.12),vec2(.6,-.42),vec2(0.,-1.));
      float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
      vec3 cielo(float y){ // y: 0 horizonte, 1 arriba
        vec3 c=mix(vec3(.80,.36,.31),vec3(.40,.25,.31),smoothstep(0.,.12,y));
        c=mix(c,vec3(.085,.23,.29),smoothstep(.05,.27,y)); c=mix(c,vec3(.022,.115,.16),smoothstep(.2,.6,y)); return mix(c,vec3(.010,.055,.085),smoothstep(.55,1.05,y));}
      void main(){
        float y=u.y-uHor; vec2 p=vec2((u.x-.5)*uAsp,y); vec3 c;
        float alto=1.-uHor; vec2 lp=vec2(-.35*min(uAsp,1.7),alto-.052); float ld=length(p-lp), lr=.026;
        if(y>0.){
          c=cielo(y/alto);
          vec2 g=p*62.; vec2 id=floor(g); float h=hs(id);
          vec2 q=fract(g)-.5-(vec2(hs(id+3.),hs(id+9.))-.5)*.7;
          float est=step(.86,h)*smoothstep(.09*h,.0,length(q))*(.55+.45*sin(uT*(1.+h*2.)+h*90.));
          c+=est*smoothstep(.12,.45,y/alto)*vec3(1.,.93,.86);
          float nub=smoothstep(.5,.82,fb(vec2(p.x*2.2+uT*.006,p.y*11.+4.)))*smoothstep(.05,.2,y/alto)*smoothstep(.75,.25,y/alto);
          c=mix(c,vec3(.75,.38,.35)*(.35+.5*smoothstep(.6,.0,y/alto)),nub*.4);
          c+=vec3(.95,.8,.7)*(.09*exp(-ld*9.)+.16*exp(-ld*30.));
          float disco=smoothstep(lr,lr-.0022,ld); c=mix(c,vec3(1.12,1.05,.95)*(1.-.16*fb((p-lp)*70.)),disco);
          c+=uF*.13*smoothstep(0.,.5,y);
          // constelación en forma de corazón: se dibuja estrella por estrella
          vec2 kp=(p-uCor.xy)/uCor.z;
          if(uCorV>0.&&abs(kp.x)<1.5&&abs(kp.y)<1.5){ float li=0.,pu=0.,e=.0012/uCor.z;
            for(int i=0;i<10;i++){ float v=clamp(uCor.w*10.-float(i),0.,1.); if(v<=0.) break;
              li=max(li,smoothstep(e*1.5,e*.4,seg(kp,K[i],mix(K[i],K[i+1],v))));
              float ds=length(kp-K[i])/e; pu+=(smoothstep(2.6,1.,ds)+.5*exp(-ds*.38))*(.75+.25*sin(uT*3.+float(i)*2.1)); }
            c+=uCorV*(vec3(1.,.72,.74)*li*.42+vec3(1.,.92,.88)*pu); }
          // estrella fugaz
          if(uFug.z>=0.){ vec2 dr=normalize(vec2(uFug.w,-.42)); vec2 ca=uFug.xy+dr*uFug.z*.62; vec2 q=p-ca; float at=-dot(q,dr), la=abs(dot(q,vec2(-dr.y,dr.x)));
            float cola=.17*sin(min(uFug.z*1.25,1.)*3.1416), br=sin(uFug.z*3.1416);
            c+=vec3(1.,.93,.86)*br*(step(0.,at)*smoothstep(cola,0.,at)*smoothstep(.0026*(1.-at/max(cola,.001))+.0006,.0,la)+.0000045/(dot(q,q)+.0000045)); }
          // costa lejana con pinos
          float pinos=.004+.010*fb(vec2(p.x*14.,2.))+.012*pow(ns(vec2(p.x*95.,5.)),2.); pinos*=smoothstep(.02,.32,abs(p.x+.03)/uAsp);
          c=mix(c,vec3(.02,.075,.095),smoothstep(.0012,-.0012,y-pinos));
        } else {
          float d=-y, z=1./(d+.012);
          float ola=ns(vec2(p.x*z*.9+uT*.12,z*2.6-uT*.55))+.5*ns(vec2(p.x*z*2.4-uT*.2,z*6.-uT*.9));
          c=mix(cielo(d*1.6)*.86,vec3(.016,.105,.14),smoothstep(0.,.12,d));
          c+=vec3(.9,.5,.42)*smoothstep(.95,1.28,ola)*.22*exp(-d*13.);
          float cam=exp(-pow((p.x-lp.x)/(.022+d*.55),2.)); c+=vec3(1.,.9,.78)*cam*smoothstep(.86,1.2,ola)*.85;
          c+=uF*.12*smoothstep(.7,1.3,ola);
          c+=vec3(.9,.62,.55)*.35*exp(-d*260.);
        }
        gl_FragColor=vec4(c*1.05,1.);
        #include <colorspace_fragment>
      }`
  }));
  cielo.frustumCulled = false; cielo.renderOrder = -10; esc.add(cielo);

  // --- Osito ---
  const oso = crearOso(T, CAPAS); esc.add(oso.grupo); oso.comun.uFuegos.value = fuegosLuz;

  // --- Arena ---
  const altura = (x, z) => .16 * Math.sin(x * .55 + 1) * Math.sin(z * .5) + .05 * Math.sin(x * 1.9 + z * 1.3);
  const gA = new T.PlaneGeometry(34, 24, 90, 70); gA.rotateX(-Math.PI / 2); gA.translate(0, 0, -2);
  { const p = gA.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), lejos = S(Math.hypot(x, z - .3), 1.2, 3.4) * S(z, -8.5, -5); p.setY(i, altura(x, z) * lejos + .5 * S(Math.abs(x), 2.4, 7) * S(z, -8, -3)); } gA.computeVertexNormals(); }
  const arena = new T.Mesh(gA, new T.ShaderMaterial({
    uniforms: { uT: cieloU.uT, uF: { value: fuegosLuz }, uOcl: oso.comun.uOcl },
    vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 w,n;uniform float uT;uniform vec3 uF;uniform vec4 uOcl[6];${RUIDO}
      void main(){
        float ori=-6.6+.35*sin(w.x*.5)+.25*ns(vec2(w.x*1.3,uT*.1))+.32*sin(uT*.5+w.x*.15), mar=w.z-ori;
        if(mar<0.) discard;
        vec2 p=w.xz; float e=.02;
        float o=fb(vec2(p.x*1.6+fb(p*1.2)*1.4,p.y*3.2)), ox=fb(vec2((p.x+e)*1.6+fb((p+vec2(e,0.))*1.2)*1.4,p.y*3.2)), oz=fb(vec2(p.x*1.6+fb((p+vec2(0.,e))*1.2)*1.4,(p.y+e)*3.2));
        float grano=hs(floor(p*170.));
        vec3 N=normalize(n+vec3((o-ox)/e,0.,(o-oz)/e)*.06+(grano-.5)*.22);
        vec3 L=vec3(1.3,.75,.9)-w; float d=length(L); L/=d;
        float cal=clamp(dot(N,L)*.75+.25,0.,1.)*6.2/(d*d*.85+.7);
        float luna=clamp(dot(N,normalize(vec3(.5,.75,-.7))),0.,1.);
        vec3 b=vec3(.90,.68,.47)*(.82+.3*grano)*(.86+.24*fb(p*3.));
        float moj=smoothstep(1.7,.1,mar); b*=1.-.52*moj;
        vec3 luz=vec3(1.,.70,.42)*cal+vec3(.30,.52,.62)*(.2+luna*.5)+vec3(1.,.55,.48)*.10+uF*.5;
        float ao=1.; for(int i=0;i<6;i++){ vec3 q=uOcl[i].xyz-w; float r=uOcl[i].w,l=length(q); ao*=1.-.85*clamp(r*r/(l*l)*1.5,0.,1.)*clamp(q.y/l+.35,0.,1.); }
        ao*=mix(.42,1.,smoothstep(.55,1.55,length((p-vec2(0.,.22))/vec2(1.05,1.))));
        vec3 c=b*luz*ao; c+=vec3(.95,.62,.55)*moj*.20*smoothstep(.4,.8,fb(vec2(p.x*.8,p.y*3.)));
        float esp=smoothstep(.34,.0,abs(mar-.18+.2*fb(p*4.)))*smoothstep(.36,.66,fb(p*vec2(5.,9.)+uT*.05)); c=mix(c,vec3(.95,.86,.83)*.72,esp*.85);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })); esc.add(arena);

  // --- Luces para los objetos sin pelo ---
  esc.add(new T.HemisphereLight('#9cc7d6', '#8a5640', .95));
  const lz = new T.PointLight('#ffb366', 13, 0, 2); lz.position.set(1.7, 1.7, 2.6); esc.add(lz);
  const ln = new T.DirectionalLight('#a9d3e2', 1.1); ln.position.set(2, 4, -3); esc.add(ln);
  const lf = new T.DirectionalLight('#fff', 0); lf.position.set(0, 6, 1); esc.add(lf);

  // --- Pastos de la duna ---
  { const g = new T.PlaneGeometry(.028, 1, 1, 7); g.translate(0, .5, 0); const n = movil ? 420 : 760;
    const ig = new T.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, mata = (i / 2 | 0) % 9, cx = [1.75, 2.25, 2.0, 3.0, 3.5, 2.7, 4.2, 5, 4.6][mata], cz = [-1.7, -2.8, -4.2, -1.7, -3.4, -.7, -2.2, -3.6, -.4][mata];
      const x = s * (cx + (Math.random() - .5) * .42), z = cz + (Math.random() - .5) * .4;
      a.set([x, altura(x, z) + .5 * S(Math.abs(x), 2.4, 7) * S(z, -8, -3) - .05, z, Math.random() * 6.28], i * 4); b.set([.55 + Math.random() * .95, .35 + Math.random() * .8], i * 2); }
    ig.setAttribute('pos', new T.InstancedBufferAttribute(a, 4)); ig.setAttribute('kk', new T.InstancedBufferAttribute(b, 2)); ig.instanceCount = n;
    const m = new T.Mesh(ig, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: cieloU.uT, uF: { value: fuegosLuz } },
      vertexShader: `attribute vec4 pos;attribute vec2 kk;uniform float uT;varying float h,r;varying vec3 w;
        void main(){h=position.y;r=kk.y;vec3 p=vec3(position.x*(1.-h*h),0.,0.);float a=pos.w;
          float caida=kk.y*h*h*.75; p=vec3(p.x*cos(a),h*kk.x*(1.-caida*.35),p.x*sin(a)); vec2 dir=vec2(cos(a*1.7),sin(a*1.7));
          p.xz+=dir*caida*kk.x; p.x+=h*h*(.05*sin(uT*1.4+pos.x*2.+pos.z)+.04); w=p+pos.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying float h,r;varying vec3 w;uniform vec3 uF;void main(){vec3 L=vec3(1.45,.7,.6)-w;float d=dot(L,L);
          vec3 b=mix(vec3(.16,.2,.13),vec3(.62,.55,.33),h*.8+r*.15); vec3 c=b*(vec3(.36,.52,.58)*(.35+.6*h)+vec3(1.,.66,.36)*2./(d+.8)+uF*.5);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; esc.add(m); }

  const lienzoTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .8 }, o));
  const malla = (g, m, x = 0, y = 0, z = 0, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); (p || esc).add(o); return o; };

  // --- Farol ---
  const farol = new T.Group(); farol.position.set(1.2, 0, -.38); farol.rotation.y = .4; esc.add(farol);
  const metal = mat('#2b4a50', { roughness: .45, metalness: .5 });
  malla(new T.CylinderGeometry(.2, .225, .09, 32), metal, 0, .045, 0, farol);
  malla(new T.CylinderGeometry(.075, .2, .12, 32), metal, 0, .6, 0, farol);
  malla(new T.CylinderGeometry(.05, .06, .06, 24), metal, 0, .68, 0, farol);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; malla(new T.CylinderGeometry(.013, .013, .46, 8), metal, Math.cos(a) * .172, .31, Math.sin(a) * .172, farol); }
  malla(new T.TorusGeometry(.15, .012, 8, 32, Math.PI), metal, 0, .68, 0, farol);
  malla(new T.CylinderGeometry(.075, .08, .2, 24), mat('#ffe9cf', { emissive: '#ff9a48', emissiveIntensity: .75 }), 0, .19, 0, farol);
  const llama = malla(new T.SphereGeometry(.036, 16, 16), new T.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false }), 0, .36, 0, farol); llama.scale.y = 1.9;
  const vid = malla(new T.CylinderGeometry(.165, .165, .45, 32, 1, true), new T.MeshBasicMaterial({ color: '#ffb877', transparent: true, opacity: .13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, .31, 0, farol);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: lienzoTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,.75)'); g.addColorStop(.25, 'rgba(255,150,80,.25)'); g.addColorStop(1, 'rgba(255,130,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.position.set(0, .36, 0); halo.scale.setScalar(1.5); farol.add(halo);

  // --- Libro de apoyo, hoja y lápiz ---
  const mesa = new T.Group(); mesa.position.set(.06, 0, 1.02); mesa.rotation.y = -.1; esc.add(mesa);
  malla(new T.BoxGeometry(.98, .035, .7), mat('#1f6470', { roughness: .65 }), 0, .02, 0, mesa);
  malla(new T.BoxGeometry(.93, .17, .66), mat('#f3e3d3'), .01, .12, 0, mesa);
  malla(new T.BoxGeometry(.98, .035, .7), mat('#1f6470', { roughness: .65 }), 0, .215, 0, mesa);
  malla(new T.CylinderGeometry(.115, .115, .7, 20, 1, false, Math.PI, Math.PI), mat('#1b5862', { roughness: .65 }), -.485, .118, 0, mesa).rotation.set(Math.PI / 2, 0, 0);
  const hojaC = document.createElement('canvas'); hojaC.width = 256; hojaC.height = 320; const hx = hojaC.getContext('2d');
  const hojaT = new T.CanvasTexture(hojaC); hojaT.colorSpace = T.SRGBColorSpace; hojaT.anisotropy = 8;
  let hy = 0, hxx = 0; const limpia = () => { hx.fillStyle = '#fff8f5'; hx.fillRect(0, 0, 256, 320); hx.strokeStyle = '#bcd8e6'; hx.lineWidth = 1.5; for (let y = 44; y < 310; y += 24) { hx.beginPath(); hx.moveTo(0, y); hx.lineTo(256, y); hx.stroke(); } hy = 38; hxx = 26; hojaT.needsUpdate = true; };
  limpia();
  const garabato = () => { hx.strokeStyle = '#22367d'; hx.lineWidth = 2.6; hx.lineCap = 'round'; hx.beginPath(); hx.moveTo(hxx, hy); const n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { hx.quadraticCurveTo(hxx + 3, hy - 6 - Math.random() * 9, hxx + 6, hy - Math.random() * 3); hxx += 6; } hx.stroke(); hxx += 8; if (hxx > 222) { hxx = 26; hy += 24; if (hy > 300) limpia(); } hojaT.needsUpdate = true; };
  for (let i = 0; i < 26; i++) garabato();
  const papelito = malla(new T.PlaneGeometry(.52, .62), mat('#ffffff', { map: hojaT, side: T.DoubleSide, roughness: .95 }), 0, .238, .0, mesa); papelito.rotation.set(-Math.PI / 2, 0, .06);
  const lapiz = new T.Group(); esc.add(lapiz);
  malla(new T.CylinderGeometry(.032, .032, .5, 6), mat('#d1203f', { roughness: .4, flatShading: true }), 0, .35, 0, lapiz);
  malla(new T.CylinderGeometry(.032, .009, .08, 12), mat('#ffd9a8'), 0, .06, 0, lapiz); malla(new T.CylinderGeometry(.009, .002, .025, 8), mat('#22367d'), 0, .012, 0, lapiz);
  malla(new T.CylinderGeometry(.034, .034, .05, 12), mat('#d8dee2', { metalness: .6, roughness: .3 }), 0, .62, 0, lapiz); malla(new T.CylinderGeometry(.03, .032, .05, 12), mat('#f7a6ad'), 0, .67, 0, lapiz);

  // --- Sobre ---
  const sobre = new T.Group(); esc.add(sobre); sobre.visible = false; const W = 1.06, H = .72;
  const forma = pts => new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))));
  const papeles = [], pap = (c, o) => { const m = mat(c, Object.assign({ side: T.DoubleSide, roughness: .85, emissive: c, emissiveIntensity: 0 }, o)); if (o && o.map) { m.emissive.set('#fff'); m.emissiveMap = o.map; } papeles.push(m); return m; };
  const uvBox = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); return g; };
  malla(new T.PlaneGeometry(W, H), pap('#e08e8c'), 0, 0, -.012, sobre);
  const pliego = malla(new T.PlaneGeometry(W * .92, H * .9), pap('#fffaf8', { emissive: '#fffdfc' }), 0, 0, -.004, sobre);
  malla(forma([[-W / 2, H / 2], [-W / 2, -H / 2], [.02, .0]]), pap('#f3b3ae'), 0, 0, .004, sobre);
  malla(forma([[W / 2, H / 2], [W / 2, -H / 2], [-.02, .0]]), pap('#f3b3ae'), 0, 0, .004, sobre);
  const fuenteLista = (document.fonts ? document.fonts.load('60px Mansalva', nombre) : Promise.resolve());
  const bolC = document.createElement('canvas'); bolC.width = 768; bolC.height = 522; const bolT = new T.CanvasTexture(bolC); bolT.colorSpace = T.SRGBColorSpace; bolT.anisotropy = 8;
  const pintaBol = () => { const x = bolC.getContext('2d'); x.fillStyle = '#f8c1bb'; x.fillRect(0, 0, 768, 522); x.fillStyle = '#22367d'; x.textAlign = 'center'; x.font = '74px Mansalva, cursive'; x.save(); x.translate(384, 468); x.rotate(-.03); x.fillText('para ' + nombre, 0, 0); x.restore(); bolT.needsUpdate = true; };
  pintaBol(); fuenteLista.then(pintaBol, () => {});
  malla(uvBox(forma([[-W / 2, -H / 2], [W / 2, -H / 2], [.05, .035], [0, .05], [-.05, .035]])), pap('#ffffff', { map: bolT }), 0, 0, .009, sobre);
  const solapa = new T.Group(); solapa.position.set(0, H / 2, .014); sobre.add(solapa);
  malla(forma([[-W / 2, 0], [-.05, -.44], [0, -.465], [.05, -.44], [W / 2, 0]]), pap('#fbd0ca'), 0, 0, 0, solapa);
  { const c = new T.Shape(); c.moveTo(0, -.09); c.bezierCurveTo(-.13, 0, -.1, .1, -.045, .09); c.bezierCurveTo(-.015, .085, 0, .06, 0, .05); c.bezierCurveTo(0, .06, .015, .085, .045, .09); c.bezierCurveTo(.1, .1, .13, 0, 0, -.09);
    const g = new T.ExtrudeGeometry(c, { depth: .012, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 5, curveSegments: 24 });
    malla(g, (() => { const m = new T.MeshPhysicalMaterial({ color: '#c4183a', emissive: '#c4183a', emissiveIntensity: 0, roughness: .32, clearcoat: .7 }); papeles.push(m); return m; })(), 0, -.43, .012, solapa); }

  // --- Partículas: fuegos artificiales y corazones ---
  const NP = movil ? 2200 : 3400, roces = new Float32Array(NP), P = { p: new Float32Array(NP * 3), v: new Float32Array(NP * 3), c: new Float32Array(NP * 3), d: new Float32Array(NP * 4) }; // d: vida, vidaMax, tamaño, tipo
  const gP = new T.BufferGeometry(); gP.setAttribute('position', new T.BufferAttribute(P.p, 3)); gP.setAttribute('color', new T.BufferAttribute(P.c, 3)); gP.setAttribute('d', new T.BufferAttribute(P.d, 4));
  const matP = tipo => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !tipo, blending: tipo ? T.NormalBlending : T.AdditiveBlending, uniforms: { uE: { value: 1 } },
    vertexShader: `attribute vec3 color;attribute vec4 d;uniform float uE;varying vec3 c;varying float a;void main(){c=color;float v=d.x/max(d.y,.001);a=d.x>0.?min(1.,v*${tipo ? '3.' : '1.7'}):0.;
      vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=(d.x>0.&&d.w==${tipo}.)?d.z*uE/-m.z:0.;if(gl_PointSize<=0.)gl_Position=vec4(9.);}`,
    fragmentShader: tipo ? `varying vec3 c;varying float a;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.7,-2.7);p.y+=.1;float x=p.x*p.x+p.y*p.y-1.;float f=x*x*x-p.x*p.x*p.y*p.y*p.y;float s=smoothstep(.01,-.02,f);if(s<.02)discard;gl_FragColor=vec4(c*(1.+.35*smoothstep(.5,-.6,length(p-vec2(-.35,.4)))),s*a);
      #include <colorspace_fragment>
      }` : `varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float g=exp(-r*r*5.);gl_FragColor=vec4(c*(g*.95+exp(-r*r*26.)*.5)*a,1.);
      #include <colorspace_fragment>
      }` });
  const mats = [matP(0), matP(1)]; mats.forEach((m, i) => { const o = new T.Points(gP, m); o.frustumCulled = false; o.renderOrder = i ? 20 : -5; esc.add(o); });
  let ip = 0; const col = new T.Color();
  function part(x, y, z, vx, vy, vz, c, vida, tam, tipo) { const i = ip; ip = (ip + 1) % NP; P.p.set([x, y, z], i * 3); P.v.set([vx, vy, vz], i * 3); col.set(c); P.c.set([col.r, col.g, col.b], i * 3); P.d.set([vida, vida, tam, tipo], i * 4); roces[i] = 0; return i; }
  const cohetes = [], COL = ['#ff5470', '#ffd0a0', '#ff9db0', '#fff3e2', '#7fe0dc', '#ff7a5c'];
  function cohete() {
    const z = -16 - Math.random() * 6, dist = cam.position.z - z, alto = Math.tan(cam.fov * Math.PI / 360) * dist, ancho = alto * cam.aspect;
    // entre el horizonte y el borde superior, según el encuadre actual
    const techo = cam.position.y + (1 - cieloU.uHor.value) * 2 * alto, x = (Math.random() * 1.7 - .85 + (.5 - encX) * 2 * 0) * ancho * .9 + centroX * ancho;
    cohetes.push({ x, y: .5, z, meta: cam.position.y + (techo - cam.position.y) * (.45 + Math.random() * .42), c: COL[Math.random() * COL.length | 0], corazon: Math.random() < .3 });
  }
  function estalla(k) {
    const n = movil ? 95 : 150, c2 = COL[Math.random() * COL.length | 0], f = 2.3 + Math.random() * 1.2;
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (k.corazon) { const t = i / n * 6.283; x = 16 * Math.sin(t) ** 3 / 13; y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 13 + .15; z = (Math.random() - .5) * .1; const j = i % 3 ? 1 : .93; x *= j; y *= j; }
      else { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), j = i % 4 ? .92 + Math.random() * .12 : .45; x = Math.cos(a) * q * j; y = u * j; z = Math.sin(a) * q * j; }
      part(k.x, k.y, k.z, x * f, y * f, z * f, k.corazon ? '#ff5470' : i % 4 ? k.c : c2, 1.7 + Math.random() * .9, 2.3 * (k.corazon ? 1.15 : 1), 0);
    }
    col.set(k.c); fuegosLuz.r += col.r * .55; fuegosLuz.g += col.g * .55; fuegosLuz.b += col.b * .55; ultLuz.copy(col);
    api.alEstallar && api.alEstallar();
  }
  const ultLuz = new T.Color('#fff');
  function corazones(n, desde, fuerza = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (.5 + Math.random() * 1.3) * fuerza; part(desde.x + (Math.random() - .5) * .5, desde.y + (Math.random() - .5) * .3, desde.z, Math.cos(a) * s, Math.abs(Math.sin(a)) * s + .9, Math.random() * .8 * fuerza, ['#e0284a', '#ff6f86', '#ffb3b6'][i % 3], 1.6 + Math.random() * 1.4, .9 + Math.random() * 1.3, 1); } }

  // --- Amor en el cielo: farolitos con forma de corazón, estrellas fugaces, constelación y palabras ---
  const texFarol = lienzoTex(256, 256, x => {
    const cor = (k) => { x.beginPath(); x.moveTo(128, 128 + 62 * k); x.bezierCurveTo(128 - 100 * k, 128 - 4 * k, 128 - 68 * k, 128 - 82 * k, 128, 128 - 36 * k); x.bezierCurveTo(128 + 68 * k, 128 - 82 * k, 128 + 100 * k, 128 - 4 * k, 128, 128 + 62 * k); x.closePath(); };
    let g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(255,120,90,.55)'); g.addColorStop(.5, 'rgba(255,90,90,.16)'); g.addColorStop(1, 'rgba(255,80,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    g = x.createRadialGradient(128, 168, 4, 128, 140, 96); g.addColorStop(0, '#fff3c9'); g.addColorStop(.3, '#ffbe83'); g.addColorStop(.7, '#f4636a'); g.addColorStop(1, '#c02d4c'); cor(1); x.fillStyle = g; x.fill();
    x.strokeStyle = 'rgba(140,20,45,.35)'; x.lineWidth = 2; for (const q of [.34, .68]) { x.beginPath(); x.ellipse(128, 128, 62 * q, 72, 0, 0, 7); x.save(); cor(1); x.clip(); x.beginPath(); x.ellipse(128, 118, 62 * q, 84, 0, 0, 7); x.stroke(); x.restore(); }
    x.fillStyle = '#7d2338'; x.fillRect(119, 184, 18, 7);
  });
  const faroles = Array.from({ length: 11 }, (_, i) => { const f = new T.Sprite(new T.SpriteMaterial({ map: texFarol, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); f.visible = false; f.renderOrder = -4; esc.add(f); return Object.assign(f, { v: 0, fase: i * 1.7, esperaT: i * 1.1 }); });
  const CUANTOS = { espera: 5, lista: 8, abriendo: 8, carta: 4, final: 11, abrazo: 11 };
  let proxFugaz = 4, corT = -2, dicho = 1.1, turno = 0;
  function fugaz(lado) { const a = cam.aspect, alto = 1 - cieloU.uHor.value, s = lado || (Math.random() < .5 ? 1 : -1); cieloU.uFug.value.set((s > 0 ? -.35 : .35) * a + (Math.random() - .5) * .3 * a, alto * (.72 + Math.random() * .22), 0, s); }
  // Escribe una palabra con chispas en el cielo. nx, ny en pantalla (-1 a 1); ancho como fracción de la pantalla.
  function palabra(txt, nx, ny, ancho) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 560; c.height = 170; x.font = '700 128px Shantell, sans-serif'; const w = Math.min(540, x.measureText(txt).width); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 280, 90, 540);
    const d = x.getImageData(0, 0, 560, 170).data, pts = []; const paso = movil ? 8 : 6.5; for (let y = 0; y < 170; y += paso) for (let u = 0; u < 560; u += paso) if (d[((y | 0) * 560 + (u | 0)) * 4 + 3] > 120) pts.push([u - 280, 85 - y]);
    const Z = -14, v = V(nx, ny, .5).unproject(cam).sub(cam.position), k = (Z - cam.position.z) / v.z, cx = cam.position.x + v.x * k, cy = cam.position.y + v.y * k, an = 2 * Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - Z) * cam.aspect * ancho / w, R = 2.6;
    for (const [a, b] of pts) { const i = part(cx, cy, Z, a * an * R, b * an * R, 0, Math.random() < .16 ? '#ffe3d2' : Math.random() < .6 ? '#ff5470' : '#ff93a4', 3.6 + Math.random() * .9, an * paso * 11.5, 0); roces[i] = R; }
    cohetes.length = 0; prox = Math.max(prox, 4); // deja el cielo libre para que se lea
    col.set('#ff7a8c'); fuegosLuz.r += col.r * .6; fuegosLuz.g += col.g * .6; fuegosLuz.b += col.b * .6; ultLuz.copy(col);
  }
  function cieloVivo(dt) {
    const tapaTexto = vw < 900 && (modo === 'espera' || modo === 'lista'), hor = cieloU.uHor.value, tg = Math.tan(cam.fov * Math.PI / 360);
    faroles.forEach((f, i) => {
      if (!f.visible) { f.esperaT -= dt; if (f.esperaT > 0 || i >= (CUANTOS[modo] || 0)) return; const z = -9 - Math.random() * 11, an = tg * (cam.position.z - z) * cam.aspect; let x = (Math.random() * 2 - 1) * .92; if (Math.abs(x) < .3) x += Math.sign(x || 1) * .32; if (tapaTexto && Math.random() < .7) x = -Math.abs(x); f.position.set(cam.position.x + (x + centroX) * an, .5, z); f.x0 = f.position.x; f.v = .3 + Math.random() * .28; f.tam = .95 + Math.random() * .5; f.edad = 0; f.visible = true; }
      f.edad += dt; f.position.y += f.v * dt; f.position.x = f.x0 + Math.sin(f.edad * .5 + f.fase) * .3; const late = 1 + Math.sin(t * 2.1 + f.fase) * .035; f.scale.setScalar(f.tam * late); f.material.rotation = Math.sin(f.edad * .8 + f.fase) * .1;
      const techo = cam.position.y + (1 - hor - (tapaTexto ? .29 : vw < 900 && modo === 'final' ? .23 : 0)) * 2 * tg * (cam.position.z - f.position.z); f.material.opacity = Math.min(1, f.edad * .5) * T.MathUtils.clamp((techo + .6 - f.position.y) / 1.2, 0, 1) * (.86 + .14 * Math.sin(t * 7 + f.fase * 3));
      if (f.position.y > techo + .6) { f.visible = false; f.esperaT = 1 + Math.random() * 5; }
    });
    const u = cieloU.uFug.value; if (u.z >= 0) { u.z += dt / 1.15; if (u.z > 1) u.z = -1; } else if ((proxFugaz -= dt) < 0) { fugaz(); proxFugaz = 5 + Math.random() * 7; }
    // constelación: se dibuja, late unos segundos y se apaga
    const ve = modo === 'espera' || modo === 'lista' || (vw >= 900 && modo === 'carta'); if ((corT += dt) > 15) corT = -3; const cc = cieloU.uCor.value, ancha = vw >= 900;
    cc.set((ancha ? .3 : .3) * (ancha ? Math.min(cam.aspect, 1.9) : cam.aspect), (1 - (ancha ? .22 : .325)) - hor, (ancha ? .085 : .047) * (1 + .03 * Math.sin(t * 3)), Math.max(0, corT) / 3.6);
    cieloU.uCorV.value += ((ve && corT > 0 && corT < 11.5 ? 1 : 0) - cieloU.uCorV.value) * (1 - Math.exp(-dt * 2));
    if (modo === 'final' && api.fuegos > 0 && (dicho -= dt) < 0) { ancha ? palabra(['TE AMO', nombre.toUpperCase()][turno++ % 2], .32, .52, .42) : palabra(['TE AMO', nombre.toUpperCase()][turno++ % 2], 0, .68, .74); dicho = 6.5; }
  }

  // --- Cámara: se define dónde queda el osito en pantalla y qué alto ocupa ---
  let encX = .5, centroX = 0; const enc = { x: .5, y: .6, h: .46, el: .1, zoom: 1 }, metaEnc = { ...enc }; let vw = 1, vh = 1;
  const ANCHO = 2.75, ALTO = 2.45;
  function encuadres() {
    const an = vw / vh, dosCol = vw >= 900;
    const bajo = vh < 720 ? .86 : 1, cabe = h => Math.min(h * bajo, an / (ANCHO / ALTO) * .99);
    return {
      espera: { x: .5, y: dosCol ? .575 : .615, h: cabe(dosCol ? .46 : .5), el: .1 },
      lista: { x: .5, y: bajo < 1 ? .59 : .61, h: cabe(dosCol ? .45 : .52), el: .1 },
      carta: dosCol ? { x: .235, y: .62, h: Math.min(.6, an * .44 / (ANCHO / ALTO)), el: .1 } : { x: .5, y: .255, h: cabe(.33), el: .15 },
      final: dosCol ? { x: .27, y: .64, h: Math.min(.56, an * .46 / (ANCHO / ALTO)), el: .06 } : { x: .5, y: .535, h: cabe(.48), el: .055 }
    };
  }
  let modo = 'espera', px = 0, py = 0, mx = 0, my = 0, abrazoT = -1, abreT = -1, resolver = null, t = 0, prox = 1, desc = 3, espia = 0;
  function medir() { vw = lienzo.clientWidth || innerWidth; vh = lienzo.clientHeight || innerHeight; r.setPixelRatio(dpr); r.setSize(vw, vh, false); cam.aspect = vw / vh; Object.assign(metaEnc, encuadres()[modo === 'abriendo' ? 'lista' : modo === 'abrazo' ? 'final' : modo] || {}); }
  function camara(dt) {
    const k = 1 - Math.exp(-dt * 2.6); for (const q of ['x', 'y', 'h', 'el']) enc[q] += (metaEnc[q] - enc[q]) * k; enc.zoom += (metaEnc.zoom - enc.zoom) * (1 - Math.exp(-dt * 3.2));
    px += (mx - px) * k; py += (my - py) * k; encX = enc.x; centroX = (.5 - enc.x) * 2;
    const alto = ALTO / enc.h / enc.zoom, d = alto / 2 / Math.tan(cam.fov * Math.PI / 360);
    const mira = V(0, 1.02 + (enc.zoom - 1) * .22, .3), el = enc.el - (enc.zoom - 1) * .02;
    cam.position.set(px * .5, mira.y + Math.sin(el) * d + py * .12, mira.z + Math.cos(el) * d); cam.lookAt(mira);
    cam.setViewOffset(vw, vh, vw * (.5 - enc.x), vh * (.5 - enc.y), vw, vh); cam.updateMatrixWorld();
    const f = V(0, 0, -1).applyQuaternion(cam.quaternion); f.y = 0; f.normalize().multiplyScalar(1e4).add(cam.position); f.y = cam.position.y; f.project(cam);
    cieloU.uHor.value = f.y * .5 + .5; cieloU.uAsp.value = cam.aspect;
    mats.forEach(m => m.uniforms.uE.value = vh * dpr * .1 / Math.tan(cam.fov * Math.PI / 360) * .5);
  }

  const dest = { p: V(), q: new T.Quaternion(), s: 1 }, aux = V(), auxQ = new T.Quaternion(), rot = new T.Euler();
  const suave = x => { x = T.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  // --- Gestos del osito: cada uno mueve cabeza, patas y ojos según el segundo en que está ---
  const acto = { n: '', t: 0, pausa: 3.5, ultimo: '', hecho: 0 }, REPOSO = V(.42, .27, 1.16); let agarre = 1;
  const DUR = { saludar: 2.2, pensar: 3, beso: 2.6, corazon: 3, bailar: 3.8, estrella: 3.4, dormir: 4.6, asomar: 3.2, ofrecer: 2.6 };
  const REPERTORIO = { espera: ['saludar', 'pensar', 'beso', 'corazon', 'estrella', 'dormir', 'bailar'], carta: ['pensar', 'beso', 'corazon', 'saludar'], lista: ['asomar', 'ofrecer', 'asomar'], final: ['beso', 'corazon', 'bailar', 'estrella', 'saludar'] };
  function gesto(n) { acto.n = acto.ultimo = n; acto.t = 0; acto.hecho = 0; }
  const unaVez = (n, f) => { if (acto.hecho < n) { acto.hecho = n; f(); } }, tramo = (x, a, b) => suave((x - a) / (b - a));
  const boca = (y = .16, z = .95) => oso.cabeza.localToWorld(V(0, y, z));
  const GESTOS = {
    saludar(o, x, m) { o.cab.set(-.08 + m.x, m.y, .15); o.incl = .03; o.izq.set(-1.02, 1.74 + Math.sin(x * 10) * .13, .55 + Math.cos(x * 10) * .08); o.der.set(.4, .5, .95); },
    pensar(o, x) { o.cab.set(-.2, .3 + Math.sin(x * 1.5) * .1, .2); o.incl = .02; o.izq.set(-.2, 1.2 + Math.abs(Math.sin(x * 5)) * .05, .98); o.der.set(.3, .72, .95); },
    beso(o, x) { const a = tramo(x, .05, .5), b = tramo(x, .95, 1.3); o.cab.set(-.06 - .1 * b, 0, .1 * a); o.incl = .04 + .1 * b; o.ojos = x > .45 && x < 1.25 ? .12 : 1; o.izq.set(-.1 - .3 * b, 1.33 + .05 * b, 1.02 + .5 * b); o.der.set(.42, .6, .95);
      if (x > 1.05) unaVez(1, () => { const p = boca(); for (let i = 0; i < 9; i++) part(p.x, p.y, p.z, (Math.random() - .5) * .9, .35 + Math.random() * .7, 2.2 + Math.random() * 1.8, ['#e0284a', '#ff6f86', '#ffb3b6'][i % 3], 1.9 + Math.random() * .9, i ? 1 + Math.random() * .8 : 3, 1); }); },
    corazon(o, x) { const a = tramo(x, .1, .7), l = Math.max(0, Math.sin(x * 7)) * .05; o.cab.set(-.02, 0, .17 * Math.sin(x * 2.2)); o.incl = .02; o.ojos = x > .8 && x < 2.4 ? .12 : 1; o.izq.set(-.75 + .62 * a - l, .98, .85 + .22 * a); o.der.set(.75 - .62 * a + l, .98, .85 + .22 * a);
      for (let i = 0; i < 5; i++) if (x > .8 + i * .32) unaVez(i + 1, () => { const p = oso.torso.localToWorld(V(0, 1.12, 1.15)); part(p.x, p.y, p.z, (Math.random() - .5) * .3, 1.1, .3, '#e0284a', 2, 2.3, 1); corazones(2, p, .5); }); },
    bailar(o, x) { const s = Math.sin(x * 5.2); o.rol = s * .13; o.salto = .55; o.cab.set(-.06, s * .16, -s * .2); o.incl = .02; o.ojos = x > 1 && x < 2.8 ? .14 : 1; o.izq.set(-.98, 1.3 + s * .42, .6); o.der.set(.98, 1.3 - s * .42, .6); },
    estrella(o, x) { const a = tramo(x, .2, .9); if (x > .5) unaVez(1, () => fugaz(1)); o.cab.set(-.3 * a, .38 * a, -.1); o.incl = -.03; o.der.set(.42 + .5 * a, .5 + 1.4 * a, .75 - .1 * a); o.izq.set(-.42, .7, .92); if (x > 2.2) { o.salto = .5; o.cab.set(-.05, 0, .12); } },
    dormir(o, x) { const a = tramo(x, 0, 1.6); if (x < 3.5) { o.cab.set(.2 + .32 * a + Math.sin(x * 2.4) * .04, .1, .2 * a); o.incl = .1 + .07 * a; o.ojos = 1 - .9 * a; o.izq.set(-.2, .42, 1.02); o.der.set(.34, .38, 1); } else { o.salto = .9; o.cab.set(-.18, Math.sin(x * 14) * .13, 0); o.incl = 0; o.izq.set(-.7, .95, .8); o.der.set(.7, .95, .8); } },
    asomar(o, x) { const a = tramo(x, .1, .6) - tramo(x, 1.7, 2.05), b = x > 1.05 && x < 1.7 ? 1 : 0; o.salto = x > 2 ? 1 : 0; o.incl = .02; o.cab.set(-.03, .1 * b, .26 * b); o.izq.set(-.47, .84 + .62 * a - .16 * b, .78 + .24 * a); o.der.set(.47, .84 + .62 * a - .3 * b, .78 + .24 * a); if (x > 2.05) unaVez(1, () => corazones(8, boca(.5, .7), .8)); },
    ofrecer(o, x) { const a = tramo(x, .1, .6) - tramo(x, 2, 2.5), l = Math.sin(x * 11) * .05 * a; o.salto = .2; o.incl = .02 + .1 * a; o.cab.set(-.12 * a, 0, .14); o.izq.set(-.47 + l, .84 + .1 * a, .78 + .36 * a); o.der.set(.47 + l, .84 + .1 * a, .78 + .36 * a); }
  };

  function actuar(dt) {
    const o = oso.obj, mira = V(-my * .16, mx * .42, 0);
    let escribe = false; espia = Math.max(0, espia - dt); o.ojos = 1; o.salto = 0; o.gorro = modo === 'espera' ? 0 : 1;
    o.rol = 0; acto.t += dt;
    if (acto.n && acto.t > DUR[acto.n]) { acto.n = ''; acto.t = 0; acto.pausa = modo === 'espera' || modo === 'carta' ? 3 + Math.random() * 3 : 1.6 + Math.random() * 2; }
    if (!acto.n && acto.t > acto.pausa && REPERTORIO[modo]) { const l = REPERTORIO[modo].filter(x => x !== acto.ultimo); gesto(l[Math.random() * l.length | 0]); }
    if (modo === 'espera' || modo === 'carta') {
      if (espia > 0 && modo === 'espera') { o.cab.set(-.08, Math.sin(t * 9) * .2, .06); o.incl = .13; o.izq.set(-.17, .36, 1.08); o.der.set(.2, .36, 1.12); }
      else if (!acto.n) { escribe = true; o.cab.set(.3 + Math.sin(t * 2.3) * .02, -.05 + mira.y * .3 + Math.sin(t * .9) * .05, -.05); o.incl = .13; const b = (t * .45) % 1; o.izq.set(-.21 + b * .2 + Math.sin(t * 17) * .014, .4 + Math.abs(Math.sin(t * 13)) * .016, 1.03 + Math.cos(t * 15) * .02); o.der.set(.36, .36, .98); }
    } else if (modo === 'lista') { o.salto = .75; o.cab.set(-.08 + mira.x, mira.y, Math.sin(t * 2.6) * .1); o.incl = .02; o.izq.set(-.47, .84, .78); o.der.set(.47, .84, .78); }
    else if (modo === 'final') { const v = Math.sin(t * 2.4) * .07; o.cab.set(-.06 + mira.x, mira.y, Math.sin(t * 1.7) * .11); o.incl = .02; o.salto = .25; o.izq.set(-1.1, 1.3 + v, .82); o.der.set(1.1, 1.3 + v, .82); }
    if (acto.n && REPERTORIO[modo] && !(espia > 0 && modo === 'espera')) GESTOS[acto.n](o, acto.t, mira);
    if (modo === 'abriendo') { o.cab.set(-.12, 0, .1); o.incl = 0; o.izq.set(-.42, .95, .74); o.der.set(.42, .95, .74); }
    else if (modo === 'abrazo') {
      abrazoT += dt; const a = suave(abrazoT / .9), b = suave((abrazoT - .7) / .8), c = suave((abrazoT - 4.2) / 1);
      o.ojos = b > .4 && c < .5 ? .13 : 1; o.incl = .02 + .2 * b * (1 - c); o.cab.set(-.12 * a, 0, .16 * b * (1 - c));
      const ap = 1.25 - b * .72 + c * .57, ade = .7 + b * .75 - c * .63, ap2 = Math.sin(abrazoT * 7) * .03 * b * (1 - c);
      o.izq.set(-ap + ap2, 1.32 - b * .1, ade); o.der.set(ap - ap2, 1.32 - b * .1, ade); metaEnc.zoom = 1 + 1.15 * a * (1 - c);
      if (abrazoT > 1.3 && abrazoT < 4 && Math.random() < dt * 14) corazones(2, V(0, 1.1, 1.3), .8);
      if (abrazoT > 5.4) { metaEnc.zoom = 1; abrazoT = -1; api.modo('final'); const f = resolver; resolver = null; f && f(); }
    }
    if (modo !== 'abrazo') metaEnc.zoom = 1;
    const hayMesa = modo === 'espera' || modo === 'carta' ? 1 : 0, k = 1 - Math.exp(-dt * 6);
    mesa.scale.lerp(aux.setScalar(Math.max(hayMesa, .001)), k); mesa.visible = mesa.scale.x > .02;
    oso.actualizar(dt, t);
    if (escribe && Math.random() < dt * 5) garabato();
    // el lápiz sigue a la pata derecha del osito
    lapiz.visible = mesa.visible && !(espia > 0 && modo === 'espera'); aux.set(.0, -.86, .1); oso.brazos[0].localToWorld(aux);
    agarre += ((escribe || acto.n === 'pensar' || acto.n === 'dormir' ? 1 : 0) - agarre) * (1 - Math.exp(-dt * 7)); lapiz.position.set(aux.x + .07, aux.y - .13, aux.z + .13).lerp(REPOSO, 1 - agarre); lapiz.rotation.set(-.35 * agarre, 0, .5 + (1 - agarre) * 1.07); lapiz.scale.setScalar(mesa.scale.x);
    // sobre
    if (modo === 'lista' || modo === 'abriendo') {
      sobre.visible = true; oso.torso.localToWorld(dest.p.set(0, .02 + (oso.e.izq.y + oso.e.der.y) / 2, .15 + (oso.e.izq.z + oso.e.der.z) / 2)); dest.q.setFromEuler(rot.set(-.16, 0, Math.sin(t * 2.6) * .035)); dest.s = 1;
      solapa.rotation.x = 0; papeles.forEach(m => m.emissiveIntensity = .22); pliego.position.y = 0; pliego.scale.setScalar(1);
      if (abreT >= 0) {
        abreT += dt; const v = suave(abreT / 1.1), ab = suave((abreT - 1.05) / .65), sa = suave((abreT - 1.65) / .8);
        const dz = 3.3 / Math.min(1, cam.aspect * 1.25), al = aux.set(0, -.12, -dz); al.x = -(0.5 - enc.x) * 0; al.applyMatrix4(cam.matrixWorld);
        // compensa el corrimiento del encuadre para que quede en el centro real
        const m = 2 * dz * Math.tan(cam.fov * Math.PI / 360); al.addScaledVector(V(0, 1, 0).applyQuaternion(cam.quaternion), (enc.y - .5) * m);
        dest.p.lerp(al, v); auxQ.setFromEuler(rot.set(0, 0, Math.sin(v * Math.PI) * .22)).premultiply(cam.quaternion); dest.q.slerp(auxQ, v);
        solapa.rotation.x = -Math.PI * 1.02 * ab; papeles.forEach(m => m.emissiveIntensity = .22 + 1.03 * v); solapa.position.z = .014 - .022 * ab; pliego.position.y = sa * .62; dest.s = 1 + sa * .05;
        if (abreT > 2.25 && resolver) { const f = resolver; resolver = null; f(); }
      }
      sobre.position.copy(dest.p); sobre.quaternion.copy(dest.q); sobre.scale.setScalar(dest.s);
    } else if (sobre.visible) { sobre.scale.multiplyScalar(1 - Math.min(1, dt * 5)); sobre.position.y -= dt * 1.5; if (sobre.scale.x < .05) sobre.visible = false; }
  }

  function particulas(dt) {
    cieloVivo(dt);
    if (api.fuegos > 0) { prox -= dt; if (prox < 0) { cohete(); prox = (.35 + Math.random() * 1.1) / api.fuegos; } }
    for (let i = cohetes.length - 1; i >= 0; i--) { const k = cohetes[i]; k.y += dt * Math.max(2.2, (k.meta - k.y) * 2.3); part(k.x + (Math.random() - .5) * .04, k.y, k.z, 0, -.5, 0, '#ffd9a8', .45, 1.2, 0); if (k.y > k.meta - .25) { cohetes.splice(i, 1); estalla(k); } }
    const roce = Math.exp(-dt * 1.15);
    for (let i = 0; i < NP; i++) { const j = i * 4; if (P.d[j] <= 0) continue; P.d[j] -= dt; const q = i * 3, h = P.d[j + 3];
      if (roces[i]) { const f = Math.exp(-dt * roces[i]); P.v[q] *= f; P.v[q + 1] = P.v[q + 1] * f - (P.d[j] < 1 ? dt * .5 : 0); P.v[q + 2] *= f; }
      else if (h) { P.v[q + 1] += dt * .25; P.v[q] += Math.sin(t * 3 + i) * dt * .5; P.v[q] *= roce; P.v[q + 1] *= Math.exp(-dt * .5); P.v[q + 2] *= roce; }
      else { P.v[q] *= roce; P.v[q + 1] = P.v[q + 1] * roce - dt * .55; P.v[q + 2] *= roce; }
      P.p[q] += P.v[q] * dt; P.p[q + 1] += P.v[q + 1] * dt; P.p[q + 2] += P.v[q + 2] * dt; }
    gP.attributes.position.needsUpdate = gP.attributes.color.needsUpdate = gP.attributes.d.needsUpdate = true;
    const f = Math.exp(-dt * 2.6); fuegosLuz.multiplyScalar(f); lf.color.copy(ultLuz); lf.intensity = (fuegosLuz.r + fuegosLuz.g + fuegosLuz.b) * .7;
  }

  // --- Bucle, con ajuste de calidad si el teléfono no llega ---
  let ant = 0, cuadros = 0, suma = 0, nivel = 0;
  function cuadro(ms) {
    requestAnimationFrame(cuadro); if (document.hidden || api.pausa) { ant = ms; return; }
    const crudo = (ms - ant) / 1000; ant = ms; const dt = Math.min(crudo, .05); if (dt <= 0) return; paso(dt);
    if (crudo < .25) { suma += crudo; if (++cuadros === 70) { const m = suma / 70; cuadros = 0; suma = 0; if (m > .027 && nivel < 3) { nivel++; if (nivel === 1) oso.capas(16); else { dpr = Math.max(1, dpr * .75); medir(); if (nivel === 3) oso.capas(11); } } } }
  }
  function paso(dt, mudo) {
    t += dt; cieloU.uT.value = t; camara(dt); actuar(dt); particulas(dt);
    const tit = 1 + Math.sin(t * 11) * .03 + Math.sin(t * 7.3) * .04; llama.scale.set(tit, 1.9 * tit, tit); halo.material.opacity = .82 * tit; oso.comun.uLuz.value.x = 1.9 + Math.sin(t * 7.3) * .025;
    if (!mudo) r.render(esc, cam);
  }
  const ray = new T.Raycaster(), bola = new T.Sphere();
  const api = {
    fuegos: 0, pausa: false, alEstallar: null,
    iniciar() { medir(); Object.assign(enc, metaEnc); paso(.016); requestAnimationFrame(x => { ant = x; cuadro(x); }); },
    modo(m) { if (m !== modo) { acto.n = ''; acto.t = 0; acto.pausa = m === 'final' ? 2.5 : 2; dicho = 1.1; } modo = m; medir(); }, medir,
    puntero(x, y) { mx = x; my = y; },
    abrirSobre() { modo = 'abriendo'; abreT = 0; return new Promise(f => resolver = f); },
    abrazar() { modo = 'abrazo'; abrazoT = 0; return new Promise(f => resolver = f); },
    reiniciar() { abreT = -1; },
    toca(cx, cy) { ray.setFromCamera(new T.Vector2(cx / vw * 2 - 1, 1 - cy / vh * 2), cam); for (const [m, rr] of [[oso.cabeza, .85], [oso.torso, .95]]) { m.getWorldPosition(bola.center); bola.center.y += m === oso.cabeza ? .35 : .55; bola.radius = rr; if (ray.ray.intersectsSphere(bola)) return true; } return false; },
    reaccion(q) { if (q === 'espia') espia = 2.1; else { const l = modo === 'lista' ? ['ofrecer', 'asomar'] : ['beso', 'corazon', 'bailar', 'saludar'].filter(x => x !== acto.ultimo); gesto(l[Math.random() * l.length | 0]); oso.cabeza.getWorldPosition(aux); corazones(7, aux.clone().add(V(0, .5, .6)), .7); } },
    cabeza() { oso.cabeza.getWorldPosition(aux); aux.x += .62; aux.y += .82; aux.project(cam); return [(aux.x * .5 + .5) * vw, (.5 - aux.y * .5) * vh]; },
    corazones: n => corazones(n, V(0, 1.2, 1.2), 1.5), _paso: paso, _capas: oso.capas,
    // para sacar fotos: encuadre a mano y un fuego en un punto de la pantalla (-1 a 1)
    decir: palabra, gesto, _foto(q) { Object.assign(metaEnc, q); Object.assign(enc, metaEnc); }, _oso: oso,
    _fuego(nx, ny, c, corazon) { const v = V(nx, ny, .5).unproject(cam).sub(cam.position), k = (-18 - cam.position.z) / v.z; estalla({ x: cam.position.x + v.x * k, y: cam.position.y + v.y * k, z: -18, c, corazon }); }
  };
  return api;
};
