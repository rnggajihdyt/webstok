(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saved = localStorage.getItem('cm');
  if (saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches)) root.classList.add('dark');

  document.querySelector('.dark-toggle')?.addEventListener('click', function () {
    root.classList.toggle('dark');
    localStorage.setItem('cm', root.classList.contains('dark') ? 'dark' : 'light');
  });

  var io = reduce ? null : new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  function reveal(el) { if (io) io.observe(el); else el.classList.add('is-visible'); }
  document.querySelectorAll('.reveal').forEach(reveal);

  var API = 'https://api.ics-store.my.id/api/products?type=all';
  var PREFIXES = ['XDA', 'XAP', 'XAB', 'XLA', 'XLF', 'RDA', 'PDA', 'PAD', 'IDA', 'KDA', 'AXP', 'AX', 'SM', 'ICA'];
  var body = document.getElementById('katalog-body');
  var meta = document.getElementById('katalog-meta');
  var q = document.getElementById('q');
  var cat = document.getElementById('cat');
  var totalEl = document.getElementById('total-stok');
  var readyEl = document.getElementById('ready-count');
  var habisEl = document.getElementById('habis-count');
  var meter = document.getElementById('ready-meter');
  var state = { status: 'all', cat: 'all', q: '' };
  var items = [];

  function prefixOf(code) {
    for (var i = 0; i < PREFIXES.length; i++) if (code.indexOf(PREFIXES[i]) === 0) return PREFIXES[i];
    return null;
  }

  function normalizeArea(v) {
    return v
      .replace(/^[~\s]+/, '')
      .replace(/(\d+(?:[.,]\d+)?)\s*([A-Za-z]+)\s*[-–—~]\s*(\d+(?:[.,]\d+)?)\s*([A-Za-z]+)?/g, function (m, a, u1, b, u2) {
        if (u2 && u2.toLowerCase() !== u1.toLowerCase()) return a + ' ' + u1.toUpperCase() + ' – ' + b + ' ' + u2.toUpperCase();
        return a + '–' + b + ' ' + u1.toUpperCase();
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*[-–—~]\s*(\d+(?:[.,]\d+)?)\s*([A-Za-z]+)/g, function (m, a, b, u) {
        return a + '–' + b + ' ' + u.toUpperCase();
      })
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  document.querySelectorAll('.filter-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.status = chip.dataset.filter;
      document.querySelectorAll('.filter-chip').forEach(function (c) {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      render();
    });
  });
  var timer;
  q.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { state.q = q.value.trim().toLowerCase(); render(); }, 150);
  });
  cat.addEventListener('change', function () { state.cat = cat.value; render(); });

  function card(p) {
    var wrap = document.createElement('div');
    wrap.className = 'stock-card-wrap reveal'
    wrap.setAttribute('data-v-401dec63', '');
    wrap.dataset.state = p.ready ? 'ready' : 'habis';
    var V = ' data-v-401dec63';
    wrap.innerHTML =
      '<div class="stock-card"' + V + '>' +
      '<div class="stock-card-head"' + V + '><h3' + V + '></h3><span class="stock-card-pill"' + V + '></span></div>' +
      '<div class="stock-card-body"' + V + '>' +
      '<div class="stock-card-slot"' + V + '><p class="stock-card-slot-label"' + V + '>Slot</p><p class="stock-card-slot-num"' + V + '></p></div>' +
      '<p class="stock-card-name"' + V + '></p>' +
      '<div class="stock-extra"' + V + '></div>' +
      '<img src="XL_logo_2016.svg.webp" alt="" aria-hidden="true" class="stock-card-mark"' + V + '>' +
      '</div>' +
      '<button type="button" class="stock-cta"' + V + ' aria-expanded="false">' +
      '<span class="cta-left"' + V + '><span class="cta-icon"' + V + '><span class="iconify i-uil:box h-4 w-4" aria-hidden="true"' + V + '></span></span>' +
      '<span class="cta-label"' + V + '></span></span>' +
      '<span class="cta-chevron"' + V + '><span class="iconify i-uil:angle-down h-3.5 w-3.5" aria-hidden="true"' + V + '></span></span>' +
      '</button></div>';
    wrap.querySelector('h3').textContent = p.code;
    var pill = wrap.querySelector('.stock-card-pill');
    pill.className = 'stock-card-pill ' + (p.ready ? 'is-ready' : 'is-habis');
    pill.textContent = p.ready ? 'READY' : 'HABIS';
    var num = wrap.querySelector('.stock-card-slot-num');
    if (p.stok === 9999) {
      num.textContent = 'OPEN';
      num.classList.add('is-state');
    } else if (p.stok === 0) {
      num.textContent = 'CLOSE';
      num.classList.add('is-state', 'is-zero');
    } else {
      num.textContent = String(p.stok);
    }
    wrap.querySelector('.stock-card-name').textContent = p.name || '—';
    var extra = wrap.querySelector('.stock-extra');
    var areas = [];
    (p.desc || '').replace(/(?:^|\n)[^\n]*?\bAREA\s*([1-4])\s*[:=]\s*([^\n]+)/gi, function (m, n, v) {
      areas.push([n, v.trim()]);
      return m;
    });
    if (areas.length) {
      var box = document.createElement('div');
      box.className = 'stock-area';
      var lbl = document.createElement('p');
      lbl.className = 'stock-area-label';
      lbl.textContent = 'Jumlah kuota per area';
      box.append(lbl);
      areas.forEach(function (a) {
        var row = document.createElement('p');
        row.className = 'stock-area-row';
        var name = document.createElement('span');
        name.textContent = 'Area ' + a[0];
        var val = document.createElement('span');
        val.textContent = normalizeArea(a[1]);
        row.append(name, val);
        box.append(row);
      });
      extra.append(box);
    } else if (p.desc) {
      var note = document.createElement('span');
      note.className = 'stock-note';
      note.textContent = p.desc.replace(/\s+/g, ' ').slice(0, 160);
      extra.append(note);
    }
    var cta = wrap.querySelector('.stock-cta');
    cta.classList.add(p.ready ? 'is-ready' : 'is-habis');
    cta.querySelector('.cta-label').textContent = p.ready ? 'Tersedia' : 'Habis';
    cta.addEventListener('click', function () {
      var open = wrap.classList.toggle('is-open');
      cta.setAttribute('aria-expanded', String(open));
      cta.classList.toggle('is-expanded', open);
      cta.querySelector('.cta-chevron').classList.toggle('is-open', open);
    });
    reveal(wrap);
    return wrap;
  }

  function render() {
    var ready = items.filter(function (p) { return p.ready; });
    var habis = items.filter(function (p) { return !p.ready; });
    var totalStok = ready.reduce(function (s, p) { return s + (p.stok === 9999 ? 0 : p.stok); }, 0);
    totalEl.textContent = new Intl.NumberFormat('id-ID').format(totalStok);
    readyEl.textContent = String(ready.length);
    habisEl.textContent = String(habis.length);
    meter.style.width = (items.length ? (ready.length / items.length) * 100 : 0) + '%';

    var shown = items.filter(function (p) {
      if (state.status === 'ready' && !p.ready) return false;
      if (state.status === 'habis' && p.ready) return false;
      if (state.cat !== 'all' && p.prefix !== state.cat) return false;
      if (state.q && (p.code + ' ' + p.name).toLowerCase().indexOf(state.q) === -1) return false;
      return true;
    });

    meta.textContent = shown.length + ' dari ' + items.length + ' produk';
    body.replaceChildren();

    if (!shown.length) {
      body.innerHTML = '<div class="catalog-state"><strong>Tidak ada produk cocok</strong>Ubah kata kunci atau filter.</div>';
      return;
    }
    PREFIXES.forEach(function (pre) {
      var group = shown.filter(function (p) { return p.prefix === pre; });
      if (!group.length) return;
      var sec = document.createElement('div');
      sec.className = 'catalog-group';
      sec.innerHTML = '<div class="catalog-group-head"><p class="catalog-group-title"></p></div><div class="catalog-group-grid"></div>';
      var title = sec.querySelector('.catalog-group-title');
      title.textContent = pre;
      var count = document.createElement('span');
      count.textContent = group.length + ' produk';
      title.append(count);
      var grid = sec.querySelector('.catalog-group-grid');
      group.forEach(function (p) { grid.append(card(p)); });
      body.append(sec);
    });
  }

  function skeleton() {
    body.innerHTML = '<div class="catalog-skeleton">' + '<span class="skeleton-card"></span>'.repeat(6) + '</div>';
    meta.textContent = 'Memuat data…';
  }

  function fail(msg) {
    body.innerHTML = '<div class="catalog-state"><strong>Gagal memuat data</strong>' + (msg || 'Coba lagi.') + '<br><button type="button" class="btn btn-primary" id="retry">Muat ulang</button></div>';
    meta.textContent = 'Koneksi gagal';
    document.getElementById('retry').addEventListener('click', function () { load(); });
  }

  function load() {
    skeleton();
    fetch(API, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        var raw = [].concat(j.data.ready || [], j.data.empty || []);
        items = [];
        raw.forEach(function (p) {
          var code = String(p.kode_produk || '').toUpperCase();
          var type = String(p.type || '').toUpperCase();
          var pre = PREFIXES.indexOf(type) !== -1 ? type : prefixOf(code);
          if (!pre) return;
          var stok = Number(p.stok) || 0;
          items.push({
            code: code, name: p.nama_produk, desc: p.deskripsi || "",
            price: Number(p.harga_final) || 0,
            stok: stok, ready: stok > 0, prefix: pre
          });
        });
        items.sort(function (a, b) { return (a.price || Infinity) - (b.price || Infinity) || a.code.localeCompare(b.code); });
        var present = PREFIXES.filter(function (pre) { return items.some(function (p) { return p.prefix === pre; }); });
        cat.replaceChildren(new Option('Semua kategori', 'all'));
        present.forEach(function (pre) { cat.append(new Option(pre, pre)); });
        render();
        if (location.search.indexOf('open') !== -1) {
          var withArea = body.querySelector('.stock-area');
          withArea?.closest('.stock-card-wrap')?.querySelector('.stock-cta')?.click();
        }
      })
      .catch(function (e) { fail(); console.error(e); });

    var d = new Date();
    var el = document.getElementById('last-sync');
    if (el) {
      el.textContent = d.toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      el.setAttribute('datetime', d.toISOString());
    }
    document.querySelectorAll('.header-pill .font-mono').forEach(function (s) {
      s.textContent = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    });
  }

  var btn = document.querySelector('.hero-refresh-btn');
  btn?.addEventListener('click', function () {
    if (btn.disabled) return;
    btn.disabled = true;
    var icon = btn.querySelector('.iconify');
    if (icon) icon.style.animation = 'spin .7s linear infinite';
    load();
    setTimeout(function () { if (icon) icon.style.animation = ''; btn.disabled = false; }, 900);
  });

  load();
})();
