(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('y').textContent = new Date().getFullYear();

  // Reveal on scroll (also triggers ring and counter animations)
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-count]').forEach(count);
      io.unobserve(e.target);
    }
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal, .num, .card, .chip').forEach((el) => io.observe(el));

  function count(el) {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const target = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = target.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), v = target * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Rotating hero word
  const words = [...document.querySelectorAll('#rot span')];
  let wi = 0;
  if (!reduce) setInterval(() => { words[wi].classList.remove('on'); wi = (wi + 1) % words.length; words[wi].classList.add('on'); }, 2200);

  // Word-by-word statement lit by scroll position
  const st = document.getElementById('statement');
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((t) => {
          if (!t.trim()) return frag.appendChild(document.createTextNode(t));
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s);
        });
        node.replaceChild(frag, child);
      } else walk(child);
    }
  };
  walk(st);
  const ws = [...st.querySelectorAll('.w')];

  // Scroll-linked effects: progress bar, statement, hide-on-scroll nav
  const bar = document.getElementById('progress'), nav = document.getElementById('nav');
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    const r = st.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    const lit = Math.round(p * ws.length);
    ws.forEach((w, i) => w.classList.toggle('lit', i < lit));
    nav.classList.toggle('hide', y > lastY && y > 400);
    lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Typing code sample
  const code = [
    ['c', '// one request, end to end\n'],
    ['k', 'const'], ['', ' order = '], ['k', 'await'], ['', ' api.payments.create({\n  amount: '], ['s', '25_000'], ['', ',\n  currency: '], ['s', "'NGN'"], ['', ',\n});\n'],
    ['k', 'await'], ['', ' agent.review(order, { human: '], ['s', 'true'], ['', ' });\n'],
    ['k', 'await'], ['', ' app.notify(user, '], ['s', "'Payment sent ✓'"], ['', ');'],
  ];
  const box = document.getElementById('typing');
  const full = code.map(([c, t]) => (c ? `<span class="${c}">${t}</span>` : t)).join('');
  if (reduce) box.innerHTML = full;
  else {
    let started = false;
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting || started) return;
      started = true; o.disconnect();
      const flat = code.flatMap(([c, t]) => [...t].map((ch) => [c, ch]));
      let i = 0;
      const tick = () => {
        i++;
        let html = '', cur = null;
        for (const [c, ch] of flat.slice(0, i)) {
          if (c !== cur) { if (cur) html += '</span>'; if (c) html += `<span class="${c}">`; cur = c; }
          html += ch.replace(/</g, '&lt;');
        }
        if (cur) html += '</span>';
        box.innerHTML = html + '<span class="caret"></span>';
        if (i < flat.length) setTimeout(tick, 22 + Math.random() * 30);
        else setTimeout(() => { i = 0; tick(); }, 4000);
      };
      tick();
    }, { threshold: 0.4 }).observe(box);
  }

  // Skill marquees
  const row1 = ['⚙️ NestJS', '🟦 TypeScript', '🟩 Node.js', '⚛️ React', '▲ Next.js', '🐘 PostgreSQL', '🍃 MongoDB', '⚡ Redis', '🔎 Elasticsearch', '🧩 GraphQL'];
  const row2 = ['☁️ AWS', '🐳 Docker', '🔁 CI/CD', '📈 Grafana', '🤖 LLM agents', '🧾 Document AI', '🔗 Workflow automation', '💳 Payments', '🪪 KYC / KYB', '🧭 Engineering leadership'];
  const fill = (id, items) => { document.getElementById(id).innerHTML = [...items, ...items].map((t) => `<span>${t}</span>`).join(''); };
  fill('m1', row1); fill('m2', row2);

  // Project carousel buttons
  const sc = document.getElementById('scroller');
  document.querySelectorAll('.scroll-btns button').forEach((b) => b.addEventListener('click', () => sc.scrollBy({ left: +b.dataset.dir * Math.min(520, innerWidth * 0.85), behavior: 'smooth' })));

  // Subtle 3D tilt on cards and magnetic buttons (pointer devices only)
  if (!reduce && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card, .project').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1000px) rotateX(${-y * 4}deg) rotateY(${x * 4}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => (el.style.transform = ''));
    });
    document.querySelectorAll('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => (el.style.transform = ''));
    });
  }
})();
