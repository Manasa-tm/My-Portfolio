// ---------- theme toggle (dark / light) ----------
  (function(){
    const root = document.documentElement;
    const toggleBtn = document.getElementById('themeToggle');
    const label = document.getElementById('themeLabel');
    let saved = null;
    try{ saved = localStorage.getItem('mtm-theme'); }catch(e){}
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = saved || (prefersDark ? 'dark' : 'light');
    setTheme(initial);

    function setTheme(theme){
      root.setAttribute('data-theme', theme);
      if(label) label.textContent = theme === 'dark' ? 'Dark' : 'Light';
      try{ localStorage.setItem('mtm-theme', theme); }catch(e){}
    }

    if(toggleBtn){
      toggleBtn.addEventListener('click', () => {
        const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        setTheme(current === 'dark' ? 'light' : 'dark');
      });
    }
  })();

  // ---------- mobile nav menu ----------
  (function(){
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.querySelector('.nav-links');
    if(!navToggle || !navLinks) return;

    function closeMenu(){
      navLinks.classList.remove('open');
      navToggle.classList.remove('is-active');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
    }
    function toggleMenu(){
      const isOpen = navLinks.classList.toggle('open');
      navToggle.classList.toggle('is-active', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    }
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape' && navLinks.classList.contains('open')){
        closeMenu();
        navToggle.focus();
      }
    });

    navToggle.addEventListener('click', toggleMenu);
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('click', (e) => {
      if(!navLinks.classList.contains('open')) return;
      if(navLinks.contains(e.target) || navToggle.contains(e.target)) return;
      closeMenu();
    });
    window.addEventListener('resize', () => {
      if(window.innerWidth > 920) closeMenu();
    });
  })();

  // header scroll state
  const header = document.getElementById('siteHeader');
  const scrollProgress = document.getElementById('scrollProgress');
  function updateScrollUI(){
    header.classList.toggle('scrolled', window.scrollY > 30);
    if(scrollProgress){
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      scrollProgress.style.width = pct + '%';
    }
  }
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if(scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => { updateScrollUI(); scrollTicking = false; });
  }, { passive:true });
  updateScrollUI();

  // scroll reveal (also drives card pop-in and text pop-up animations,
  // since .pop-in / .pop-text elements simply react to the same .in class)
  // toggles the .in class on/off as elements enter/leave the viewport so the
  // animation replays every time you scroll back up and down again
  const revealEls = document.querySelectorAll('.reveal, .pop-in, .pop-text');
  // Touch / small screens: reveal once and stay revealed. Replaying tall blocks while the
  // user flicks through the page looks like flicker and costs battery.
  const playOnce = window.matchMedia('(hover: none), (max-width: 920px)').matches;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('in');
        if(playOnce) io.unobserve(entry.target);
      } else if(!playOnce){
        entry.target.classList.remove('in');
      }
    });
  }, { threshold: playOnce ? 0.08 : 0.12, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach(el => io.observe(el));

  // ---------- 3D tilt / parallax (skipped for reduced-motion users) ----------
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if(!reduceMotion && finePointer){

    // generic tilt helper: rotates an element toward the cursor
    function attachTilt(el, { max = 10, lift = 0, scale = 1 } = {}){
      el.style.transformStyle = 'preserve-3d';
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;   // 0 -> 1
        const py = (e.clientY - r.top) / r.height;   // 0 -> 1
        const rx = (0.5 - py) * max * 2;
        const ry = (px - 0.5) * max * 2;
        el.style.transform =
          `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(${lift}px) scale(${scale})`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'perspective(900px) rotateX(0) rotateY(0) translateY(0) scale(1)';
      });
    }

    const heroCard = document.getElementById('heroCard');
    if(heroCard) attachTilt(heroCard, { max: 6 });

    const heroPhotoFrame = document.getElementById('heroPhotoFrame');
    if(heroPhotoFrame) attachTilt(heroPhotoFrame, { max: 4 });

    const aboutPhoto = document.getElementById('aboutPhoto');
    if(aboutPhoto) attachTilt(aboutPhoto, { max: 5 });

    document.querySelectorAll('.project-card').forEach(card => {
      attachTilt(card, { max: 5, lift: -6, scale: 1.01 });

      // glare that follows the cursor within the thumbnail
      const thumb = card.querySelector('.p-thumb');
      if(thumb){
        thumb.addEventListener('mousemove', (e) => {
          const r = thumb.getBoundingClientRect();
          const mx = ((e.clientX - r.left) / r.width) * 100;
          const my = ((e.clientY - r.top) / r.height) * 100;
          thumb.style.setProperty('--mx', mx + '%');
          thumb.style.setProperty('--my', my + '%');
        });
      }
    });

    // hero orbs drift opposite the cursor for a subtle depth/parallax feel
    const heroSection = document.querySelector('.hero');
    const orbs = document.querySelectorAll('.orb');
    if(heroSection && orbs.length){
      heroSection.addEventListener('mousemove', (e) => {
        const r = heroSection.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;   // -0.5 -> 0.5
        const py = (e.clientY - r.top) / r.height - 0.5;
        orbs.forEach(orb => {
          const depth = parseFloat(orb.dataset.depth || 20);
          orb.style.transform = `translate(${px * depth}px, ${py * depth}px)`;
        });
      });
    }
  }

  // ---------- scroll-linked parallax (hero blob & accent dot drift as you scroll) ----------
  if(!reduceMotion){
    const parallaxEls = document.querySelectorAll('[data-parallax]');
    let ticking = false;
    function applyParallax(){
      const scrollY = window.scrollY;
      parallaxEls.forEach(el => {
        const speed = parseFloat(el.dataset.parallax || 0);
        el.style.transform = `translateY(${Math.min(scrollY, 900) * speed}px)`;
      });
      ticking = false;
    }
    window.addEventListener('scroll', () => {
      if(!ticking){
        requestAnimationFrame(applyParallax);
        ticking = true;
      }
    }, { passive:true });
    applyParallax();
  }

  // copy email button
  const copyBtn = document.getElementById('copyEmailBtn');
  if(copyBtn){
    copyBtn.addEventListener('click', async () => {
      const label = document.getElementById('copyEmailLabel');
      try{
        await navigator.clipboard.writeText('manasa.t.m183@gmail.com');
        if(label){
          const original = label.textContent;
          label.textContent = 'Copied!';
          setTimeout(() => { label.textContent = original; }, 1800);
        }
      }catch(e){ /* clipboard unavailable, ignore silently */ }
    });
  }

  // back to top
  const backTop = document.getElementById('backTop');
  if(backTop){
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

// =====================================================================
// MOTION POLISH — staggered reveals, count-up numbers, active nav link,
// cursor glow on cards. Everything degrades gracefully without JS.
// =====================================================================
(function(){
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- 1. stagger groups: children glide in one after another ----
  if(!reduce){
    const groups = [
      '.about-text > .kicker, .about-text > p:not(.pop-text), .about-text > .stat-row',
      '.stat-row > div',
      '.timeline .tl-item li',
      '.journey-list .journey-step'
    ];
    groups.forEach(sel => {
      const parents = new Map();
      document.querySelectorAll(sel).forEach(el => {
        const p = el.parentElement;
        parents.set(p, (parents.get(p) || 0) + 1);
        el.classList.add('s-item');
        el.style.setProperty('--i', parents.get(p) - 1);
      });
    });
  }

  // ---- 2. count-up numbers (hero strip + about stats) ----
  function countUp(el){
    const raw = el.textContent.trim();
    const m = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if(!m) return;
    const target = parseFloat(m[1]);
    if(target >= 1900) return;                 // leave years as they are
    const decimals = (m[1].split('.')[1] || '').length;
    const suffix = m[2] || '';
    const dur = 1400;
    const t0 = performance.now();
    el.textContent = (0).toFixed(decimals) + suffix;
    (function tick(now){
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if(p < 1) requestAnimationFrame(tick);
      else el.textContent = raw;
    })(t0);
  }
  if(!reduce && 'IntersectionObserver' in window){
    const numIO = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if(!e.isIntersecting) return;
        const el = e.target;
        // hero strip fades in after ~0.9s, so start counting once it's visible
        setTimeout(() => countUp(el), el.closest('.hero-stats-strip') ? 950 : 0);
        numIO.unobserve(el);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('.hero-stats-strip strong, .stat-row .num').forEach(el => numIO.observe(el));
  }

  // ---- 3. active nav link follows the section in view ----
  const links = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  let spyTick = false;
  function spy(){
    spyTick = false;
    const line = window.innerHeight * 0.35;
    let current = null;
    targets.forEach(sec => { if(sec.getBoundingClientRect().top <= line) current = sec.id; });
    // journey / capabilities sit between sections; keep the previous link lit
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', () => {
    if(spyTick) return; spyTick = true; requestAnimationFrame(spy);
  }, { passive:true });
  spy();

  // ---- 4. cursor glow inside cards (mouse only) ----
  if(!reduce && fine){
    document.querySelectorAll('.skill-block, .capability-card, .edu-item').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    });
  }
})();
