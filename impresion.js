// Morphy imprimiéndose: modelo 3D cortado en capas; la boquilla traza el contorno real de cada una y luego su relleno.
(async () => {
  const caja = document.querySelector('.trans'); if (!caja) return;
  const nuevo = (z) => { const c = document.createElement('canvas'); c.style.zIndex = z; return c; };
  const cf = nuevo(1), cg = nuevo(2), cs = nuevo(3), gl = cg.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  const r = await fetch(new URL('assets/morphy.bin', document.currentScript?.src || document.baseURI)); if (!r.ok) return;
  const buf = await r.arrayBuffer(), nj = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nj)));
  let o = 4 + nj; const trozo = (n) => { const a = new Uint8Array(buf, o, n); o += n; return a; };
  const bufer = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const A = gl.ARRAY_BUFFER, X = gl.ELEMENT_ARRAY_BUFFER;
  const bv = bufer(A, trozo(M.nv * 12)), bg = bufer(A, trozo(M.gv * 8)), bi = bufer(X, trozo(M.ni * 2)), bgf = bufer(X, trozo(M.gf * 2)), bge = bufer(X, trozo(M.ge * 2));
  const programa = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'n'); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const VS = `attribute vec4 p;attribute vec3 n;uniform vec4 g;uniform vec4 e;uniform float E;varying vec3 w,N;varying float c;
    void main(){w=p.xyz/E;N=n;c=p.w;float x=w.x*g.x-w.y*g.y,y=w.x*g.y+w.y*g.x;gl_Position=vec4(x*e.x,(w.z*g.z+y*g.w-e.z)*e.y,(y*g.z-w.z*g.w)/90.,1.);}`;
  const solido = programa(VS, `precision highp float;varying vec3 w,N;varying float c;uniform vec4 g;uniform float h,lh,k,liso,paso,sg;
    void main(){if(w.z>h)discard;
      if(dot(N,vec3(-g.y*g.z,-g.x*g.z,g.w))<0.&&!gl_FrontFacing||!gl_FrontFacing){vec3 q=w+vec3(-g.y*g.z,-g.x*g.z,g.w)*(h-w.z)/g.w;
        float a=abs(fract((q.x+sg*q.y)*.7071/paso+.5)-.5)*paso,b=abs(fract((q.x-sg*q.y)*.7071/paso+.5)-.5)*paso;
        float t=max(1.-smoothstep(.2,.32,a),.5*(1.-smoothstep(.2,.32,b)));gl_FragColor=vec4(mix(vec3(.985,.985,.975),vec3(.42,.42,.4),t),1.);return;}
      vec3 n=normalize(N);float l=.5+.5*dot(n,normalize(vec3(-.45,-.6,.75))),s=pow(max(0.,dot(n,normalize(vec3(-.3,-.75,.75)))),18.);
      vec3 b=c<.5?vec3(.95,.95,.935):c<1.5?vec3(.15,.15,.143):vec3(1.);vec3 f=b*mix(.58,1.,l)+(c>.5&&c<1.5?.13:.02)*s+(c>.5&&c<1.5?.05:0.)*l;
      float d=fract(w.z/lh),edad=k-floor(w.z/lh),m=liso*(.32+.68*exp(-edad/5.))*(1.-n.z*n.z);
      f*=1.-m*.34*smoothstep(.62,1.,d);f+=m*.07*smoothstep(.5,.15,abs(d-.35));gl_FragColor=vec4(f,1.);}`);
  const alambre = programa(VS, `precision highp float;varying vec3 w,N;varying float c;uniform float h,a;void main(){if(w.z<h)discard;gl_FragColor=vec4(.137,.137,.129,1.)*a*smoothstep(0.,7.,w.z-h);}`);

  // Recorrido: contorno, relleno y saltos, con la longitud real de cada tramo.
  const lh = M.alto / M.N, tramos = []; let pos = null, T = 0;
  const pone = (k, tipo, pts, col, vel) => { const s = [0]; for (let i = 2; i < pts.length; i += 2) s.push(s[s.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); const L = s[s.length - 1], dur = L / vel; tramos.push({ k, tipo, pts, col, s, L, a: T, b: T += dur }); pos = pts.slice(-2); };
  const inicio = [];
  M.capas.forEach((islas, k) => { inicio.push(T); for (const [c, col, rel] of islas) { const p = c.map(v => v / 20); if (pos) pone(k, 0, [...pos, p[0], p[1]], '', 260); pone(k, 1, p, col, 92); for (const q of rel) { const z = q.map(v => v / 20); pone(k, 0, [...pos, z[0], z[1]], '', 320); pone(k, 2, z, '', 250); } } });
  const FIN = T, META = FIN + 3, ESPERA = 9, RITMO = 1.7, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let t = inicio[8], giro = -.42, marcha = !quieto, visible = true, antes = 0, sucio = true;
  const TI = .4, cb = Math.cos(TI), sb = Math.sin(TI), AN = 66, AL = 80, BASE = -13.4; let W, H, D, S;
  const mide = () => { D = Math.min(2, devicePixelRatio || 1); W = caja.clientWidth; H = W * AL / AN; S = W / AN; for (const c of [cf, cg, cs]) { c.width = W * D; c.height = H * D; } gl.viewport(0, 0, cg.width, cg.height); sucio = true; };
  const P = (x, y, z) => { const c = Math.cos(giro), s = Math.sin(giro); return [(x * c - y * s + AN / 2) * S, H - (z * cb + (x * s + y * c) * sb - BASE) * S]; };
  const ctx = [cf, cs].map(c => c.getContext('2d')), INK = '#232321', PAP = '#f0f0ee';
  const linea = (g, ps, cierra) => { g.beginPath(); ps.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); if (cierra) g.closePath(); };
  const viga = (g, a, b, an) => { linea(g, [a, b]); g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = an * S + 2.6; g.stroke(); g.strokeStyle = PAP; g.lineWidth = an * S; g.stroke(); };
  const punto = (q, d) => { let i = 1; while (i < q.s.length - 1 && q.s[i] < d) i++; const u = q.s[i] > q.s[i - 1] ? (d - q.s[i - 1]) / (q.s[i] - q.s[i - 1]) : 1, j = i * 2; return [i, q.pts[j - 2] + (q.pts[j] - q.pts[j - 2]) * u, q.pts[j - 1] + (q.pts[j + 1] - q.pts[j - 1]) * u]; };
  // Cordón de plástico a lo largo del contorno, del color que tiene la pieza en ese punto.
  const cordon = (g, q, d, z, an) => { const [n, fx, fy] = punto(q, d); for (const paso of [0, 1]) { let i = 0; while (i < n) { const c = q.col[i], ps = [[q.pts[i * 2], q.pts[i * 2 + 1], z]]; let j = i + 1; while (j < n && q.col[j - 1 + 0] === c) { ps.push([q.pts[j * 2], q.pts[j * 2 + 1], z]); j++; } ps.push(j >= n ? [fx, fy, z] : [q.pts[j * 2], q.pts[j * 2 + 1], z]); linea(g, ps); g.lineCap = g.lineJoin = 'round'; g.lineWidth = an + (paso ? 0 : 1.6); g.strokeStyle = c === '1' ? (paso ? '#30302d' : '#0f0f0e') : (paso ? '#ecece8' : '#a3a39e'); g.stroke(); i = j; } } };

  function dibuja() {
    const fin = t >= FIN, q = fin ? tramos[tramos.length - 1] : tramos.find(z => t < z.b), k = fin ? M.N : q.k, h = k * lh, d = fin ? q.L : (t - q.a) / (q.b - q.a) * q.L, [, nx, ny] = punto(q, d);
    const sal = fin ? Math.min(1, (t - FIN) / 1.6) : 0, su = sal * sal * (3 - 2 * sal), zb = fin ? M.alto + su * 3.5 : h + lh, bx = nx * (1 - su), by = ny + (13 - ny) * su;
    const [f, g] = ctx; for (const c of ctx) { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); }
    const PX = 27, PY = 15, ZT = 59; f.lineJoin = 'round';
    // Cama y marco
    linea(f, [[-PX, -PY, -2.6], [PX, -PY, -2.6], [PX, PY, -2.6], [-PX, PY, -2.6]], 1); f.fillStyle = PAP; f.fill(); f.strokeStyle = INK; f.lineWidth = 1.3; f.stroke();
    linea(f, [[-24, -13, -.3], [24, -13, -.3], [24, 13, -.3], [-24, 13, -.3]], 1); f.fillStyle = INK; f.fill();
    f.strokeStyle = 'rgba(240,240,238,.17)'; f.lineWidth = 1; for (let i = -18; i <= 18; i += 6) { linea(f, [[i, -13, -.3], [i, 13, -.3]]); f.stroke(); } for (let i = -6; i <= 6; i += 6) { linea(f, [[-24, i, -.3], [24, i, -.3]]); f.stroke(); }
    for (const x of [-PX, PX]) viga(f, [x, PY, -2.6], [x, PY, ZT], 1.1);
    viga(f, [-PX, PY, ZT], [PX, PY, ZT], 1.1);
    // Pieza y alambre
    const c = Math.cos(giro), s = Math.sin(giro), usa = (p) => { gl.useProgram(p.p); gl.uniform4f(p.u.g, c, s, cb, sb); gl.uniform4f(p.u.e, 2 / AN, 2 / AL, BASE + AL / 2, 0); gl.uniform1f(p.u.E, M.E); gl.uniform1f(p.u.h, fin ? 99 : h); };
    gl.clearColor(0, 0, 0, 0); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enableVertexAttribArray(0);
    usa(solido); const u = solido.u; gl.uniform1f(u.lh, lh); gl.uniform1f(u.k, k); gl.uniform1f(u.liso, fin ? 1 - su : 1); gl.uniform1f(u.paso, M.paso); gl.uniform1f(u.sg, (k - 1) % 2 ? 1 : -1);
    gl.bindBuffer(A, bv); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8); gl.bindBuffer(X, bi); gl.drawElements(gl.TRIANGLES, M.ni, gl.UNSIGNED_SHORT, 0); gl.disableVertexAttribArray(1);
    if (!fin) { gl.clear(gl.DEPTH_BUFFER_BIT); usa(alambre); gl.uniform1f(alambre.u.a, .42); gl.bindBuffer(A, bg); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 8, 0); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.bindBuffer(X, bgf); gl.drawElements(gl.TRIANGLES, M.gf, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(X, bge); gl.drawElements(gl.LINES, M.ge, gl.UNSIGNED_SHORT, 0); }
    // Capa en curso: pared de la anterior, cordón nuevo y relleno
    const an = lh * S * .92;
    if (!fin) { for (const z of tramos) if (z.k === k - 1 && z.tipo === 1) cordon(g, z, z.L, h - lh * .35, an * .8);
      for (const z of tramos) if (z.k === k && z.a <= t && z.tipo === 2) { const [, fx, fy] = punto(z, z === q ? d : z.L); linea(g, [[z.pts[0], z.pts[1], h + lh * .5], [fx, fy, h + lh * .5]]); g.lineCap = 'round'; g.lineWidth = an * .42; g.strokeStyle = '#55554f'; g.stroke(); }
      for (const z of tramos) if (z.k === k && z.a <= t && z.tipo === 1) cordon(g, z, z === q ? d : z.L, h + lh * .5, an); }
    // Puente, cabezal y boquilla
    const zv = zb + 6.2; for (const x of [-PX, PX]) viga(x * giro > 0 ? f : g, [x, -PY, zv], [x, PY, zv], .7); viga(g, [-PX, by, zv], [PX, by, zv], 1.3);
    const [px, py] = P(bx, by, zb), U = S; g.fillStyle = INK; const pol = (v) => { g.beginPath(); v.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](px + a * U, py - b * U)); g.closePath(); g.fill(); };
    pol([[-.28, 0], [.28, 0], [1.15, 1.5], [-1.15, 1.5]]); pol([[-1.9, 2], [1.9, 2], [2.4, 2.7], [2.4, 4.6], [-2.4, 4.6], [-2.4, 2.7]]);
    g.fillStyle = PAP; g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.rect(px - 3.6 * U, py - 9 * U, 7.2 * U, 4.6 * U); g.fill(); g.stroke();
    const [tx, ty] = P(PX, PY, ZT); g.beginPath(); g.moveTo(px, py - 9 * U); g.bezierCurveTo(px, py - 15 * U, tx - 12 * U, ty - 2 * U, tx, ty); g.stroke();
  }
  function paso(n) { const dt = Math.min(.05, (n - antes) / 1000 || 0); antes = n; if (marcha && !mano) { t += dt * RITMO; if (t > FIN + ESPERA) { t = 0; if (quieto) { t = FIN + 2; marcha = false; } } } if (visible && (marcha || sucio)) { dibuja(); sucio = false; if (!mano) barra.value = Math.min(1, t / META) * 1000; barra.style.setProperty("--v", barra.value / 10 + "%"); } requestAnimationFrame(paso); }
  // Control de avance: sirve con dedo, ratón o teclado; al soltar sigue imprimiendo desde ahí.
  const barra = document.createElement('input'); let mano = false; Object.assign(barra, { type: 'range', min: 0, max: 1000, className: 'avance' }); barra.setAttribute('aria-label', 'Avance de la impresión');
  barra.addEventListener('input', () => { t = Math.min(META, barra.value / 1000 * META); sucio = true; });
  barra.addEventListener('pointerdown', () => { mano = true; }); for (const x of ['pointerup', 'pointercancel', 'touchend', 'change']) barra.addEventListener(x, () => { mano = false; });
  // Arrastrar de lado gira la impresora
  let ax = null; caja.addEventListener('pointerdown', e => { ax = e.clientX; try { caja.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } }); caja.addEventListener('pointermove', e => { if (ax === null) return; giro = Math.max(-.75, Math.min(.75, giro + (e.clientX - ax) / 260)); ax = e.clientX; sucio = true; }); for (const x of ['pointerup', 'pointercancel']) caja.addEventListener(x, () => { ax = null; });
  caja.replaceChildren(cf, cg, cs); caja.classList.add('viva'); caja.setAttribute('role', 'img'); caja.setAttribute('aria-label', 'Morphy imprimiéndose en 3D, capa por capa'); mide(); new ResizeObserver(mide).observe(caja);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; sucio = true; }).observe(caja);
  caja.after(barra);
  if (quieto) { t = inicio[18] + (inicio[19] - inicio[18]) * .3; const b = document.createElement('button'); b.className = 'b v imprimir'; b.textContent = 'Imprimir'; b.onclick = () => { marcha = true; t = t >= FIN ? 0 : t; b.remove(); }; barra.after(b); }
  window.__morphy = { ir: (x) => { t = x; sucio = true; marcha = false; }, inicio, FIN, gira: (x) => { giro = x; sucio = true; } };
  requestAnimationFrame(paso);
})();
