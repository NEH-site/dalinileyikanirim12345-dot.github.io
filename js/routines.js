/* ============================================================
   ÖĞRENCİ HAYATI — Bugün ekranı (rutinler) + Odak sayacı + Koçluk
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;

  /* ---------------- KOÇ MESAJLARI ---------------- */
  var COACH = {
    motive: {
      name: 'Motive Edici Koç',
      sub: 'Seni cesaretlendirir',
      lines: [
        'Bugün küçük bir adım da olsa at; yarının seni bunun için teşekkür eder.',
        'Bir rutini tamamlamak, on tanesini planlamaktan daha değerlidir. İlkini seç ve başla.',
        'Zorlandığın yerde durma, sadece 10 dakika daha dene. Beynin de ısınır.',
        'Doğru sayın arttıkça rütben yükselir. Bugünkü hedefin bir sonraki rütbe olabilir.',
        'Her yanlış cevap, doğru cevaba giden bir basamaktır. Soru çözmeyi bırakma.'
      ]
    },
    disiplin: {
      name: 'Disiplinli Koç',
      sub: 'Kuralı hatırlatır, bahane kabul etmez',
      lines: [
        'Önce iş, sonra mola. Rutinler bitmeden oyun yok.',
        'Telefonu masadan kaldır. 15 dakikalık sayaç seni bekliyor.',
        'Bugünkü işini yarına bırakırsan yarın iki katı olur. Şimdi başla.',
        'Bir gün çalışmamak seriyi sıfırlar. Serini koru.',
        'Bahane değil, kayıt tut. Çözmediğin soru, çözemediğin sorudur.'
      ]
    },
    plan: {
      name: 'Planlayıcı Koç',
      sub: 'Gününü sıraya koyar',
      lines: [
        'Önce zor ders, sonra kolay ders. Yorgunken kolay olanı bitirirsin.',
        'Gününü 3 blok yap: 25 dk çalış, 5 dk mola. Üç blok bir rutini tamamlar.',
        'Bir derse 20 soru, digerine 10 soru. Az ama düzenli çözüm her gün kazandırır.',
        'Yanlışlarını ayrı bir deftere yaz; hafta sonu sadece onları tekrar et.',
        'Aynı saatte başlamak, iradeyi beklemeden çalışmanı sağlar. Saatini kur.'
      ]
    },
    lgs: {
      name: 'LGS Sınav Koçu',
      sub: 'Sınav odaklı çalıştırır',
      lines: [
        'LGS’de yeni nesil sorular okuma ve yorum ister. Her gün en az 5 uzun soru çöz.',
        'Sözel derslerde paragraf, sayısal derslerde işlem hızı belirleyicidir. İkisini de ihmal etme.',
        'Deneme sonrası yanlışlarını konuya göre ayır; aynı hatayı iki kez yapma.',
        'Sınavda yapamadığın soruyu işaretle ve geç. Zaman yönetimi puan getirir.',
        'İnkılap, Din ve İngilizce netleri kolay yükselir: her gün 10 soru yeterli.'
      ]
    }
  };

  var focusTimer = null;
  var focusLeft = 15 * 60;
  var focusRunning = false;
  var focusActive = false;

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  /* ---------------- BUGÜN ekranı ---------------- */
  function renderHome() {
    var st = OH.state;
    var p = OH.routineProgress();
    var d = new Date();
    var days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    var months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

    var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = v; };
    set('homeDate', days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear());
    set('homeGreeting', 'Günaydın, ' + (st.profile.name || 'Öğrenci') + '. Bugün ne çalışacağım?');
    set('homeRoutinesDone', p.done + '/' + p.total);
    set('homeTarget', st.todayAnswered);
    set('homeMinutes', st.todayMinutes);
    set('homeStreak', st.streak);
    set('ringPct', '%' + p.pct);
    var ring = document.getElementById('ringFg');
    if (ring) ring.style.strokeDashoffset = String(326.7 * (1 - p.pct / 100));
    set('stTodayPoints', st.todayPoints);
    set('stTodayAnswered', st.todayAnswered);
    set('stTodayCorrect', st.todayCorrect);
    set('stAccuracy', '%' + (st.todayAnswered ? Math.round(st.todayCorrect / st.todayAnswered * 100) : 0));

    /* rutin listesi */
    var ul = document.getElementById('routineList');
    if (ul) {
      ul.innerHTML = '';
      if (!st.routines.length) {
        ul.appendChild(OH.el('<li class="empty" style="padding:14px">Rutin yok. Aşağıdan yeni bir çalışma rutini ekle.</li>'));
      }
      st.routines.forEach(function (r) {
        var li = OH.el(
          '<li class="routine' + (r.done ? ' done' : '') + '" data-id="' + OH.esc(r.id) + '" role="checkbox" aria-checked="' + (r.done ? 'true' : 'false') + '" tabindex="0">' +
            '<span class="box" aria-hidden="true">✓</span>' +
            '<span class="rtitle">' + OH.esc(r.title) + '</span>' +
            '<span class="rpts">+10 puan · +1 kredi</span>' +
            (r.builtin ? '' : '<button class="rdel" type="button" aria-label="Rutini sil" title="Rutini sil">✕</button>') +
          '</li>');
        li.addEventListener('click', function (e) {
          if (e.target.closest('.rdel')) { OH.removeRoutine(r.id); renderHome(); return; }
          OH.markRoutine(r.id); renderHome();
        });
        li.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); OH.markRoutine(r.id); renderHome(); }
        });
        ul.appendChild(li);
      });
    }
    var bar = document.getElementById('routineBar');
    if (bar) bar.style.width = p.pct + '%';

    /* öneri */
    var sug = document.getElementById('homeSuggestion');
    if (sug) {
      var remaining = st.routines.filter(function (r) { return !r.done; });
      var msg;
      if (!remaining.length) {
        msg = 'Bugünkü tüm rutinlerini bitirdin. İstersen bir odak oturumu daha aç ya da kazandığın krediyle kısa bir oyun molası ver.';
      } else if (!st.todayAnswered) {
        msg = 'Sıradaki adım: <b>' + OH.esc(remaining[0].title) + '</b>. Soru motorundan başlayabilirsin.';
      } else {
        msg = 'Kalan rutinin: <b>' + OH.esc(remaining[0].title) + '</b>. ' + (st.todayAnswered < 20 ? 'Bugün ' + st.todayAnswered + ' soru çözdün; 20 soruya ' + (20 - st.todayAnswered) + ' kaldı.' : 'Bugün ' + st.todayAnswered + ' soru çözdün, iyi gidiyorsun.');
      }
      sug.innerHTML = msg;
    }

    /* son 7 gün */
    var week = document.getElementById('homeWeek');
    if (week) {
      week.innerHTML = '';
      var labels = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];
      var max = 10;
      for (var i = 6; i >= 0; i--) {
        var day = OH.dayOffset(-i);
        var k = OH.todayKey(day);
        var v = st.daily[k] || 0;
        if (v > max) max = v;
      }
      for (var j = 6; j >= 0; j--) {
        var dd = OH.dayOffset(-j);
        var kk = OH.todayKey(dd);
        var vv = st.daily[kk] || 0;
        var h = Math.max(6, Math.round(vv / max * 96));
        var isToday = j === 0;
        week.appendChild(OH.el(
          '<div class="day"><div class="col' + (vv ? ' has' : '') + '" style="height:' + h + 'px">' +
          (vv ? '<span>' + vv + '</span>' : '') + '</div><label>' + (isToday ? 'Bugün' : days[dd.getDay()].slice(0, 3)) + '</label></div>'));
      }
    }
  }

  function initHome() {
    var form = document.getElementById('routineForm');
    if (form && !form._bound) {
      form._bound = true;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('routineInput');
        if (!inp || !inp.value.trim()) { OH.toast('Rutin adı yazmalısın.', 'warn'); return; }
        OH.addRoutine(inp.value);
        inp.value = '';
        renderHome();
        OH.toast('Yeni rutin eklendi.', 'good');
      });
    }
    var reset = document.getElementById('routineReset');
    if (reset && !reset._bound) {
      reset._bound = true;
      reset.addEventListener('click', function () {
        OH.openModal({
          title: 'Rutinleri sıfırla',
          bodyHtml: '<p>Bugünkü tüm rutinlerin işaretleri kaldırılacak. Kazandığın puan ve krediler silinmez.</p><p class="muted small">Emin misin?</p>',
          footHtml: '<button class="btn" data-close type="button">Vazgeç</button><button class="btn btn-danger" id="confirmReset" type="button">Rutinleri sıfırla</button>',
          onMount: function (m) {
            m.querySelector('#confirmReset').addEventListener('click', function () {
              OH.resetRoutines(); OH.closeModal(); renderHome(); OH.toast('Rutinler sıfırlandı.', 'info');
            });
          }
        });
      });
    }
  }

  /* ---------------- ODAK SAYACI ---------------- */
  function renderFocus() {
    var st = OH.state;
    var t = document.getElementById('focusTimer');
    if (t) { t.textContent = fmt(focusLeft); t.classList.toggle('running', focusRunning); }
    var bar = document.getElementById('focusBar');
    if (bar) bar.style.width = (100 - Math.round(focusLeft / (15 * 60) * 100)) + '%';
    var s1 = document.getElementById('focusSessions'); if (s1) s1.textContent = st.focusSessions;
    var s2 = document.getElementById('focusTotal'); if (s2) s2.textContent = st.focusMinutes;
    var start = document.getElementById('focusStart');
    var pause = document.getElementById('focusPause');
    var cancel = document.getElementById('focusCancel');
    if (start) { start.disabled = focusRunning || focusActive; start.textContent = focusActive ? 'Devam ediyor' : 'Başlat'; }
    if (pause) { pause.disabled = !focusRunning; pause.textContent = focusRunning ? 'Duraklat' : 'Duraklat'; }
    if (cancel) { cancel.disabled = !focusActive; }
  }

  function tickFocus() {
    if (!focusRunning) return;
    focusLeft -= 1;
    renderFocus();
    if (focusLeft <= 0) { completeFocus(); }
  }

  function startFocus() {
    if (focusRunning) return;
    if (OH.isBanned()) { OH.toast('Yasaklama süresi boyunca odak açılamaz.', 'bad'); return; }
    focusActive = true; focusRunning = true;
    if (!focusTimer) focusTimer = setInterval(tickFocus, 1000);
    setFocusStatus('Odak başladı. Telefona bakma, sadece derse dön.');
    renderFocus();
  }
  function pauseFocus() {
    if (!focusRunning) return;
    focusRunning = false;
    setFocusStatus('Sayaç duraklatıldı. Hazır olunca “Başlat” de.');
    renderFocus();
  }
  function cancelFocus() {
    focusRunning = false; focusActive = false; focusLeft = 15 * 60;
    if (focusTimer) { clearInterval(focusTimer); focusTimer = null; }
    setFocusStatus('Sayaç sıfırlandı. Bu oturumdan puan kazanılmadı.');
    renderFocus();
  }
  function completeFocus() {
    focusRunning = false; focusActive = false; focusLeft = 15 * 60;
    if (focusTimer) { clearInterval(focusTimer); focusTimer = null; }
    var st = OH.state;
    st.focusSessions += 1; st.focusMinutes += 15; st.todayMinutes += 15;
    OH.addPoints(20, '15 dk odak');
    OH.addCredit(1, 'odak oturumu');
    setFocusStatus('Tebrikler! 15 dakikalık odak tamamlandı. +20 puan ve +1 oyun molası kredisi kazandın.');
    renderFocus();
    if (window.OHHome && OHHome.renderHome) OHHome.renderHome();
  }
  function setFocusStatus(msg) {
    var e = document.getElementById('focusStatus');
    if (e) e.innerHTML = msg;
  }

  /* ---------------- KOÇLUK ---------------- */
  function coachKey() { return OH.state.coach || 'motive'; }
  function coachText(force) {
    var key = coachKey();
    var data = COACH[key] || COACH.motive;
    var lines = data.lines.slice();
    var st = OH.state;
    if (key === 'plan') {
      var rem = st.routines.filter(function (r) { return !r.done; });
      if (rem.length) lines.push('Kalan ' + rem.length + ' rutininden ilki: “' + rem[0].title + '”. Şimdi onu bitir.');
    }
    if (key === 'disiplin' && OH.routineProgress().done === 0) {
      lines.push('Bugün henüz hiçbir rutini işaretlemedin. İlk rutinle başla.');
    }
    return OH.pick(lines);
  }
  function renderCoach() {
    var box = document.getElementById('coachModes');
    if (box) {
      box.innerHTML = '';
      Object.keys(COACH).forEach(function (k) {
        var c = COACH[k];
        var b = OH.el('<button type="button" class="coach-mode' + (coachKey() === k ? ' active' : '') + '" data-k="' + k + '">' + OH.esc(c.name) + '<small>' + OH.esc(c.sub) + '</small></button>');
        b.addEventListener('click', function () {
          OH.state.coach = k; OH.save(); renderCoach(); setCoachMsg(coachText());
        });
        box.appendChild(b);
      });
    }
    var msg = document.getElementById('coachMsg');
    if (msg && !msg.dataset.ready) { msg.dataset.ready = '1'; msg.textContent = coachText(); msg.dataset.k = coachKey(); }
    else if (msg && msg.dataset.k !== coachKey()) { msg.textContent = coachText(); msg.dataset.k = coachKey(); }
  }
  function setCoachMsg(t) { var e = document.getElementById('coachMsg'); if (e) { e.textContent = t; e.dataset.k = coachKey(); } }

  function initFocus() {
    var s = document.getElementById('focusStart');
    var p = document.getElementById('focusPause');
    var c = document.getElementById('focusCancel');
    var b = document.getElementById('coachNew');
    if (s && !s._bound) { s._bound = true; s.addEventListener('click', startFocus); }
    if (p && !p._bound) { p._bound = true; p.addEventListener('click', pauseFocus); }
    if (c && !c._bound) { c._bound = true; c.addEventListener('click', cancelFocus); }
    if (b && !b._bound) { b._bound = true; b.addEventListener('click', function () { setCoachMsg(coachText(true)); }); }

    /* sekme değişince odak duraklar (dikkat dağılmasın) */
    if (!document._focusVisBound) {
      document._focusVisBound = true;
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && focusRunning) {
          pauseFocus();
          setFocusStatus('Başka bir sekmeye geçtin, sayaç durakladı. Derse dönüp “Başlat” de.');
          OH.toast('Odak sayacı durakladı: dikkatin dağıldı.', 'warn');
        }
      });
    }
  }

  window.OHHome = {
    COACH: COACH,
    renderHome: renderHome,
    renderFocus: renderFocus,
    render: function () { renderHome(); renderFocus(); renderCoach(); },
    init: function () { initHome(); initFocus(); }
  };
})();
