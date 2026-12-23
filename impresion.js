// Morphy imprimiéndose en una impresora de cama móvil (proporciones de la A1), toda en 3D sólido.
window.montarImpresora = (caja, buf, { estilo = 'solida', ams = false, siempre = false, malla = true } = {}) => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true }); if (!gl) return;
  const nj = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nj))); let o = 4 + nj;
  const trozo = n => { const a = new Uint8Array(buf, o, n); o += n; return a; }, A = gl.ARRAY_BUFFER, X = gl.ELEMENT_ARRAY_BUFFER;
  const bufer = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u || gl.STATIC_DRAW); return b; };
  const bv = bufer(A, trozo(M.nv * 12)), bg = bufer(A, trozo(M.gv * 8)), bi = bufer(X, trozo(M.ni * 2)), bgf = bufer(X, trozo(M.gf * 2)), bge = bufer(X, trozo(M.ge * 2));
  const programa = (v, f, at) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, 'precision highp float;' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, n: at.length }; };
  // g = giro (cos, sen) e inclinación (cos, sen); e = escala y centro; m = desplazamiento del grupo
  const CAM = `uniform vec4 g;uniform vec4 e;uniform vec3 m;vec4 cam(vec3 w){w+=m;float x=w.x*g.x-w.y*g.y,y=w.x*g.y+w.y*g.x;return vec4((x-e.w)*e.x,(w.z*g.z+y*g.w-e.z)*e.y,(y*g.z-w.z*g.w)/130.,1.);}`;
  const VS = CAM + `attribute vec4 p;attribute vec3 n;uniform float E;varying vec3 w,N;varying float c;void main(){w=p.xyz/E;N=n;c=p.w;gl_Position=cam(w);}`;
  const solido = programa(VS, `varying vec3 w,N;varying float c;uniform vec4 g;uniform float h,lh,k,liso,paso;
    void main(){if(w.z>h)discard;if(!gl_FrontFacing){vec3 q=w+vec3(-g.y*g.z,-g.x*g.z,g.w)*(h-w.z)/g.w;float a=abs(fract(q.y/paso+.5)-.5)*paso;float t=1.-smoothstep(.2,.34,a);gl_FragColor=vec4(mix(vec3(.985,.985,.975),vec3(.42,.42,.4),t),1.);return;}
      vec3 n=normalize(N);float l=.5+.5*dot(n,normalize(vec3(-.45,-.6,.75))),s=pow(max(0.,dot(n,normalize(vec3(-.3,-.75,.75)))),18.),d1=step(.5,c)*step(c,1.5);
      vec3 b=c<.5?vec3(.95,.95,.935):c<1.5?vec3(.15,.15,.143):vec3(1.);vec3 f=b*mix(.58,1.,l)+mix(.02,.13,d1)*s+d1*.05*l;
      float d=fract(w.z/lh),m1=liso*(.32+.68*exp(-(k-floor(w.z/lh))/5.))*(1.-n.z*n.z);f*=1.-m1*.34*smoothstep(.62,1.,d);f+=m1*.07*smoothstep(.5,.15,abs(d-.35));gl_FragColor=vec4(f,1.);}`, ['p', 'n']);
  const alambre = programa(VS, `varying vec3 w,N;varying float c;uniform float h,a;void main(){if(w.z<h)discard;gl_FragColor=vec4(.137,.137,.129,1.)*a*smoothstep(0.,7.,w.z-h);}`, ['p', 'n']);
  const maquina = programa(CAM + `attribute vec3 p,n,s;attribute float c;uniform vec3 k;uniform vec2 px;uniform float bor;varying vec3 N;varying float C;void main(){N=n;C=c;gl_Position=cam(p*k);if(bor>0.){vec3 q=s;float x=q.x*g.x-q.y*g.y,y=q.x*g.y+q.y*g.x;vec2 v=vec2(x,q.z*g.z+y*g.w);gl_Position.xy+=v/max(.35,length(v))*px*bor;gl_Position.z+=.002;}}`,
    `varying vec3 N;varying float C;uniform float bor,lin;void main(){if(bor>0.){gl_FragColor=vec4(.137,.137,.129,1.);return;}vec3 n=normalize(N);float l=.5+.5*dot(n,normalize(vec3(-.5,-.62,.7))),s=pow(max(0.,dot(n,normalize(vec3(-.35,-.6,.8)))),30.);
      if(lin>1.5){vec3 b=C<.3?vec3(.16):C<.5?vec3(.8):vec3(.985,.985,.975);gl_FragColor=vec4(b*mix(.86,1.,smoothstep(.3,.95,l)),1.);return;}
      vec3 b=vec3(C,C,C*.99);float t=mix(.56,1.03,l);gl_FragColor=vec4(b*t+(C<.4?.07*l:0.)+s*(C<.4?.1:.05),1.);}`, ['p', 'n', 's', 'c']);
  const cinta = programa(CAM + `attribute vec3 p,t;attribute vec3 d;uniform vec2 px;uniform float an,bz;varying float v,l,c;void main(){v=d.x;l=d.y;c=d.z;gl_Position=cam(p);float x=t.x*g.x-t.y*g.y,y=t.x*g.y+t.y*g.x;vec2 q=vec2(x,t.z*g.z+y*g.w);q/=max(1e-4,length(q));gl_Position.xy+=vec2(-q.y,q.x)*v*an*px;gl_Position.z-=bz;}`,
    `varying float v,l,c;uniform float a,b,k;void main(){if(l<a||l>b)discard;float z=sqrt(max(0.,1.-v*v)),i=.55+.45*z+.12*v;vec3 q=c<.5?vec3(.95,.95,.935):c<1.5?vec3(.17,.17,.162):c<2.5?vec3(.5,.5,.48):vec3(.13);gl_FragColor=vec4(q*mix(.62,1.04,i)*k+(c>.5&&c<1.5?.1*z*z*z:0.),1.);}`, ['p', 't', 'd']);

  // ---- Piezas de la máquina: prismas de esquinas redondeadas y cantos biselados
  const grupos = {}, caras = (g, P, Nn, Sm, c, ix) => { const G = grupos[g] ||= { v: [], i: [] }, b = G.v.length / 10; P.forEach((p, i) => G.v.push(...p, ...Nn[i], ...Sm[i], c)); G.i.push(...ix.map(i => i + b)); };
  const uni = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const EJES = { z: (a, b, c) => [a, b, c], y: (a, b, c) => [a, c, b], x: (a, b, c) => [c, a, b] };
  // prisma(grupo, centro, medidas [x,y,z], radio, eje, tono, bisel, giroX)
  const prisma = (g, C, T, r, eje, tono, bis = .3, rx = 0) => {
    const [a, b, L] = eje === 'z' ? [T[0], T[1], T[2]] : eje === 'y' ? [T[0], T[2], T[1]] : [T[1], T[2], T[0]], per = [], q = 7; r = Math.min(r, a / 2, b / 2); bis = Math.min(bis, L / 3, r > 0 ? r : bis);
    for (const [sx, sy, f] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= q; i++) { const w = (f + i / q) * Math.PI / 2; per.push([sx * (a / 2 - r) + r * Math.cos(w), sy * (b / 2 - r) + r * Math.sin(w), Math.cos(w), Math.sin(w)]); }
    const n = per.length, mano = eje === 'y' ? -1 : 1, E = EJES[eje], gx = ([x, y, z]) => [x, y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)], sit = v => { const p = gx(E(...v)); return [p[0] + C[0], p[1] + C[1], p[2] + C[2]]; }, dir = v => gx(E(...v));
    const an = (z, ins, nz, sz) => ({ p: per.map(u => sit([u[0] - u[2] * ins, u[1] - u[3] * ins, z])), n: per.map(u => dir(uni([u[2], u[3], nz]))), s: per.map(u => dir(uni([u[2], u[3], sz]))) });
    const pon = (A1, B1) => { const ix = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = [i, j, n + j, i, n + j, n + i]; ix.push(...(mano > 0 ? t : t.reverse())); } caras(g, [...A1.p, ...B1.p], [...A1.n, ...B1.n], [...A1.s, ...B1.s], tono, ix); };
    const z0 = -L / 2, z1 = L / 2; pon(an(z0, bis, -1, -1), an(z0 + bis, 0, -.0, -.6)); pon(an(z0 + bis, 0, 0, -.6), an(z1 - bis, 0, 0, .6)); pon(an(z1 - bis, 0, 0, .6), an(z1, bis, 1, 1));
    for (const [z, d] of [[z0, -1], [z1, 1]]) { const P = [...per.map(u => sit([u[0] - u[2] * bis, u[1] - u[3] * bis, z])), sit([0, 0, z])], N = P.map(() => dir([0, 0, d])), s = [...per.map(u => dir(uni([u[2], u[3], d]))), dir([0, 0, d])], ix = []; for (let i = 0; i < n; i++) { const t = [n, i, (i + 1) % n]; ix.push(...((d * mano > 0) ? t : t.reverse())); } caras(g, P, N, s, tono, ix); }
  };
  const cil = (g, C, R, L, eje, tono, bis) => prisma(g, C, eje === 'z' ? [2 * R, 2 * R, L] : eje === 'y' ? [2 * R, L, 2 * R] : [L, 2 * R, 2 * R], R, eje, tono, bis);
  const CL = .86, GR = .56, OS = .17, CX = 28.5, CY = 9.5, ZT = 64;
  // Base, columnas y travesaño
  prisma('fija', [0, -7, -6.3], [47, 41, 5.4], 4, 'z', CL, .9); prisma('fija', [0, -7, -9.3], [42, 36, 1.4], 3, 'z', OS); prisma('fija', [0, -7, -3.2], [17, 37, 1.6], 1, 'z', OS);
  prisma('fija', [0, CY, -6.1], [2 * CX + 2, 7, 5.8], 1.5, 'x', GR);
  for (const s of [-1, 1]) { prisma('fija', [s * CX, CY, -5.2], [7.6, 8.4, 9.4], 1.8, 'z', GR, .6); prisma('fija', [s * CX, CY, (ZT - 3.5) / 2], [6.6, 6.8, ZT - 3.5], 1.3, 'z', CL); prisma('fija', [s * CX, CY - 3.45, 29], [2.2, .5, 55], .2, 'z', OS, .1); prisma('fija', [s * CX, CY, ZT - 1.2], [7.2, 7.2, 5.2], 1.6, 'y', GR, .5); }
  prisma('fija', [0, CY, ZT - .6], [2 * CX - 6, 5, 3.4], 1, 'x', CL);
  // Pantalla
  { const x = 36, y = -22, z = -.6, a = .62, n = d => [y - d * Math.sin(a), z + d * Math.cos(a)]; prisma('fija', [28, -20.5, -6.4], [14, 7, 3], 1, 'z', GR, .5); prisma('fija', [x - 2, -20.5, -4.4], [4, 4.5, 5.4], 1, 'z', GR, .4);
    for (const [dx, d, T, r, c, b] of [[0, 0, [13.6, 9.4, 1.3], 1.1, CL, .4], [0, .6, [12.2, 8, .5], .8, OS, .1], [-2, .95, [4.4, 3, .35], .5, .9, .1], [2.9, .95, [3, 1, .35], .4, GR, .1]]) prisma('fija', [x + dx, ...n(d)], T, r, 'z', c, b, a); }
  // Cama
  prisma('cama', [0, 0, -1.75], [45, 33, 1.3], 1.6, 'z', GR, .3); prisma('cama', [0, 0, -.55], [47, 34, 1.1], 1.8, 'z', .2, .25); prisma('cama', [0, -17.5, -.55], [11, 2.6, 1.1], 1, 'z', .2, .25);
  // Puente: viga, riel, motor y limpiador
  prisma('puente', [0, CY - 5.6, 0], [2 * CX + 9, 3, 4.6], .7, 'x', CL); prisma('puente', [0, CY - 7.3, 0], [2 * CX - 4, .7, 1.7], .2, 'x', .7, .1); for (let x = -24; x <= 24; x += 6) cil('puente', [x, CY - 7.7, 0], .42, .3, 'y', OS, .05);
  prisma('puente', [CX + 3.6, CY - 3.4, .3], [10.4, 10, 8.4], 1.5, 'x', CL, .6); cil('puente', [CX + 9, CY - 3.4, .8], 1.5, .7, 'x', OS, .1); prisma('puente', [-CX - 4.6, CY - 5.4, .4], [3, 4.6, 5.6], .9, 'x', GR); prisma('puente', [-CX - 4.4, CY - 5.8, -4.2], [1.4, 2.2, 5], .4, 'z', GR); prisma('puente', [-CX - 3, CY - 6.4, -7], [6, 5, 1.5], .6, 'z', GR);
  // Cabezal: origen en la punta de la boquilla
  prisma('cabeza', [0, .4, 8.4], [7.8, 6.2, 10.6], 1.5, 'y', CL, .7); prisma('cabeza', [0, .4, 2.7], [6.6, 5, 1.5], .9, 'z', OS); cil('cabeza', [0, .2, 1.6], 1.15, 1.2, 'z', .42, .3); cil('cabeza', [0, .2, .75], .55, 1.4, 'z', .62, .3); cil('cabeza', [0, -2.9, 8.6], 2.1, .5, 'y', OS, .15); cil('cabeza', [0, -3.2, 8.6], .75, .4, 'y', .75, .1); cil('cabeza', [-1.3, 1, 15.6], 1.25, 4.4, 'z', CL, .3); prisma('cabeza', [1.9, 1.4, 14.4], [2.6, 2.6, 1.8], .6, 'z', OS);
  if (ams) { const x0 = 55, y0 = 4; prisma('fija', [x0, y0, -8.4], [24, 20, 3], 3, 'z', CL, .7); prisma('fija', [x0, y0 + 3, 19], [6.5, 7, 54], 1.8, 'z', CL, .6); prisma('fija', [x0, y0 + 3, 47], [8, 8.4, 4], 1.8, 'z', GR, .6); [[-1, 8, .95], [1, 8, .16], [-1, 31, .42], [1, 31, .72]].forEach(([s, z, t]) => { const x = x0 + s * 11.4, y = y0 - 3; cil('fija', [x, y, z], 10.4, .9, 'y', .3, .2); cil('fija', [x, y - 3.4, z], 8.8, 6, 'y', t, .3); cil('fija', [x, y - 6.8, z], 10.4, .9, 'y', .3, .2); cil('fija', [x, y - 7.5, z], 3.4, .9, 'y', CL, .3); cil('fija', [x, y - 8.1, z], 1.1, .5, 'y', OS, .1); }); }
  for (const g of Object.values(grupos)) { g.bv = bufer(A, new Float32Array(g.v)); g.bi = bufer(X, new Uint16Array(g.i)); g.n = g.i.length; }

  // ---- Recorrido real: contorno, relleno y saltos
  const lh = M.alto / M.N, tramos = [], inicio = []; let pos = null, T = 0;
  const pone = (k, tipo, pts, col, vel) => { const s = [0]; for (let i = 2; i < pts.length; i += 2) s.push(s[s.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); const L = s[s.length - 1]; tramos.push({ k, tipo, pts, col, s, L, vel }); pos = pts.slice(-2); };
  M.capas.forEach((is, k) => { inicio.push(tramos.length); for (const [c, col, rel] of is) { const p = c.map(v => v / 20); if (pos) pone(k, 0, [...pos, p[0], p[1]], '', 260); pone(k, 1, p, col, 92); for (const q of rel) { const z = q.map(v => v / 20); pone(k, 0, [...pos, z[0], z[1]], '', 320); pone(k, 2, z, '', 250); } } });
  const punto = (q, d) => { let i = 1; while (i < q.s.length - 1 && q.s[i] < d) i++; const u = q.s[i] > q.s[i - 1] ? (d - q.s[i - 1]) / (q.s[i] - q.s[i - 1]) : 1, j = i * 2; return [q.pts[j - 2] + (q.pts[j] - q.pts[j - 2]) * u, q.pts[j - 1] + (q.pts[j + 1] - q.pts[j - 1]) * u]; };
  // Ritmo de máquina real: acelera en las rectas y frena en las esquinas
  { const AY = 1100, AX = 4500, VY = 85, N = []; // la cama (Y), con calma; lo rápido lo hace el cabezal (X)
    for (const z of tramos) { z.n0 = N.length; for (let i = 1; i < z.s.length; i++) { const l = z.s[i] - z.s[i - 1]; if (l < 1e-6) continue; const m = Math.ceil(l / .8), ux = (z.pts[i * 2] - z.pts[i * 2 - 2]) / l, uy = (z.pts[i * 2 + 1] - z.pts[i * 2 - 1]) / l; for (let j = 0; j < m; j++) N.push({ s: z.s[i - 1] + l * j / m, l: l / m, ux, uy, v: Math.min(z.vel, VY / Math.max(.01, Math.abs(uy))), a: Math.min(AX, AY / Math.max(.01, Math.abs(uy))) }); } z.n1 = N.length; }
    const V = new Float32Array(N.length + 1); V[0] = 5; V[N.length] = 5; for (let i = 1; i < N.length; i++) { const a = N[i - 1], b = N[i], g = Math.hypot((b.ux - a.ux) * AY / AX, b.uy - a.uy); V[i] = Math.max(5, Math.min(a.v, b.v, Math.sqrt(AY * Math.min(1, (a.l + b.l) / 2) / Math.max(g, 1e-4)))); }
    for (let i = 0; i < N.length; i++) V[i + 1] = Math.min(V[i + 1], Math.sqrt(V[i] ** 2 + 2 * N[i].a * N[i].l)); for (let i = N.length - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * N[i].a * N[i].l));
    for (const z of tramos) { z.a = T; z.r = []; for (let i = z.n0; i < z.n1; i++) { const d = 2 * N[i].l / (V[i] + V[i + 1]); z.r.push([T, N[i].s, V[i], (V[i + 1] - V[i]) / d]); T += d; } z.b = T; } inicio.forEach((n, k) => { inicio[k] = tramos[n].a; }); }
  const recorrido = (z, t) => { let a = 0, b = z.r.length - 1; if (b < 0) return z.L; while (a < b) { const m = (a + b + 1) >> 1; if (z.r[m][0] <= t) a = m; else b = m - 1; } const [t0, s0, v, ac] = z.r[a], d = Math.max(0, t - t0); return Math.min(z.L, s0 + v * d + ac * d * d / 2); };
  // Todos los cordones en un solo búfer; cada tramo sabe dónde empieza
  const cv_ = [], ci = []; for (const q of tramos) { if (!q.tipo) continue; q.i0 = ci.length; const n = q.s.length, z = (q.k + .5) * lh; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tx = q.pts[b * 2] - q.pts[a * 2], ty = q.pts[b * 2 + 1] - q.pts[a * 2 + 1], c = q.tipo === 2 ? 2 : +q.col[Math.min(i, q.col.length - 1)]; for (const l of [-1, 1]) cv_.push(q.pts[i * 2], q.pts[i * 2 + 1], z, tx, ty, 0, l, q.s[i], c); if (i) { const e = cv_.length / 9; ci.push(e - 4, e - 3, e - 2, e - 3, e - 1, e - 2); } } q.in = ci.length - q.i0; }
  const u32 = gl.getExtension('OES_element_index_uint'), bc = bufer(A, new Float32Array(cv_)), bci = bufer(X, new Uint32Array(ci)), tubo = gl.createBuffer(); if (!u32) return;
  // Como en la A1: el cabezal va fijo al riel y solo corre en X; la cama hace todo el movimiento en Y
  const HY = CY - 11;

  const FIN = T, META = FIN + 3, ESPERA = 9, RITMO = 1.7, quieto = !siempre && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let t = inicio[malla ? 8 : 13], giro = -.44, marcha = !quieto, mano = false, visible = true, antes = 0, sucio = true;
  const TI = .33, cb = Math.cos(TI), sb = Math.sin(TI), AN = ams ? 116 : 84, AL = 98, BASE = -20, CEN = ams ? 18.5 : 1.5; let W, S;
  const mide = () => { const D = Math.min(2, devicePixelRatio || 1); W = caja.clientWidth; cv.width = W * D; cv.height = W * AL / AN * D; S = cv.width / AN; gl.viewport(0, 0, cv.width, cv.height); sucio = true; };
  const pega = (b, pr, atr) => { gl.bindBuffer(A, b); let off = 0; const paso = atr.reduce((s, x) => s + x[2], 0); atr.forEach(([n, ty, by, no], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, ty, !!no, paso, off); off += by; }); for (let i = atr.length; i < 4; i++) gl.disableVertexAttribArray(i); };
  const F = gl.FLOAT, MOR = [[4, gl.SHORT, 8], [3, gl.BYTE, 4, 1]], MAQ = [[3, F, 12], [3, F, 12], [3, F, 12], [1, F, 4]], CIN = [[3, F, 12], [3, F, 12], [3, F, 12]];
  const pose = t => { const fin = t >= FIN, q = fin ? tramos[tramos.length - 1] : tramos.find(z => t < z.b), k = fin ? M.N : q.k, d = fin ? q.L : recorrido(q, t), [nx, ny] = punto(q, d), sal = fin ? Math.min(1, (t - FIN) / 1.6) : 0, su = sal * sal * (3 - 2 * sal);
    return { fin, q, k, d, sal, su, nx, ny, cy: (HY - ny) * (1 - su) - 2 * su, hx: nx * (1 - su) - 17 * su, hy: HY, hz: fin ? M.alto + su * 1.5 : k * lh + lh }; };
  function dibuja() {
    const { fin, q, k, d, sal, su, cy, hx, hy, hz } = pose(t), h = k * lh;
    const c = Math.cos(giro), s = Math.sin(giro), px = [2 / cv.width, 2 / cv.height], usa = (p, m = [0, 0, 0]) => { gl.useProgram(p.p); gl.uniform4f(p.u.g, c, s, cb, sb); gl.uniform4f(p.u.e, 2 / AN, 2 / AL, BASE + AL / 2, CEN); gl.uniform3f(p.u.m, ...m); return p.u; };
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const linea = estilo !== 'solida', zv = hz + 9;
    const maq = L => { for (const [n, m, e] of L) { const g = grupos[n], u = usa(maquina, m); gl.uniform3f(u.k, 1, e || 1, 1); gl.uniform2f(u.px, ...px); gl.uniform1f(u.lin, estilo === 'linea' ? 2 : 0); pega(g.bv, maquina, MAQ); gl.bindBuffer(X, g.bi); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.uniform1f(u.bor, 0); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); if (linea) { gl.cullFace(gl.FRONT); gl.uniform1f(u.bor, Math.max(1.5, cv.width / 560)); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } gl.disable(gl.CULL_FACE); } };
    const quietas = [['fija', [0, 0, 0]], ['cama', [0, cy, 0]]], moviles = [['puente', [0, 0, zv]], ['cabeza', [hx, hy, hz]]]; maq(quietas);
    // Morphy
    const PO = [0, cy, 0], morphy = () => { const u = usa(solido, PO); gl.uniform1f(u.E, M.E); gl.uniform1f(u.h, fin ? 99 : h); gl.uniform1f(u.lh, lh); gl.uniform1f(u.k, k); gl.uniform1f(u.liso, fin ? 1 - su : 1); gl.uniform1f(u.paso, M.paso); pega(bv, solido, MOR); gl.bindBuffer(X, bi); gl.drawElements(gl.TRIANGLES, M.ni, gl.UNSIGNED_SHORT, 0); }; morphy();
    if (!fin) {
      const u = usa(cinta, PO); gl.uniform2f(u.px, ...px); pega(bc, cinta, CIN); gl.bindBuffer(X, bci); const tira = (z, an, b, bz, kk) => { gl.uniform1f(u.an, an); gl.uniform1f(u.a, -1); gl.uniform1f(u.b, b); gl.uniform1f(u.bz, bz); gl.uniform1f(u.k, kk); gl.drawElements(gl.TRIANGLES, z.in, gl.UNSIGNED_INT, z.i0 * 4); };
      for (const z of tramos) { if (z.k === k - 1 && z.tipo === 1) tira(z, lh * S * .4, 1e4, .006, .97); if (z.k === k && z.tipo && z.a <= t) tira(z, lh * S * (z.tipo === 1 ? .56 : .22), z === q ? d : 1e4, z.tipo === 1 ? .012 : .009, 1); }
      if (malla) {
      const w = usa(alambre, PO); gl.uniform1f(w.E, M.E); gl.uniform1f(w.h, h); gl.uniform1f(w.a, .4); pega(bg, alambre, [[4, gl.SHORT, 8]]); gl.vertexAttrib3f(1, 0, 0, 1); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.bindBuffer(X, bgf); gl.drawElements(gl.TRIANGLES, M.gf, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(X, bge); gl.drawElements(gl.LINES, M.ge, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); maq(quietas); morphy(); gl.colorMask(true, true, true, true);
      }
    }
    maq(moviles);
    // Tubo de filamento y cable
    const v = [], ix = [], hilo = (P, col, e = v.length / 9) => { const n = 40; for (let i = 0; i <= n; i++) { const u = i / n, w = 1 - u, B = [w * w * w, 3 * w * w * u, 3 * w * u * u, u * u * u], D = [-3 * w * w, 3 * w * w - 6 * w * u, 6 * w * u - 3 * u * u, 3 * u * u], p = [0, 1, 2].map(a => B.reduce((s, b, j) => s + b * P[j][a], 0)), tg = [0, 1, 2].map(a => D.reduce((s, b, j) => s + b * P[j][a], 0)); for (const l of [-1, 1]) v.push(...p, ...tg, l, 0, col); if (i) { const z = e + i * 2; ix.push(z - 2, z - 1, z, z - 1, z + 1, z); } } };
    const fx = ams ? 55 : CX + 5, fy = ams ? 7 : CY - 4, fz = ams ? 49 : zv + 4, alto = Math.max(hz + 15, fz) + 13; hilo([[hx + 1.9, hy + 1.4, hz + 15], [hx + 3, hy + 1.4, alto], [fx, fy, alto], [fx, fy, fz]], 3); hilo([[CX + 6.4, CY - 1, zv - 3.6], [CX + 8, CY, zv * .55], [CX + 12, CY + 2, -4], [CX + 2, CY + 3, -7]], 3);
    { const u = usa(cinta); gl.uniform2f(u.px, ...px); gl.uniform1f(u.a, -1); gl.uniform1f(u.b, 1); gl.uniform1f(u.k, 1); gl.uniform1f(u.an, Math.max(1.1, .32 * S)); gl.uniform1f(u.bz, 0); gl.bindBuffer(A, tubo); gl.bufferData(A, new Float32Array(v), gl.DYNAMIC_DRAW); pega(tubo, cinta, CIN); const e = gl.createBuffer(); gl.bindBuffer(X, e); gl.bufferData(X, new Uint16Array(ix), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); gl.deleteBuffer(e); }
  }
  const barra = document.createElement('input'); Object.assign(barra, { type: 'range', min: 0, max: 1000, className: 'avance' }); barra.setAttribute('aria-label', 'Avance de la impresión');
  function paso(n) { const dt = Math.min(.05, (n - antes) / 1000 || 0); antes = n; if (marcha && !mano) { t += dt * RITMO; if (t > FIN + ESPERA) { t = 0; if (quieto) { t = META; marcha = false; } } } if (visible && (marcha || sucio)) { dibuja(); sucio = false; if (!mano) barra.value = Math.min(1, t / META) * 1000; barra.style.setProperty('--v', barra.value / 10 + '%'); } requestAnimationFrame(paso); }
  barra.addEventListener('input', () => { t = Math.min(META, barra.value / 1000 * META); sucio = true; }); barra.addEventListener('pointerdown', () => { mano = true; }); for (const x of ['pointerup', 'pointercancel', 'touchend', 'change']) barra.addEventListener(x, () => { mano = false; });
  let ax = null; caja.addEventListener('pointerdown', e => { ax = e.clientX; try { caja.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } }); caja.addEventListener('pointermove', e => { if (ax === null) return; giro = Math.max(-.8, Math.min(.8, giro + (e.clientX - ax) / 260)); ax = e.clientX; sucio = true; }); for (const x of ['pointerup', 'pointercancel']) caja.addEventListener(x, () => { ax = null; });
  caja.replaceChildren(cv); caja.style.aspectRatio = AN + '/' + AL; caja.classList.add('viva'); caja.setAttribute('role', 'img'); caja.setAttribute('aria-label', 'Morphy imprimiéndose en 3D, capa por capa'); caja.after(barra); mide(); new ResizeObserver(mide).observe(caja); new IntersectionObserver(e => { visible = e[0].isIntersecting; sucio = true; }).observe(caja);
  if (quieto) { t = inicio[18]; const b = document.createElement('button'); b.className = 'b v imprimir'; b.textContent = 'Imprimir'; b.onclick = () => { marcha = true; t = t >= FIN ? 0 : t; b.remove(); }; barra.after(b); }
  requestAnimationFrame(paso); return { ir: x => { t = x; marcha = false; sucio = true; }, gira: x => { giro = x; sucio = true; }, inicio, FIN, RITMO, pose };
};

(async () => { const caja = document.querySelector('.trans'), url = new URL('assets/morphy.bin?v=2', document.currentScript?.src || document.baseURI); if (!caja) return; const r = await fetch(url); if (r.ok) window.montarImpresora(caja, await r.arrayBuffer(), { estilo: 'linea', malla: false }); })();
