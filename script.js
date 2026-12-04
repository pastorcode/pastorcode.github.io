(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('y').textContent = new Date().getFullYear();

  // Split headings into words for a staggered blur-in
  document.querySelectorAll('.words').forEach((h) => {
    let i = 0;
    const walk = (node) => {
      for (const c of [...node.childNodes]) {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t.trim()) return f.appendChild(document.createTextNode(t));
            const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = t; f.appendChild(s);
          });
          node.replaceChild(f, c);
        } else if (c.nodeName !== 'BR') walk(c);
      }
    };
    walk(h);
  });

  // Reveal on enter (also runs rings, bars, counters, terminal lines)
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target);
  }), { threshold: 0.2 });
  document.querySelectorAll('.reveal, .words, .phone, .tcard').forEach((el) => io.observe(el));

  function count(el) {
    const target = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    if (reduce) return (el.textContent = target.toFixed(dec));
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 1600); el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  // Rotating word in the hero
  const words = [...document.querySelectorAll('#rot > span')];
  let wi = 0;
  if (!reduce) setInterval(() => { words[wi].classList.remove('on'); wi = (wi + 1) % words.length; words[wi].classList.add('on'); }, 2400);

  // Illustration strip (duplicated for a seamless loop)
  const imgs = ['copilot', 'me', 'kyc', 'music', 'workflow', 'team', 'hero'];
  const strip = document.getElementById('strip');
  strip.innerHTML = [...imgs, ...imgs].map((n) => `<img src="img/${n}.jpg" alt="" loading="lazy"${n === 'me' ? ' class="bw"' : ''}>`).join('');

  // Sticky phone story: the panel nearest the middle of the screen drives the phone
  const panels = [...document.querySelectorAll('.panel')];
  const chats = [...document.querySelectorAll('.chat')];
  const pio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const n = +e.target.dataset.screen;
    panels.forEach((p) => p.classList.toggle('active', p === e.target));
    chats.forEach((c, i) => c.classList.toggle('on', i === n));
  }), { rootMargin: '-45% 0px -45% 0px' });
  panels.forEach((p) => pio.observe(p));

  // Experience list: auto-advances like a story, click to jump
  const items = [...document.querySelectorAll('.xp-item')];
  const screens = [...document.querySelectorAll('.role-screen')];
  let cur = 0, timer = null;
  const DUR = 6000;
  const show = (i) => {
    cur = i;
    items.forEach((it, k) => { it.classList.remove('on'); void it.offsetWidth; it.classList.toggle('on', k === i); it.style.setProperty('--dur', DUR + 'ms'); });
    screens.forEach((s, k) => s.classList.toggle('on', k === i));
    clearTimeout(timer);
    if (!reduce) timer = setTimeout(() => show((cur + 1) % items.length), DUR);
  };
  items.forEach((it, i) => it.addEventListener('click', () => show(i)));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { show(0); o.disconnect(); } }, { threshold: 0.3 }).observe(document.getElementById('xpList'));

  // Scroll effects: hide nav on scroll down, show the floating hire card, parallax CTA objects
  const nav = document.getElementById('nav'), hire = document.getElementById('hire'), scene = document.getElementById('scene');
  const objs = [...document.querySelectorAll('.obj')];
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('hide', y > lastY && y > 500);
    if (hire) hire.classList.toggle('show', y > innerHeight * 0.9 && scene.getBoundingClientRect().top > innerHeight * 0.6);
    if (!reduce) {
      const r = scene.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) {
        const d = r.top - innerHeight / 2;
        objs.forEach((o) => (o.style.transform = `translateY(${d * +o.dataset.p}px)`));
      }
    }
    lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();

