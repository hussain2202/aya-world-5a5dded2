/* ==========================================================================
   A SPECIAL WORLD FOR AYA — interactions
   No dependencies. Nothing leaves the page.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     toast
  ------------------------------------------------------------------ */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ------------------------------------------------------------------
     1. sky: stars + floating golden particles
  ------------------------------------------------------------------ */
  var sky = document.getElementById('sky');
  if (sky && sky.getContext) {
    var sctx = sky.getContext('2d');
    var W = 0, H = 0, DPR = 1;
    var stars = [], motes = [];
    var skyRaf = null, lastT = 0;

    function buildSky() {
      var area = W * H;
      var nStars = Math.max(40, Math.min(150, Math.round(area / 9000)));
      var nMotes = Math.max(10, Math.min(42, Math.round(area / 30000)));
      stars = [];
      motes = [];
      for (var i = 0; i < nStars; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.3 + 0.25,
          a: Math.random() * 0.55 + 0.15,
          tw: Math.random() * 0.0016 + 0.0004,
          ph: Math.random() * Math.PI * 2,
          dy: Math.random() * 0.05 + 0.01
        });
      }
      for (var j = 0; j < nMotes; j++) {
        motes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.9 + 0.7,
          vy: -(Math.random() * 0.22 + 0.06),
          sway: Math.random() * 0.6 + 0.2,
          ph: Math.random() * Math.PI * 2,
          a: Math.random() * 0.45 + 0.12
        });
      }
    }

    function sizeSky() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      sky.width = Math.round(W * DPR);
      sky.height = Math.round(H * DPR);
      sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildSky();
      drawSky(0, true);
    }

    function drawSky(t, still) {
      sctx.clearRect(0, 0, W, H);

      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = still ? s.a : s.a + Math.sin(t * s.tw + s.ph) * 0.28;
        if (tw < 0.02) tw = 0.02;
        sctx.beginPath();
        sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        sctx.fillStyle = 'rgba(255,246,220,' + tw.toFixed(3) + ')';
        sctx.fill();
        if (!still) {
          s.y += s.dy;
          if (s.y > H + 2) { s.y = -2; s.x = Math.random() * W; }
        }
      }

      for (var j = 0; j < motes.length; j++) {
        var m = motes[j];
        var g = sctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 6);
        g.addColorStop(0, 'rgba(255,214,120,' + m.a.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,214,120,0)');
        sctx.fillStyle = g;
        sctx.beginPath();
        sctx.arc(m.x, m.y, m.r * 6, 0, Math.PI * 2);
        sctx.fill();
        if (!still) {
          m.y += m.vy;
          m.x += Math.sin(t * 0.0009 + m.ph) * m.sway;
          if (m.y < -12) { m.y = H + 12; m.x = Math.random() * W; }
        }
      }
    }

    function skyLoop(t) {
      if (!lastT) lastT = t;
      drawSky(t, false);
      skyRaf = window.requestAnimationFrame(skyLoop);
    }

    function startSky() {
      if (reduceMotion || skyRaf) return;
      skyRaf = window.requestAnimationFrame(skyLoop);
    }
    function stopSky() {
      if (skyRaf) { window.cancelAnimationFrame(skyRaf); skyRaf = null; }
    }

    sizeSky();
    startSky();

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { stopSky(); sizeSky(); startSky(); }, 180);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopSky(); else startSky();
    });
  }

  /* ------------------------------------------------------------------
     2. scroll progress
  ------------------------------------------------------------------ */
  var bar = document.getElementById('progress');
  var progTick = false;
  function updateProgress() {
    progTick = false;
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  window.addEventListener('scroll', function () {
    if (!progTick) { progTick = true; window.requestAnimationFrame(updateProgress); }
  }, { passive: true });
  updateProgress();

  /* ------------------------------------------------------------------
     3. reveal on scroll
  ------------------------------------------------------------------ */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var groups = new Map();
    reveals.forEach(function (el) {
      var parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, 0);
      var idx = groups.get(parent);
      groups.set(parent, idx + 1);
      el.style.setProperty('--d', Math.min(idx * 90, 450) + 'ms');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     4. gallery lightbox
  ------------------------------------------------------------------ */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCount = document.getElementById('lbCount');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  var lbIndex = 0;
  var lastFocus = null;

  function shotSrc(i) {
    var img = shots[i] && shots[i].querySelector('img');
    return img ? { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' } : null;
  }

  function renderLb(i) {
    var data = shotSrc(i);
    if (!data) return;
    lbIndex = i;
    lbImg.setAttribute('src', data.src);
    lbImg.setAttribute('alt', data.alt);
    if (lbCount) lbCount.textContent = (i + 1) + ' / ' + shots.length;
  }

  function openLb(i) {
    if (!lb) return;
    lastFocus = document.activeElement;
    lb.hidden = false;
    renderLb(i);
    // next frame so the transition runs
    window.requestAnimationFrame(function () { lb.classList.add('open'); });
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus({ preventScroll: true });
  }

  function closeLb() {
    if (!lb) return;
    lb.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(function () {
      lb.hidden = true;
      lbImg.removeAttribute('src');
    }, 340);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function stepLb(dir) {
    var n = shots.length;
    if (!n) return;
    renderLb((lbIndex + dir + n) % n);
  }

  shots.forEach(function (shot, i) {
    shot.addEventListener('click', function () { openLb(i); });
  });
  if (lb) {
    lbClose.addEventListener('click', closeLb);
    lbPrev.addEventListener('click', function () { stepLb(-1); });
    lbNext.addEventListener('click', function () { stepLb(1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLb();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLb(-1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLb(1); }
    });
    // swipe
    var tx = 0, ty = 0, tracking = false;
    lb.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      tracking = true;
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - tx;
      var dy = t.clientY - ty;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) stepLb(dx > 0 ? -1 : 1);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     5. envelope
  ------------------------------------------------------------------ */
  var env = document.getElementById('envelope');
  var letterCard = document.getElementById('letterCard');
  if (env && letterCard) {
    env.addEventListener('click', function () {
      var open = env.classList.toggle('open');
      env.setAttribute('aria-expanded', open ? 'true' : 'false');
      env.setAttribute('aria-label', open ? 'اقفلي الظرف' : 'افتحي الظرف');
      if (open) {
        letterCard.hidden = false;
        // restart the entrance animation each time it is opened
        letterCard.style.animation = 'none';
        void letterCard.offsetHeight;
        letterCard.style.animation = '';
        setTimeout(function () {
          try {
            letterCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          } catch (err) { letterCard.scrollIntoView(); }
        }, 260);
      } else {
        letterCard.hidden = true;
      }
    });
  }

  /* ------------------------------------------------------------------
     6. surprise: fireworks + hearts
  ------------------------------------------------------------------ */
  var fx = document.getElementById('fx');
  var fxctx = fx && fx.getContext ? fx.getContext('2d') : null;
  var parts = [];
  var fxRaf = null;
  var fxEnd = 0;

  function sizeFx() {
    if (!fx) return;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = Math.round(window.innerWidth * d);
    fx.height = Math.round(window.innerHeight * d);
    fxctx.setTransform(d, 0, 0, d, 0, 0);
  }

  var PALETTE = [
    [255, 214, 120], [248, 231, 173], [212, 175, 55],
    [255, 158, 203], [230, 170, 255], [255, 246, 220]
  ];

  function burst(cx, cy, power) {
    var count = Math.round(46 * (power || 1));
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + Math.random() * 0.12;
      var spd = (Math.random() * 3.4 + 1.5) * (power || 1);
      var col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      parts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: Math.random() * 0.012 + 0.008,
        r: Math.random() * 1.9 + 0.8,
        c: col
      });
    }
  }

  function fxLoop() {
    if (!fxctx) return;
    var w = window.innerWidth, h = window.innerHeight;
    fxctx.clearRect(0, 0, w, h);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += 0.045;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      fxctx.globalAlpha = Math.max(0, p.life);
      fxctx.fillStyle = 'rgb(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ')';
      fxctx.beginPath();
      fxctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxctx.fill();
    }
    fxctx.globalAlpha = 1;
    if (parts.length && Date.now() < fxEnd) {
      fxRaf = window.requestAnimationFrame(fxLoop);
    } else {
      parts.length = 0;
      fxctx.clearRect(0, 0, w, h);
      if (fx) fx.classList.remove('on');
      fxRaf = null;
    }
  }

  function fireworks() {
    if (!fxctx || reduceMotion) return;
    sizeFx();
    fx.classList.add('on');
    var w = window.innerWidth, h = window.innerHeight;
    burst(w * 0.5, h * 0.34, 1.25);
    setTimeout(function () { burst(w * 0.24, h * 0.28, 1); }, 220);
    setTimeout(function () { burst(w * 0.76, h * 0.30, 1); }, 430);
    setTimeout(function () { burst(w * 0.42, h * 0.20, 0.85); }, 720);
    setTimeout(function () { burst(w * 0.62, h * 0.22, 0.85); }, 900);
    fxEnd = Date.now() + 5200;
    if (!fxRaf) fxRaf = window.requestAnimationFrame(fxLoop);
  }

  var HEART_SVG = '<svg viewBox="0 0 32 29" width="100%" height="100%" aria-hidden="true"><path fill="currentColor" d="M16 29S0 18.6 0 9.4C0 4.2 4.1 0 9.2 0 12 0 14.5 1.4 16 3.6 17.5 1.4 20 0 22.8 0 27.9 0 32 4.2 32 9.4 32 18.6 16 29 16 29z"/></svg>';
  var HEART_COLORS = ['#ff9ecb', '#d4af37', '#ffe6b8', '#ff6fae', '#f8e7ad'];

  function hearts() {
    if (reduceMotion) return;
    var host = document.body;
    for (var i = 0; i < 14; i++) {
      (function (i) {
        setTimeout(function () {
          var s = document.createElement('span');
          var size = Math.round(Math.random() * 14 + 16);
          var drift = (Math.random() - 0.5) * 120;
          var spin = (Math.random() - 0.5) * 50;
          s.setAttribute('aria-hidden', 'true');
          s.innerHTML = HEART_SVG;
          s.style.cssText = [
            'position:fixed',
            'left:' + (12 + Math.random() * 76) + 'vw',
            'bottom:-40px',
            'width:' + size + 'px',
            'height:' + Math.round(size * 0.9) + 'px',
            'color:' + HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
            'opacity:0.9',
            'z-index:58',
            'pointer-events:none',
            'filter:drop-shadow(0 0 10px rgba(255,158,203,.55))',
            'will-change:transform,opacity',
            'transition:transform 3.4s cubic-bezier(.25,.6,.3,1),opacity 3.4s ease'
          ].join(';');
          host.appendChild(s);
          window.requestAnimationFrame(function () {
            s.style.transform = 'translate(' + drift + 'px,-92vh) rotate(' + spin + 'deg)';
            s.style.opacity = '0';
          });
          setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 3800);
        }, i * 90);
      })(i);
    }
  }

  var forgiveBtn = document.getElementById('forgiveBtn');
  var angryBtn = document.getElementById('angryBtn');
  var msg = document.getElementById('surpriseMsg');
  var surpriseSection = document.getElementById('surprise');

  function say(text) {
    if (!msg) return;
    msg.textContent = text;
    msg.classList.remove('show');
    void msg.offsetHeight;
    msg.classList.add('show');
  }

  if (forgiveBtn) {
    forgiveBtn.addEventListener('click', function () {
      say('أخيراً رجعنا حبايب 😂❤️');
      fireworks();
      hearts();
    });
  }
  if (angryBtn) {
    angryBtn.addEventListener('click', function () {
      say('طب استني، لسه المفاجأة الكبيرة مجتش 😂');
      if (surpriseSection && !reduceMotion) {
        surpriseSection.classList.remove('shake');
        void surpriseSection.offsetHeight;
        surpriseSection.classList.add('shake');
      }
    });
  }

  /* ------------------------------------------------------------------
     7. music player — stays hidden until assets/audio/song.mp3 exists
  ------------------------------------------------------------------ */
  var audio = document.getElementById('music');
  var player = document.getElementById('player');
  var playBtn = document.getElementById('playBtn');
  var muteBtn = document.getElementById('muteBtn');

  if (audio && player && playBtn && muteBtn) {
    var songSrc = audio.getAttribute('data-src');

    function enableAudio() {
      if (!songSrc || audio.getAttribute('src')) return;
      audio.setAttribute('src', songSrc);
      audio.volume = 0.55;
      try { audio.load(); } catch (err) { /* ignore */ }
    }
    function hidePlayer() { player.hidden = true; }

    audio.addEventListener('loadedmetadata', function () { player.hidden = false; });
    audio.addEventListener('canplay', function () { player.hidden = false; });
    audio.addEventListener('error', hidePlayer);

    // One HEAD probe: no file -> no player, no empty shell, nothing breaks.
    if (songSrc) {
      try {
        fetch(songSrc, { method: 'HEAD' }).then(function (r) {
          if (r && (r.ok || r.status === 405 || r.status === 501)) enableAudio();
          else hidePlayer();
        }).catch(function () {
          // file:// or a blocked probe: let the audio element decide
          enableAudio();
        });
      } catch (err) { enableAudio(); }
    }

    function startAudioFromTap() {
      // Set the source and call play() directly in the user's tap gesture.
      // This lets the hero 'start your surprise' button begin the music too.
      enableAudio();
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () { toast('الصوت مش شغال، جرّبي تدوسي تاني'); });
      }
    }

    var heroStart = document.querySelector('.hero-cta');
    if (heroStart) heroStart.addEventListener('click', startAudioFromTap);

    playBtn.addEventListener('click', function () {
      if (audio.paused) startAudioFromTap();
      else audio.pause();
    });

    audio.addEventListener('play', function () {
      player.classList.add('playing');
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.setAttribute('aria-label', 'إيقاف الموسيقى مؤقتاً');
    });
    audio.addEventListener('pause', function () {
      player.classList.remove('playing');
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.setAttribute('aria-label', 'تشغيل الموسيقى');
    });

    muteBtn.addEventListener('click', function () {
      audio.muted = !audio.muted;
      player.classList.toggle('muted', audio.muted);
      muteBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
      muteBtn.setAttribute('aria-label', audio.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت');
    });
  }

})();
