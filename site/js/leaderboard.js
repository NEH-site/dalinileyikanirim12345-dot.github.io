/* ============================================================
   ÖĞRENCİ HAYATI — Liderlik Tablosu
   Çalışma puanına göre sıralama. Giriş yapılmışsa Firestore'daki
   users koleksiyonundan ilk 25 okunur; okunamazsa ya da giriş
   yoksa bu cihazdaki puan + örnek sınıf listesi gösterilir.
   ============================================================ */
window.OHLeaderboard = (function () {
  'use strict';
  var OH = window.OH;
  var esc = OH.esc;

  /* örnek sınıf arkadaşları — gerçek kullanıcı değildir, yalnızca sıralamayı görmek için */
  var DEMO = [
    { name: 'Zeynep', points: 420 },
    { name: 'Mert', points: 265 },
    { name: 'Elif', points: 180 },
    { name: 'Ali', points: 95 },
    { name: 'Deniz', points: 40 }
  ];

  var data = null;        // { rows:[], source:'cloud'|'local' }
  var loading = false;
  var lastFetch = 0;

  function badgeOf(role, points) {
    if (!role || role === 'ogrenci' || role === 'misafir') {
      var r = OH.studentRank(points || 0);
      return '<span class="rb sm ' + r.tone + '" title="' + esc(r.label) + '">' + esc(r.badge) + '</span>';
    }
    var R = OH.ROLE_LIST[role] || OH.ROLE_LIST.misafir;
    return '<span class="rb sm ' + R.tone + '" title="' + esc(R.label) + '">' + esc(R.badge) + '</span>';
  }

  function localRows() {
    var st = OH.state;
    var rows = DEMO.map(function (d) { return { name: d.name, points: d.points, role: 'ogrenci', demo: true }; });
    rows.push({ name: st.profile.name || 'Öğrenci', points: st.points || 0, role: st.profile.role, me: true });
    rows.sort(function (a, b) { return b.points - a.points; });
    return rows;
  }

  function render() {
    var box = document.getElementById('leaderBox');
    if (!box) return;
    var rows = (data && data.rows) ? data.rows : localRows();
    var src = data && data.source === 'cloud' ? 'bulut (Firebase · ilk 25)' : 'bu cihaz + örnek sınıf';

    var h = '<div class="card-head"><h2>Liderlik Tablosu</h2><span class="muted small">Çalışma puanına göre · ' + esc(src) + '</span></div>';
    h += '<p class="muted small">Sıralama <b>Çalışma Puanı</b>’na göre yapılır: rutin, doğru soru ve odak oturumu puanı. Oyun skoru bu tabloyu etkilemez; oyun yalnızca ödüldür.</p>';

    if (!rows.length) {
      h += '<div class="empty">Tabloda henüz kimse yok. Ders çalışıp puan kazandıkça burada yer alırsın.</div>';
      box.innerHTML = h;
      return;
    }
    var total = rows.length;
    var myIdx = -1;
    for (var i = 0; i < rows.length; i++) if (rows[i].me) { myIdx = i; break; }

    h += '<div class="leader-list">';
    rows.slice(0, 25).forEach(function (r, i) {
      var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.';
      h += '<div class="leader-row' + (r.me ? ' me' : '') + '">' +
        '<span class="lr-place">' + medal + '</span>' +
        badgeOf(r.role, r.points) +
        '<b class="lr-name">' + esc(r.name) + (r.me ? ' <i>(sen)</i>' : '') + (r.demo ? ' <i class="muted">(örnek)</i>' : '') + '</b>' +
        '<span class="lr-pts mono">' + (Number(r.points) || 0) + ' puan</span>' +
      '</div>';
    });
    h += '</div>';

    if (myIdx >= 0) {
      h += '<div class="note small" style="margin-top:12px">Senin sıran: <b>' + (myIdx + 1) + ' / ' + total + '</b> · ' + (Number(rows[myIdx].points) || 0) + ' puan. ' +
        (myIdx > 0 ? 'Önündeki ' + esc(rows[myIdx - 1].name) + '’i geçmek için ' + ((Number(rows[myIdx - 1].points) || 0) - (Number(rows[myIdx].points) || 0) + 1) + ' puan daha gerek.' : 'Zirvedesin, böyle devam!') + '</div>';
    }
    if (!(data && data.source === 'cloud')) {
      h += '<p class="muted tiny" style="margin-top:8px">Bulut hesabına giriş yapınca tablo Firebase’deki gerçek kullanıcılardan okunur; giriş yokken yalnızca bu cihazdaki puanın ve örnek sıralama görünür.</p>';
    }
    box.innerHTML = h;
  }

  function refresh(force) {
    render();
    if (loading) return;
    var fb = window.OHFirebase;
    if (!fb || typeof fb.topUsers !== 'function' || !fb.cloud || !fb.cloud.enabled()) {
      data = { rows: localRows(), source: 'local' };
      render();
      return;
    }
    if (!force && Date.now() - lastFetch < 20000) return;
    loading = true;
    fb.topUsers().then(function (list) {
      loading = false; lastFetch = Date.now();
      if (!list || !list.length) { data = { rows: localRows(), source: 'local' }; render(); return; }
      var myName = (OH.state.profile.name || '').toLowerCase();
      var rows = list.map(function (u) {
        return { name: String(u.name || 'Öğrenci'), points: Number(u.points) || 0, role: u.role || 'ogrenci', me: String(u.name || '').toLowerCase() === myName };
      });
      if (!rows.some(function (r) { return r.me; })) {
        rows.push({ name: OH.state.profile.name || 'Öğrenci', points: OH.state.points || 0, role: OH.state.profile.role, me: true });
        rows.sort(function (a, b) { return b.points - a.points; });
      }
      data = { rows: rows, source: 'cloud' };
      render();
    }, function () { loading = false; data = { rows: localRows(), source: 'local' }; render(); });
  }

  return { refresh: refresh, render: render, DEMO: DEMO };
})();
