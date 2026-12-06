(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let px = -9999, py = -9999, pointerSeen = false;

  /* ---------- theme ---------- */
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const syncMeta = () => { if (metaTheme) metaTheme.content = root.dataset.theme === 'light' ? '#eceae3' : '#0c0c0e'; };
  syncMeta();
  $('#theme').addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    syncMeta();
    try { localStorage.setItem('kc-theme', next); } catch (e) {}
  });

  /* ---------- clocks (IST) ---------- */
  const clock = $('#clock'), clock2 = $('#clock2');
  const tick = () => {
    const d = new Date();
    clock.textContent = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
    clock2.textContent = 'Nashik · ' + d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' }) + ' IST';
  };
  tick(); setInterval(tick, 1000);

  /* ---------- copy email ---------- */
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText('kedarchashtve7@gmail.com'); b.textContent = 'Copied ✓'; }
    catch (err) { b.textContent = 'kedarchashtve7@gmail.com'; }
    setTimeout(() => (b.textContent = 'Copy email'), 1800);
  });

  /* ---------- cursor with labels ---------- */
  const cur = $('#cursor'), curL = $('#cursorLabel');
  let cx = 0, cy = 0;
  if (fine) {
    document.body.classList.add('has-cursor');
    addEventListener('pointermove', e => {
      px = e.clientX; py = e.clientY; pointerSeen = true;
      cur.style.transform = `translate(${px}px,${py}px)`;
      const t = e.target.closest('[data-cursor]');
      cur.classList.toggle('on', !!t);
      if (t) curL.textContent = t.dataset.cursor;
    });
    addEventListener('pointerdown', () => cur.classList.add('down'));
    addEventListener('pointerup', () => cur.classList.remove('down'));
  } else {
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; pointerSeen = true; });
  }

  /* ---------- kinetic headline (variable-font weight + width follow the pointer) ---------- */
  const kin = $('#kin');
  const letters = [];
  $$('.ln', kin).forEach(ln => {
    const txt = ln.textContent; ln.textContent = '';
    [...txt].forEach(c => {
      const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ln.appendChild(s); letters.push(s);
    });
  });
  const rects = () => letters.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  let centers = rects();
  addEventListener('resize', () => { centers = rects(); });
  addEventListener('scroll', () => { centers = rects(); }, { passive: true });

  /* ---------- magnetic buttons ---------- */
  const mags = $$('.mag');
  const magnet = () => {
    if (!fine || reduce) return;
    mags.forEach(el => {
      const r = el.getBoundingClientRect();
      const mx = r.left + r.width / 2, my = r.top + r.height / 2;
      const dx = px - mx, dy = py - my, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * .9;
      const f = d < R ? (1 - d / R) : 0;
      el.style.transform = f ? `translate(${dx * .28 * f}px,${dy * .28 * f}px)` : '';
    });
  };

  /* ---------- marquee driven by time + scroll velocity ---------- */
  const mt = $('#mTrack');
  mt.innerHTML = mt.innerHTML.repeat(6);
  let mx = 0, lastY = scrollY, vel = 0, frameN = 0;

  /* ---------- main frame loop ---------- */
  const t0 = performance.now();
  const frame = now => {
    const t = (now - t0) / 1000;
    // kinetic letters
    frameN++;
    if (!reduce && (fine || frameN % 3 === 0)) { // phones: ~20fps is plenty and saves battery
      letters.forEach((l, i) => {
        let k;
        if (pointerSeen && fine) {
          const [x, y] = centers[i], d = Math.hypot(px - x, py - y);
          k = clamp(1 - d / 340, 0, 1); k = k * k * (3 - 2 * k);
        } else k = .5 + .5 * Math.sin(t * 1.6 + i * .6);
        const wmax = innerWidth < 700 ? 100 : 125;
        l.style.fontVariationSettings = `"wght" ${Math.round(300 + 600 * k)}, "wdth" ${Math.round(75 + (wmax - 75) * k)}`;
      });
    }
    // marquee
    const y = scrollY; vel += ((y - lastY) - vel) * .1; lastY = y;
    mx -= 1.2 + Math.abs(vel) * .35;
    const w = mt.scrollWidth / 6; if (-mx > w) mx += w;
    mt.style.transform = `translateX(${mx}px)`;
    magnet();
    requestAnimationFrame(frame);
  };
  if (!reduce) requestAnimationFrame(frame);
  else letters.forEach(l => (l.style.fontVariationSettings = '"wght" 800,"wdth" 100'));

  /* ---------- tile spotlight + photo tilt ---------- */
  $$('.spot').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));
  const tilt = $('.tilt');
  if (fine && !reduce) {
    tilt.addEventListener('pointermove', e => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) scale(1.02)`;
    });
    tilt.addEventListener('pointerleave', () => (tilt.style.transform = ''));
  }

  /* ---------- count-up ---------- */
  const count = el => {
    const to = +el.dataset.to, dec = +(el.dataset.dec || 0), pre = el.dataset.prefix || '', suf = el.dataset.suf || '';
    if (reduce) return;
    const s = performance.now(), D = 1400;
    const step = n => {
      const p = clamp((n - s) / D, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (to * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- reveal on scroll ---------- */
  $$('.tile, .sec h2, .xp, .rows, .contact .c-links').forEach(el => el.classList.add('rv'));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.count', e.target).forEach(count);
    if (e.target.classList.contains('count')) count(e.target);
    io.unobserve(e.target);
  }), { threshold: .15 });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------- progress + active nav ---------- */
  const bar = $('#progress');
  const links = $$('.dock a');
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => so.observe(s));

  /* ---------- horizontal scroll (desktop): vertical scroll drives sideways motion ---------- */
  const wrap = $('#work'), track = $('#hTrack'), giant = $('#giant');
  const mobile = () => matchMedia('(max-width:900px), (max-height:520px) and (orientation:landscape) and (hover:none)').matches;
  let maxX = 0, gMax = 0;
  if (reduce) giant.classList.add('static');
  const measure = () => {
    gMax = reduce ? 0 : Math.max(0, giant.offsetWidth - innerWidth);
    if (mobile()) { wrap.style.height = ''; track.style.transform = ''; return; }
    maxX = Math.max(0, track.scrollWidth - innerWidth);
    wrap.style.height = (innerHeight + maxX) + 'px';
  };
  const hs = () => {
    const r = wrap.getBoundingClientRect();
    let gp;
    if (mobile()) gp = clamp((innerHeight * .8 - r.top) / (innerHeight * .8), 0, 1);
    else {
      const p = clamp(-r.top / (wrap.offsetHeight - innerHeight || 1), 0, 1);
      track.style.transform = `translate3d(${-p * maxX}px,0,0)`;
      gp = p;
    }
    // the title slides sideways automatically as you scroll
    if (!reduce) giant.style.transform = mobile()
      ? `translate3d(${(1 - gp) * 34}px,0,0)` // phones: fully readable, slides in gently
      : `translate3d(${-gp * gMax * .68}px,0,0)`; // desktop: .68 = a bit slower than the cards
  };
  addEventListener('resize', () => { measure(); hs(); });
  addEventListener('scroll', hs, { passive: true });
  measure(); hs();
  document.fonts && document.fonts.ready.then(() => { measure(); hs(); centers = rects(); });

  /* ---------- case study dialogs ---------- */
  const openDlg = (id, from) => {
    const d = $('#' + id);
    if (from) { // grow from the card / button that opened it
      const r = from.getBoundingClientRect();
      d.style.transformOrigin = `${r.left + r.width / 2 - innerWidth / 2 + d.offsetWidth / 2}px ${r.top + r.height / 2 - innerHeight / 2 + d.offsetHeight / 2}px`;
    }
    d.showModal();
  };
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openDlg(b.dataset.open, b)));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { b.closest('dialog').close(); openDlg(b.dataset.go); }));
  $$('[data-role]').forEach(b => b.addEventListener('click', () => {
    b.closest('dialog').close();
    select(+b.dataset.role);
    $('#experience').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  /* ---------- project media: gallery, card covers, lightbox ---------- */
  const lb = $('#lb'), lbBody = $('#lbBody'), lbCap = $('#lbCap');
  const isVid = f => /\.(mp4|webm)$/i.test(f);
  const openLb = (url, cap, vid) => {
    lbBody.textContent = '';
    const el = document.createElement(vid ? 'video' : 'img');
    el.src = url; if (vid) { el.controls = true; el.autoplay = true; el.playsInline = true; } else el.alt = cap || '';
    lbBody.appendChild(el); lbCap.textContent = cap || '';
    lb.showModal();
  };
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('close', () => { lbBody.textContent = ''; });
  fetch('public/projects/manifest.json').then(r => (r.ok ? r.json() : {})).then(m => {
    $$('dialog[data-project]').forEach(d => {
      const key = d.dataset.project, items = Array.isArray(m[key]) ? m[key] : [];
      if (!items.length) return;
      const box = $('[data-media]', d);
      items.forEach(it => {
        const url = `public/projects/${key}/${encodeURIComponent(it.src)}`, vid = isVid(it.src);
        const b = document.createElement('button'); b.type = 'button'; b.dataset.cursor = 'View'; if (vid) b.className = 'vid';
        const el = document.createElement(vid ? 'video' : 'img');
        el.src = url; if (vid) { el.muted = true; el.playsInline = true; el.preload = 'metadata'; } else { el.alt = it.caption || ''; el.loading = 'lazy'; }
        b.appendChild(el); b.addEventListener('click', () => openLb(url, it.caption, vid)); box.appendChild(b);
      });
      const first = items.find(it => !isVid(it.src));
      const card = $(`[data-open="${d.id}"]`)?.closest('.card');
      if (first && card) {
        const im = new Image(); im.className = 'cover'; im.alt = ''; im.src = `public/projects/${key}/${encodeURIComponent(first.src)}`; card.appendChild(im);
      }
    });
  }).catch(() => {});

  /* ---------- experience master/detail ---------- */
  const tabs = $$('.xp-list [role="tab"]');
  const panels = $$('.xp-body .panel');
  const body = $('.xp-body');
  const place = i => { // phones: move the active panel directly under its tab; desktop: side column
    if (mobile()) tabs[i].after(panels[i]);
    else panels.forEach(p => body.appendChild(p));
  };
  const select = i => {
    tabs.forEach((t, n) => {
      const on = n === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      t.style.setProperty('--w', t.dataset.w + '%');
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    place(i);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { select(i); if (mobile()) setTimeout(() => t.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50); });
    t.addEventListener('pointerenter', () => { if (fine) select(i); });
    t.addEventListener('keydown', e => {
      const n = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : null;
      if (n === null) return;
      e.preventDefault(); const k = (n + tabs.length) % tabs.length; select(k); tabs[k].focus();
    });
  });
  select(0);
  addEventListener('resize', () => { const cur = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'); place(cur < 0 ? 0 : cur); });
})();
