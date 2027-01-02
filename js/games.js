/* ============================================================
   ÖĞRENCİ HAYATI — Oyun Alanı
   20 mini oyun · oturum en fazla 05:00 (300 sn) · 1 kredi karşılığı
   Süre bitince oyun kapanır ve öğrenciyi derse yönlendirir.
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var GK = OH.KEYS.games;
  var SESSION_SECONDS = 300;

  function loadG() {
    try { var g = JSON.parse(localStorage.getItem(GK) || '{}'); if (!g.best) g.best = {}; return g; }
    catch (e) { return { best: {} }; }
  }
  var G = loadG();
  function saveG() { try { localStorage.setItem(GK, JSON.stringify(G)); } catch (e) {} }

  function $(id) { return document.getElementById(id); }
  function fmt(sec) { sec = Math.max(0, sec); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }

  /* ---------------- oturum ve zamanlayıcılar ---------------- */
  var session = null;     // { left, active, score, timer, gameId }
  var timers = [], keys = [], raf = null;

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push({ t: 'timeout', id: id }); return id; }
  function every(fn, ms) { var id = setInterval(fn, ms); timers.push({ t: 'interval', id: id }); return id; }
  function onKey(fn) { document.addEventListener('keydown', fn); keys.push(fn); }
  function clearAll() {
    timers.forEach(function (x) { if (x.t === 'interval') clearInterval(x.id); else clearTimeout(x.id); });
    timers = [];
    keys.forEach(function (fn) { document.removeEventListener('keydown', fn); });
    keys = [];
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  var api = {
    alive: function () { return !!(session && session.active); },
    score: function (n) {
      if (!session || !session.active) return;
      session.score = Math.max(0, session.score + n);
      var s = $('stageScore'); if (s) s.textContent = session.score;
      if (session.gameId) { G.best[session.gameId] = Math.max(G.best[session.gameId] || 0, session.score); saveG(); }
    },
    info: function (txt) { var e = $('stageInfo'); if (e) e.textContent = txt; }
  };

  /* ============================================================
     20 MİNİ OYUN
     ============================================================ */
  var WORDS = ['elma', 'armut', 'araba', 'balık', 'bulut', 'deniz', 'defter', 'ev', 'ekmek', 'güneş', 'gül', 'gemi', 'kalem', 'kitap', 'kedi', 'limon', 'lale', 'masa', 'muz', 'nehir', 'nar', 'otobüs', 'orman', 'portakal', 'pasta', 'resim', 'sokak', 'silgi', 'tren', 'tilki', 'uçak', 'üzüm', 'vapur', 'vinç', 'yağmur', 'yıldız', 'zeytin', 'zil'];
  var STROOP_COLORS = [['KIRMIZI', '#ef5350'], ['MAVİ', '#4f8ff7'], ['YEŞİL', '#3fd68f'], ['SARI', '#f5b544']];
  var EMOJIS = ['🍎', '🚀', '🐬', '⚽', '🎸', '🌙', '🍀', '🎲'];
  var SUDOKUS = [
    [1, 2, 3, 4, 2, 3, 4, 1, 3, 4, 1, 2, 4, 1, 2, 3],
    [2, 1, 4, 3, 4, 3, 2, 1, 1, 2, 3, 4, 3, 4, 1, 2],
    [3, 4, 1, 2, 1, 2, 3, 4, 2, 1, 4, 3, 4, 3, 2, 1]
  ];
  var MAZES = [
    ['#########', '#S..#...#', '#.#.#.#.#', '#.#...#.#', '#.#####.#', '#.......#', '#.#####.#', '#......G#', '#########'],
    ['#########', '#S......#', '#.#####.#', '#.#...#.#', '#.#.#.#.#', '#...#...#', '#####.#.#', '#......G#', '#########']
  ];
  var RIDDLES = [
    { q: 'Ben gündüz uyurum, gece uçarım; gözlerim karanlıkta parlar. Kimim?', a: 'Baykuş', o: ['Kedi', 'Yarasa', 'Kartal'] },
    { q: 'Ne kadar çok alırsan o kadar büyürüm. Neyim?', a: 'Çukur', o: ['Para', 'Balon', 'Gölge'] },
    { q: 'Bir evde 4 oda var, her odada 4 kedi, her kedinin 4 yavrusu var. Toplam kaç kedi vardır?', a: '80', o: ['16', '20', '64'] },
    { q: 'Hangi ay 28 günden fazla çekebilir ama hiçbiri 32 gün çekmez?', a: 'Hepsi', o: ['Şubat', 'Ocak', 'Aralık'] },
    { q: 'Bir saat 3’ü vurduğunda 3 kez çalıyor. 6’yı vurduğunda kaç kez çalar?', a: '6', o: ['3', '12', '9'] },
    { q: 'Ne kadar koşarsan koş, seni hep takip eder ama hiç yakalayamazsın. Nedir?', a: 'Gölgen', o: ['Rüzgâr', 'Ses', 'Yol'] },
    { q: 'Bir sepette 5 elma var, 3 tanesini aldın. Sende kaç elma var?', a: '3', o: ['2', '5', '8'] },
    { q: 'Sabah 4 ayaklı, öğlen 2 ayaklı, akşam 3 ayaklı olan nedir?', a: 'İnsan', o: ['Kedi', 'Kaplumbağa', 'Maymun'] }
  ];

  function grid(html, cols, size) {
    return '<div class="gtiles" style="grid-template-columns:repeat(' + cols + ',' + (size || 64) + 'px)">' + html + '</div>';
  }

  var GAMES = [
    { id: 'matrix', name: 'Hızlı Zihin Matrisi', icon: '🔢', desc: '1’den 9’a sırayla dokun.',
      start: function (root, api) {
        function round() {
          root.innerHTML = '<p class="gq">Sayılara 1’den 9’a doğru sırayla dokun.</p>' + grid('', 3, 64);
          var g = root.querySelector('.gtiles'), next = 1;
          OH.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).forEach(function (n) {
            var t = OH.el('<button class="gtile" type="button">' + n + '</button>');
            t.addEventListener('click', function () {
              if (!api.alive()) return;
              if (n === next) {
                t.classList.add('hit'); t.disabled = true; next++; api.score(1);
                if (next === 10) { api.score(5); api.info('Tur tamamlandı! Yeni tur geliyor…'); later(round, 500); }
              } else { api.score(-1); t.classList.add('miss'); later(function () { t.classList.remove('miss'); }, 240); }
            });
            g.appendChild(t);
          });
        }
        round();
      } },
    { id: 'wordchain', name: 'Kelime Zinciri Sprint', icon: '🔗', desc: 'Son harfiyle başlayan kelimeyi seç.',
      start: function (root, api) {
        function round() {
          var w = OH.pick(WORDS), last = w.slice(-1);
          var cands = WORDS.filter(function (x) { return x[0] === last && x !== w; });
          if (!cands.length) return round();
          var correct = OH.pick(cands);
          var wrongs = OH.shuffle(WORDS.filter(function (x) { return x[0] !== last; })).slice(0, 3);
          var opts = OH.shuffle([correct].concat(wrongs));
          root.innerHTML = '<p class="gq">“<b>' + w + '</b>” → “' + last.toUpperCase() + '” harfiyle başlayan kelime hangisi?</p><div class="gchoices">' +
            opts.map(function (o, i) { return '<button class="gbtn" type="button" data-o="' + i + '">' + OH.esc(o) + '</button>'; }).join('') + '</div>';
          root.querySelectorAll('[data-o]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = b.textContent === correct;
              b.classList.add(ok ? 'ok' : 'no');
              if (ok) { api.score(5); api.info('Doğru!'); later(round, 350); }
              else { api.score(-1); api.info('Doğru cevap: ' + correct); later(round, 900); }
            });
          });
        }
        round();
      } },
    { id: 'target', name: 'Refleks Hedef Avı', icon: '🎯', desc: 'Beliren hedefe hızla dokun.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">Hedefe dokun: 🎯</p><div id="tArea" style="position:relative;width:100%;height:260px;border-radius:12px;background:#0a1424;overflow:hidden;border:1px solid var(--line)"></div>';
        var area = root.querySelector('#tArea');
        function move() {
          var old = area.querySelector('button'); if (old) old.remove();
          var t = OH.el('<button class="gbtn ok" type="button" style="position:absolute;width:58px;height:58px;border-radius:50%;padding:0;font-size:22px">🎯</button>');
          t.style.left = OH.ri(4, Math.max(10, area.clientWidth - 64)) + 'px';
          t.style.top = OH.ri(4, Math.max(10, area.clientHeight - 64)) + 'px';
          t.addEventListener('click', function (e) { e.stopPropagation(); if (!api.alive()) return; api.score(3); move(); });
          area.appendChild(t);
        }
        area.addEventListener('click', function () { if (api.alive()) api.score(-1); });
        later(move, 60);
        every(function () { if (area.querySelector('button')) move(); }, 2200);
      } },
    { id: 'stroop', name: 'Stroop', icon: '🎨', desc: 'Kelimenin anlamını değil, rengini seç.',
      start: function (root, api) {
        function round() {
          var word = OH.pick(STROOP_COLORS), ink = OH.pick(STROOP_COLORS.filter(function (c) { return c[0] !== word[0]; }));
          root.innerHTML = '<p class="gq">Yazının <b>rengini</b> seç (kelimeyi değil!).</p>' +
            '<div style="font: 800 44px var(--font-display); color:' + ink[1] + '; letter-spacing:.04em">' + word[0] + '</div>' +
            '<div class="gchoices">' + STROOP_COLORS.map(function (c) {
              return '<button class="gbtn" type="button" data-c="' + c[0] + '">' + c[0] + '</button>';
            }).join('') + '</div>';
          root.querySelectorAll('[data-c]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = b.getAttribute('data-c') === ink[0];
              b.classList.add(ok ? 'ok' : 'no');
              if (ok) { api.score(5); api.info('Doğru: ' + ink[0]); } else { api.score(-1); api.info('Yanlış! Renk: ' + ink[0]); }
              later(round, ok ? 300 : 800);
            });
          });
        }
        round();
      } },
    { id: 'memory', name: 'Hafıza Kartları', icon: '🃏', desc: 'Aynı çiftleri bul.',
      start: function (root, api) {
        function round() {
          var picks = OH.shuffle(EMOJIS).slice(0, 6), deck = OH.shuffle(picks.concat(picks));
          var open = [], found = 0, lock = false;
          root.innerHTML = '<p class="gq">Kartlara dokun, aynı resimleri eşleştir.</p>' + grid('', 4, 66);
          var g = root.querySelector('.gtiles');
          deck.forEach(function (e) {
            var b = OH.el('<button class="gbtn gmem" type="button">?</button>');
            b._e = e;
            b.addEventListener('click', function () {
              if (!api.alive() || lock || b.classList.contains('open') || b.classList.contains('done')) return;
              b.textContent = e; b.classList.add('open'); open.push(b);
              if (open.length === 2) {
                var a = open[0], c = open[1]; open = [];
                if (a._e === c._e) { a.classList.add('done'); c.classList.add('done'); found++; api.score(2);
                  if (found === 6) { api.score(8); api.info('Tüm çiftler bulundu! Yeni oyun…'); later(round, 600); }
                } else { lock = true; later(function () { a.textContent = '?'; c.textContent = '?'; a.classList.remove('open'); c.classList.remove('open'); lock = false; }, 650); }
              }
            });
            g.appendChild(b);
          });
        }
        round();
      } },
    { id: 'sudoku', name: '60 sn Mini Sudoku', icon: '🧩', desc: '4x4 ızgarada boş kareyi doldur.',
      start: function (root, api) {
        function round() {
          var sol = OH.pick(SUDOKUS), blanks = OH.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]).slice(0, 4);
          var cells = sol.map(function (v, i) { return blanks.indexOf(i) >= 0 ? 0 : v; });
          var selIdx = blanks.indexOf(blanks[0]); selIdx = cells.findIndex(function (v) { return v === 0; });
          root.innerHTML = '<p class="gq">Boş kareyi seç, sonra doğru sayıya bas.</p>' + grid('', 4, 62) +
            '<div class="gchoices">' + [1, 2, 3, 4].map(function (n) { return '<button class="gbtn" type="button" data-n="' + n + '">' + n + '</button>'; }).join('') + '</div>';
          var g = root.querySelector('.gtiles');
          cells.forEach(function (v, i) {
            var b = OH.el('<button class="gtile' + (v ? '' : ' open') + '" type="button">' + (v || '·') + '</button>');
            if (!v) b.addEventListener('click', function () { selIdx = i; g.querySelectorAll('.gtile').forEach(function (x) { x.style.outline = ''; }); b.style.outline = '2px solid var(--brand)'; });
            g.appendChild(b);
          });
          root.querySelectorAll('[data-n]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              if (selIdx < 0 || cells[selIdx] !== 0) { api.info('Önce boş bir kare seç.'); return; }
              var n = +b.getAttribute('data-n');
              if (n === sol[selIdx]) {
                cells[selIdx] = n; api.score(3); api.info('Doğru!');
                later(round, 400);
              } else { api.score(-1); api.info('Yanlış sayı, tekrar dene.'); }
            });
          });
        }
        round();
      } },
    { id: 'arrows', name: 'Yön ve Ok Refleksi', icon: '➡️', desc: 'Gösterilen okun yönüne bas.',
      start: function (root, api) {
        function round() {
          var dirs = ['↑', '↓', '←', '→'], ans = OH.pick(dirs);
          root.innerHTML = '<p class="gq">Ok hangi yönü gösteriyor?</p><div style="font-size:78px;line-height:1">' + ans + '</div>' +
            '<div class="gchoices">' + dirs.map(function (d) { return '<button class="gbtn" type="button" data-d="' + d + '" style="font-size:22px">' + d + '</button>'; }).join('') + '</div>';
          root.querySelectorAll('[data-d]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = b.getAttribute('data-d') === ans;
              b.classList.add(ok ? 'ok' : 'no');
              if (ok) api.score(3); else api.score(-1);
              later(round, ok ? 200 : 500);
            });
          });
        }
        round();
      } },
    { id: 'sortnum', name: 'Sayı Sıralama', icon: '📊', desc: 'Sayılara küçükten büyüğe dokun.',
      start: function (root, api) {
        function round() {
          var set = [], n;
          while (set.length < 6) { n = OH.ri(1, 99); if (set.indexOf(n) < 0) set.push(n); }
          var sorted = set.slice().sort(function (a, b) { return a - b; }), next = 0;
          root.innerHTML = '<p class="gq">Küçükten büyüğe sırayla dokun.</p><div class="gchoices">' +
            OH.shuffle(set).map(function (v) { return '<button class="gbtn" type="button" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div>';
          root.querySelectorAll('[data-v]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive() || b.disabled) return;
              if (+b.getAttribute('data-v') === sorted[next]) { b.classList.add('ok'); b.disabled = true; next++; api.score(1);
                if (next === 6) { api.score(4); api.info('Sıralama tamam!'); later(round, 500); } }
              else { api.score(-1); b.classList.add('no'); later(function () { b.classList.remove('no'); }, 240); }
            });
          });
        }
        round();
      } },
    { id: 'oddfind', name: 'Görsel Fark Avcısı', icon: '🔍', desc: 'Farklı olanı bul.',
      start: function (root, api) {
        var bases = [['●', '○'], ['■', '□'], ['▲', '△'], ['★', '☆'], ['◆', '◇'], ['♥', '♡']];
        function round() {
          var pr = OH.pick(bases), odd = OH.ri(0, 24);
          root.innerHTML = '<p class="gq">Diğerlerinden farklı olana dokun.</p>' + grid('', 5, 54);
          var g = root.querySelector('.gtiles');
          for (var i = 0; i < 25; i++) {
            (function (i) {
              var b = OH.el('<button class="gtile" type="button" style="font-size:20px">' + (i === odd ? pr[1] : pr[0]) + '</button>');
              b.addEventListener('click', function () {
                if (!api.alive()) return;
                if (i === odd) { api.score(4); api.info('Bulundu!'); later(round, 250); }
                else { api.score(-1); b.classList.add('miss'); later(function () { b.classList.remove('miss'); }, 200); }
              });
              g.appendChild(b);
            })(i);
          }
        }
        round();
      } },
    { id: 'rhythm', name: 'Ritim Tuşu', icon: '🥁', desc: 'İşaret alana gelince vur.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">İşaret yeşil alana gelince <b>VUR</b>!</p>' +
          '<div style="position:relative;width:100%;max-width:420px;height:36px;border-radius:18px;background:#0a1424;border:1px solid var(--line)">' +
          '<div style="position:absolute;top:0;bottom:0;left:55%;width:20%;background:rgba(63,214,143,.3);border-left:2px solid var(--mint);border-right:2px solid var(--mint)"></div>' +
          '<div id="rMark" style="position:absolute;top:4px;width:24px;height:24px;border-radius:50%;background:var(--amber)"></div></div>' +
          '<button class="gbtn ok" id="rHit" type="button">VUR (Boşluk)</button>';
        var mark = root.querySelector('#rMark'), pos = 0, dir = 1, zone = [55, 75], speed = 1.6;
        every(function () { pos += dir * speed; if (pos > 100) { pos = 100; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } mark.style.left = 'calc(' + pos + '% - 12px)'; }, 16);
        function hit() {
          if (!api.alive()) return;
          if (pos >= zone[0] && pos <= zone[1]) {
            api.score(5); api.info('Tam isabet!');
            zone[0] = OH.ri(5, 70); zone[1] = zone[0] + 20; speed = Math.min(3.2, speed + 0.15);
            var z = root.querySelector('div[style*="left:55%"]'); if (z) z.outerHTML = '';
            // yeni bölgeyi sade tutmak için işaret alanı yeniden çizilir
            later(function () { restartZone(); }, 0);
          } else { api.score(-1); api.info('Kaçtı! Doğru anı bekle.'); }
        }
        function restartZone() {
          var track = mark.parentNode;
          var old = track.querySelector('.rz'); if (old) old.remove();
          var z = OH.el('<div class="rz" style="position:absolute;top:0;bottom:0;left:' + zone[0] + '%;width:' + (zone[1] - zone[0]) + '%;background:rgba(63,214,143,.3);border-left:2px solid var(--mint);border-right:2px solid var(--mint)"></div>');
          track.insertBefore(z, mark);
        }
        root.querySelector('#rHit').addEventListener('click', hit);
        onKey(function (e) { if (e.code === 'Space') { e.preventDefault(); hit(); } });
        later(restartZone, 30);
      } },
    { id: 'tower', name: 'Kule Dengeleme', icon: '🏗️', desc: 'Bloğu üst üste diz.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">Bloğun altındakiyle örtüşmesi için <b>YERLEŞTİR</b>’e bas.</p>' +
          '<div id="tStack" style="position:relative;width:100%;max-width:440px;height:230px;border-radius:12px;background:#0a1424;border:1px solid var(--line);overflow:hidden"></div>' +
          '<button class="gbtn ok" id="tDrop" type="button">YERLEŞTİR (Boşluk)</button>';
        var stackEl = root.querySelector('#tStack'), block = null, pos = 0, dir = 1, prevCenter = 50, height = 0;
        function newBlock() {
          height++;
          pos = OH.ri(10, 30); dir = 1;
          block = OH.el('<div style="position:absolute;bottom:' + Math.min(height * 24, 200) + 'px;width:64px;height:20px;border-radius:5px;background:' + (height % 2 ? 'var(--brand)' : 'var(--mint)') + '"></div>');
          stackEl.appendChild(block);
        }
        every(function () { if (!block) return; pos += dir * 1.2; if (pos > 82) { pos = 82; dir = -1; } if (pos < 4) { pos = 4; dir = 1; } block.style.left = pos + '%'; }, 16);
        function drop() {
          if (!api.alive() || !block) return;
          var c = pos + (64 / stackEl.clientWidth * 100) / 2;
          if (Math.abs(c - prevCenter) <= 13) { api.score(4); prevCenter = c; api.info('Dengede! Yükseklik: ' + height); block = null; later(newBlock, 200); }
          else {
            api.score(-1); api.info('Kule devrildi! Yeni kule başlıyor.');
            stackEl.innerHTML = ''; height = 0; prevCenter = 50; block = null; later(newBlock, 250);
          }
        }
        root.querySelector('#tDrop').addEventListener('click', drop);
        onKey(function (e) { if (e.code === 'Space') { e.preventDefault(); drop(); } });
        later(newBlock, 100);
      } },
    { id: 'maze', name: 'Labirent', icon: '🌀', desc: 'Ok tuşlarıyla çıkışa ulaş.',
      start: function (root, api) {
        var mi = 0;
        function round() {
          var map = MAZES[mi % MAZES.length].map(function (r) { return r.split(''); });
          var pr = 0, pc = 0;
          map.forEach(function (row, r) { row.forEach(function (ch, c) { if (ch === 'S') { pr = r; pc = c; } }); });
          function draw() {
            root.innerHTML = '<p class="gq">Ok tuşları veya düğmelerle <b>G</b> çıkışına ulaş. (Labirent ' + ((mi % MAZES.length) + 1) + '/' + MAZES.length + ')</p>' +
              grid('', 9, 32) +
              '<div class="gchoices"><button class="gbtn" data-mv="u" type="button">↑</button><button class="gbtn" data-mv="l" type="button">←</button><button class="gbtn" data-mv="d" type="button">↓</button><button class="gbtn" data-mv="r" type="button">→</button></div>';
            var g = root.querySelector('.gtiles');
            map.forEach(function (row) {
              row.forEach(function (ch) {
                g.appendChild(OH.el('<div class="gtile" style="min-width:32px;min-height:32px;font-size:13px;border-radius:6px;cursor:default;background:' + (ch === '#' ? '#1b2a47' : '#0a1424') + '">' + (ch === 'S' ? '🙂' : ch === 'G' ? '🏁' : '') + '</div>'));
              });
            });
            root.querySelectorAll('[data-mv]').forEach(function (b) { b.addEventListener('click', function () { move(b.getAttribute('data-mv')); }); });
          }
          function move(d) {
            if (!api.alive()) return;
            var nr = pr, nc = pc;
            if (d === 'u') nr--; if (d === 'd') nr++; if (d === 'l') nc--; if (d === 'r') nc++;
            if (map[nr] && map[nr][nc] && map[nr][nc] !== '#') {
              if (map[nr][nc] === 'G') { api.score(8); api.info('Çıkışa ulaştın! Sonraki labirent…'); mi++; later(round, 400); return; }
              map[pr][pc] = '.'; pr = nr; pc = nc; map[pr][pc] = 'S'; draw();
            }
          }
          draw();
          if (!round._key) {
            round._key = true;
            onKey(function (e) {
              var k = e.key;
              if (k === 'ArrowUp') { e.preventDefault(); move('u'); }
              else if (k === 'ArrowDown') { e.preventDefault(); move('d'); }
              else if (k === 'ArrowLeft') { e.preventDefault(); move('l'); }
              else if (k === 'ArrowRight') { e.preventDefault(); move('r'); }
            });
          }
        }
        round();
      } },
    { id: 'lock', name: 'Mantık Kilidi', icon: '🔐', desc: 'Dizinin kuralını bul.',
      start: function (root, api) {
        function round() {
          var kind = OH.ri(1, 3), seq = [], ans = 0, i;
          if (kind === 1) { var a = OH.ri(1, 9), d = OH.ri(2, 7); for (i = 0; i < 4; i++) seq.push(a + i * d); ans = a + 4 * d; }
          else if (kind === 2) { var b = OH.ri(2, 4), r = OH.ri(2, 3); for (i = 0; i < 4; i++) seq.push(b * Math.pow(r, i)); ans = b * Math.pow(r, 4); }
          else { var s = OH.ri(2, 6), st = OH.ri(1, 3); for (i = 0; i < 4; i++) seq.push(Math.pow(s + i * st, 2)); ans = Math.pow(s + 4 * st, 2); }
          var wrongs = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 5].filter(function (x) { return x > 0 && x !== ans; });
          var opts = OH.shuffle([ans].concat(wrongs.slice(0, 3)));
          root.innerHTML = '<p class="gq">Dizinin kuralına göre “?” yerine ne gelmeli?<br><b class="mono">' + seq.join(', ') + ', ?</b></p>' +
            '<div class="gchoices">' + opts.map(function (o) { return '<button class="gbtn" type="button" data-v="' + o + '">' + o + '</button>'; }).join('') + '</div>';
          root.querySelectorAll('[data-v]').forEach(function (b2) {
            b2.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = +b2.getAttribute('data-v') === ans;
              b2.classList.add(ok ? 'ok' : 'no');
              if (ok) { api.score(5); api.info('Doğru! Cevap ' + ans); } else { api.score(-1); api.info('Yanlış! Doğru cevap: ' + ans); }
              later(round, ok ? 300 : 900);
            });
          });
        }
        round();
      } },
    { id: 'meteor', name: 'Meteor Kaçış', icon: '☄️', desc: 'Meteorlardan kaç.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">Ok tuşlarıyla ya da düğmelerle hareket et, meteorlara çarpma!</p>' +
          '<canvas id="mCv" width="420" height="260"></canvas>' +
          '<div class="gchoices"><button class="gbtn" data-mv="l" type="button">←</button><button class="gbtn" data-mv="r" type="button">→</button></div>';
        var cv = root.querySelector('#mCv'), ctx = cv.getContext('2d');
        var px = 200, pw = 28, hit = false, rocks = [], t = 0, spawn = 0;
        var moveDir = 0;
        root.querySelectorAll('[data-mv]').forEach(function (b) {
          b.addEventListener('mousedown', function () { moveDir = b.getAttribute('data-mv') === 'l' ? -1 : 1; });
          b.addEventListener('mouseup', function () { moveDir = 0; });
          b.addEventListener('touchstart', function (e) { e.preventDefault(); moveDir = b.getAttribute('data-mv') === 'l' ? -1 : 1; }, { passive: false });
          b.addEventListener('touchend', function () { moveDir = 0; });
        });
        onKey(function (e) { if (e.key === 'ArrowLeft') { px = Math.max(0, px - 30); e.preventDefault(); } else if (e.key === 'ArrowRight') { px = Math.min(cv.width - pw, px + 30); e.preventDefault(); } });
        function loop() {
          if (!api.alive()) return;
          t++;
          px = OH.clamp(px + moveDir * 4, 0, cv.width - pw);
          spawn++;
          if (spawn % 28 === 0) rocks.push({ x: OH.ri(0, cv.width - 18), y: -20, v: 1.6 + Math.random() * 1.8 });
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#0a1424'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#3fd68f';
          ctx.beginPath(); ctx.moveTo(px, cv.height - 10); ctx.lineTo(px + pw, cv.height - 10); ctx.lineTo(px + pw / 2, cv.height - 34); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f58a3c';
          rocks.forEach(function (r) { ctx.beginPath(); ctx.arc(r.x + 9, r.y, 9, 0, Math.PI * 2); ctx.fill(); });
          for (var i = rocks.length - 1; i >= 0; i--) {
            var r = rocks[i]; r.y += r.v;
            if (r.y > cv.height - 36 && r.x + 18 > px && r.x < px + pw) {
              rocks.splice(i, 1); api.score(-2); api.info('Çarpışma! Dikkat et.');
              if (t > 0) { px = 200; }
              continue;
            }
            if (r.y > cv.height) { rocks.splice(i, 1); api.score(1); t = 0; }
          }
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
      } },
    { id: 'letters', name: 'Harf Yağmuru', icon: '🔤', desc: 'Hedef harfi yakala.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">Yağan harflerden yalnızca <b id="lTarget">A</b> harfini yakala!</p>' +
          '<div id="lField" style="position:relative;width:100%;height:250px;border-radius:12px;background:#0a1424;border:1px solid var(--line);overflow:hidden"></div>';
        var field = root.querySelector('#lField'), targetEl = root.querySelector('#lTarget');
        var target = null, drops = [];
        function newTarget() { target = 'ABCDEFGHKLNRSİTÜY'.charAt(OH.ri(0, 16)); targetEl.textContent = target; }
        newTarget();
        every(function () {
          if (!api.alive()) return;
          var pool = 'ABCDEFGHKLNRSİTÜY'.split(''), ch = Math.random() < 0.35 ? target : OH.pick(pool);
          var el = OH.el('<button class="gbtn" type="button" style="position:absolute;width:38px;height:38px;padding:0;font-size:17px">' + ch + '</button>');
          var x = OH.ri(4, Math.max(10, field.clientWidth - 44));
          el.style.left = x + 'px'; el.style.top = '-40px';
          el.dataset.ch = ch;
          el.addEventListener('click', function () {
            if (!api.alive()) return;
            if (ch === target) { api.score(3); drop.el.remove(); newTarget(); }
            else { api.score(-1); api.info('Bu hedef harf değil: ' + ch); }
          });
          var drop = { el: el, y: -40, v: 1.2 + Math.random() * 0.9 };
          drops.push(drop);
          field.appendChild(el);
        }, 620);
        every(function () {
          for (var i = drops.length - 1; i >= 0; i--) {
            var d = drops[i]; d.y += d.v; d.el.style.top = d.y + 'px';
            if (d.y > field.clientHeight) { d.el.remove(); drops.splice(i, 1); }
          }
        }, 50);
      } },
    { id: 'sequence', name: 'Dizi Tamamlama', icon: '🔠', desc: 'Sırayı tamamla.',
      start: function (root, api) {
        var ALPHA = 'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
        var DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
        function round() {
          var kind = OH.ri(1, 3), seq = [], ans = '';
          if (kind === 1) {
            var s = OH.ri(0, ALPHA.length - 6), step = OH.pick([1, 2]);
            for (var i = 0; i < 4; i++) seq.push(ALPHA[s + i * step]);
            ans = ALPHA[s + 4 * step] || ALPHA[0];
          } else if (kind === 2) {
            var d = OH.ri(0, 3); for (var j = 0; j < 4; j++) seq.push(DAYS[(d + j) % 7]); ans = DAYS[(d + 4) % 7];
          } else {
            var n = OH.ri(3, 9); for (var k = 0; k < 4; k++) seq.push(2 * (n + k)); ans = 2 * (n + 4) + '';
          }
          var all = kind === 1 ? ALPHA : (kind === 2 ? DAYS : '0123456789'.split('').map(function (x, i2) { return String(2 * (n + i2)); }));
          var pool = (kind === 3) ? ['0', '2', '4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24', '26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50'] : all;
          var wrongs = OH.shuffle(pool.filter(function (x) { return String(x) !== String(ans); })).slice(0, 3);
          var opts = OH.shuffle([String(ans)].concat(wrongs.map(String)));
          root.innerHTML = '<p class="gq">Sırayı tamamla:<br><b>' + seq.map(OH.esc).join(', ') + ', ?</b></p>' +
            '<div class="gchoices">' + opts.map(function (o) { return '<button class="gbtn" type="button" data-v="' + OH.esc(o) + '">' + OH.esc(o) + '</button>'; }).join('') + '</div>';
          root.querySelectorAll('[data-v]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = b.getAttribute('data-v') === String(ans);
              b.classList.add(ok ? 'ok' : 'no');
              if (ok) api.score(4); else api.score(-1);
              later(round, ok ? 300 : 800);
            });
          });
        }
        round();
      } },
    { id: 'duel', name: 'Toplama-Çıkarma Düellosu', icon: '➕', desc: '60 saniyede en çok doğruyu yap.',
      start: function (root, api) {
        var endAt = Date.now() + 60000, done = false;
        root.innerHTML = '<p class="gq" id="dQ">Hazırlan…</p><div class="gchoices" id="dOpts"></div>';
        every(function () {
          if (!api.alive()) return;
          var left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
          api.info('Kalan: ' + left + ' sn');
          if (left <= 0 && !done) { done = true; root.innerHTML = '<p class="gq">Süre doldu! Skorun kaydedildi.</p>'; api.score(5); }
        }, 500);
        function round() {
          if (done) return;
          var a = OH.ri(10, 60), b = OH.ri(2, 30), plus = Math.random() < 0.5;
          if (!plus && b > a) { var t = a; a = b; b = t; }
          var ans = plus ? a + b : a - b;
          var wrongs = [ans + 1, ans - 1, ans + 10, ans - 10].filter(function (x) { return x >= 0 && x !== ans; });
          var opts = OH.shuffle([ans].concat(wrongs.slice(0, 3)));
          root.querySelector('#dQ').innerHTML = '&nbsp;' + a + ' ' + (plus ? '+' : '−') + ' ' + b + ' = ?';
          var box = root.querySelector('#dOpts'); box.innerHTML = '';
          opts.forEach(function (o) {
            var b2 = OH.el('<button class="gbtn" type="button">' + o + '</button>');
            b2.addEventListener('click', function () {
              if (done || !api.alive()) return;
              if (o === ans) { api.score(2); round(); } else { api.score(-1); b2.classList.add('no'); }
            });
            box.appendChild(b2);
          });
        }
        later(round, 300);
      } },
    { id: 'focusring', name: 'Odak Çemberi', icon: '⭕', desc: 'Halkaya girdiği an bas.',
      start: function (root, api) {
        root.innerHTML = '<p class="gq">Çember iç halkaya girdiği anda <b>BAS</b>.</p>' +
          '<div style="position:relative;width:220px;height:220px;display:grid;place-items:center">' +
          '<div style="position:absolute;width:120px;height:120px;border-radius:50%;border:2px dashed var(--mint)"></div>' +
          '<div id="fCircle" style="width:40px;height:40px;border-radius:50%;background:var(--brand);transition:transform .04s linear"></div></div>' +
          '<button class="gbtn ok" id="fHit" type="button">BAS (Boşluk)</button>';
        var c = root.querySelector('#fCircle'), scale = 3, dir = -1, running = true;
        every(function () { scale += dir * 0.035; if (scale <= 0.45) { scale = 0.45; dir = 1; } if (scale >= 3) { scale = 3; dir = -1; } c.style.transform = 'scale(' + scale + ')'; }, 30);
        function press() {
          if (!api.alive() || !running) return;
          if (scale > 0.5 && scale < 0.8) { api.score(5); api.info('Tam zamanında!'); }
          else { api.score(-1); api.info('Kaçırdın, tekrar dene.'); }
        }
        root.querySelector('#fHit').addEventListener('click', press);
        onKey(function (e) { if (e.code === 'Space') { e.preventDefault(); press(); } });
      } },
    { id: 'dots', name: 'Nokta Birleştirme', icon: '🔗', desc: 'Noktaları sırayla birleştir.',
      start: function (root, api) {
        function round() {
          var n = 9, nums = OH.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), next = 1;
          root.innerHTML = '<p class="gq">1’den 9’a sırayla noktalara bas.</p>' + grid('', 3, 70);
          var g = root.querySelector('.gtiles');
          nums.forEach(function (v) {
            var b = OH.el('<button class="gtile" type="button">' + v + '</button>');
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              if (v === next) { b.classList.add('hit'); b.disabled = true; next++; api.score(1);
                if (next === 10) { api.score(5); api.info('Tüm noktalar birleşti!'); later(round, 450); } }
              else { api.score(-1); b.classList.add('miss'); later(function () { b.classList.remove('miss'); }, 200); }
            });
            g.appendChild(b);
          });
        }
        round();
      } },
    { id: 'riddle', name: 'Günün Bilmecesi', icon: '🧠', desc: 'Bugünün bilmecesini çöz.',
      start: function (root, api) {
        var dayIndex = Math.floor(Date.now() / 86400000) % RIDDLES.length;
        var idx = dayIndex, solved = {};
        function round() {
          var r = RIDDLES[idx % RIDDLES.length];
          var opts = OH.shuffle([r.a].concat(r.o));
          root.innerHTML = '<p class="gq">🧠 ' + OH.esc(r.q) + '</p><div class="gchoices">' +
            opts.map(function (o) { return '<button class="gbtn" type="button" data-v="' + OH.esc(o) + '">' + OH.esc(o) + '</button>'; }).join('') + '</div>' +
            '<p class="muted small">Günün bilmecesi: ' + ((idx % RIDDLES.length) + 1) + ' / ' + RIDDLES.length + '</p>';
          root.querySelectorAll('[data-v]').forEach(function (b) {
            b.addEventListener('click', function () {
              if (!api.alive()) return;
              var ok = b.getAttribute('data-v') === r.a;
              b.classList.add(ok ? 'ok' : 'no');
              if (ok) {
                if (!solved[idx]) { api.score(10); solved[idx] = true; }
                api.info('Doğru! Cevap: ' + r.a);
                later(function () { idx++; round(); }, 900);
              } else { api.score(-1); api.info('Yanlış, tekrar dene.'); }
            });
          });
        }
        round();
      } }
  ];

  /* ============================================================
     OTURUM YÖNETİMİ
     ============================================================ */
  function gameById(id) { return GAMES.find(function (g) { return g.id === id; }) || GAMES[0]; }

  function openStage(gameId) {
    closeStage();
    clearAll();
    var g = gameById(gameId);
    session.gameId = g.id;
    var back = OH.el(
      '<div class="stage-back" id="stageBack">' +
        '<div class="stage" role="dialog" aria-modal="true" aria-label="' + OH.esc(g.name) + '">' +
          '<div class="stage-head"><h3 id="stageTitle">' + g.icon + ' ' + OH.esc(g.name) + '</h3>' +
            '<span class="stage-clock" id="stageClock">' + fmt(session.left) + '</span>' +
            '<button class="btn btn-sm" id="stageSwitch" type="button">Oyun Değiştir</button>' +
            '<button class="btn btn-sm btn-danger" id="stageQuit" type="button">Bitir</button></div>' +
          '<div class="gstat"><span>Skor: <b id="stageScore">' + session.score + '</b></span><span id="stageInfo"></span></div>' +
          '<div class="game-area" id="gameArea" style="margin-top:10px"></div>' +
          '<div class="stage-foot"><span class="muted small">' + OH.esc(g.desc) + '</span><span class="muted small">Oturum: en fazla 5 dk</span></div>' +
        '</div>' +
      '</div>');
    document.body.appendChild(back);
    back.querySelector('#stageQuit').addEventListener('click', function () { endSession(false); });
    back.querySelector('#stageSwitch').addEventListener('click', function () {
      var i = GAMES.findIndex(function (x) { return x.id === session.gameId; });
      openStage(GAMES[(i + 1) % GAMES.length].id);
    });
    var root = back.querySelector('#gameArea');
    try { g.start(root, api); } catch (e) { console.error('Oyun hatası:', g.id, e); root.innerHTML = '<p class="gq">Bu oyun yüklenemedi.</p>'; }
  }
  function closeStage() { var s = $('stageBack'); if (s) s.remove(); }

  function startSession(gameId) {
    if (session && session.active) { openStage(gameId); return; }
    if (OH.isBanned()) { OH.toast('Yasaklama süresi boyunca oyun açılamaz.', 'bad'); return; }
    if (!OH.spendCredit()) {
      OH.toast('Oyun Mola Kredisi yok. Kredi ancak ders çalışarak (rutin, doğru soru, odak) kazanılır.', 'warn');
      return;
    }
    session = { left: SESSION_SECONDS, active: true, score: 0, gameId: gameId, timer: null };
    session.timer = setInterval(tickSession, 1000);
    openStage(gameId);
    render();
    OH.toast('Oyun oturumu başladı: 05:00. Süre bitince kapanır.', 'good');
  }

  function tickSession() {
    if (!session || !session.active) return;
    session.left -= 1;
    try { OH.state.gameSecondsToday = Math.min(1800, (OH.state.gameSecondsToday || 0) + 1); } catch (e) {}
    var c = $('stageClock'); if (c) c.textContent = fmt(session.left);
    var sc = $('gameClock'); if (sc) sc.textContent = fmt(session.left);
    if (session.left <= 0) endSession(true);
  }

  function endSession(timeUp) {
    if (!session) return;
    session.active = false;
    try { OH.save(); } catch (e) {}
    if (session.timer) clearInterval(session.timer);
    clearAll(); closeStage();
    var score = session.score;
    session = null;
    render();
    if (timeUp) {
      OH.openModal({
        title: '⏰ Süre doldu!',
        bodyHtml: '<p>5 dakikalık oyun molası bitti. Skorun: <b>' + score + '</b>.</p><p class="muted">Şimdi derse dönme zamanı. Kredi kazanmanın yolu soru çözmekten geçiyor.</p>',
        footHtml: '<button class="btn" data-close type="button">Kapat</button><button class="btn btn-primary" id="toStudy" type="button">Ders çalışmaya başla →</button>',
        onMount: function (m) {
          m.querySelector('#toStudy').addEventListener('click', function () { OH.closeModal(); if (window.OHApp) OHApp.go('questions'); });
        }
      });
    } else {
      OH.toast('Oyun oturumu kapatıldı. Kalan süre yandı.', 'info');
    }
  }

  /* ---------------- ekran ---------------- */
  function render() {
    var grid = $('gameGrid');
    if (grid) {
      grid.innerHTML = '';
      GAMES.forEach(function (g) {
        var best = G.best[g.id] || 0;
        var card = OH.el('<button class="game-card" type="button" data-game="' + g.id + '"><span class="gi">' + g.icon + '</span><b>' + OH.esc(g.name) + '</b><span>' + OH.esc(g.desc) + '</span>' +
          (best ? '<span class="best">En iyi skor: ' + best + '</span>' : '<span class="best">Henüz oynanmadı</span>') + '</button>');
        card.addEventListener('click', function () { startSession(g.id); });
        grid.appendChild(card);
      });
    }
    var clock = $('gameClock');
    if (clock) clock.textContent = fmt(session && session.active ? session.left : SESSION_SECONDS);
    var note = $('gameCreditNote');
    if (note) note.textContent = 'Kredi: ' + OH.state.credits + ' · oturum 1 kredi · günlük krediden kalan hak: ' + (OH.DAILY_CREDIT_CAP - OH.state.earnedCreditsToday) + '/' + OH.DAILY_CREDIT_CAP;
    var sb = $('gameStart');
    if (sb) sb.textContent = (session && session.active) ? 'Oturum açık — oyuna dön' : 'Oturumu Başlat (1 kredi)';
  }

  function init() {
    var sb = $('gameStart');
    if (sb && !sb._bound) {
      sb._bound = true;
      sb.addEventListener('click', function () {
        if (session && session.active) { openStage(session.gameId); return; }
        startSession(GAMES[0].id);
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && session && session.active) { endSession(false); }
    });
    render();
  }

  window.OHGames = { init: init, render: render, GAMES: GAMES, SESSION_SECONDS: SESSION_SECONDS };
})();
