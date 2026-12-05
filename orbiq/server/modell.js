/*
 * Orbiq 3D - eigener, kleiner 3D-Betrachter (WebGL, ohne fremde Bibliothek).
 *   OrbiqModell.zeige(element, 'objekte/ID/modell.glb')   (oder direkt ein ArrayBuffer)
 * Ziehen = drehen, Mausrad/zwei Finger = zoomen. Liest GLB mit POSITION, NORMAL, COLOR_0 und Indizes.
 */
(function () {
  'use strict';

  function parseGlb(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('Keine GLB-Datei');
    var jsonLen = dv.getUint32(12, true);
    var json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
    var binStart = 20 + jsonLen + 8;
    function acc(i) {
      var a = json.accessors[i], v = json.bufferViews[a.bufferView];
      var off = binStart + (v.byteOffset || 0) + (a.byteOffset || 0);
      var comps = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
      var T = { 5126: Float32Array, 5121: Uint8Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
      return { data: new T(buf.slice(off, off + a.count * comps * T.BYTES_PER_ELEMENT)), comps: comps, min: a.min, max: a.max, norm: !!a.normalized, type: a.componentType };
    }
    var p = json.meshes[0].primitives[0];
    return { pos: acc(p.attributes.POSITION), nrm: acc(p.attributes.NORMAL), col: p.attributes.COLOR_0 != null ? acc(p.attributes.COLOR_0) : null, idx: acc(p.indices) };
  }

  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 mv;uniform mat4 pr;varying vec3 vn;varying vec4 vc;' +
    'void main(){vn=mat3(mv)*n;vc=c;gl_Position=pr*mv*vec4(p,1.0);}';
  var FS = 'precision mediump float;varying vec3 vn;varying vec4 vc;void main(){vec3 N=normalize(vn);' +
    'float l=0.55+0.45*max(dot(N,normalize(vec3(0.3,0.6,1.0))),0.0);gl_FragColor=vec4(vc.rgb*l,1.0);}';

  function mul(a, b) {
    var o = new Float32Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s;
    }
    return o;
  }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function persp(f, asp, n, fa) { var t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]); }

  function zeige(box, url, opts) {
    opts = opts || {};
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab';
    box.appendChild(cv);
    var gl = cv.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) { box.textContent = 'Dieser Browser kann kein 3D (WebGL).'; return null; }
    var u32 = gl.getExtension('OES_element_index_uint');
    var state = { yaw: 0.6, pitch: 0.35, dist: 2.6, auto: opts.auto !== false, mesh: null, dead: false };

    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(prog, 1, 'n'); gl.bindAttribLocation(prog, 2, 'c');
    gl.linkProgram(prog);

    (typeof url === 'string'
      ? fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      : Promise.resolve(url))
      .then(function (buf) {
        var m = parseGlb(buf);
        if (m.idx.type === 5125 && !u32) throw new Error('Browser zu alt');
        function vbo(a) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.data, gl.STATIC_DRAW); return b; }
        var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx.data, gl.STATIC_DRAW);
        var mn = m.pos.min, mx = m.pos.max;
        var size = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
        state.mesh = { p: vbo(m.pos), n: vbo(m.nrm), c: m.col ? vbo(m.col) : null, i: ib, count: m.idx.data.length, it: m.idx.type,
          center: [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], size: size };
        if (opts.onload) opts.onload();
        draw();
      }).catch(function (e) { box.appendChild(document.createTextNode('3D-Modell konnte nicht geladen werden: ' + e.message)); });

    function draw() {
      if (state.dead) return;
      var w = cv.clientWidth * (window.devicePixelRatio || 1), h = cv.clientHeight * (window.devicePixelRatio || 1);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var M = state.mesh;
      if (M) {
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
        gl.useProgram(prog);
        var s = 1 / M.size;
        var model = mul(new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]), trans(-M.center[0], -M.center[1], -M.center[2]));
        var mv = mul(trans(0, 0, -state.dist), mul(rotX(state.pitch), mul(rotY(state.yaw), model)));
        gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'mv'), false, mv);
        gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'pr'), false, persp(0.6, w / h, 0.1, 50));
        gl.bindBuffer(gl.ARRAY_BUFFER, M.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, M.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        if (M.c) { gl.bindBuffer(gl.ARRAY_BUFFER, M.c); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); }
        else { gl.disableVertexAttribArray(2); gl.vertexAttrib4f(2, 0.8, 0.8, 0.8, 1); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.i);
        gl.drawElements(gl.TRIANGLES, M.count, M.it === 5125 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
        if (state.auto) state.yaw += 0.006;
      }
      requestAnimationFrame(draw);
    }

    // Bedienung
    var drag = null, pinch = 0;
    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; state.auto = false; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', function (e) {
      if (!drag || pinch) return;
      state.yaw += (e.clientX - drag.x) * 0.01;
      state.pitch = Math.max(-1.5, Math.min(1.5, state.pitch + (e.clientY - drag.y) * 0.01));
      drag = { x: e.clientX, y: e.clientY };
    });
    function up() { drag = null; cv.style.cursor = 'grab'; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); state.dist = Math.max(1.2, Math.min(6, state.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
    cv.addEventListener('touchstart', function (e) { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); });
    cv.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2 || !pinch) return;
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      state.dist = Math.max(1.2, Math.min(6, state.dist * pinch / d)); pinch = d;
    });
    cv.addEventListener('touchend', function () { pinch = 0; });

    return { stop: function () { state.dead = true; if (cv.parentNode) cv.parentNode.removeChild(cv); }, state: state };
  }

  window.OrbiqModell = { zeige: zeige, parseGlb: parseGlb };
})();
