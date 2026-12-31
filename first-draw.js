(() => {
  const P = WebGL2RenderingContext.prototype, S = window.__pipe = { seen: new Map(), first: [], on: 0 };
  const st = { blend: false, bf: '1,0,1,0', be: '', cm: 'true,true,true,true', a2c: false, prog: null, fbo: null, vao: null }, def = new Map(), vaos = new Map([[null, def]]);
  const fb = new Map(); let ids = 0; const id = new WeakMap(), I = o => o ? (id.has(o) || id.set(o, ++ids), id.get(o)) : 0;
  const w = (n, f) => { const b = P[n]; P[n] = function (...a) { f.call(this, ...a); return b.apply(this, a); }; };
  const cap = v => function (c) { if (c === 3042) st.blend = v; if (c === 32926) st.a2c = v; };
  w('enable', cap(true)); w('disable', cap(false));
  w('blendFunc', (a, b) => { st.bf = [a, b, a, b].join(); }); w('blendFuncSeparate', (...a) => { st.bf = a.join(); });
  w('blendEquation', a => { st.be = a + ',' + a; }); w('blendEquationSeparate', (...a) => { st.be = a.join(); });
  w('colorMask', (...a) => { st.cm = a.join(); }); w('useProgram', p => { st.prog = p; });
  w('bindFramebuffer', (t, f) => { if (t !== 36008) st.fbo = f; }); w('bindVertexArray', v => { st.vao = v; if (!vaos.has(v)) vaos.set(v, new Map()); });
  const at = i => { const m = vaos.get(st.vao); let a = m.get(i); if (!a) m.set(i, a = { on: false, f: '', d: 0 }); return a; };
  w('enableVertexAttribArray', i => { at(i).on = true; }); w('disableVertexAttribArray', i => { at(i).on = false; });
  w('vertexAttribPointer', (i, s, t, n, st2) => { at(i).f = [s, t, n, st2].join('/'); }); w('vertexAttribIPointer', (i, s, t, st2) => { at(i).f = ['i', s, t, st2].join('/'); });
  w('vertexAttribDivisor', (i, d) => { at(i).d = d; });
  w('framebufferTexture2D', (t, a, tt, tex) => { const k = st.fbo; fb.set(k, { ...fb.get(k), [a]: 1 }); });
  const link = P.linkProgram, linked = S.linked = new WeakMap(); P.linkProgram = function (p) { linked.set(p, performance.now()); return link.call(this, p); };
  // Cost of a first draw: wait for the graphics process, draw, wait again. The same combination is timed again on its second to fourth use.
  const sync = gl => { gl.checkFramebufferStatus(36160); gl.getError(); };
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const draw = P[n]; P[n] = function (...a) {
    const lay = [...(vaos.get(st.vao) || [])].filter(([, a]) => a.on).map(([i, a]) => i + ':' + a.f + '^' + a.d).sort().join(' ');
    const full = `${I(st.prog)}|${st.fbo ? Object.keys(fb.get(st.fbo) || {}).join('+') || 'fbo' : 'screen'}|${st.blend ? st.bf + ';' + st.be : 'solid'}|${st.cm}|${st.a2c}|${lay}`;
    let e = S.seen.get(full);
    if (!e) { S.seen.set(full, e = { t: performance.now(), prog: st.prog, full, ago: performance.now() - (linked.get(st.prog) || 0), ms: [] }); S.first.push(e); }
    if (e.ms.length >= 4) return draw.apply(this, a);
    sync(this); const t0 = performance.now(); const r = draw.apply(this, a); sync(this); e.ms.push(Math.round((performance.now() - t0) * 10) / 10); return r;
  }; }
  S.report = (since = 0) => { const r = window.canalRecallGame.vectorMap._sharedFrame.renderer, names = new Map(r.info.programs.map(p => [p.program, `${p.name || p.type} #${p.id}`])), known = new Set();
    return S.first.map(e => { const id = e.full.split('|')[0], fresh = !known.has(id); known.add(id); return { t: Math.round(e.t), sinceLinkMs: Math.round(e.ago), firstOfProgram: fresh, name: names.get(e.prog) || 'raw', ms: e.ms }; }).filter(e => e.t >= since); };
})();
