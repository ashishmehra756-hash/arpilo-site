/* arpilo.ca: a fire to listen to (24 Dec 2026, Ashish: "add the burning firewood crackling sound ... even live onto
   our site as you did before"). Home page only. The button sits in the dark hero picture, so it never covers the
   words; only while the fire is on and the hero has scrolled away does it float at the bottom left, so it can be put
   out from anywhere. Silent until the visitor taps; the sound file loads on that first tap, so the page carries no
   extra weight. Recording: "Fireplace for Six Minutes (Stereo)" by petebuchwald, freesound.org/s/496130, CC0 (public
   domain), cut to a 40 s seamless loop in sound/fire-loop.mp3. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var hero = document.querySelector('.v3hero');
  if (!AC || !window.fetch || !hero) return;

  var EASE = 'cubic-bezier(.16,1,.3,1)';
  var css =
    '.firebtn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px 0 14px;border-radius:999px;' +
    'font:500 14px/1 "DM Sans",system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;' +
    'transition:background-color .35s ' + EASE + ',color .35s ' + EASE + ',border-color .35s ' + EASE + '}' +
    '.firebtn svg{width:18px;height:18px;flex:none;transform-origin:50% 90%}' +
    '.firebtn:focus-visible{outline:2px solid #E2A65A;outline-offset:3px}' +
    /* in the hero, over the dark photo */
    '.firebtn{position:absolute;left:clamp(16px,4vw,48px);bottom:clamp(16px,3vw,32px);z-index:2;' +
    'background:rgba(24,17,12,.42);color:var(--paper,#F8F2EA);border:1px solid rgba(248,242,234,.62)}' +
    '.firebtn svg{fill:#E2A65A}' +
    '.firebtn:hover{background:rgba(24,17,12,.62);border-color:var(--paper,#F8F2EA)}' +
    '.firebtn[aria-pressed="true"]{background:var(--paper,#F8F2EA);color:var(--ink,#3A2C24);border-color:var(--paper,#F8F2EA)}' +
    '.firebtn[aria-pressed="true"] svg{fill:var(--ochre,#A9773F);animation:firebtn-flick 1.7s ease-in-out infinite}' +
    '.firebtn[aria-busy="true"] svg{animation:firebtn-wait 1s ease-in-out infinite}' +
    /* floating, only while the fire is on and the hero is out of view */
    '.firebtn.is-floating{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:38;' +
    'background:var(--ink,#3A2C24);color:var(--paper,#F8F2EA);border-color:var(--ink,#3A2C24);' +
    'box-shadow:0 8px 22px -12px rgba(58,44,36,.5);animation:firebtn-in .45s ' + EASE + '}' +
    '.firebtn.is-floating svg{fill:#E2A65A}' +
    '@keyframes firebtn-flick{0%,100%{transform:scale(1,1) rotate(-2deg)}40%{transform:scale(1.06,1.12) rotate(2deg)}70%{transform:scale(.97,1.04) rotate(-1deg)}}' +
    '@keyframes firebtn-wait{0%,100%{opacity:1}50%{opacity:.45}}' +
    '@keyframes firebtn-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.firebtn,.firebtn svg{animation:none!important;transition:none}}' +
    '@media print{.firebtn{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var LABEL_OFF = 'Light the fire', LABEL_WAIT = 'Lighting the fire…', LABEL_ON = 'Put out the fire';
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'firebtn'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12.4 2.2c.7 3-.6 5-2 6.7C8.9 10.7 7 12.6 7 15.6 7 18.6 9.2 21 12 21s5-2.4 5-5.4c0-2.1-1-3.9-2.2-5.2.1 1.6-.5 2.9-1.6 3.5.5-3.3-.4-7.1-.8-10.7z"/></svg><span class="lbl">' + LABEL_OFF + '</span>';
  hero.appendChild(btn);
  var lbl = btn.querySelector('.lbl');

  var ctx = null, gain = null, buf = null, src = null, on = false, loading = null, heroSeen = true, tap = 0;   /* tap: only the latest tap may light the fire */
  var LEVEL = 0.55, EDGE = 0.06;   /* EDGE skips the mp3's silent padding so the loop has no gap */

  function place() { btn.classList.toggle('is-floating', on && !heroSeen); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { heroSeen = e[0].isIntersecting; place(); }, {rootMargin: '-130px 0px 0px 0px'}).observe(hero);
  }

  function load() {
    if (!loading) {
      loading = fetch('sound/fire-loop.mp3')
        .then(function (r) { if (!r.ok) throw new Error('fire ' + r.status); return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (res, rej) { ctx.decodeAudioData(b, res, rej); }); })
        .then(function (d) { buf = d; return d; });
      loading.catch(function () { loading = null; });
    }
    return loading;
  }

  function show(state) {
    btn.setAttribute('aria-pressed', state === 'on' ? 'true' : 'false');
    if (state === 'wait') btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    lbl.textContent = state === 'on' ? LABEL_ON : state === 'wait' ? LABEL_WAIT : LABEL_OFF;
    place();
  }

  function start() {
    on = true; var mine = ++tap;
    if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) {} }  /* plays with the iPhone's silent switch on */
    if (!ctx) ctx = new AC();
    var woke = (ctx.state === 'suspended' && ctx.resume) ? ctx.resume() : null;   /* called inside the tap, as Safari needs */
    if (!buf) show('wait');
    Promise.all([load(), woke]).then(function () {
      if (!on || mine !== tap) return;
      gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);   /* each fire has its own volume */
      src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      src.loopStart = EDGE; src.loopEnd = buf.duration - EDGE;
      src.connect(gain); src.start(0, EDGE);
      var t = ctx.currentTime; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(LEVEL, t + 1.6);
      show('on');
    }, function () {
      if (mine !== tap) return;
      on = false; show('off'); lbl.textContent = 'The fire would not light. Try again';
      setTimeout(function () { if (!on) show('off'); }, 3500);
    });
  }

  function stop() {
    on = false; tap++; show('off');
    if (!src) return;
    var s = src, g = gain, t = ctx.currentTime; src = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.7);
    s.stop(t + 0.75);
  }

  btn.addEventListener('click', function () { if (on) stop(); else start(); });
})();
