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
