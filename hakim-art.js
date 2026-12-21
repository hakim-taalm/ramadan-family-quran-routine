/* نور حكيم — الشارات والنجوم والحركة
   ملف واحد مشترك: خلفية النجوم، شارات الصلوات الخمس، حركة الدخول، ونجوم الفرح. */
(function () {
  'use strict';

  var uid = 0;

  function spark(x, y, s, fill, op) {
    return '<path d="M0,-6C0.9,-1.7,1.7,-0.9,6,0C1.7,0.9,0.9,1.7,0,6C-0.9,1.7,-1.7,0.9,-6,0' +
      'C-1.7,-0.9,-0.9,-1.7,0,-6Z" transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="' +
      fill + '" opacity="' + op + '"/>';
  }

  function mosque(fill, ground, windows) {
    var g = '';
    if (ground) g += '<path d="M-4,97 Q34,86 62,91 Q92,97 124,89 L124,124 L-4,124 Z" fill="' + ground + '"/>';
    g += '<path d="M39,97 C39,75 48,63 60,63 C72,63 81,75 81,97 Z" fill="' + fill + '"/>';
    g += '<rect x="59.2" y="55" width="1.6" height="9" fill="' + fill + '"/>';
    g += '<circle cx="60" cy="54" r="2.3" fill="' + fill + '"/>';
    g += '<rect x="35" y="90" width="50" height="9" rx="2" fill="' + fill + '"/>';
    [24, 90].forEach(function (mx) {
      g += '<rect x="' + mx + '" y="68" width="6" height="31" rx="1.6" fill="' + fill + '"/>';
      g += '<path d="M' + mx + ',68 Q' + (mx + 3) + ',60 ' + (mx + 6) + ',68 Z" fill="' + fill + '"/>';
      g += '<rect x="' + (mx + 2.3) + '" y="60" width="1.4" height="9" fill="' + fill + '"/>';
    });
    if (windows) {
      g += '<path d="M55,99 L55,87 Q60,81 65,87 L65,99 Z" fill="' + windows + '"/>';
      g += '<rect x="28" y="80" width="3.4" height="5" rx="1.2" fill="' + windows + '"/>';
      g += '<rect x="94" y="80" width="3.4" height="5" rx="1.2" fill="' + windows + '"/>';
    }
    return g;
  }

  var SKY = {
    fajr: { a: '#33406b', b: '#f0a884', r1: '#8e9ac9', r2: '#5c6aa0',
      extra: function (u) { return '<circle cx="43" cy="42" r="9" fill="#fdf3dc"/><circle cx="48" cy="39" r="8" fill="url(#sky' + u + ')"/>' +
        '<circle cx="86" cy="70" r="7" fill="#ffd9a8" opacity=".55"/>'; },
      mosque: function () { return mosque('#2b2c4a'); } },
    dhuhr: { a: '#cdeaff', b: '#7fc4ee', r1: '#8ec7e8', r2: '#4f9bc9',
      extra: function () {
        var s = '<circle cx="60" cy="40" r="11" fill="#ffd451"/>';
        [0, 45, 90, 135, 180, 225, 270, 315].forEach(function (a) {
          s += '<rect x="58.6" y="22" width="2.8" height="6" rx="1.4" fill="#ffd451" transform="rotate(' + a + ' 60 40)"/>';
        });
        return s;
      },
      mosque: function () { return mosque('#fdf6e3', '#a7cf8c'); } },
    asr: { a: '#ffe6b8', b: '#f0a24e', r1: '#f0c07a', r2: '#c98a35',
      extra: function () { return '<circle cx="74" cy="64" r="11" fill="#ffa447"/>'; },
      mosque: function () { return mosque('#8a5638'); } },
    maghrib: { a: '#ff9268', b: '#6e3364', r1: '#f08a5c', r2: '#a8402f',
      extra: function () { return '<circle cx="60" cy="78" r="12" fill="#ffd08a"/>' +
        '<path d="M10,58 q10,-7 20,-1 q10,6 20,-1" stroke="#5b2a52" stroke-width="1.8" fill="none" opacity=".65"/>'; },
      mosque: function () { return mosque('#3f2440'); } },
    isha: { a: '#26385f', b: '#0d1526', r1: '#4d6fa8', r2: '#22355c',
      extra: function (u) {
        return '<circle cx="80" cy="34" r="8" fill="#f4ecd4"/><circle cx="85" cy="31" r="7.5" fill="url(#sky' + u + ')"/>' +
          spark(38, 30, .35, '#f6e9b8', .85) + spark(52, 24, .26, '#f6e9b8', .85) + spark(30, 52, .28, '#f6e9b8', .85) +
          spark(70, 56, .24, '#f6e9b8', .85) + spark(96, 62, .3, '#f6e9b8', .85);
      },
      mosque: function () { return mosque('#101a30', null, '#f3c25a'); } }
  };

  function badgeSVG(key) {
    var K = SKY[key] || SKY.fajr;
    var u = 'b' + (++uid);
    var stars = spark(8, 14, .95, '#e8c15a', 1) + spark(114, 10, .8, '#e8c15a', 1) +
      spark(12, 108, .72, '#e8c15a', 1) + spark(110, 110, .62, '#e8c15a', 1) +
      spark(60, -10, .6, '#e8c15a', 1) + spark(-8, 60, .55, '#e8c15a', 1) + spark(128, 62, .5, '#e8c15a', 1);
    return '<svg class="pb-svg" viewBox="-16 -16 152 152" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<linearGradient id="sky' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + K.a + '"/><stop offset="1" stop-color="' + K.b + '"/></linearGradient>' +
      '<linearGradient id="ring' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + K.r1 + '"/><stop offset="1" stop-color="' + K.r2 + '"/></linearGradient>' +
      '<clipPath id="clip' + u + '"><circle cx="60" cy="60" r="51"/></clipPath>' +
      '</defs>' +
      '<g class="pb-lit"><circle cx="60" cy="60" r="57" fill="none" stroke="rgba(226,178,74,.45)" stroke-width="11"/></g>' +
      '<circle cx="60" cy="60" r="55.5" fill="none" stroke="url(#ring' + u + ')" stroke-width="6"/>' +
      '<g clip-path="url(#clip' + u + ')"><rect x="0" y="0" width="120" height="120" fill="url(#sky' + u + ')"/>' +
      K.extra(u) + K.mosque() + '</g>' +
      '<circle cx="60" cy="60" r="51" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/>' +
      '<g class="pb-lit">' + stars + '</g></svg>';
  }

  function starField(n) {
    n = n || 60;
    var out = '';
    for (var g = 1; g <= 6; g++) {
      out += '<g class="hk-tw hk-tw' + g + '">';
      for (var i = 0; i < n / 6; i++) {
        out += spark((20 + Math.random() * 1160).toFixed(0), (20 + Math.random() * 1560).toFixed(0),
          [0.32, 0.42, 0.52, 0.66, 0.8, 1.0][Math.floor(Math.random() * 6)], '#a8801f', 1);
      }
      out += '</g>';
    }
    return '<svg class="hk-sky-svg" viewBox="0 0 1200 1600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + out + '</svg>';
  }

  function mountSky() {
    if (document.querySelector('.hk-sky')) return;
    var d = document.createElement('div');
    d.className = 'hk-sky';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = starField(60);
    document.body.insertBefore(d, document.body.firstChild);
  }

  function revealCards() {
    var cards = [].slice.call(document.querySelectorAll('.daily-card, .verse-panel'));
    if (!('IntersectionObserver' in window) || reduced()) {
      cards.forEach(function (c) { c.classList.add('hk-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('hk-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    cards.forEach(function (c, i) { c.style.setProperty('--hk-d', i % 4); io.observe(c); });
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function confetti(host) {
    if (reduced() || !host) return;
    var colors = ['#e8c15a', '#d9a93f', '#a8801f', '#8fbf7a', '#7fb0d6', '#e79a8a'];
    for (var i = 0; i < 12; i++) {
      var b = document.createElement('span');
      b.className = 'hk-bit';
      var a = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
      var d = 40 + Math.random() * 46;
      b.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      b.style.setProperty('--dy', (Math.sin(a) * d - 18).toFixed(1) + 'px');
      b.style.setProperty('--rot', (Math.random() * 280 - 140).toFixed(0) + 'deg');
      b.style.background = colors[i % colors.length];
      b.style.borderRadius = (i % 3 === 0) ? '50%' : '2px';
      b.style.animationDelay = (i * 12) + 'ms';
      host.appendChild(b);
    }
    setTimeout(function () {
      [].slice.call(host.querySelectorAll('.hk-bit')).forEach(function (n) { n.remove(); });
    }, 1100);
  }

  function init() {
    mountSky();
    revealCards();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.HakimArt = { badgeSVG: badgeSVG, starField: starField, confetti: confetti, reduced: reduced };
})();