/* ================= Hero motion ================= */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.hero-field');
  const canvas = document.getElementById('tunnel');
  const phone = document.querySelector('.dev-phone'), watch = document.querySelector('.dev-watch');
  if (!hero || !canvas || !phone) return;
  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; syncPlayback(); }).observe(hero);

  /* ---- 1. Light tunnel: streaks of light pinch to a waist and flow outwards (WebGL) ---- */
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  let drawTunnel = () => {};
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t;
    void main(){
      vec2 uv=gl_FragCoord.xy/r; float x=uv.x*2.-1.; float y=uv.y-.5;
      float ax=abs(x);
      float w=.028+.26*x*x;                     // bundle half-height: thin waist, wide ends
      float a=0., g=0.;
      for(int i=0;i<26;i++){
        float fi=float(i);
        float lane=sin(t*.35+fi*1.37+x*(1.2+.6*sin(fi*2.1)));          // lanes drift and swap places
        float yc=w*lane*.95;
        float th=.004+.026*x*x+.005*fract(fi*.618);                     // thin at the waist, soft at the ends
        float flow=.35+.65*pow(.5+.5*sin(ax*(14.+fi*.9)-t*(2.2+fract(fi*.37)*1.6)+fi),2.); // pulses rush outwards
        float k=exp(-pow((y-yc)/th,2.))*flow*(.45+.55*fract(fi*.73));
        float shade=fract(fi*.4142)<.4 ? .30+.20*fract(fi*.31) : .62+.30*fract(fi*.53); // ink or silver
        a+=k*.42; g+=k*.42*shade;
      }
      float haze=exp(-pow(y/(w*1.25+.015),2.))*.18; a+=haze; g+=haze*.55;
      float fade=smoothstep(1.02,.35,ax);
      fade*=smoothstep(0.,.25,uv.y)*smoothstep(1.,.75,uv.y);
      float A=clamp(a,0.,.62)*fade; float G=g/max(a,1e-3);
      gl_FragColor=vec4(vec3(G)*A,A);
    }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
      const size = () => { const s = Math.min(devicePixelRatio, 1.25); canvas.width = canvas.clientWidth * s; canvas.height = canvas.clientHeight * s; gl.viewport(0, 0, canvas.width, canvas.height); };
      size(); addEventListener('resize', size);
      drawTunnel = (sec) => { gl.uniform2f(ur, canvas.width, canvas.height); gl.uniform1f(ut, sec); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    }
  }

  /* ---- 2. Screen reels: each clip plays, holds, then the screen slides to the next (like swiping apps) ---- */
  const reels = ['phoneReel', 'watchReel'].map((id) => document.getElementById(id)).filter(Boolean);
  reels.forEach((r) => { const c = r.firstElementChild.cloneNode(); r.appendChild(c); });   // clone of clip 1 for a seamless wrap
  const vids = reels.map((r) => [...r.querySelectorAll('video')]);
  const N = 3; let cur = 0, timer = null;
  const go = (i) => {
    cur = i;
    reels.forEach((r, k) => { r.classList.remove('snap'); r.style.transform = `translateX(${-i * 100}%)`; const v = vids[k][i]; v.currentTime = 0; v.play().catch(() => {}); });
    if (i === N) setTimeout(() => {           // after sliding onto the clone, jump back to the real clip 1 unseen
      reels.forEach((r, k) => { const t = vids[k][N].currentTime; r.classList.add('snap'); r.style.transform = 'translateX(0)'; vids[k][0].currentTime = t; vids[k][0].play().catch(() => {}); vids[k][N].pause(); });
      cur = 0;
    }, 950);
  };
  vids[0].forEach((v, i) => v.addEventListener('ended', () => { if (i !== cur && !(i === N && cur === 0)) return; clearTimeout(timer); timer = setTimeout(() => go(cur + 1), 700); }));
  function syncPlayback() {
    if (reduce) return;
    const v = vids.map((list) => list[cur]);
    v.forEach((x) => { if (!x) return; if (heroVisible) x.play().catch(() => {}); else x.pause(); });
  }
  if (reduce) vids.forEach((list) => { list[0].addEventListener('loadeddata', () => { list[0].currentTime = 5.5; }, { once: true }); });
  else go(0);

  /* ---- 3. Devices: rise in, float, lean towards the pointer, drift apart on scroll ---- */
  const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4);
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  const t0 = performance.now();
  const loop = (now) => {
    const sec = (now - t0) / 1000;
    if (heroVisible) {
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      const sy = Math.min(scrollY, 1200);
      const kp = reduce ? 1 : ease((sec - 0.35) / 1.6), kw = reduce ? 1 : ease((sec - 0.6) / 1.6);
      const bob = reduce ? 0 : Math.sin(sec * 1.1) * 7, bob2 = reduce ? 0 : Math.sin(sec * 1.1 + 1.6) * 6;
      phone.style.opacity = kp; watch.style.opacity = kw;
      phone.style.transform = `translate3d(${-sy * 0.03}px, ${(1 - kp) * 260 + bob - sy * 0.1}px, 0) rotateX(${(1 - kp) * 30 + 6 - my * 3}deg) rotateY(${-14 + mx * 6 - (1 - kp) * 12}deg) rotateZ(${7 - sy * 0.004}deg)`;
      watch.style.transform = `translate3d(${sy * 0.06}px, ${(1 - kw) * 340 + bob2 - sy * 0.34}px, 60px) rotateX(${(1 - kw) * 34 + 4 - my * 4}deg) rotateY(${32 + mx * 8}deg) rotateZ(${-6 + sy * 0.006}deg)`;
      canvas.style.opacity = Math.max(0, 1 - sy / 900);
      canvas.style.transform = `scale(${1 + sy / 1800})`;
      drawTunnel(reduce ? 4 : sec);
    }
    if (!reduce) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
