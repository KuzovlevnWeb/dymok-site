/* =========================================================
   ДЫМОК — motion & interactions
   GSAP + ScrollTrigger + Lenis (all optional: the page works without them)
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const animate = hasGsap && !reduce;

  /* deterministic random for decorative shapes */
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------------------------------------------------------
     Torn paper edges
     --------------------------------------------------------- */
  $$('svg.torn').forEach((svg, i) => {
    const r = rng(i * 97 + 13);
    const W = 1440, H = 40;
    let d = `M0 ${H} L0 ${16 + r() * 8}`;
    let x = 0;
    while (x < W) {
      x = Math.min(W, x + 3 + r() * 13);
      const spike = r() < 0.1 ? r() * 9 : 0;
      d += ` L${x.toFixed(1)} ${(10 + r() * 14 - spike).toFixed(1)}`;
    }
    d += ` L${W} ${H} Z`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `<path d="${d}"/>`;
  });

  /* ---------------------------------------------------------
     Ripped-paper outline on all four sides (clip-path)
     --------------------------------------------------------- */
  $$('[data-torn]').forEach((el) => {
    const r = rng(parseInt(el.dataset.torn, 10) * 71 + 5);
    const n = 30, jx = 1.6, jy = 1.3;            // points per side, max bite in %
    const bite = (j) => (r() * j + (r() < 0.12 ? r() * j : 0)).toFixed(2);
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(`${(i / n * 100).toFixed(2)}% ${bite(jy)}%`);
    for (let i = 0; i < n; i++) pts.push(`${(100 - bite(jx)).toFixed(2)}% ${(i / n * 100).toFixed(2)}%`);
    for (let i = n; i > 0; i--) pts.push(`${(i / n * 100).toFixed(2)}% ${(100 - bite(jy)).toFixed(2)}%`);
    for (let i = n; i > 0; i--) pts.push(`${bite(jx)}% ${(i / n * 100).toFixed(2)}%`);
    el.style.clipPath = `polygon(${pts.join(',')})`;
  });

  /* ---------------------------------------------------------
     Brushed jagged right edge (clip-path)
     --------------------------------------------------------- */
  const brush = () => {
    const wide = innerWidth > 960;
    $$('[data-brush]').forEach((el, i) => {
      if (!wide) { el.style.clipPath = ''; return; }
      const r = rng(i * 53 + 7);
      const pts = ['0% 0%'];
      const steps = 70;
      for (let s = 0; s <= steps; s++) {
        const y = (s / steps) * 100;
        const base = 96 - (y / 100) * 9;                 // slanted edge
        const jitter = (r() - 0.5) * 2.4 + (r() < 0.12 ? -r() * 4 : 0);
        pts.push(`${(base + jitter).toFixed(2)}% ${y.toFixed(2)}%`);
      }
      pts.push('0% 100%');
      el.style.clipPath = `polygon(${pts.join(',')})`;
    });
  };
  brush();

  /* ---------------------------------------------------------
     Open / closed status (Kaliningrad, UTC+2)
     --------------------------------------------------------- */
  const setStatus = () => {
    const now = new Date();
    const k = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 2 * 3600000);
    const m = k.getHours() * 60 + k.getMinutes();
    const open = m >= 600 && m < 1350;
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-closed', !open);
      const b = $('b', el);
      if (b) b.textContent = open ? 'Открыто до 22:30' : 'Закрыто · откроемся в 10:00';
    });
  };
  setStatus();
  setInterval(setStatus, 60000);

  /* ---------------------------------------------------------
     Smoke + embers canvas
     --------------------------------------------------------- */
  const smoke = (canvas) => {
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1, running = true, raf = 0, last = 0;
    const mobile = innerWidth < 760;

    const sprites = [0, 1, 2, 3].map((k) => {
      const c = document.createElement('canvas');
      const S = 256; c.width = c.height = S;
      const g = c.getContext('2d');
      const r = rng(k * 31 + 7);
      for (let i = 0; i < 16; i++) {
        const x = S / 2 + (r() - 0.5) * S * 0.42;
        const y = S / 2 + (r() - 0.5) * S * 0.42;
        const rad = S * (0.14 + r() * 0.22);
        const grd = g.createRadialGradient(x, y, 0, x, y, rad);
        grd.addColorStop(0, 'rgba(255,232,214,.15)');
        grd.addColorStop(0.6, 'rgba(255,220,200,.05)');
        grd.addColorStop(1, 'rgba(255,220,200,0)');
        g.fillStyle = grd;
        g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      }
      return c;
    });

    const ember = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grd.addColorStop(0, 'rgba(255,244,210,1)');
      grd.addColorStop(0.22, 'rgba(255,176,90,.95)');
      grd.addColorStop(0.5, 'rgba(252,110,30,.35)');
      grd.addColorStop(1, 'rgba(252,90,20,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
      return c;
    })();

    const P = [], E = [];
    const NS = mobile ? 20 : 40, NE = mobile ? 18 : 38;
    const mouse = { x: -1e4, y: -1e4 };

    const spawnSmoke = (p, init) => {
      p.x = w * (0.1 + Math.random() * 0.95);
      p.y = init ? h * (0.2 + Math.random() * 0.9) : h + 120;
      p.vx = (Math.random() - 0.5) * 0.22;
      p.vy = -(0.22 + Math.random() * 0.42);
      p.size = (mobile ? 110 : 150) + Math.random() * 200;
      p.grow = 0.5 + Math.random() * 0.9;
      p.rot = Math.random() * 6.28;
      p.vr = (Math.random() - 0.5) * 0.003;
      p.max = 700 + Math.random() * 700;
      p.life = init ? Math.random() * p.max : 0;
      p.a = 0.45 + Math.random() * 0.55;
      p.s = sprites[(Math.random() * 4) | 0];
      p.ph = Math.random() * 1000;
      return p;
    };
    const spawnEmber = (e, init) => {
      e.x = w * (0.08 + Math.random() * 0.92);
      e.y = init ? h * (0.3 + Math.random() * 0.75) : h + 10;
      e.vx = (Math.random() - 0.5) * 0.5;
      e.vy = -(0.5 + Math.random() * 1.3);
      e.r = 0.9 + Math.random() * 2.1;
      e.max = 220 + Math.random() * 300;
      e.life = init ? Math.random() * e.max : 0;
      e.ph = Math.random() * 6.28;
      return e;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = host.clientWidth; h = host.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    for (let i = 0; i < NS; i++) P.push(spawnSmoke({}, true));
    for (let i = 0; i < NE; i++) E.push(spawnEmber({}, true));

    const draw = (dt) => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      for (const p of P) {
        p.life += dt;
        const k = p.life / p.max;
        if (k >= 1 || p.y < -p.size) { spawnSmoke(p, false); continue; }
        p.x += (p.vx + Math.sin((p.life + p.ph) * 0.008) * 0.18) * dt;
        p.y += p.vy * dt;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 52000) {
          const f = (1 - d2 / 52000) * 1.6 * dt, d = Math.sqrt(d2) + 1;
          p.x += (dx / d) * f; p.y += (dy / d) * f;
        }
        p.rot += p.vr * dt;
        const size = p.size * (1 + k * p.grow);
        const alpha = Math.sin(Math.PI * k) * p.a;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(p.s, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const e of E) {
        e.life += dt;
        const k = e.life / e.max;
        if (k >= 1 || e.y < -20) { spawnEmber(e, false); continue; }
        e.vx += (Math.random() - 0.5) * 0.06 * dt;
        e.vx *= 0.99;
        e.x += (e.vx + Math.sin(e.life * 0.04 + e.ph) * 0.35) * dt;
        e.y += e.vy * dt;
        const flick = 0.55 + 0.45 * Math.sin(e.life * 0.25 + e.ph);
        ctx.globalAlpha = Math.max(0, (1 - k) * flick) * (k < 0.08 ? k / 0.08 : 1);
        const s = e.r * 7;
        ctx.drawImage(ember, e.x - s / 2, e.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (!running) { last = t; return; }
      const dt = last ? Math.min((t - last) / 16.67, 3) : 1;
      last = t;
      draw(dt);
    };

    if (reduce) { draw(0); return; }
    raf = requestAnimationFrame(loop);

    new IntersectionObserver(([en]) => { running = en.isIntersecting && !document.hidden; }).observe(host);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; });
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    host.addEventListener('pointermove', (ev) => {
      const b = host.getBoundingClientRect();
      mouse.x = ev.clientX - b.left; mouse.y = ev.clientY - b.top;
    });
    host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  };
  const smokeCanvas = $('.hero__smoke');
  if (smokeCanvas) smoke(smokeCanvas);

  /* ---------------------------------------------------------
     Split hero title into chars
     --------------------------------------------------------- */
  $$('.hero__title .line').forEach((line) => {
    const text = line.textContent;
    line.textContent = '';
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch;
      line.appendChild(s);
    }
  });
  if (!animate) $('.hero__title')?.classList.add('is-done');

  /* ---------------------------------------------------------
     Smooth scroll (Lenis) + anchors
     --------------------------------------------------------- */
  let lenis = null;
  if (animate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.095, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToEl = (el) => {
    const off = -10;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------------------------------------------------------
     Nav: scrolled state, hide on scroll down, mobile drawer
     --------------------------------------------------------- */
  const nav = $('#nav');
  const callbar = $('.callbar');
  const hero = $('.hero');
  const drawer = $('#drawer');
  const burger = $('.burger');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    const drawerOpen = drawer.classList.contains('is-open');
    nav.classList.toggle('is-hidden', !drawerOpen && y > 500 && y > lastY + 2);
    if (y < lastY - 2) nav.classList.remove('is-hidden');
    if (callbar) callbar.classList.toggle('is-visible', y > hero.offsetHeight * 0.6);
    lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const setDrawer = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (open) {
      drawer.hidden = false;
      void drawer.offsetHeight; // commit the closed state so the clip-path transition runs
      drawer.classList.add('is-open');
      lenis && lenis.stop();
      nav.classList.remove('is-hidden');
    } else {
      drawer.classList.remove('is-open');
      lenis && lenis.start();
      setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 800);
    }
  };
  burger.addEventListener('click', () => setDrawer(burger.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false); });

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const el = id === '#top' ? document.body : $(id);
      if (!el) return;
      e.preventDefault();
      if (drawer.classList.contains('is-open')) { setDrawer(false); setTimeout(() => scrollToEl(el), 350); }
      else scrollToEl(el);
    });
  });

  /* current section highlight */
  const navLinks = $$('.nav__links a');
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((l) => l.classList.toggle('is-current', l.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['menu', 'assorti', 'shawarma', 'reviews', 'contacts'].forEach((id) => { const s = $('#' + id); s && sectionObs.observe(s); });

  /* ---------------------------------------------------------
     Menu tabs
     --------------------------------------------------------- */
  const tabs = $$('.tab');
  const ink = $('.tabs__ink');
  const menuImg = $('.menu__photo img');
  const caption = $('[data-menu-caption]');
  const tabList = $('.tabs');
  // preload menu images
  tabs.forEach((t) => { const i = new Image(); i.src = t.dataset.img; });

  const placeInk = (tab) => {
    if (!ink || !tab) return;
    ink.style.width = tab.offsetWidth + 'px';
    ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  };

  const selectTab = (tab, focus) => {
    if (tab.classList.contains('is-active')) return;
    const prev = $('.tab.is-active');
    const prevPanel = $('#' + prev.getAttribute('aria-controls'));
    const panel = $('#' + tab.getAttribute('aria-controls'));
    prev.classList.remove('is-active'); prev.setAttribute('aria-selected', 'false'); prev.tabIndex = -1;
    tab.classList.add('is-active'); tab.setAttribute('aria-selected', 'true'); tab.tabIndex = 0;
    if (focus) tab.focus();
    placeInk(tab);
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });

    prevPanel.hidden = true; prevPanel.classList.remove('is-active');
    panel.hidden = false; panel.classList.add('is-active');
    const label = tab.lastChild.textContent.trim();

    if (animate) {
      gsap.fromTo($$('.row, .chips li, .panel__note, .sauces__price', panel),
        { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.045, ease: 'expo.out', overwrite: true });
      gsap.timeline()
        .to(menuImg, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.45, ease: 'power3.in' })
        .add(() => { menuImg.src = tab.dataset.img; caption.textContent = label; })
        .fromTo(menuImg, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.15 },
          { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.9, ease: 'expo.out' });
    } else {
      menuImg.src = tab.dataset.img; caption.textContent = label;
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      selectTab(tabs[(i + dir + tabs.length) % tabs.length], true);
    });
  });
  const inkInit = () => placeInk($('.tab.is-active'));
  inkInit();
  addEventListener('resize', inkInit);
  document.fonts && document.fonts.ready.then(inkInit);

  /* ---------------------------------------------------------
     Reviews: duplicate tracks for a seamless loop
     --------------------------------------------------------- */
  $$('.r-track').forEach((track) => {
    $$('.r-card', track).forEach((c) => {
      const clone = c.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  });

  /* ---------------------------------------------------------
     Footer word letters already split in markup
     --------------------------------------------------------- */

  /* ---------------------------------------------------------
     Number formatting / count-up
     --------------------------------------------------------- */
  const fmt = (v, dec) => dec
    ? v.toFixed(dec).replace('.', ',')
    : Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* ---------------------------------------------------------
     Preloader → hero intro
     --------------------------------------------------------- */
  let heroTl = null;
  if (animate) {
    gsap.registerPlugin(ScrollTrigger);
    heroTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' }, onComplete: () => $('.hero__title')?.classList.add('is-done') });
    heroTl
      .from('.hero__title .char', { yPercent: 120, rotate: 7, opacity: 0, filter: 'blur(12px)', duration: 1.4, stagger: 0.035 }, 0)
      .from('.nav__inner', { y: -40, opacity: 0, duration: 1.2 }, 0.15)
      .from('.hero__eyebrow', { y: 20, opacity: 0, duration: 1 }, 0.25)
      .from('.hero__sheet', { rotate: 10, scale: 0.75, opacity: 0, duration: 1.6 }, 0.1)
      .from('.hero__frame', { yPercent: 22, rotate: -12, scale: 0.85, opacity: 0, duration: 1.7 }, 0.2)
      .from('.hero__photo img', { scale: 1.45, duration: 2.4 }, 0.2)
      .from('.tape-strip', { scaleX: 0, opacity: 0, duration: 0.6, stagger: 0.18, ease: 'power3.out' }, 1.05)
      .from(['.hero__lead', '.hero__ctas', '.hero__meta'], { y: 34, opacity: 0, duration: 1.2, stagger: 0.1 }, 0.55)
      .from('.hero__stamp', { scale: 0, rotate: -140, duration: 1.5, ease: 'back.out(1.5)' }, 0.9)
      .from('.hero__tag', { x: 50, opacity: 0, rotate: 12, duration: 1.2 }, 1.05)
      .from('.scroll-cue', { opacity: 0, duration: 1 }, 1.3);
  }

  const finishLoading = () => {
    if (root.classList.contains('is-loaded')) return;
    root.classList.remove('is-loading');
    root.classList.add('is-loaded');
    if (heroTl) setTimeout(() => heroTl.play(), 420);
  };
  if (reduce) finishLoading();
  else {
    const started = performance.now();
    const ready = Promise.all([
      new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
      document.fonts ? document.fonts.ready : Promise.resolve(),
    ]);
    const minTime = new Promise((r) => setTimeout(r, 1250));
    Promise.race([Promise.all([ready, minTime]), new Promise((r) => setTimeout(r, 3500))])
      .then(() => setTimeout(finishLoading, Math.max(0, 1250 - (performance.now() - started))));
  }

  // gallery: on narrow screens the intro sits above the swipe track, not inside it
  (() => {
    const pin = $('.gallery__pin'), track = $('.gallery__track'), intro = $('.gallery__intro');
    if (!pin || !track || !intro) return;
    const q = matchMedia('(max-width: 960px)');
    const place = () => q.matches ? pin.insertBefore(intro, track) : track.insertBefore(intro, track.firstChild);
    place();
    q.addEventListener('change', () => { place(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
  })();

  if (!animate) {
    // static fallback: show final numbers, start nothing else
    return;
  }

  /* ---------------------------------------------------------
     Scroll-driven motion
     --------------------------------------------------------- */
  const mm = gsap.matchMedia();

  // hero parallax
  gsap.to('.hero__photo img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__copy', { y: -90, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__stamp', { y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__tag', { y: -120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__smoke', { opacity: 0.3, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // split headings (line masks)
  $$('[data-split]').forEach((h) => {
    gsap.from($$('.line > span', h), {
      yPercent: 115, rotate: 4, duration: 1.3, ease: 'expo.out', stagger: 0.09,
      scrollTrigger: { trigger: h, start: 'top 86%', once: true },
    });
  });

  // generic reveal
  const reveals = $$('[data-reveal]');
  gsap.set(reveals, { y: 44, opacity: 0 });
  ScrollTrigger.batch(reveals, {
    start: 'top 90%', once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });

  // image reveals
  $$('[data-reveal-img]').forEach((fig) => {
    const img = $('img', fig);
    gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 85%', once: true } })
      .fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' })
      .from(img, { scale: 1.35, duration: 2, ease: 'expo.out' }, 0);
  });

  // count-ups
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const o = { v: 0 };
    el.textContent = fmt(0, dec);
    gsap.to(o, {
      v: end, duration: 2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      onUpdate: () => { el.textContent = fmt(o.v, dec); },
    });
  });

  // tapes: infinite marquee that reacts to scroll velocity & direction
  $$('.tape__track').forEach((track, i) => {
    track.innerHTML += track.innerHTML; // duplicate for seamless loop
    const dir = i % 2 ? 1 : -1;
    const tween = gsap.fromTo(track, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 34, ease: 'none', repeat: -1 });
    ScrollTrigger.create({
      trigger: '.tapes', start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity();
        const boost = 1 + Math.min(Math.abs(v) / 260, 6);
        gsap.to(tween, { timeScale: (self.direction > 0 ? 1 : -1) * boost, duration: 0.25, overwrite: true });
        gsap.to(tween, { timeScale: self.direction > 0 ? 1 : -1, duration: 1.2, delay: 0.25, overwrite: false });
      },
    });
  });
  gsap.from('.tape--front', { rotate: -9, scaleX: 0.92, scrollTrigger: { trigger: '.tapes', start: 'top bottom', end: 'center center', scrub: 1 } });
  gsap.from('.tape--back', { rotate: 8, scrollTrigger: { trigger: '.tapes', start: 'top bottom', end: 'center center', scrub: 1 } });

  // menu rows on first view
  gsap.from($$('#panel-1 .row, #panel-1 .panel__note'), {
    y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06,
    scrollTrigger: { trigger: '.menu__panels', start: 'top 85%', once: true },
  });
  gsap.to('.menu__watermark', { rotate: 14, yPercent: 20, ease: 'none', scrollTrigger: { trigger: '.menu', start: 'top bottom', end: 'bottom top', scrub: true } });

  // assorti media
  gsap.fromTo('.assorti__photo', { rotate: -10, scale: 0.85 }, { rotate: -3, scale: 1, ease: 'none', scrollTrigger: { trigger: '.assorti__hero', start: 'top bottom', end: 'center center', scrub: 1 } });
  gsap.from('.assorti__sticker', { scale: 0, rotate: -90, duration: 1.2, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.assorti__hero', start: 'top 45%', once: true } });

  // shawarma
  gsap.fromTo('.shawarma__photo img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.shawarma', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.shawarma__photo', { rotate: 9, y: 80 }, { rotate: 3, y: 0, ease: 'none', scrollTrigger: { trigger: '.shawarma', start: 'top bottom', end: 'center center', scrub: 1 } });
  gsap.from('.shawarma__sticker', { scale: 0, rotate: 120, duration: 1.2, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.shawarma', start: 'top 40%', once: true } });

  // reviews score glow
  gsap.from('.reviews__score strong', { scale: 0.7, filter: 'blur(14px)', opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.reviews', start: 'top 70%', once: true } });

  // footer letters
  gsap.from('.footer__word span', {
    yPercent: 100, ease: 'none', stagger: 0.08,
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
  });

  // gallery: pinned horizontal scroll on desktop
  mm.add('(min-width: 961px)', () => {
    const track = $('.gallery__track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.gallery', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    $$('.g-item').forEach((item) => {
      const img = $('img', item);
      gsap.fromTo(img, { xPercent: -12 }, {
        xPercent: 0, ease: 'none',
        scrollTrigger: { trigger: item, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      });
      gsap.from(item, {
        y: 80, opacity: 0, rotate: 2, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: item, containerAnimation: tween, start: 'left 92%', once: true },
      });
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  // hero print: layered 3D tilt that follows the cursor
  if (finePointer) {
    const vis = $('.hero__visual');
    const layers = [
      ['.hero__frame', { rotationY: 9, rotationX: -9, x: 8 }],
      ['.hero__sheet', { x: -22, y: -16 }],
      ['.hero__tag', { x: 26 }],
      ['.hero__stamp', { x: 16 }],
      ['.tape-strip', { x: 10 }],
    ].map(([sel, amt]) => {
      const el = $$(sel);
      const setters = Object.keys(amt).map((p) => [gsap.quickTo(el, p, { duration: 0.9, ease: 'power3.out' }), amt[p], p]);
      return setters;
    }).flat();
    gsap.set('.hero__frame', { transformPerspective: 1100 });
    const tilt = (nx, ny) => layers.forEach(([to, a, p]) => to((p === 'rotationX' || p === 'y' ? ny : nx) * a));
    hero.addEventListener('pointermove', (e) => {
      const b = vis.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (b.left + b.width / 2)) / (b.width * 0.9)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (b.top + b.height / 2)) / (b.height * 0.9)));
      tilt(nx, ny);
    });
    hero.addEventListener('pointerleave', () => tilt(0, 0));
  }

  // magnetic buttons
  if (finePointer) {
    $$('.magnetic').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const b = el.getBoundingClientRect();
        xTo((e.clientX - b.left - b.width / 2) * 0.22);
        yTo((e.clientY - b.top - b.height / 2) * 0.32);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  // refresh after images/fonts settle; re-brush on resize
  addEventListener('load', () => ScrollTrigger.refresh());
  let br;
  addEventListener('resize', () => { clearTimeout(br); br = setTimeout(brush, 200); });
})();
