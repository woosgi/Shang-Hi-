/* 상하이 여행 웹앱 — 화면·기능
 * 홈 / 장소 / 위급 / 더보기  +  전체 화면: 도보 안내 · 택시 모드
 * 외부 CDN 없음, 순수 정적 파일. 빌드 도구 불필요.
 */
(function () {
  'use strict';

  var D = window.SH_DATA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var UA = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(UA);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  var darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isDark() { return !!(darkMQ && darkMQ.matches); }

  /* ── 저장소 ─────────────────────────────────── */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('sh.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sh.' + k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem('sh.' + k); } catch (e) { } }
  };

  /* ── 좌표 ───────────────────────────────────── */
  var RAD = Math.PI / 180, EARTH = 6378137;
  function rad(d) { return d * RAD; }
  function haversine(a, b) {
    var dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    var la1 = rad(a.lat), la2 = rad(b.lat);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function bearingOf(a, b) {
    var la1 = rad(a.lat), la2 = rad(b.lat), dLng = rad(b.lng - a.lng);
    var y = Math.sin(dLng) * Math.cos(la2);
    var x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function angleDiff(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }

  function inMainland(lat, lng) {
    if (!(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)) return false;
    if (lat > 22.13 && lat < 22.57 && lng > 113.83 && lng < 114.43) return false;
    if (lat > 21.9 && lat < 25.4 && lng > 119.9 && lng < 122.1) return false;
    if (lng > 124.3 && lat > 33.0) return false;
    return true;
  }
  function gcjDelta(lat, lng) {
    var a = 6378245.0, ee = 0.00669342162296594323;
    var x = lng - 105.0, y = lat - 35.0;
    var dLat = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    dLat += (20.0 * Math.sin(6.0 * x * RAD) + 20.0 * Math.sin(2.0 * x * RAD)) * 2.0 / 3.0;
    dLat += (20.0 * Math.sin(y * RAD) + 40.0 * Math.sin(y / 3.0 * RAD)) * 2.0 / 3.0;
    dLat += (160.0 * Math.sin(y / 12.0 * RAD) + 320 * Math.sin(y * RAD / 30.0)) * 2.0 / 3.0;
    var dLng = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    dLng += (20.0 * Math.sin(6.0 * x * RAD) + 20.0 * Math.sin(2.0 * x * RAD)) * 2.0 / 3.0;
    dLng += (20.0 * Math.sin(x * RAD) + 40.0 * Math.sin(x / 3.0 * RAD)) * 2.0 / 3.0;
    dLng += (150.0 * Math.sin(x / 12.0 * RAD) + 300.0 * Math.sin(x / 30.0 * RAD)) * 2.0 / 3.0;
    var radLat = rad(lat);
    var magic = Math.sin(radLat);
    magic = 1 - ee * magic * magic;
    var sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
    return { dLat: dLat, dLng: dLng };
  }
  function wgsToGcj(p) {
    if (!inMainland(p.lat, p.lng)) return { lat: p.lat, lng: p.lng };
    var d = gcjDelta(p.lat, p.lng);
    return { lat: p.lat + d.dLat, lng: p.lng + d.dLng };
  }
  function gcjToWgs(p) {
    if (!inMainland(p.lat, p.lng)) return { lat: p.lat, lng: p.lng };
    var w = { lat: p.lat, lng: p.lng };
    for (var i = 0; i < 5; i++) {
      var g = wgsToGcj(w);
      w = { lat: w.lat - (g.lat - p.lat), lng: w.lng - (g.lng - p.lng) };
    }
    return w;
  }
  function ptWGS(p) { return (p.cs === 'gcj') ? gcjToWgs({ lat: p.lat, lng: p.lng }) : { lat: p.lat, lng: p.lng }; }
  function ptGCJ(p) { return (p.cs === 'gcj') ? { lat: p.lat, lng: p.lng } : wgsToGcj({ lat: p.lat, lng: p.lng }); }

  /* ── 폴리라인 디코드 ─────────────────────────── */
  function decodePolyline(str) {
    var i = 0, lat = 0, lng = 0, out = [];
    while (i < str.length) {
      var b, shift = 0, result = 0;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lat += (result & 1) ? ~(result >> 1) : (result >> 1);
      shift = 0; result = 0;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lng += (result & 1) ? ~(result >> 1) : (result >> 1);
      out.push([lat / 1e5, lng / 1e5]);
    }
    return out;
  }

  /* ── 데이터 가공 ─────────────────────────────── */
  var HOSPITAL_PLACES = D.hospitals.map(function (h) {
    return {
      id: 'h-' + h.id, ko: h.ko, zh: h.zh, short: h.short, cat: '병원',
      addrZh: h.addrZh, addrKo: h.addrKo, cs: 'gcj', lat: h.lat, lng: h.lng,
      wgs: gcjToWgs({ lat: h.lat, lng: h.lng }),
      tip: h.note, phone: h.emergencyPhone || h.phone,
      langs: h.langs, deps: h.deps, hospital: h
    };
  });

  var PLACES = D.places.slice();

  // 먹거리·카페 이름 (data.js). 좌표가 없는 이름이라 '주변에서 찾기'로 이어져요.
  var FOODS = (D.foods || []).map(function (f, i) {
    return {
      id: f.id || ('food-' + i), ko: f.ko, zh: f.zh, cat: '먹거리', kind: f.kind, tip: f.tip,
      aliases: f.aliases || [], tags: (f.tags || []).concat(['먹거리']),
      lat: f.lat, lng: f.lng
    };
  });

  // 외부 지도에서 찾은 장소도 byId로 다룰 수 있게
  var EXTMAP = {};
  function regExt(p) { if (p && p.id) EXTMAP[p.id] = p; return p.id; }
  function rebuildIndex() {
    try { if (window.SHSearch) window.SHSearch.build(allPlaces().concat(FOODS)); } catch (e) { }
  }

  function hotel() { return store.get('hotel', null); }
  function hotelPlace() {
    var h = hotel();
    if (!h) return null;
    return { id: 'myhotel', ko: h.name || '내 숙소', zh: h.zh || '', addrZh: h.zh || '', addrKo: h.note || '내가 등록한 숙소', cat: '숙소', noRoute: true };
  }
  function allPlaces() {
    var list = PLACES.concat(HOSPITAL_PLACES);
    var hp = hotelPlace();
    return hp ? [hp].concat(list) : list;
  }
  function routable() { return PLACES.concat(HOSPITAL_PLACES).filter(function (p) { return p.lat && p.lng; }); }
  function byId(id) {
    if (!id) return null;
    if (EXTMAP[id]) return EXTMAP[id];
    var all = allPlaces();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    for (var j = 0; j < FOODS.length; j++) if (FOODS[j].id === id) return FOODS[j];
    return null;
  }

  /* ── 검색 ─────────────────────────────────────
   * 실제 검색은 search.js(SHSearch)가 해요: 초성·오타·병음·영문·지역·뜻으로 찾고,
   * 결과가 적으면 관련 장소·추천 검색어·비슷한 곳을 함께 돌려줘요. */
  function searchAll(q) {
    if (!q || !String(q).trim()) return null;
    try { return window.SHSearch.searchPlaces(q, 12); } catch (e) { return []; }
  }

  /* ── 표기: 한국어 크게 · 중국어 아래 작게 ────────── */
  function pair(ko, zh, cls) {
    return '<div class="pair ' + (cls || '') + '"><b>' + esc(ko) + '</b>' +
      (zh ? '<span class="zh-sub">' + esc(zh) + '</span>' : '') + '</div>';
  }

  /* ── 딥링크 ─────────────────────────────────── */
  function enc(s) { return encodeURIComponent(s || ''); }
  function mapQuery(p) { return p ? (p.zh || p.addrZh || p.ko) : ''; }
  // 복사·기사님 화면에 쓰는 중국어: 주소를 앞에, 이름을 뒤에 (디디·고덕지도 검색창에 그대로 붙여넣기 좋게)
  function copyTextOf(p) {
    if (!p) return '';
    var parts = [];
    if (p.addrZh) parts.push(p.addrZh);
    if (p.zh && String(p.addrZh || '').indexOf(p.zh) < 0) parts.push(p.zh);
    if (!parts.length) parts.push(p.zh || p.ko);
    return parts.join(' ').trim();
  }
  function pickCopyText(p, kind) {
    if (!p) return '';
    if (kind === 'name') return (p.zh || p.ko || '').trim();
    if (kind === 'addr') return (p.addrZh || p.zh || p.ko || '').trim();
    return copyTextOf(p);
  }
  function appleView(p) { return 'https://maps.apple.com/?q=' + enc(mapQuery(p)) + '&hl=ko'; }
  function appleRoute(p, kind) {
    var flag = kind === 'walking' ? 'w' : (kind === 'driving' ? 'd' : 'r');
    return 'https://maps.apple.com/?daddr=' + enc(mapQuery(p)) + '&dirflg=' + flag + '&hl=ko';
  }
  function geoView(p) { return 'geo:0,0?q=' + enc(copyTextOf(p)); }
  function amapSearch(p) {
    return 'https://uri.amap.com/search?keyword=' + enc(p.short || p.zh || p.ko) + '&city=上海&callnative=1&src=shanghai-trip';
  }
  function amapNav(p, mode) {
    var g = ptGCJ(p);
    return 'https://uri.amap.com/navigation?to=' + g.lng.toFixed(6) + ',' + g.lat.toFixed(6) + ',' + enc(p.zh || p.ko) +
      '&mode=' + (mode === 'taxi' ? 'car' : 'walk') + '&callnative=1&src=shanghai-trip';
  }

  /* ── UI 도우미 ───────────────────────────────── */
  var toastTimer = null;
  function toast(msg, ms) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2800);
  }
  function vibrate(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { } }

  function copy(text, okMsg) {
    return copyRaw(text).then(function (ok) {
      if (ok) { toast(okMsg || '복사했어요. 붙여넣어 사용하세요.', 3200); vibrate(30); }
      else toast('자동 복사가 안 됐어요. 아래 글자를 길게 눌러 복사해 주세요.', 3600);
      return ok;
    });
  }
  /* 클립보드 API → 실패하면 textarea+execCommand (iOS 사파리·홈화면 앱) → 안 되면 false */
  function copyRaw(text) {
    text = String(text == null ? '' : text);
    if (!text) return Promise.resolve(false);
    var legacy = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0.01;font-size:16px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { }
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        document.body.removeChild(ta);
        return !!ok;
      } catch (e) { return false; }
    };
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }
  function openUrl(url) {
    try { window.location.href = url; } catch (e) { window.open(url, '_blank'); }
  }
  function fmtDist(m) {
    if (!isFinite(m)) return '-';
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + 'm';
    return (m / 1000).toFixed(m < 10000 ? 1 : 0) + 'km';
  }
  function fmtDur(sec) {
    var min = Math.round(sec / 60);
    if (min < 1) return '1분 이내';
    if (min < 60) return min + '분';
    return Math.floor(min / 60) + '시간 ' + (min % 60) + '분';
  }
  function clockText(d) {
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  /* ── 복사 확인 시트 ─────────────────────────────
   * 무엇이 복사됐는지 눈으로 확인하고 디디·고덕지도로 바로 넘어가요.
   * 클립보드가 막힌 브라우저(iOS 홈화면 앱 등)에서는 글자를 골라 두고 직접 복사하게 해 줘요. */
  var COPY_CUR = null;
  function extAt(k) {
    var o = state.online, i = parseInt(k, 10);
    return (o && o.list && o.list[i]) ? o.list[i] : null;
  }
  function extAsPlace(r) {
    var id = 'ext-' + r.lat.toFixed(5) + ',' + r.lng.toFixed(5);
    var p = {
      id: id, ko: r.nameKo || r.name || '지도에서 찾은 곳', zh: r.zh || r.name || '',
      addrZh: r.sub || '', addrKo: r.sub || '', lat: r.lat, lng: r.lng,
      wgs: { lat: r.lat, lng: r.lng }, cat: '지도', ext: true, tip: r.catKo || ''
    };
    regExt(p);
    return p;
  }
  function extCopyText(r) {
    var name = r.zh || r.name || '';
    var sub = r.sub || '';
    if (sub && /[\u3400-\u9fff]/.test(sub)) return [sub, name].filter(Boolean).join(' ');
    return [name, sub].filter(Boolean).join(' ');
  }
  function copyExt(r) {
    var p = extAsPlace(r);
    doCopy(extCopyText(r), p, 'full');
  }
  function copyPlace(p, kind) {
    if (!p) return;
    var text = pickCopyText(p, kind);
    if (!text) { toast('복사할 중국어 주소가 없어요. 숙소라면 중국어 주소를 넣어 주세요.'); return; }
    doCopy(text, p, kind || 'full');
  }
  function doCopy(text, p, kind) {
    copyRaw(text).then(function (ok) {
      if (ok) vibrate(30);
      showCopySheet(text, p, kind, ok);
    });
  }
  function showCopySheet(text, p, kind, ok) {
    closeCopySheet();
    var el = document.createElement('div');
    el.className = 'copysheet';
    el.id = 'copySheet';
    el.innerHTML =
      '<div class="cs-bg" data-act="cs-close"></div>' +
      '<section class="cs-card">' +
      '<div class="cs-top"><b>' + (ok ? '✅ 복사했어요' : '✋ 복사가 안 됐어요') + '</b>' +
      '<button class="cs-x" data-act="cs-close" aria-label="닫기">×</button></div>' +
      '<div class="cs-what">' + (kind === 'name' ? '중국어 이름' : kind === 'addr' ? '중국어 주소' : '중국어 주소 + 이름') + '</div>' +
      '<textarea class="cs-text" id="csText" rows="3" readonly>' + esc(text) + '</textarea>' +
      '<div class="small">' + (ok
        ? '디디·고덕지도 검색창을 길게 눌러 붙여넣으세요. 기사님께 보여 줄 때는 [크게 보기]를 쓰세요.'
        : '위 글자를 길게 눌러 직접 복사해 주세요. (사파리 홈화면 앱은 자동 복사가 막혀 있어요)') + '</div>' +
      (p && p.ko && p.ko !== p.zh && text.indexOf(p.ko) < 0 ? '<div class="cs-ko">' + esc(p.ko) + '</div>' : '') +
      (/[\u3400-\u9fff]/.test(text) ? '' : '<div class="notebox" style="margin-top:8px">이 장소는 중국어 주소가 없어요. 이름으로 알려 주거나, [크게 보기]로 보여 주세요.</div>') +
      '<div class="grid2" style="margin-top:10px">' +
      '<button class="btn primary sm" data-act="cs-didi">🚕 디디 열기</button>' +
      '<button class="btn sm" data-act="cs-amap">🗺 고덕지도</button></div>' +
      '<div class="grid3" style="margin-top:8px">' +
      '<button class="btn tiny" data-act="cs-recopy" data-kind="full">주소+이름</button>' +
      '<button class="btn tiny" data-act="cs-recopy" data-kind="addr">주소만</button>' +
      '<button class="btn tiny" data-act="cs-recopy" data-kind="name">이름만</button></div>' +
      '<button class="btn wide sm" style="margin-top:8px" data-act="cs-close">닫기</button>' +
      '</section>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
    COPY_CUR = { text: text, p: p, kind: kind };
    if (p) { try { window.SHSearch.copied.add(p); } catch (e) { } }
    if (!ok) {
      var ta = $('#csText');
      if (ta) { ta.removeAttribute('readonly'); try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch (e) { } }
    }
  }
  function closeCopySheet() {
    var el = $('#copySheet');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  /* ── 내 위치 ─────────────────────────────────── */
  function requestPos(force) {
    if (state.posAsking) return;
    if (state.pos && !force) return;
    state.posState = 'loading'; state.posAsking = true;
    if (state.tab === 'places') render();
    window.SHSearch.locate().then(function (pos) {
      state.pos = pos; state.posState = 'ok'; state.posAsking = false;
      if (state.tab === 'places') render();
      toast('📍 내 위치에서 가까운 순으로 보여 드려요.');
    }).catch(function (e) {
      state.posAsking = false; state.posState = 'denied';
      if (state.tab === 'places') render();
      toast(e && e.code === 1
        ? '위치 권한이 꺼져 있어요. 사파리 주소창 왼쪽 aA → 웹사이트 설정에서 허용해 주세요.'
        : '위치를 확인하지 못했어요. 상하이 중심으로 보여 드릴게요.', 4200);
    });
  }

  /* ── 업데이트 안내 (처음 한 번만) ───────────────── */
  var UPD = {
    v: 'v15-2026-12-12',
    title: 'Shang-Hi👋 새로워졌어요',
    lines: [
      '🔎 <b>장소 검색이 훨씬 똑똑해졌어요.</b> 한글·초성(ㅇㅇㅌ)·오타·영어·병음으로 찾아도 되고, 상하이 근교(쑤저우·항저우·수향 마을)까지 나와요.',
      '📍 <b>내 주변·지도에서 더 찾기.</b> 위치를 허용하면 가까운 순으로 보여 주고, 앱에 없는 장소도 지도에서 찾아 중국어 이름과 한국어 뜻을 함께 보여 드려요.',
      '📋 <b>주소 복사가 편해졌어요.</b> 중국어 주소·이름을 골라 복사하고, 무엇이 복사됐는지 확인한 뒤 디디·고덕지도로 바로 넘어가요.',
      '🀄 <b>모든 장소 카드에</b> 중국어 이름·주소와 한국어 설명이 같이 있어요.'
    ]
  };
  function showUpdate(force) {
    if (!force && store.get('seenUpdate', '') === UPD.v) return;
    if ($('#updModal')) return;
    var el = document.createElement('div');
    el.className = 'updmodal';
    el.id = 'updModal';
    el.innerHTML = '<div class="um-bg" data-act="update-close"></div>' +
      '<section class="um-card">' +
      '<div class="um-badge">업데이트 안내</div>' +
      '<h2>' + esc(UPD.title) + '</h2>' +
      UPD.lines.map(function (l) { return '<p class="um-line">' + l + '</p>'; }).join('') +
      '<button class="btn primary wide" style="margin-top:14px" data-act="update-close">확인했어요</button>' +
      '<div class="tiny center" style="margin-top:8px">더보기 → 업데이트 안내에서 다시 볼 수 있어요.</div>' +
      '</section>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
  }
  function closeUpdate() {
    var el = $('#updModal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    store.set('seenUpdate', UPD.v);
  }

  /* ── 큰 글씨(중국어) 화면 ───────────────────────── */
  var zhOverlay = null;
  function showZh(opts) {
    closeZh();
    var el = document.createElement('div');
    el.className = 'showzh';
    el.innerHTML =
      '<div class="zh-top"><span class="zh-label">' + esc(opts.label || '기사님께 보여 주는 화면') + '</span>' +
      '<button class="close" data-act="zh-close">닫기</button></div>' +
      (opts.pre ? '<div class="pre">' + esc(opts.pre) + '</div>' : '') +
      '<div class="big">' + esc(opts.zh) + '</div>' +
      (opts.kr ? '<div class="kr">🔊 ' + esc(opts.kr) + '</div>' : '') +
      '<div class="ko">' + esc(opts.ko || '') + '</div>' +
      '<div class="acts">' +
      '<button class="btn" data-act="zh-close">닫기</button>' +
      '<button class="btn primary" data-act="zh-copy" data-copy="' + esc(opts.zh) + '">중국어 복사</button>' +
      '</div>';
    document.body.appendChild(el);
    zhOverlay = el;
  }
  function closeZh() { if (zhOverlay && zhOverlay.parentNode) zhOverlay.parentNode.removeChild(zhOverlay); zhOverlay = null; }

  /* ── 카드 ───────────────────────────────────── */
  function depsChips(p) {
    if (!p.deps || !p.deps.length) return '';
    return '<div class="deps">' + p.deps.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') + '</div>';
  }

  function distTag(p) {
    return (p && p.__d != null && isFinite(p.__d)) ? '<span class="dist">📍 ' + fmtDist(p.__d) + '</span>' : '';
  }

  function placeCard(p) {
    var isH = !!p.hospital;
    var fav = window.SHSearch ? window.SHSearch.fav.has(p.id) : false;
    var tags = (p.tags || []).filter(function (t) { return t !== p.cat; }).slice(0, 3);
    var head =
      '<div class="pc-head"><div class="pc-name">' +
      '<div class="pc-title">' + esc(p.ko) + distTag(p) + '</div>' +
      (p.zh ? '<button class="zh-name" data-act="show-zh" data-id="' + p.id + '">' + esc(p.zh) + '</button>' : '') +
      (p.addrKo ? '<div class="addr-ko">' + esc(p.addrKo) + '</div>' : '') +
      (p.addrZh ? '<div class="zh-addr">' + esc(p.addrZh) + '</div>' : '') +
      (p.langs ? '<div class="langs">응대 ' + esc(p.langs) + '</div>' : '') +
      (tags.length ? '<div class="pc-tags">' + tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + p.id + '" aria-label="즐겨찾기">' + (fav ? '★' : '☆') + '</button>' +
      (isH && p.phone ? '<button class="icon-btn" data-act="call" data-tel="' + esc(p.phone) + '" aria-label="전화">☎</button>' : '') +
      '</div>' +
      depsChips(p) +
      (p.tip ? '<div class="tip">' + esc(p.tip) + '</div>' : '');

    var copyRow = '<div class="copyrow">' +
      '<button class="copybig" data-act="copy" data-id="' + p.id + '">📋 중국어 주소 복사</button>' +
      (p.zh ? '<button class="btn tiny" data-act="show-zh" data-id="' + p.id + '">기사님께 크게</button>' : '') +
      '</div>';

    var acts;
    if (isH) {
      acts = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="call" data-tel="' + esc(p.phone) + '">전화 걸기</button>' +
        '<button class="btn sm" data-act="open-taxi" data-id="' + p.id + '">택시로 가기</button></div>' + copyRow +
        '<div class="grid3">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플 지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕지도</button>' +
        '<button class="btn tiny" data-act="copy" data-kind="name" data-id="' + p.id + '">이름만 복사</button></div>';
    } else if (p.noRoute) {
      acts = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="open-taxi" data-id="' + p.id + '">택시로 가기</button>' +
        '<button class="btn sm" data-act="edit-hotel">숙소 수정</button></div>' + copyRow +
        '<div class="grid3">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플 지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕지도</button>' +
        '<button class="btn tiny" data-act="copy" data-kind="name" data-id="' + p.id + '">이름만 복사</button></div>';
    } else if (p.lat) {
      acts = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="open-walk" data-id="' + p.id + '">도보 안내</button>' +
        '<button class="btn sm" data-act="open-taxi" data-id="' + p.id + '">택시 모드</button></div>' + copyRow +
        '<div class="grid4">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕</button>' +
        '<button class="btn tiny" data-act="didi" data-id="' + p.id + '">디디</button>' +
        '<button class="btn tiny" data-act="copy" data-kind="name" data-id="' + p.id + '">이름만</button></div>';
    } else {
      acts = copyRow + '<div class="grid3">' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕지도</button>' +
        '<button class="btn tiny" data-act="copy" data-kind="name" data-id="' + p.id + '">이름만 복사</button>' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플 지도</button></div>';
    }
    return '<article class="card placecat">' + head + acts + '</article>';
  }

  function foodCard(f) {
    var fav = window.SHSearch ? window.SHSearch.fav.has(f.id) : false;
    var kindLine = [f.kind].concat((f.tags || []).filter(function (t) { return t !== '먹거리' && t !== f.kind; }).slice(0, 2)).filter(Boolean).join(' · ');
    return '<article class="card placecat">' +
      '<div class="pc-head"><div class="pc-name">' +
      '<div class="pc-title">' + esc(f.ko) + distTag(f) + '</div>' +
      (f.zh ? '<div class="zh-name">' + esc(f.zh) + '</div>' : '') +
      (kindLine ? '<div class="addr-ko">' + esc(kindLine) + '</div>' : '') +
      '</div><button class="fav-btn' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + f.id + '" aria-label="즐겨찾기">' + (fav ? '★' : '☆') + '</button></div>' +
      (f.tip ? '<div class="tip">' + esc(f.tip) + '</div>' : '') +
      '<div class="copyrow">' +
      '<button class="copybig" data-act="show-food" data-zh="' + esc(f.zh) + '" data-ko="' + esc(f.ko) + '">🍜 가게 이름 보여 주기</button>' +
      '<button class="btn tiny" data-act="copy" data-copy="' + esc(f.zh) + '">이름 복사</button></div>' +
      '<div class="grid2">' +
      '<button class="btn tiny" data-act="amap-food" data-copy="' + esc(f.zh) + '">내 주변에서 찾기</button>' +
      '<button class="btn tiny" data-act="apple-food" data-copy="' + esc(f.zh) + '">애플 지도</button></div></article>';
  }

  /* 지도(오픈스트리트맵)에서 찾은 장소 카드 — 중국어 이름 + 한국어 옮김 */
  function extCard(r, i) {
    var zn = r.zh || r.name || '';
    var title = r.nameKo || zn;
    return '<article class="card placecat ext">' +
      '<div class="pc-head"><div class="pc-name">' +
      '<div class="pc-title"><span data-trk="' + i + '">' + esc(title) + '</span>' + (r.dist != null ? '<span class="dist">📍 ' + fmtDist(r.dist) + '</span>' : '') + '</div>' +
      '<div class="zh-name">' + esc(zn) + '</div>' +
      '<div class="tr-line" data-trs="' + i + '"></div>' +
      '<div class="pc-tags">' +
      (r.catKo || r.districtKo ? '<span>' + esc([r.catKo, r.districtKo].filter(Boolean).join(' · ')) + '</span>' : '') +
      (!window.SHSearch.hasHanzi(zn) ? '<span>영문 이름 · 중국어 주소 없음</span>' : '') +
      '</div>' +
      (r.sub ? '<div class="zh-addr">' + esc(String(r.sub).slice(0, 70)) + '</div>' : '') +
      '</div><span class="badge-osm">지도</span></div>' +
      '<div class="copyrow">' +
      '<button class="copybig" data-act="ext-copy" data-k="' + i + '">📋 주소 복사</button>' +
      '<button class="btn tiny" data-act="ext-show" data-k="' + i + '">기사님께 크게</button></div>' +
      '<div class="grid2">' +
      '<button class="btn tiny" data-act="ext-dest" data-k="' + i + '">여기로 가기</button>' +
      '<button class="btn tiny" data-act="ext-amap" data-k="' + i + '">고덕지도</button></div></article>';
  }

  function cardFor(p) {
    if (!p) return '';
    return (p.cat === '먹거리' && !p.lat) ? foodCard(p) : placeCard(p);
  }

  /* 외부 결과의 중국어 이름을 한국어로 옮겨 제목에 넣어요 (한 번 옮긴 건 기억) */
  function applyTr() {
    if (!state.online || !state.online.list) return;
    state.online.list.slice(0, 6).forEach(function (r, i) {
      var el = document.querySelector('[data-trk="' + i + '"]');
      var sub = document.querySelector('[data-trs="' + i + '"]');
      if (!el) return;
      if (r.nameKo) { el.textContent = r.nameKo; if (sub) sub.textContent = '지도에 한국어 이름이 있어요'; return; }
      var zn = r.zh || r.name || '';
      if (!zn || !window.SHSearch.hasHanzi(zn) || el.getAttribute('data-tr-done')) return;
      el.setAttribute('data-tr-done', '1');
      if (sub) sub.textContent = '한국어로 옮기는 중…';
      window.SHSearch.localize(zn).then(function (ko) {
        var e2 = document.querySelector('[data-trk="' + i + '"]');
        var s2 = document.querySelector('[data-trs="' + i + '"]');
        if (!e2) return;
        if (ko) {
          e2.textContent = ko;
          if (s2) s2.textContent = '중국어 이름을 한국어로 옮긴 것 (읽기 도움)';
          try { if (state.online && state.online.list[i]) state.online.list[i].nameKo = ko; } catch (e3) { }
        }
        else if (s2) s2.textContent = '한국어 표기가 없어요 · 중국어 이름을 기사님께 보여 주세요';
      });
    });
  }

  function topTiles() {
    var ids = ['bund', 'yuyuan', 'nanjing', 'disney', 'pearl', 'xintiandi', 'hongqiao-rail', 'pudong'];
    return '<div class="tilegrid">' + ids.map(function (id) {
      var p = byId(id); if (!p) return '';
      return '<button class="tile" data-act="show-zh" data-id="' + id + '"><b>' + esc(p.ko) + '</b><span class="zh-sub">' + esc(p.zh) + '</span></button>';
    }).join('') + '</div>';
  }

  /* ── 홈 ─────────────────────────────────────── */
  function viewHome() {
    var h = hotelPlace();
    var hour = new Date().getHours();
    var greet = hour < 6 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
    return '<section class="hero"><p class="greet">' + greet + ' · 필요한 걸 바로 여세요</p></section>' +
      '<div class="big4">' +
      '<button class="bigbtn" data-act="tab" data-tab="menu"><span class="bi">🍜</span><span class="bt">메뉴판 번역</span><span class="bs">찍으면 한국어로</span></button>' +
      '<button class="bigbtn" data-act="open-taxi"><span class="bi">🚕</span><span class="bt">택시</span><span class="bs">제대로 가는지 확인</span></button>' +
      '<button class="bigbtn" data-act="tab" data-tab="places"><span class="bi">🔎</span><span class="bt">장소 검색</span><span class="bs">한국어로 찾기</span></button>' +
      '<button class="bigbtn danger" data-act="tab" data-tab="emergency"><span class="bi">🆘</span><span class="bt">위급상황</span><span class="bs">경찰·구급차·영사관·병원</span></button>' +
      '</div>' +
      '<button class="card phraserow" data-act="open-walk"><b>🚶 도보 길찾기</b><span class="zh-sub">출발·도착을 고르면 애플 지도 앱으로 안내</span><span class="arrow">›</span></button>' +
      '<button class="card phraserow" data-act="near"><b>📍 내 주변 가까운 곳</b><span class="zh-sub">위치를 허용하면 지금 있는 곳에서 거리순으로</span><span class="arrow">›</span></button>' +

      (h ? '<article class="card placecat"><div class="pc-tap static"><div class="pc-title">' + esc(h.ko) + '</div>' +
        (h.zh ? '<div class="zh-sub">' + esc(h.zh) + '</div>' : '') +
        '<div class="addr-ko">내 숙소</div></div>' +
        '<div class="grid2"><button class="btn sm" data-act="copy" data-id="myhotel">주소 복사</button>' +
        '<button class="btn sm" data-act="open-taxi">택시로 가기</button></div></article>'
        : '') +

      '<h2 class="grouptitle">지금 많이 찾는 곳</h2>' +
      '<div class="tilegrid">' +
      ['bund', 'yuyuan', 'nanjing', 'hongqiao-airport'].map(function (id) {
        var p = byId(id); if (!p) return '';
        return '<button class="tile" data-act="show-zh" data-id="' + id + '"><b>' + esc(p.ko) + '</b><span class="zh-sub">' + esc(p.zh) + '</span></button>';
      }).join('') +
      '</div>' +

      '<h2 class="grouptitle">회화</h2>' +
      D.phrases.slice(0, 3).map(function (p) {
        return '<button class="card phraserow" data-act="show-phrase" data-ko="' + esc(p.ko) + '" data-zh="' + esc(p.zh) + '" data-kr="' + esc(p.kr || '') + '">' +
          '<b>' + esc(p.ko) + '</b><span class="zh-sub">' + esc(p.zh) + (p.kr ? ' · ' + esc(p.kr) : '') + '</span><span class="arrow">›</span></button>';
      }).join('') +
      '<button class="btn wide sm" data-act="tab" data-tab="phrases">회화 전체 보기</button>' +

      '<h2 class="grouptitle">교통</h2>' +
      '<button class="card phraserow" data-act="tab" data-tab="info">' +
      '<b>공항에서 시내로 · 택시 요금 · 지하철</b><span class="zh-sub">마그레브 8분, 시내 공항선 40분</span><span class="arrow">›</span></button>' +

      (standalone ? '' : installCard(false));
  }

  function installCard(expanded) {
    var ios = '<ol class="steps">' +
      '<li><b>사파리</b>로 이 페이지를 열고, 화면 <b>아래쪽 가운데 공유 버튼</b>(네모에서 화살표가 나오는 모양)을 누르세요.</li>' +
      '<li>목록을 조금 내리면 <b>“홈 화면에 추가”</b>가 있어요. 누르세요.</li>' +
      '<li>오른쪽 위 <b>“추가”</b>를 누르면 홈 화면에 아이콘이 생기고, 앱처럼 주소창 없이 열려요.</li>' +
      '</ol><div class="small">카카오톡·인스타 안의 브라우저에서는 안 돼요. 꼭 사파리로 열어 주세요.</div>';
    var and = '<ol class="steps">' +
      '<li><b>크롬</b>으로 이 페이지를 열고 오른쪽 위 <b>⋮</b> 메뉴를 누르세요.</li>' +
      '<li><b>“홈 화면에 추가”</b> 또는 <b>“앱 설치”</b>를 누르세요.</li>' +
      '<li><b>“추가”</b>를 누르면 홈 화면 아이콘으로 앱처럼 열려요.</li></ol>';
    return '<article class="card install">' +
      '<div class="row"><span class="ico-big">📲</span><div><b>홈 화면에 추가</b>' +
      '<div class="small">앱처럼 주소창 없이 열리고, 인터넷이 끊겨도 열려요.</div></div></div>' +
      (expanded || !expanded ? (isIOS ? ios : and) : '') +
      '</article>';
  }

  /* ── 장소 ───────────────────────────────────── */
  var CATS = ['전체', '내 주변', '명소', '쇼핑', '먹거리', '카페', '산책', '공항·역', '근교', '병원', '숙소'];

  function viewPlaces() {
    var cat = state.cat || '전체';
    return '<section class="view-head"><h1>장소 검색</h1><p>한국어 · 초성(ㅇㅇㅌ) · 중국어 · 영어로 찾아요. 중국어 이름과 주소도 함께 보여 드려요.</p></section>' +
      '<div class="searchwrap"><input id="q" type="search" inputmode="search" enterkeyhint="search" placeholder="예) 와이탄, ㅇㅇㅌ, 훙차오, 성젠, 병원" value="' + esc(state.q || '') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
      (state.q ? '<button class="clearq" data-act="clear-q" aria-label="지우기">×</button>' : '') + '</div>' +
      '<div class="chips">' + CATS.map(function (c) {
        return '<button class="chip' + (c === cat ? ' on' : '') + '" data-act="cat" data-cat="' + c + '">' + c + '</button>';
      }).join('') + '</div>' +
      '<div id="plist">' + placeList() + '</div>';
  }

  function placeList() {
    var q = (state.q || '').trim();
    if (q) return searchResults(q);
    if (state.cat === '내 주변') return nearList();
    if (state.cat && state.cat !== '전체') return catList(state.cat);
    return groupedCards();
  }

  function markDist(list) {
    list.forEach(function (p) {
      if (!p) return;
      if (state.pos && p.lat) p.__d = window.SHSearch.distance(state.pos, p);
      else delete p.__d;
    });
    return list;
  }

  function sortToggle() {
    return '<div class="sorttog">' +
      '<button class="st' + (state.sort !== 'dist' ? ' on' : '') + '" data-act="sort" data-sort="rel">관련도순</button>' +
      '<button class="st' + (state.sort === 'dist' ? ' on' : '') + '" data-act="sort" data-sort="dist">거리순</button></div>';
  }

  /* 검색 결과 화면: 앱 장소 → 지도에서 더 찾기 → 연관 검색어 → 추천 */
  function searchResults(q) {
    var r = window.SHSearch.search(q);
    var items = r.items.slice();
    if (state.sort === 'dist' && state.pos) {
      items.sort(function (a, b) { return window.SHSearch.distance(state.pos, a.p) - window.SHSearch.distance(state.pos, b.p); });
    }
    var pos = items.map(function (it) { return it.p; });
    var shownIds = {};
    items.forEach(function (it) { shownIds[it.p.id] = 1; });
    var rel = (r.related || []).map(function (it) { return it.p; }).filter(function (p) { return p && !shownIds[p.id]; });
    markDist(pos.concat(rel));
    var h = '<div class="res-top"><span class="res-n">' + (r.empty ? '앱에 저장된 곳 중엔 없어요' : '검색 결과 ' + items.length + '곳') + '</span>' +
      (state.pos ? sortToggle() : '') + '</div>';
    if (r.intent && (r.intent.label || r.intent.note)) {
      h += '<article class="card intent"><b>💡 ' + esc(r.intent.label || q) + '</b>' +
        (r.intent.note ? '<div class="small">' + esc(r.intent.note) + '</div>' : '') + '</article>';
    }
    if (items.length) {
      h += '<div id="localRes">' + items.map(function (it) { return cardFor(it.p); }).join('') + '</div>';
      if (state.pos && r.items.length > 3) h += '<div class="tiny center">거리를 누르면 가까운 순으로 바뀌어요</div>';
    }
    if (rel.length) h += '<h2 class="grouptitle">관련 장소</h2>' + rel.map(cardFor).join('');
    h += onlineBox(q);
    var sug = (r.suggestions || []).filter(function (s) { return window.SHSearch.norm(s) !== window.SHSearch.norm(q); });
    if (sug.length) {
      h += '<h2 class="grouptitle">이런 검색어는 어때요</h2><div class="chips wrap">' +
        sug.map(function (s) { return '<button class="chip" data-act="sug" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>';
    }
    var rec = r.empty ? (r.recommendations || []).map(function (it) { return it.p; }) : [];
    if (rec.length) h += '<h2 class="grouptitle">이런 곳은 어때요</h2>' + rec.map(cardFor).join('');
    return h;
  }

  function onlineBox(q) {
    return '<div id="onlineBox">' + onlineInner(q) + '</div>';
  }
  function onlineInner(q) {
    var o = state.online;
    var h = '<h2 class="grouptitle">지도에서 더 찾기 <span class="gt-n">OPENSTREETMAP</span></h2>';
    if (!navigator.onLine) {
      return h + '<article class="card small">인터넷이 없어 지도 검색은 건너뛰었어요. 위에 저장된 장소로도 대부분 찾을 수 있어요.</article>';
    }
    if (!o || o.q !== q) return h + '<article class="card small">지도에서 “‘' + esc(q) + '”를 찾아볼게요…</article>';
    if (o.loading) return h + '<article class="card small" id="onlineLoad">🔎 “‘' + esc(q) + '”를 지도에서 찾는 중이에요…</article>';
    if (o.list && o.list.length) {
      return h + '<div class="tiny">중국어로만 적힌 장소도 있어요. 중국어 이름을 한국어로 옮겨 함께 보여 드려요.</div>' +
        o.list.map(function (r, i) { return extCard(r, i); }).join('');
    }
    return h + '<article class="card small">지도에서도 찾지 못했어요. 다른 말로 찾아보거나, 아래 버튼으로 현지 지도에 바로 검색해 보세요.' +
      '<div class="grid2" style="margin-top:10px">' +
      '<button class="btn sm" data-act="amap-q" data-q="' + esc(q) + '">고덕지도에서 찾기</button>' +
      '<button class="btn sm" data-act="papago-q" data-q="' + esc(q) + '">파파고로 번역</button></div></article>';
  }

  var onlineTimer = null;
  function scheduleOnline(q) {
    q = String(q || '').trim();
    clearTimeout(onlineTimer);
    if (!q) { state.online = null; return; }
    state.online = { q: q, loading: true, list: [] };
    var seq = (state.onlineSeq = (state.onlineSeq || 0) + 1);
    onlineTimer = setTimeout(function () {
      window.SHSearch.online(q, state.pos || null).then(function (list) {
        if (seq !== state.onlineSeq) return;
        list.forEach(function (r) {
          r.id = 'ext-' + r.lat.toFixed(5) + ',' + r.lng.toFixed(5);
          regExt({ id: r.id, ko: r.nameKo || r.zh || r.name, zh: r.zh || r.name, addrZh: r.sub || '', addrKo: r.sub || '', lat: r.lat, lng: r.lng, wgs: { lat: r.lat, lng: r.lng }, cat: r.catKo || '', ext: true });
        });
        var seen = {};
        list = list.filter(function (r) {
          var k = r.nameKo || r.zh || r.name || '';
          seen[k] = (seen[k] || 0) + 1;
          return seen[k] <= 3;
        });
        state.online = { q: q, loading: false, list: list };
        var b = $('#onlineBox');
        if (b && (state.q || '').trim() === q) { b.innerHTML = onlineInner(q); applyTr(); }
      }).catch(function () {
        if (seq !== state.onlineSeq) return;
        state.online = { q: q, loading: false, list: [] };
        var b = $('#onlineBox');
        if (b && (state.q || '').trim() === q) { b.innerHTML = onlineInner(q); }
      });
    }, 420);
  }

  function nearList() {
    if (!state.pos) {
      if (state.posState === 'loading') return '<article class="card small">📍 현재 위치를 확인하는 중이에요…</article>';
      return '<article class="card"><b>📍 내 주변</b>' +
        '<div class="small">위치를 허용하면 지금 있는 곳에서 가까운 장소를 거리순으로 보여 드려요. (상하이 밖이어도 저장된 장소는 거리를 알려 드려요)</div>' +
        (state.posState === 'denied' ? '<div class="errbox" style="margin-top:10px">위치 권한이 꺼져 있어요. 사파리 주소창 왼쪽 ‘aA’ → 웹사이트 설정에서 위치를 허용해 주세요.</div>' : '') +
        '<div class="grid2" style="margin-top:10px"><button class="btn primary sm" data-act="near">위치 허용하기</button>' +
        '<button class="btn sm" data-act="tab" data-tab="places">전체 보기</button></div></article>';
    }
    var list = window.SHSearch.nearBy(state.pos, 12, 5000);
    if (!list.length) return '<article class="card small">5km 안에 저장된 장소가 없어요. 위 검색창에서 찾아보세요.</article>';
    list.forEach(function (it) { it.p.__d = it.d; });
    return '<div class="res-top"><span class="res-n">내 위치에서 가까운 순 · ‘' + (state.pos.approx ? '마지막 위치' : '지금 위치') + '</span></div>' +
      list.map(function (it) { return cardFor(it.p); }).join('');
  }

  function catList(cat) {
    var list;
    if (cat === '숙소') {
      var hp = hotelPlace();
      if (!hp) return '<article class="card"><b>내 숙소</b><div class="small">숙소 이름과 중국어 주소를 저장해 두면, 여기서 바로 주소 복사·택시가 돼요.</div>' +
        '<button class="btn primary sm wide" style="margin-top:10px" data-act="edit-hotel">숙소 등록하기</button></article>';
      list = [hp];
    } else if (cat === '카페') {
      list = allPlaces().concat(FOODS).filter(function (p) {
        return (p.tags || []).indexOf('카페') >= 0 || p.cat === '카페' || (p.kind || '').indexOf('카페') >= 0;
      });
    } else if (cat === '병원') {
      list = HOSPITAL_PLACES.slice();
    } else if (cat === '근교') {
      list = PLACES.filter(function (p) { return p.region === 'near'; });
    } else {
      list = allPlaces().concat(FOODS).filter(function (p) { return p.cat === cat; });
    }
    if (!list.length) return '<article class="card small">아직 없어요. 위 검색창에서 찾아보세요.</article>';
    if (state.pos) {
      list = list.slice().sort(function (a, b) {
        var da = a.lat ? window.SHSearch.distance(state.pos, a) : Infinity;
        var db = b.lat ? window.SHSearch.distance(state.pos, b) : Infinity;
        return da - db;
      });
    }
    markDist(list);
    return list.map(cardFor).join('');
  }

  function groupedCards() {
    var h = '';
    var hp = hotelPlace();
    if (hp) { markDist([hp]); h += placeCard(hp); }

    var recq = window.SHSearch.recent.list();
    if (recq.length) {
      h += '<h2 class="grouptitle">최근 검색어</h2><div class="chips wrap">' +
        recq.map(function (sq) { return '<button class="chip" data-act="sug" data-q="' + esc(sq) + '">' + esc(sq) + '</button>'; }).join('') +
        '</div>';
    }

    if (state.pos) {
      var near = window.SHSearch.nearBy(state.pos, 3, 3000);
      if (near.length) {
        near.forEach(function (it) { it.p.__d = it.d; });
        h += '<h2 class="grouptitle">내 주변 가까운 곳</h2>' + near.map(function (it) { return cardFor(it.p); }).join('');
        h += '<button class="morebtn" data-act="cat" data-cat="내 주변">내 주변 전체 보기 ›</button>';
      }
    } else {
      h += '<button class="card nearcta" data-act="near"><span class="ico-big">📍</span><span class="nc-t"><b>내 주변 가까운 곳</b><span class="small">위치를 허용하면 거리순으로 보여 드려요</span></span><span class="arrow">›</span></button>';
    }

    var favs = window.SHSearch.fav.list().map(byId).filter(Boolean);
    if (favs.length) { markDist(favs); h += '<h2 class="grouptitle">즐겨찾기</h2>' + favs.map(cardFor).join(''); }

    var rec = window.SHSearch.copied.list();
    if (rec.length) {
      h += '<h2 class="grouptitle">최근 복사한 곳</h2><div class="card reclist">' + rec.map(function (it) {
        var p = byId(it.id);
        var txt = [it.addrZh, it.zh].filter(Boolean).join(' ') || it.zh || it.ko;
        return '<div class="recrow">' +
          '<button class="recmain" data-act="rec-open" data-id="' + esc(it.id) + '"><b>' + esc(it.ko || '') + '</b>' +
          (it.zh && it.zh !== it.ko ? '<span class="zh-sub">' + esc(it.zh) + '</span>' : '') + '</button>' +
          '<button class="mini" data-act="copy" data-copy="' + esc(txt) + '">복사</button></div>';
      }).join('') + '<button class="linkbtn" data-act="rec-clear">기록 지우기</button></div>';
    }

    h += '<h2 class="grouptitle">지금 많이 찾는 곳</h2>' + topTiles();

    var groups = [
      { k: 'ming', t: '명소 · 거리', list: PLACES.filter(function (p) { return p.cat === '명소' && p.region !== 'near'; }) },
      { k: 'shop', t: '쇼핑 · 시장', list: PLACES.filter(function (p) { return p.cat === '쇼핑'; }) },
      { k: 'walk', t: '산책 · 카페 거리', list: PLACES.filter(function (p) { return p.cat === '산책' && p.region !== 'near'; }) },
      { k: 'food', t: '먹거리 · 카페', list: PLACES.filter(function (p) { return p.cat === '먹거리'; }).concat(FOODS) },
      { k: 'trans', t: '공항 · 역', list: PLACES.filter(function (p) { return p.cat === '공항·역'; }) },
      { k: 'near', t: '근교 당일치기', list: PLACES.filter(function (p) { return p.region === 'near'; }) },
      { k: 'hosp', t: '긴급 병원', list: HOSPITAL_PLACES }
    ];
    groups.forEach(function (g) {
      if (!g.list.length) return;
      var full = !!state.open[g.k];
      var show = full ? g.list : g.list.slice(0, 4);
      markDist(show);
      h += '<h2 class="grouptitle">' + g.t + ' <span class="gt-n">' + g.list.length + '</span></h2>' + show.map(cardFor).join('');
      if (!full && g.list.length > 4) {
        h += '<button class="morebtn" data-act="grp" data-g="' + g.k + '">' + g.t + ' ' + (g.list.length - 4) + '곳 더 보기 ›</button>';
      }
    });
    return h;
  }

  /* ── 위급 ───────────────────────────────────── */
  // 위급할 때 한눈에: ① 신고 번호(크게) ② 전화로 할 말 ③ 영사관 ④ 긴급 병원 ⑤ 상황별 대처
  var EM_ICON = { police: '👮', ambulance: '🚑', fire: '🚒', traffic: '🚓' };
  var EM_SAY = [
    { ko: '저는 한국인 관광객이에요. 중국어를 못해요.', zh: '我是韩国游客，不会说中文。', kr: '워 스 한궈 여우커, 부 후이 숴 중원' },
    { ko: '영어 할 수 있는 분 바꿔 주세요.', zh: '请找会说英语的人。', kr: '칭 자오 후이 숴 잉위 더 런' },
    { ko: '사람이 다쳤어요. 구급차를 보내 주세요.', zh: '有人受伤了，请派救护车。', kr: '여우 런 셔우상 러, 칭 파이 지우후처' },
    { ko: '도둑맞았어요.', zh: '我被偷了。', kr: '워 뻬이 터우 러' }
  ];
  function emCallCard(l, big) {
    return '<button class="em-call' + (big ? ' big' : '') + '" data-act="call" data-tel="' + esc(l.number) + '">' +
      '<span class="em-ico" aria-hidden="true">' + (EM_ICON[l.id] || '☎') + '</span>' +
      '<span class="em-name">' + esc(l.ko) + '</span>' +
      '<span class="em-num">' + esc(l.number) + '</span>' +
      '<span class="em-note">' + esc(l.note) + '</span>' +
      '<span class="em-go">눌러서 전화</span></button>';
  }
  function viewEmergency() {
    var E = D.emergency;
    var big = E.hotlines.filter(function (l) { return l.id === 'police' || l.id === 'ambulance'; });
    var small = E.hotlines.filter(function (l) { return l.id !== 'police' && l.id !== 'ambulance'; });
    var consulate = byId('consulate');
    var h = hotelPlace();
    return '<section class="view-head"><h1>위급상황</h1><p>번호를 누르면 바로 전화가 걸려요. 인터넷이 없어도 열려요.</p></section>' +

      // ① 신고
      '<h2 class="em-h"><span class="em-step">1</span>신고 · 중국 현지 번호 (무료)</h2>' +
      '<div class="em-grid2">' + big.map(function (l) { return emCallCard(l, true); }).join('') + '</div>' +
      '<div class="em-grid2">' + small.map(function (l) { return emCallCard(l, false); }).join('') + '</div>' +

      // ② 전화로 할 말
      '<article class="card em-say"><b>전화가 연결되면 이렇게</b>' +
      '<div class="small">문장을 누르면 크게 보여 줘요. 한국어 발음대로 읽어도 돼요.</div>' +
      EM_SAY.map(function (p) {
        return '<button class="em-line" data-act="show-phrase" data-ko="' + esc(p.ko) + '" data-zh="' + esc(p.zh) + '" data-kr="' + esc(p.kr) + '">' +
          '<span class="ko">' + esc(p.ko) + '</span><span class="zh">' + esc(p.zh) + '</span><span class="kr">🔊 ' + esc(p.kr) + '</span></button>';
      }).join('') +
      (h ? '<button class="btn wide sm" data-act="show-zh" data-id="myhotel">내 숙소 주소 크게 보여 주기 (지금 있는 곳 설명용)</button>'
         : '<div class="tiny" style="margin-top:8px">숙소를 등록해 두면 여기서 숙소 주소를 바로 보여 줄 수 있어요.</div>') +
      '</article>' +

      // ③ 영사관
      '<h2 class="em-h"><span class="em-step">2</span>영사관 · 한국어로 도움</h2>' +
      '<div class="em-list">' + E.support.map(function (l) {
        var badge = /24시간/.test(l.ko) ? '<span class="em-badge">24시간</span>' : '';
        return '<div class="em-row">' +
          '<div class="em-row-t"><b>' + esc(l.ko.replace(/\s*\(24시간\)/, '')) + '</b>' + badge +
          '<div class="em-row-n">' + esc(l.number) + '</div>' +
          '<div class="em-row-d">' + esc(l.note) + '</div></div>' +
          '<button class="em-dial" data-act="call" data-tel="' + esc(l.number) + '" aria-label="' + esc(l.ko) + ' 전화">전화</button></div>';
      }).join('') + '</div>' +
      (consulate ? '<div class="grid2 em-acts">' +
        '<button class="btn sm" data-act="show-zh" data-id="consulate">영사관 주소 크게 보기</button>' +
        '<button class="btn sm" data-act="open-taxi" data-id="consulate">영사관까지 택시</button></div>' : '') +

      // ④ 긴급 병원
      '<h2 class="em-h" id="hospitals"><span class="em-step">3</span>긴급 병원 ' + HOSPITAL_PLACES.length + '곳 · 외국어 진료</h2>' +
      '<div class="em-list">' + HOSPITAL_PLACES.map(function (p) {
        var h24 = (p.deps || []).some(function (d) { return /24시간/.test(d); });
        return '<div class="em-hos">' +
          '<div class="em-hos-t"><b>' + esc(p.ko) + '</b>' +
          (h24 ? '<span class="em-badge">24시간 응급</span>' : '') +
          '<span class="em-lang">' + esc(p.langs || '') + '</span></div>' +
          '<div class="em-row-d">' + esc(p.addrKo || '') + '</div>' +
          '<div class="em-hos-a">' +
          (p.phone ? '<button class="btn primary sm" data-act="call" data-tel="' + esc(p.phone) + '">전화</button>' : '') +
          '<button class="btn sm" data-act="open-taxi" data-id="' + p.id + '">택시</button>' +
          '<button class="btn sm" data-act="show-zh" data-id="' + p.id + '">주소 보여주기</button>' +
          '</div></div>';
      }).join('') + '</div>' +

      // ⑤ 상황별
      '<h2 class="em-h"><span class="em-step">4</span>이럴 땐 이렇게</h2>' +
      E.guides.map(function (g) {
        return '<details class="card guide"><summary>' + esc(g.title) + '</summary><div class="body"><ol>' +
          g.steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol></div></details>';
      }).join('');
  }

  /* ── 회화 ───────────────────────────────────── */
  function viewPhrases() {
    var cats = ['전체'].concat(D.phrases.map(function (p) { return p.cat; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var cat = state.pcat || '전체';
    var list = D.phrases.filter(function (p) { return cat === '전체' || p.cat === cat; });
    return subHead('회화', 'more') +
      '<div class="chips">' + cats.map(function (c) {
        return '<button class="chip' + (c === cat ? ' on' : '') + '" data-act="pcat" data-cat="' + c + '">' + c + '</button>';
      }).join('') + '</div>' +
      list.map(function (p) {
        return '<article class="card phrase">' + pair(p.ko, p.zh) +
          (p.kr ? '<div class="kr">🔊 ' + esc(p.kr) + '</div>' : '') +
          '<div class="py">' + esc(p.py) + '</div>' +
          '<div class="grid2" style="margin-top:10px">' +
          '<button class="btn primary sm" data-act="show-phrase" data-ko="' + esc(p.ko) + '" data-zh="' + esc(p.zh) + '" data-kr="' + esc(p.kr || '') + '">크게 보여 주기</button>' +
          '<button class="btn sm" data-act="copy" data-copy="' + esc(p.zh) + '">중국어 복사</button>' +
          '</div></article>';
      }).join('') +
      '<article class="card"><div class="tiny">🔊 파란 글씨는 한국어로 적은 발음이에요. 그대로 또박또박 읽으면 대부분 알아들어요. 그 아래는 병음(성조 표기)이에요. 숫자·금액은 계산기 화면이나 손가락으로 함께 보여 주면 가장 확실해요.</div></article>';
  }

  /* ── 교통 ───────────────────────────────────── */
  function viewInfo() {
    var t = D.transport;
    return subHead('교통', 'more') +
      t.airport.map(function (a) {
        return '<article class="card"><h2>' + esc(a.title) + '</h2><div class="kv">' +
          a.rows.map(function (r) { return '<div class="item"><b>' + esc(r.k) + '</b><span>' + esc(r.v) + '</span></div>'; }).join('') +
          '</div></article>';
      }).join('') +
      '<article class="card"><h2>택시 요금</h2><div class="kv">' +
      t.taxi.rows.map(function (r) { return '<div class="item"><b>' + esc(r.k) + '</b><span>' + esc(r.v) + '</span></div>'; }).join('') +
      '</div><h3 class="mid">타는 법 · 바가지 피하기</h3><ol class="bullet">' +
      t.taxi.tips.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<button class="btn primary sm wide" style="margin-top:12px" data-act="open-taxi">택시 모드 열기</button></article>' +
      '<article class="card"><h2>지하철</h2><ol class="bullet">' +
      t.metro.howto.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></article>' +
      t.metro.lines.map(function (l) {
        return '<article class="card"><div class="linehead"><span class="dotline" style="background:' + l.color + '"></span>' + esc(l.name) + '</div>' +
          '<div class="small" style="margin:4px 0 8px">' + esc(l.note) + '</div>' +
          '<div class="stations">' + l.stations.map(function (s) { return esc(s); }).join(' · ') + '</div></article>';
      }).join('') +
      '<article class="card"><h2>깔아 두면 좋은 앱</h2>' +
      t.apps.map(function (a) { return '<div class="approw"><b>' + esc(a.ko) + '</b><div class="small">' + esc(a.why) + '</div></div>'; }).join('') +
      '</article>' +
      '<article class="card"><div class="tiny">정보 기준일 ' + esc(D.meta.updated) + '. 요금·운행시간은 현지 사정으로 바뀔 수 있어요. ' +
      '마그레브·시내 공항선·택시 요금은 상하이시·공항 공식 안내, 지하철 시각은 상하이지하철 안내를 참고했습니다.</div></article>';
  }

  /* ── 더보기 ─────────────────────────────────── */
  function viewMore() {
    var h = hotel();
    var rows = [
      { t: '메뉴판 번역', s: '찍거나 붙여넣으면 한국어로', act: 'tab', tab: 'menu' },
      { t: '회화', s: '택시·호텔·식당에서 쓸 문장', act: 'tab', tab: 'phrases' },
      { t: '교통', s: '공항에서 시내로 · 택시 요금 · 지하철', act: 'tab', tab: 'info' },
      { t: '내 숙소', s: h ? (h.name + ' · ' + (h.zh || '')) : '숙소를 등록하면 택시 버튼이 바로 붙어요', act: 'edit-hotel' },
      { t: '업데이트 안내', s: '이번에 달라진 점 다시 보기', act: 'update-open' },
      { t: '홈 화면에 추가', s: '앱처럼 주소창 없이 열기', act: 'tab', tab: 'install' },
      { t: '정보와 출처', s: '기준일 ' + D.meta.updated, act: 'tab', tab: 'about' }
    ];
    return '<section class="view-head"><h1>더보기</h1></section>' +
      rows.map(function (r) {
        return '<button class="card menuro" data-act="' + r.act + '"' + (r.tab ? ' data-tab="' + r.tab + '"' : '') + '>' +
          '<div><b>' + esc(r.t) + '</b><div class="small">' + esc(r.s) + '</div></div><span class="arrow">›</span></button>';
      }).join('');
  }

  function viewInstall() {
    return subHead('홈 화면에 추가', 'more') +
      '<article class="card">' + (standalone
        ? '<div class="row"><span class="ico-big">✅</span><div><b>이미 앱으로 열려 있어요</b><div class="small">홈 화면 아이콘으로 열면 주소창 없이 뜨고, 오프라인에서도 열립니다.</div></div></div>'
        : installCard(true).replace('<article class="card install">', '<div>').replace('</article>', '</div>')) + '</article>' +
      '<article class="card"><h2>왜 홈 화면에 추가하나요</h2><ol class="bullet">' +
      '<li>주소창·브라우저 버튼 없이 앱처럼 전체 화면으로 열려요.</li>' +
      '<li>한 번 열어 두면 서비스 워커가 파일을 저장해, 지하철처럼 인터넷이 약한 곳에서도 화면이 열려요. (도보·택시 경로 계산은 인터넷 필요)</li>' +
      '<li>새 버전을 올리면 앱을 다시 열 때 자동으로 최신으로 바뀝니다.</li>' +
      '</ol></article>';
  }

  function viewAbout() {
    return subHead('정보와 출처', 'more') +
      '<article class="card"><h2>정보 기준일</h2><div class="small">' + esc(D.meta.updated) + ' 확인. 요금·운행시간은 바뀔 수 있어요.</div>' +
      '<h3 class="mid">어디서 가져왔나요</h3><ol class="bullet">' +
      '<li>장소·병원·비상연락처·행동요령: woosgi/shanghai iOS 앱에 정리해 둔 값.</li>' +
      '<li>공항 주소: 상하이 공항 공식 안내와 공항 안내 사이트.</li>' +
      '<li>마그레브 운행·요금: 상하이공항 홈페이지 자기부상 안내(2025-08 갱신), 자기부상 공식 안내.</li>' +
      '<li>택시 요금: 상하이시 교통위원회·발개위 공개 자료, 상하이시 영문 안내.</li>' +
      '<li>시내 공항선(市域机场线): 개통 보도와 2026-04 운행도표 보도.</li>' +
      '<li>지하철 2호선 역·첫차·막차: 상하이지하철 전노선 시각표(2026-04), 고덕지도 노선 안내.</li>' +
      '</ol></article>' +
      '<article class="card"><h2>도보·택시 경로</h2><div class="small">OpenStreetMap 데이터를 쓰는 FOSSGIS 공개 라우팅(도보·자동차)에서 받아옵니다. 지도 그림은 직접 그린 참고용 도식이고, 실제 턴바이트는 애플 지도·고덕지도로 넘기는 게 가장 정확해요.</div></article>';
  }

  /* ── 메뉴판 번역 ───────────────────────────────
   * 아이폰 앱(상하이 클로드)의 메뉴판 기능을 웹으로 옮겼어요.
   * 1) 사진 → 글자 읽기(Tesseract, 인터넷 필요)  2) 아이폰 카메라 '텍스트 인식'으로 복사해 붙여넣기(오프라인 OK)
   * 3) 메뉴 사전에서 찾기. 읽은 글자는 앱에 넣은 98개 메뉴 사전 + 재료·조리법 단어로 풀어요. */
  var MB = window.SH_MENU || { dishes: [], ingWords: [], kindWords: [], modWords: [], samples: [], cats: [] };
  var MBsorted = MB.dishes.slice().sort(function (a, b) { return b.zh.length - a.zh.length; });
  var M = { dishes: null, unknown: [], img: '', busy: false, prog: 0, stage: '', err: '', q: '', cat: '전체', paste: false, keyOpen: false, shop: '' };
  var SPICE = [['안 매움', 's0'], ['약간 매움', 's1'], ['매움', 's2'], ['아주 매움', 's3']];
  var HANZI = /[㐀-鿿]/;

  function menuSpice(zh) {
    if (/麻辣|水煮|香辣|辣子/.test(zh)) return 3;
    if (/微辣|小辣/.test(zh)) return 1;
    if (/辣|干锅/.test(zh)) return 2;
    return 0;
  }
  function menuPrice(line) {
    var m = line.match(/[¥￥]\s*(\d{1,4}(?:\.\d{1,2})?)/) || line.match(/(\d{1,4}(?:\.\d{1,2})?)\s*元/) || line.match(/(\d{1,4})\s*块/) ||
      line.match(/(?:^|\s)(\d{1,4}(?:\.\d{1,2})?)\s*$/);
    return m ? '¥' + m[1] : '';
  }
  // 사전에 없는 이름을 재료·종류·조리법 단어로 풀어요 (예: 鲜肉锅贴 → 돼지고기 군만두)
  function menuDescribe(zh) {
    var rest = zh, kind = '', cat = '', ings = [], mods = [];
    MB.kindWords.slice().sort(function (a, b) { return b[0].length - a[0].length; }).forEach(function (w) {
      if (rest.indexOf(w[0]) >= 0) { if (!kind) { kind = w[1]; cat = w[2]; } rest = rest.split(w[0]).join(' '); }
    });
    MB.ingWords.slice().sort(function (a, b) { return b[0].length - a[0].length; }).forEach(function (w) {
      if (rest.indexOf(w[0]) >= 0) { if (ings.indexOf(w[1]) < 0) ings.push(w[1]); rest = rest.split(w[0]).join(' '); }
    });
    MB.modWords.forEach(function (w) { if (zh.indexOf(w[0]) >= 0 && mods.indexOf(w[1]) < 0) mods.push(w[1]); });
    if (!kind && !ings.length) return null;
    var parts = [];
    if (mods[0] && (!kind || mods[0] !== '구운')) parts.push(mods[0]);
    parts = parts.concat(ings.slice(0, 2));
    if (kind) parts.push(kind);
    var name = parts.join(' ') + (kind ? '' : ' 요리');
    if (/汤$/.test(zh) && kind && kind !== '수프') name += ' 탕';
    var sp = menuSpice(zh);
    var taste = sp >= 3 ? '아주 맵고 얼얼한 편이에요' : sp === 2 ? '매콤한 편이에요' : mods.indexOf('탕수') >= 0 ? '새콤달콤해요' :
      mods.indexOf('간장 조림') >= 0 ? '달짝지근하고 짭짤해요' : cat === '음료' ? '이름에 적힌 재료 맛이 나는 음료예요' : '담백한 편이에요';
    return { ko: name, cat: cat || '메뉴', spice: sp, taste: taste,
      ing: ings.length ? ings.join(', ') + ' (이름에서 읽은 재료)' : '이름에 재료가 안 적혀 있어요. 점원에게 확인하세요' };
  }
  /* 글자 풀이 사전: 사전에 없는 메뉴도 글자를 하나하나 풀어서 무슨 음식인지 알려 줘요 */
  var GLOSS_EXTRA = [
    // 조리법
    ['红烧', '간장 조림'], ['清蒸', '찜'], ['清炒', '담백하게 볶음'], ['爆炒', '센불 볶음'], ['小炒', '볶음'], ['干煸', '바싹 볶음'],
    ['干锅', '마른 냄비볶음'], ['水煮', '매운 기름 국물에 익힘'], ['油焖', '기름 조림'], ['黄焖', '간장 조림'], ['酱爆', '된장 볶음'],
    ['糖醋', '탕수(새콤달콤)'], ['鱼香', '새콤달콤 매콤 양념'], ['宫保', '땅콩·고추 볶음'], ['椒盐', '소금·후추 양념'], ['蒜蓉', '다진 마늘'],
    ['麻辣', '마라(얼얼하게 매운)'], ['香辣', '매콤한'], ['酸辣', '새콤매콤'], ['酸菜', '절인 배추'], ['泡椒', '절인 고추'], ['剁椒', '다진 절인 고추'],
    ['孜然', '쿠민 향신료'], ['铁板', '철판'], ['砂锅', '뚝배기'], ['石锅', '돌솥'], ['卤味', '간장 조림 반찬'], ['凉拌', '차가운 무침'],
    ['葱爆', '파 볶음'], ['葱油', '파기름'], ['白灼', '데침'], ['烧烤', '바비큐'], ['腊味', '중국식 훈제·소시지'], ['腊肠', '중국식 소시지'],
    ['醉', '술에 절인'], ['卤', '간장 조림'], ['炖', '푹 고음'], ['焖', '뚜껑 덮어 조림'], ['炒', '볶음'], ['炸', '튀김'], ['煎', '부침'],
    ['烤', '구이'], ['蒸', '찜'], ['煮', '삶음'], ['拌', '무침'], ['烩', '걸쭉하게 끓임'], ['熏', '훈제'], ['酱', '양념장'], ['焗', '오븐 구이'],
    ['烧', '조림·구이'], ['汆', '데침'], ['涮', '샤브샤브'], ['焖', '조림'], ['酥', '바삭한'], ['脆', '바삭한'], ['嫩', '부드러운'], ['香', '향긋한'],
    ['辣', '매운'], ['麻', '얼얼한'], ['酸', '새콤한'], ['甜', '달콤한'], ['咸', '짭짤한'], ['鲜', '신선한'], ['招牌', '대표 메뉴'], ['特色', '특선'],
    ['秘制', '비법 양념'], ['家常', '가정식'], ['农家', '시골식'], ['老', '전통식'], ['手工', '수제'], ['现', '즉석'],
    // 재료
    ['五花肉', '삼겹살'], ['排骨', '갈비'], ['里脊', '안심'], ['猪蹄', '족발'], ['猪肝', '돼지 간'], ['肥肠', '돼지 곱창'], ['腰花', '돼지 콩팥'],
    ['牛腩', '소 양지'], ['牛筋', '소 힘줄'], ['牛蛙', '식용 개구리'], ['羊排', '양갈비'], ['鸡翅', '닭날개'], ['鸡腿', '닭다리'], ['鸡爪', '닭발'],
    ['凤爪', '닭발'], ['鸭舌', '오리 혀'], ['鸭肠', '오리 창자'], ['鸭头', '오리 머리'], ['鹅', '거위'], ['鸽', '비둘기'], ['兔', '토끼'],
    ['田鸡', '식용 개구리'], ['鱿鱼', '오징어'], ['墨鱼', '갑오징어'], ['章鱼', '문어'], ['带鱼', '갈치'], ['黄鱼', '조기'], ['鲈鱼', '농어'],
    ['鳜鱼', '쏘가리'], ['草鱼', '초어(민물고기)'], ['鲫鱼', '붕어'], ['鳗', '장어'], ['鳝', '드렁허리(장어 비슷한 민물고기)'], ['蛤蜊', '바지락'],
    ['花甲', '바지락'], ['扇贝', '가리비'], ['鲍鱼', '전복'], ['海参', '해삼'], ['螺', '소라·고둥'], ['蚌', '조개'], ['贝', '조개'],
    ['土豆', '감자'], ['茄子', '가지'], ['豆角', '깍지콩'], ['四季豆', '깍지콩'], ['豆芽', '콩나물'], ['木耳', '목이버섯'], ['金针菇', '팽이버섯'],
    ['杏鲍菇', '새송이버섯'], ['西兰花', '브로콜리'], ['花菜', '콜리플라워'], ['包菜', '양배추'], ['白菜', '배추'], ['菠菜', '시금치'],
    ['空心菜', '공심채'], ['生菜', '양상추'], ['黄瓜', '오이'], ['冬瓜', '동아(박)'], ['苦瓜', '여주'], ['丝瓜', '수세미 오이'], ['莲藕', '연근'],
    ['藕', '연근'], ['山药', '마'], ['萝卜', '무'], ['胡萝卜', '당근'], ['韭菜', '부추'], ['芹菜', '셀러리'], ['香菜', '고수'], ['竹笋', '죽순'],
    ['笋', '죽순'], ['青椒', '피망'], ['尖椒', '풋고추'], ['西红柿', '토마토'], ['番茄', '토마토'], ['腐竹', '건두부 막대'], ['千张', '얇은 두부피'],
    ['豆干', '말린 두부'], ['臭豆腐', '취두부(발효 두부)'], ['皮蛋', '삭힌 오리알'], ['咸蛋', '소금 절인 알'], ['粉丝', '당면'], ['年糕', '떡'],
    ['猪', '돼지고기'], ['牛', '소고기'], ['羊', '양고기'], ['鸡', '닭고기'], ['鸭', '오리'], ['鱼', '생선'], ['虾', '새우'], ['蟹', '게'],
    ['肉', '고기'], ['排', '갈비·커틀릿'], ['骨', '뼈'], ['翅', '날개'], ['腿', '다리'], ['肚', '위(내장)'], ['肠', '창자'], ['肝', '간'],
    ['蛋', '달걀'], ['豆', '콩'], ['菇', '버섯'], ['菌', '버섯'], ['瓜', '박·오이류'], ['菜', '채소'], ['葱', '파'], ['蒜', '마늘'], ['姜', '생강'],
    ['椒', '고추·후추'], ['米', '쌀'], ['面', '국수'], ['粉', '쌀국수·당면'], ['饭', '밥'], ['粥', '죽'], ['汤', '국·탕'], ['羹', '걸쭉한 수프'],
    ['饼', '전병'], ['包', '찐빵'], ['饺', '만두'], ['卷', '말이'], ['丸', '완자'], ['片', '얇게 썬'], ['丝', '채 썬'], ['丁', '깍둑썰기'],
    ['块', '덩어리'], ['串', '꼬치'], ['锅', '냄비 요리'], ['煲', '뚝배기 요리'], ['盅', '작은 그릇 찜'], ['拼', '모둠'], ['套餐', '세트'],
    ['茶', '차'], ['奶', '우유'], ['酒', '술'], ['果', '과일'], ['汁', '주스'], ['冰', '차가운'], ['热', '뜨거운'], ['糕', '떡·케이크'],
    ['大份', '큰 사이즈'], ['小份', '작은 사이즈'], ['中份', '중간 사이즈'], ['例', '접시(1인분)'], ['半只', '반 마리'], ['整只', '한 마리'], ['只', '마리']
  ];
  // 자주 보는 요리 이름 (통째로 맞으면 이걸로 설명해요)
  var GLOSS_DISH = [
    ['蟹黄面', '게알 국수 (게 노른자 비빔·탕면, 최고급)'], ['蟹粉面', '게살 국수'], ['黄鱼煨面', '조기 푹 끓인 국수 (뽀얀 국물)'], ['黄鱼面', '조기 국수'],
    ['爆鳝面', '드렁허리(장어 비슷한 민물고기) 튀김 볶음 국수'], ['鳝丝面', '드렁허리 채 볶음 국수'], ['虾腰面', '새우·돼지 콩팥 국수'], ['腰花面', '돼지 콩팥 볶음 국수'],
    ['大肠面', '돼지 곱창 국수'], ['辣肉面', '매콤한 다진 돼지고기 국수'], ['猪肝面', '돼지 간 국수'], ['葱油肉丝面', '파기름 돼지고기 채 국수'],
    ['红烧大排面', '간장 조림 돼지갈비(돈가스 모양) 국수'], ['大排', '큰 돼지갈비 커틀릿'], ['浇头', '국수 고명(토핑)'], ['炸猪排', '돼지갈비 튀김(돈가스)'],
    ['焖肉面', '삼겹살 조림 국수'], ['焖肉', '삼겹살 조림'], ['素鸡', '두부피 말이 (고기 아님)'], ['辣酱', '매콤한 된장 고기볶음'], ['咸菜', '갓 절임'],
    ['加面', '면 추가'], ['卤蛋', '간장 조림 달걀'], ['雪碧', '스프라이트'], ['芬达', '환타'], ['打包盒', '포장 용기'], ['汤面', '국물 국수'], ['拌面', '비빔 국수'],
    ['腌笃鲜', '옌두셴 (죽순·생고기·절인 고기 탕, 상하이 봄 요리)'], ['熏鱼', '상하이식 훈어 (달콤한 간장 생선 튀김)'], ['八宝辣酱', '팔보 라장 (여러 재료 매콤 된장 볶음)'],
    ['油爆虾', '유바오샤 (달콤 간장 새우 튀김볶음)'], ['响油鳝丝', '드렁허리 채 볶음 (뜨거운 기름 끼얹음)'], ['草头圈子', '돼지 곱창 개자리풀 볶음'],
    ['糟卤', '술지게미 양념 냉채'], ['酒酿圆子', '단술 찹쌀 경단'], ['白斩鸡', '삶은 닭 (생강 소스)'], ['葱油鸡', '파기름 닭'], ['狮子头', '큰 고기완자'],
    ['糖醋里脊', '탕수육 (돼지 안심)'], ['锅包肉', '꿔바로우 (찹쌀 탕수육)'], ['夫妻肺片', '소고기·내장 매운 냉채'], ['毛血旺', '선지·내장 매운 탕'],
    ['辣子鸡', '매운 고추 닭튀김 볶음'], ['水煮牛肉', '매운 기름 국물 소고기'], ['剁椒鱼头', '다진 고추 생선 머리찜'], ['京酱肉丝', '첨면장 돼지고기 채 볶음'],
    ['木须肉', '돼지고기 달걀 목이버섯 볶음'], ['番茄炒蛋', '토마토 달걀 볶음'], ['西红柿炒鸡蛋', '토마토 달걀 볶음'], ['青椒肉丝', '피망 돼지고기 채 볶음'],
    ['土豆丝', '감자 채 볶음'], ['酸辣土豆丝', '새콤매콤 감자 채 볶음'], ['蚝油生菜', '굴소스 양상추'], ['干炒牛河', '소고기 넓은 쌀국수 볶음'],
    ['叉烧', '차슈 (달콤한 돼지고기 구이)'], ['烧鹅', '거위 구이'], ['肠粉', '창펀 (쌀피 말이)'], ['虾饺', '하가우 (새우 만두)'], ['叉烧包', '차슈 바오'],
    ['萝卜糕', '무떡'], ['担担面', '탄탄면'], ['炸酱面', '짜장면 (중국식)'], ['刀削面', '도삭면'], ['重庆小面', '충칭식 매운 국수'], ['螺蛳粉', '우렁 쌀국수 (냄새 강함)'],
    ['黄焖鸡', '닭고기 간장 조림'], ['卤肉饭', '루러우판 (간장 돼지고기 덮밥)'], ['口水鸡', '매운 닭냉채'], ['辣子鸡丁', '매운 고추 닭 볶음'], ['可乐鸡翅', '콜라 닭날개 조림'],
    ['拍黄瓜', '오이 무침'], ['凉拌木耳', '목이버섯 무침'], ['皮蛋豆腐', '삭힌 오리알 두부'], ['醋溜白菜', '식초 배추 볶음'], ['手抓饭', '양고기 볶음밥'],
    ['大盘鸡', '큰 접시 닭 감자 조림 (매콤)'], ['烤鱼', '생선 통구이 (양념 국물)'], ['酸汤肥牛', '새콤 국물 차돌박이'], ['金汤肥牛', '노란 호박 국물 차돌박이'],
    ['老鸭汤', '오리 탕'], ['时蔬', '제철 채소'], ['上汤', '진한 육수에 끓임'], ['娃娃菜', '미니 배추'], ['小排', '돼지 갈비'], ['排条', '돼지고기 튀김 조각'],
    ['本帮', '상하이 전통식'], ['酱鸭', '간장 양념 오리'], ['龙井', '룽징 녹차와 볶음'], ['虾仁', '새우살'], ['香煎', '노릇하게 부침'], ['荠菜', '냉이'], ['大馄饨', '큰 완탕'],
    ['牛蛙', '식용 개구리'], ['鸡蛋', '달걀'], ['鸭蛋', '오리알'], ['米饭', '공기밥'], ['面条', '국수'], ['锅巴', '누룽지'], ['肉丝', '돼지고기 채'], ['肉片', '돼지고기 편']
  ];
  var KIND_CH = ['面', '粉', '饭', '粥', '汤', '羹', '饼', '包', '饺', '卷', '丸', '串', '锅', '煲', '盅', '拼', '套餐', '茶', '酒', '汁', '糕'];
  var SKIP_CH = ['片', '丝', '丁', '块', '大份', '小份', '中份', '例', '半只', '整只', '只', '招牌', '特色', '秘制', '家常', '农家', '老', '手工', '现', '香', '鲜', '嫩'];
  var GLOSS = (function () {
    var map = {}, type = {}, maxLen = 1;
    function add(zh, ko, t) { if (map[zh]) return; map[zh] = ko; type[zh] = t; if (zh.length > maxLen) maxLen = zh.length; }
    MB.dishes.forEach(function (d) { add(d.zh, d.ko, 'D'); });
    var DT = {"大排": "I", "浇头": "K", "焖肉": "I", "辣酱": "I", "咸菜": "I", "雪碧": "I", "芬达": "I", "时蔬": "I", "上汤": "M", "娃娃菜": "I", "小排": "I", "排条": "I", "本帮": "M", "酱鸭": "I", "龙井": "M", "虾仁": "I", "香煎": "M", "荠菜": "I", "大馄饨": "K", "牛蛙": "I", "鸡蛋": "I", "鸭蛋": "I", "米饭": "K", "面条": "K", "锅巴": "K", "肉丝": "I", "肉片": "I"};
    GLOSS_DISH.forEach(function (w) { add(w[0], w[1], DT[w[0]] || 'D'); });
    MB.kindWords.forEach(function (w) { add(w[0], w[1], 'K'); });
    var mi = GLOSS_EXTRA.findIndex(function (w) { return w[0] === '五花肉'; });
    GLOSS_EXTRA.forEach(function (w, i) {
      var t = KIND_CH.indexOf(w[0]) >= 0 ? 'K' : SKIP_CH.indexOf(w[0]) >= 0 ? 'S' : i < mi ? 'M' : 'I';
      add(w[0], w[1], t);
    });
    MB.modWords.forEach(function (w) { add(w[0], w[1], 'M'); });
    MB.ingWords.forEach(function (w) { add(w[0], w[1], 'I'); });
    return { map: map, type: type, maxLen: maxLen };
  })();
  // 왼쪽부터 가장 긴 단어로 끊어서 풀어요
  function menuGloss(zh) {
    var out = [], i = 0, hz = 0, known = 0;
    while (i < zh.length) {
      var ch = zh[i];
      if (!HANZI.test(ch)) { i++; continue; }
      var hit = null;
      for (var L = Math.min(GLOSS.maxLen, zh.length - i); L >= 1; L--) {
        var w = zh.substr(i, L);
        if (GLOSS.map[w]) { hit = w; break; }
      }
      if (hit) { out.push([hit, GLOSS.map[hit], GLOSS.type[hit]]); known += hit.length; hz += hit.length; i += hit.length; }
      else { out.push([ch, '', '']); hz++; i++; }
    }
    return { tokens: out, ratio: hz ? known / hz : 0 };
  }
  // 재료 → 조리법 → 음식 종류 순서로 자연스러운 한국어 이름을 만들어요 (예: 干锅牛蛙 → 식용 개구리 마른 냄비볶음)
  function glossName(g) {
    function clean(k) { return k.replace(/\s*\(.*?\)/g, '').trim(); }
    var D = [], I = [], M2 = [], K = [];
    g.tokens.forEach(function (t) {
      if (!t[1]) return;
      var k = clean(t[1]);
      var bucket = t[2] === 'D' ? D : t[2] === 'I' ? I : t[2] === 'M' ? M2 : t[2] === 'K' ? K : null;
      if (bucket && bucket.indexOf(k) < 0) bucket.push(k);
    });
    if (D.length === 1 && !I.length && !M2.length && !K.length) return g.tokens.filter(function (t) { return t[2] === 'D'; })[0][1];
    var adj = M2.filter(function (m) { return /[한운]$/.test(m); }), how = M2.filter(function (m) { return !/[한운]$/.test(m); });
    var parts = D.concat(adj.slice(0, 1), I.slice(0, 2), how.slice(0, 2), K.slice(-1));
    return parts.join(' ');
  }
  window.__menuRead = function (l, p) { return menuRead(l, p); };
  window.__aiApply = function (r) { aiApply(r); };
  function papagoUrl(text) { return 'https://papago.naver.com/?sk=zh-CN&tk=ko&st=' + encodeURIComponent(text); }

  function menuRead(lines, fromPhoto) {
    var dishes = [], unknown = [], seen = {}, hidden = 0;
    var skip = /菜单|本店|欢迎|电话|地址|营业|微信|扫码|谢谢|免费|价格|单位|招聘|请/;
    lines.forEach(function (raw) {
      var line = String(raw || '').replace(/\s+/g, ' ').trim();
      // 한자 사이 띄어쓰기 없애기 (글자 읽기가 小 笼 包처럼 띄우는 경우)
      for (var k = 0; k < 3; k++) line = line.replace(/([㐀-鿿])\s+([㐀-鿿])/g, '$1$2');
      if (line.length < 2 || line.length > 40 || !HANZI.test(line) || skip.test(line)) return;
      var price = menuPrice(line);
      var clean = line.replace(/[¥￥]/g, '').replace(/\d+(?:\.\d+)?/g, '').replace(/[元块份\/／|｜·•.,，。:：()（）\[\]【】\-—_~*#★☆]/g, ' ')
        .replace(/[A-Za-z]+/g, ' ').replace(/\s+/g, '').trim();
      if (clean.length < 2) return;
      var hit = null;
      for (var i = 0; i < MBsorted.length; i++) {
        if (clean.indexOf(MBsorted[i].zh) >= 0 && MBsorted[i].zh.length * 2 + 2 >= clean.length) { hit = MBsorted[i]; break; }
      }
      if (hit) {
        if (seen[hit.zh]) return; seen[hit.zh] = 1;
        dishes.push({ zh: hit.zh, ko: hit.ko, spice: hit.spice, ing: hit.ing, taste: hit.taste, tip: hit.tip, cat: hit.cat, price: price, known: true });
        return;
      }
      if (clean.length > 16 || seen[clean]) return; seen[clean] = 1;
      var g = menuGloss(clean), d = menuDescribe(clean);
      var hz = g.tokens.length;
      // 사진에서 읽은 줄 중 뜻이 거의 안 풀리는 건 글자를 잘못 읽은 것 → 숨겨요
      if (g.ratio < (fromPhoto ? 0.6 : 0.34)) {
        if (fromPhoto) { hidden++; return; }
        unknown.push({ zh: clean, price: price }); return;
      }
      var gname = glossName(g);
      var sp = d ? d.spice : menuSpice(clean);
      dishes.push({
        zh: clean, ko: gname || (d ? d.ko : '메뉴'), spice: sp, cat: d ? d.cat : '메뉴', price: price, known: false,
        gloss: g.tokens,
        ing: (function () {
          var ii = [];
          g.tokens.forEach(function (t) { if ((t[2] === 'I' || t[2] === 'D') && t[1]) { var k = t[1].replace(/\s*\(.*?\)/g, ''); if (ii.indexOf(k) < 0) ii.push(k); } });
          return ii.length ? ii.join(', ') + ' (이름에서 읽은 재료)' : '이름에 재료가 안 적혀 있어요. 점원에게 확인하세요';
        })(),
        taste: d ? d.taste : (sp >= 2 ? '이름에 매운 표시가 있어요' : '이름에 매운 표시는 없어요'),
        tip: '점원에게 이 화면을 보여 주며 “这个(저거)” 하면 돼요. 고수·땅콩이 싫으면 아래 문장을 보여 주세요.'
      });
    });
    M.hidden = hidden;
    return { dishes: dishes, unknown: unknown };
  }
  function menuSplit(text) {
    return String(text || '').replace(/(元|块|[¥￥]\s*\d+(?:\.\d+)?)\s+/g, '$1\n').split(/[\n\r]+/);
  }
  function menuApply(lines, fromPhoto) {
    M.raw = lines.filter(function (l) { return HANZI.test(l || ''); }).join('\n');
    var r = menuRead(lines, fromPhoto);
    M.dishes = r.dishes; M.unknown = r.unknown; M.busy = false; M.stage = '';
    M.err = (!r.dishes.length && !r.unknown.length) ? (fromPhoto
      ? '사진에서 메뉴 이름을 제대로 읽지 못했어요. 위 ‘복사해서 붙여넣기’로 해 보세요. 아이폰 카메라가 훨씬 정확하게 읽어요.'
      : '메뉴 글자를 찾지 못했어요. 중국어 메뉴 이름이 들어 있는지 확인해 주세요.') : '';
    if (state.tab === 'menu') { render(); var res = $('#menuRes'); if (res) res.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  /* 사진 글자 읽기: 처음 한 번 인터넷으로 글자 인식 도구(약 5MB)를 받아 와요 */
  var ocrWorker = null;
  function loadOcr() {
    if (window.Tesseract) return Promise.resolve();
    var srcs = ['https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js', 'https://unpkg.com/tesseract.js@5/dist/tesseract.min.js'];
    function attempt(i) {
      if (i >= srcs.length) return Promise.reject(new Error('ocr load'));
      return new Promise(function (ok, fail) {
        var s = document.createElement('script'); s.src = srcs[i]; s.async = true;
        s.onload = function () { window.Tesseract ? ok() : fail(); }; s.onerror = fail;
        document.head.appendChild(s);
      }).catch(function () { return attempt(i + 1); });
    }
    return attempt(0);
  }
  function menuProgress() {
    var b = $('#ocrBar'), t = $('#ocrText');
    if (b) b.style.width = Math.round(M.prog * 100) + '%';
    if (t) t.textContent = M.stage;
  }
  function shrinkImage(file, gray, maxSide) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = maxSide || 1800, sc = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
        if (gray) try {
          var id = x.getImageData(0, 0, c.width, c.height), px = id.data;
          for (var q = 0; q < px.length; q += 4) {
            var v = 0.299 * px[q] + 0.587 * px[q + 1] + 0.114 * px[q + 2];
            v = Math.max(0, Math.min(255, (v - 128) * 1.5 + 128));
            px[q] = px[q + 1] = px[q + 2] = v;
          }
          x.putImageData(id, 0, 0);
        } catch (e) { }
        URL.revokeObjectURL(url);
        ok(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); fail(new Error('img')); };
      img.src = url;
    });
  }
  /* ── AI 메뉴판 읽기 ──
   * 사진(또는 붙여넣은 글자)을 AI에게 보내 메뉴 전체를 한국어로 설명받아요.
   * 키는 이 휴대폰에만 저장돼요(저장소·서버에 안 올라가요). Gemini(무료), Claude, OpenAI 키를 넣으면 자동으로 알아봐요. */
  var AI_KEY = 'sh_ai_key';
  function aiKey() {
    var k = '';
    try { k = (localStorage.getItem(AI_KEY) || '').trim(); } catch (e) { }
    // 사이트에 넣어 둔 공용 키가 있으면 키 입력 없이 바로 써요 (config.js)
    return k || String((window.SH_CONFIG && window.SH_CONFIG.aiKey) || '').trim();
  }
  (function setupFromLink() {
    var m = /[#&]ai=([^&]+)/.exec(location.hash || '');
    if (!m) return;
    var k = decodeURIComponent(m[1]).trim();
    try { if (aiProvider(k)) localStorage.setItem(AI_KEY, k); } catch (e) { }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    setTimeout(function () { toast('메뉴판 AI가 연결됐어요. 이제 사진만 찍으면 돼요.', 3500); state.tab = 'menu'; render(); }, 300);
  })();
  function aiBuiltIn() { var k = ''; try { k = localStorage.getItem(AI_KEY) || ''; } catch (e) { } return !k && !!(window.SH_CONFIG && window.SH_CONFIG.aiKey); }
  function aiProvider(k) {
    k = k || aiKey();
    if (/^sk-ant-/.test(k)) return 'claude';
    if (/^AIza/.test(k) || /^AQ\./.test(k)) return 'gemini';
    if (/^sk-/.test(k)) return 'openai';
    return '';
  }
  var AI_NAME = { claude: 'Claude', gemini: 'Gemini', openai: 'ChatGPT' };
  var AI_PROMPT =
    '너는 중국 식당 메뉴판을 한국인 여행자에게 설명하는 전문가야. 주어진 메뉴판(사진 또는 글자)에 있는 메뉴를 빠짐없이, 메뉴판에 나온 순서대로 모두 골라 줘. ' +
    '가게 이름·전화·주소·광고 문구는 빼. 글자가 흐리거나 잘려도 앞뒤 맥락과 중국 요리 지식으로 가장 그럴듯한 메뉴 이름을 복원해. ' +
    '각 메뉴는 다음 키를 가진 JSON 객체로: ' +
    '"zh"(메뉴판의 중국어 이름, 간체), "ko"(한국인이 바로 알아듣는 한국어 요리 이름, 예: "식용 개구리 마른 냄비볶음"), ' +
    '"kr"(중국어 발음을 한글로, 예: "간궈 뉴와"), "price"(가격 숫자와 단위 그대로, 예: "¥98" 또는 "38元/份", 없으면 ""), ' +
    '"cat"(만두/면/밥/고기/해산물/채소/국/훠궈/구이/디저트/음료/주류/세트/기타 중 하나), "spice"(맵기 0~3 숫자), ' +
    '"ing"(주재료, 한국어로 짧게), "taste"(맛과 식감을 한국어 한 문장), ' +
    '"tip"(먹는 법이나 주의점 한 문장: 양, 뼈, 고수·땅콩·내장 같은 호불호 재료, 몇 인분인지 등), ' +
    '"warn"(고수·땅콩·해산물·내장·돼지고기·술 중 들어갈 가능성이 큰 것, 없으면 ""). ' +
    '설명은 모두 쉬운 한국어로. 응답은 {"shop":"가게 종류를 한국어로 짧게(모르면 빈 문자열)","items":[...]} 형식의 JSON 하나만, 다른 말은 쓰지 마.';

  function aiJSON(text) {
    if (!text) throw new Error('empty');
    var t = String(text).replace(/^```(?:json)?/m, '').replace(/```\s*$/m, '');
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('json');
    try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { }
    // 답이 중간에 끊겼으면, 끝까지 온 메뉴들만 살려요
    var cut = t.lastIndexOf('},');
    while (cut > 0) {
      try { return JSON.parse(t.slice(a, cut + 1) + ']}'); } catch (e2) { cut = t.lastIndexOf('},', cut - 1); }
    }
    var err = new Error('json'); err.body = t.slice(0, 200); throw err;
  }
  function aiFetch(url, init) {
    return Promise.race([
      fetch(url, init).then(function (r) {
        return r.text().then(function (body) {
          if (!r.ok) {
            var e = new Error('http ' + r.status); e.status = r.status; e.body = body;
            try { var ej = JSON.parse(body); var em = ej.error && (ej.error.message || ej.error.status); if (em) e.body = String(em); } catch (x) { }
            throw e;
          }
          return JSON.parse(body);
        });
      }),
      new Promise(function (_, fail) { setTimeout(function () { fail(new Error('timeout')); }, 90000); })
    ]);
  }
  // 모델 이름이 바뀌어 404가 나면 다음 후보로 넘어가요
  function tryModels(models, call) {
    function at(i) {
      return call(models[i]).catch(function (e) {
        if (i + 1 < models.length && e && (e.status === 404 || e.status === 429 || e.status >= 500 || e.message === 'json' || e.message === 'empty' || e.status === 400 && /model/i.test(e.body || ''))) return at(i + 1);
        throw e;
      });
    }
    return at(0);
  }
  function aiAsk(img, text) {
    var key = aiKey(), prov = aiProvider(key);
    var b64 = img ? img.split(',')[1] : '';
    var userText = text ? '다음은 메뉴판에서 복사한 글자야:\n' + text : '이 메뉴판 사진의 메뉴를 모두 설명해 줘.';
    if (prov === 'gemini') {
      var parts = [{ text: AI_PROMPT + '\n\n' + userText }];
      if (b64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      var body = JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 16384 } });
      function readG(j) {
        var c = j.candidates && j.candidates[0], p = c && c.content && c.content.parts;
        if (!p) { var be = new Error('empty'); be.body = JSON.stringify(j.promptFeedback || (c && c.finishReason) || j).slice(0, 200); throw be; }
        return aiJSON(p.map(function (x) { return x.text || ''; }).join(''));
      }
      function post(url) {
        // 키는 머리글로 보내고, 그게 막히면 주소에 붙여서 다시 보내요
        return aiFetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: body })
          .catch(function (e) {
            if (e && e.status) throw e;
            return aiFetch(url + '?key=' + encodeURIComponent(key), { method: 'POST', headers: { 'content-type': 'application/json' }, body: body });
          }).then(readG);
      }
      // 구글이 모델 이름을 자주 바꿔서, 지금 쓸 수 있는 모델 목록을 직접 물어보고 가장 새 flash 모델을 골라요
      var studio = function () {
        return geminiModels(key).then(function (list) {
          return tryModels(list, function (m) {
            return post('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent');
          });
        });
      };
      // AQ.로 시작하는 키는 구글 Vertex AI(익스프레스) 키예요 → Vertex 주소를 먼저 써요
      var vertex = function () {
        return tryModels(['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash-001'], function (m) {
          return post('https://aiplatform.googleapis.com/v1/publishers/google/models/' + m + ':generateContent');
        });
      };
      // 일반 Gemini 주소를 먼저, 안 되면 Vertex 주소로. 둘 다 안 되면 두 오류를 함께 보여 줘요
      return studio().catch(function (e1) {
        if (!/^AQ\./.test(key)) throw e1;
        return vertex().catch(function (e2) {
          var e = e1.status ? e1 : e2;
          var both = new Error('both'); both.status = e.status;
          both.body = '[Gemini] ' + (e1.status ? 'HTTP ' + e1.status + ' ' : '') + String(e1.body || e1.message || '').slice(0, 260) +
            ' / [Vertex] ' + (e2.status ? 'HTTP ' + e2.status + ' ' : '') + String(e2.body || e2.message || '').slice(0, 140);
          throw both;
        });
      });
    }
    if (prov === 'claude') {
      return tryModels(['claude-sonnet-5-5', 'claude-sonnet-4-5', 'claude-haiku-5-5'], function (model) {
        var content = [];
        if (b64) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });
        content.push({ type: 'text', text: userText });
        return aiFetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
          body: JSON.stringify({ model: model, max_tokens: 8000, system: AI_PROMPT, messages: [{ role: 'user', content: content }] })
        }).then(function (j) { return aiJSON((j.content || []).map(function (x) { return x.text || ''; }).join('')); });
      });
    }
    if (prov === 'openai') {
      return tryModels(['gpt-4.1-mini', 'gpt-4o-mini', 'gpt-4o'], function (model) {
        var content = [{ type: 'text', text: userText }];
        if (img) content.push({ type: 'image_url', image_url: { url: img } });
        return aiFetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
          body: JSON.stringify({ model: model, temperature: 0.2, response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: AI_PROMPT }, { role: 'user', content: content }] })
        }).then(function (j) { return aiJSON(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content); });
      });
    }
    return Promise.reject(new Error('nokey'));
  }
  function geminiModels(key) {
    var fallback = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3-flash', 'gemini-2.5-flash'];
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem('sh_ai_models') || 'null'); } catch (e) { }
    if (cached && cached.t > Date.now() - 86400000 && cached.list && cached.list.length) return Promise.resolve(cached.list.concat(fallback.filter(function (f) { return cached.list.indexOf(f) < 0; })));
    function ver(n) { var m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; }
    return aiFetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=300', { headers: { 'x-goog-api-key': key } })
      .catch(function () { return aiFetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=300&key=' + encodeURIComponent(key), {}); })
      .then(function (j) {
        var names = (j.models || []).filter(function (m) {
          return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0;
        }).map(function (m) { return String(m.name || '').replace(/^models\//, ''); }).filter(function (n) {
          return /^gemini-/.test(n) && /flash/.test(n) && !/lite|image|tts|audio|live|embed|thinking|exp/.test(n);
        });
        names.sort(function (a, b) {
          var pa = /preview/.test(a) ? 1 : 0, pb = /preview/.test(b) ? 1 : 0;
          return pa - pb || ver(b) - ver(a) || a.length - b.length;
        });
        var list = names.slice(0, 4);
        try { if (list.length) localStorage.setItem('sh_ai_models', JSON.stringify({ t: Date.now(), list: list })); } catch (e) { }
        return list.concat(fallback.filter(function (f) { return list.indexOf(f) < 0; }));
      }).catch(function () { return fallback; });
  }
  function aiErrText(e) {
    var s = e && e.status;
    if (e && e.message === 'timeout') return 'AI 응답이 너무 오래 걸려요. 인터넷이 약한지 확인하고 다시 해 보세요.';
    if (s === 404) return 'AI 모델을 찾지 못했어요. 잠시 뒤 다시 해 보세요. (앱이 자동으로 새 모델을 찾아요)';
    if (s === 401 || s === 403 || (s === 400 && /API key|api_key|invalid/i.test(e.body || ''))) return 'AI 키가 맞지 않아요. 메뉴판 화면 아래 ‘AI 키’에서 다시 넣어 주세요.';
    if (s === 429) return 'AI 사용 한도에 걸렸어요. 1분쯤 뒤에 다시 해 보세요.';
    if (s === 402 || /credit balance|insufficient/i.test((e && e.body) || '')) return 'AI 계정에 잔액이 없어요. 결제 정보를 확인하거나 무료인 Gemini 키를 써 보세요.';
    if (e && /Failed to fetch|NetworkError|Load failed/i.test(e.message || '')) return 'AI에 연결하지 못했어요. 중국 와이파이에서는 막힐 수 있어요. 한국 로밍·eSIM 데이터로 해 보세요.';
    return 'AI가 메뉴판을 읽지 못했어요. 다시 찍거나 잠시 뒤에 해 보세요.';
  }
  function aiApply(res) {
    var items = (res && res.items) || [];
    var dishes = [];
    items.forEach(function (it) {
      if (!it || !it.zh && !it.ko) return;
      var sp = parseInt(it.spice, 10); if (isNaN(sp)) sp = menuSpice(it.zh || '');
      var price = String(it.price || '').trim();
      if (/^\d+(\.\d+)?$/.test(price)) price = '¥' + price;
      dishes.push({ zh: it.zh || '', ko: it.ko || it.zh, kr: it.kr || '', spice: Math.max(0, Math.min(3, sp)), cat: it.cat || '기타',
        price: price, ing: it.ing || '-', taste: it.taste || '-', tip: it.tip || '', warn: it.warn || '', known: true, ai: true });
    });
    M.dishes = dishes; M.unknown = []; M.hidden = 0; M.busy = false; M.stage = ''; M.shop = (res && res.shop) || '';
    M.err = dishes.length ? '' : 'AI가 사진에서 메뉴를 찾지 못했어요. 메뉴판이 화면에 꽉 차게, 밝은 곳에서 다시 찍어 주세요.';
    if (state.tab === 'menu') { render(); var r = $('#menuRes'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  function aiRun(img, text) {
    M.busy = true; M.err = ''; M.errDetail = ''; M.prog = 0.1; M.dishes = null; M.unknown = []; M.shop = '';
    M.stage = AI_NAME[aiProvider()] + '가 메뉴판을 읽고 설명을 쓰는 중이에요… (10~30초)';
    M.raw = text || '';
    render();
    var t0 = Date.now(), tick = setInterval(function () {
      M.prog = Math.min(0.92, 0.1 + (Date.now() - t0) / 30000 * 0.8); menuProgress();
      if (!M.busy) clearInterval(tick);
    }, 400);
    aiAsk(img, text).then(function (res) { clearInterval(tick); aiApply(res); })
      .catch(function (e) {
        clearInterval(tick);
        M.busy = false; M.err = aiErrText(e);
        M.errDetail = '오류 정보: ' + (e && e.status ? 'HTTP ' + e.status + ' ' : '') + ((e && e.body) || (e && e.message) || '').toString().replace(/\s+/g, ' ').slice(0, 480);
        // AI가 안 되면 앱 사전으로라도 풀어 줘요
        if (text) { var r = menuRead(menuSplit(text), false); M.dishes = r.dishes; M.unknown = r.unknown; }
        render();
      });
  }
  function aiKeyCard(open) {
    var k = aiKey(), prov = aiProvider(k);
    if (k && !open && aiBuiltIn()) return '';
    if (k && !open) {
      return '<div class="mai-on"><span>✨ ' + AI_NAME[prov] + ' 연결됨 · AI가 읽어요</span>' +
        '<button class="linkbtn" data-act="ai-key-open">키 바꾸기</button></div>';
    }
    return '<article class="card mai">' +
      '<b>✨ AI로 메뉴판 완벽하게 읽기</b>' +
      '<div class="small">AI 키를 한 번 넣으면, 사진만 찍어도 AI가 메뉴판 전체를 읽고 메뉴마다 한국어 이름·재료·맛·맵기·먹는 법까지 다 설명해 줘요. 흐린 글자도 요리 지식으로 맞춰 읽어요.</div>' +
      '<div class="mai-steps"><b>무료 키 받는 법 (Google Gemini, 2분)</b><ol>' +
      '<li><button class="linkbtn" data-act="ai-studio">aistudio.google.com/apikey</button> 를 열고 구글 계정으로 로그인해요.</li>' +
      '<li><b>Create API key</b>(API 키 만들기)를 눌러요.</li>' +
      '<li>나온 <b>AIza…</b>로 시작하는 키를 복사해 아래에 붙여넣어요.</li></ol>' +
      '<div class="tiny">Claude(sk-ant-…)나 ChatGPT(sk-…) 키도 넣으면 알아서 써요. 키는 이 휴대폰에만 저장돼요. 친구 폰에도 같은 키를 넣으면 같이 쓸 수 있어요.</div></div>' +
      '<button class="btn primary wide" style="margin-bottom:10px" data-act="ai-key-clip">📋 복사한 키·링크 붙여넣기 (한 번 누르기)</button>' +
      '<input id="aiKeyIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza… 키 붙여넣기" value="' + esc(k) + '">' +
      '<div class="grid2">' + (k ? '<button class="btn sm" data-act="ai-key-del">키 지우기</button>' : '<button class="btn sm" data-act="ai-key-close">나중에</button>') +
      '<button class="btn primary sm" data-act="ai-key-save">저장</button></div></article>';
  }

  function menuScan(file) {
    if (!file) return;
    if (aiKey()) {
      M.busy = true; M.err = ''; M.prog = 0.05; M.stage = '사진을 준비하는 중…'; M.dishes = null; M.unknown = []; render();
      shrinkImage(file, false, 2000).then(function (c) {
        M.img = c.toDataURL('image/jpeg', 0.85);
        if (!navigator.onLine) { M.busy = false; M.err = '인터넷이 없어서 AI에게 보낼 수 없어요. 데이터를 켜고 다시 해 주세요.'; render(); return; }
        aiRun(M.img, '');
      }).catch(function () { M.busy = false; M.err = '사진을 열지 못했어요. 다른 사진으로 해 보세요.'; render(); });
      return;
    }
    M.busy = true; M.err = ''; M.prog = 0.02; M.stage = '사진을 준비하는 중…'; M.dishes = null; M.unknown = [];
    shrinkImage(file, true).then(function (canvas) {
      M.img = canvas.toDataURL('image/jpeg', 0.7);
      render();
      if (!navigator.onLine) throw new Error('offline');
      M.stage = '글자 읽는 도구를 준비하는 중… (처음 한 번만 몇 초 걸려요)'; menuProgress();
      return loadOcr().then(function () {
        if (ocrWorker) return ocrWorker;
        return window.Tesseract.createWorker('chi_sim', 1, {
          logger: function (m) {
            if (m.status === 'recognizing text') { M.prog = 0.35 + m.progress * 0.65; M.stage = '메뉴판 글자를 읽는 중… ' + Math.round(m.progress * 100) + '%'; }
            else if (/load|init/.test(m.status || '')) { M.prog = Math.min(0.34, 0.05 + (m.progress || 0) * 0.3); }
            menuProgress();
          }
        }).then(function (w) { ocrWorker = w; return w; });
      }).then(function (w) { return w.recognize(canvas); });
    }).then(function (res) {
      var data = (res && res.data) || {};
      var lines;
      if (data.lines && data.lines.length) {
        // 자신 없이 읽은 줄(신뢰도 낮음)은 버려요
        lines = [];
        data.lines.forEach(function (l) { if ((l.confidence || 0) >= 55) lines = lines.concat(menuSplit(l.text)); });
      } else lines = menuSplit(data.text || '');
      menuApply(lines, true);
    }).catch(function (e) {
      M.busy = false;
      M.err = (e && e.message === 'offline')
        ? '인터넷이 없어서 사진 글자를 읽을 수 없어요. 아래 ‘복사해서 붙여넣기’는 인터넷 없이도 돼요.'
        : '사진 글자를 읽지 못했어요. 아래 ‘복사해서 붙여넣기’를 써 보세요. 아이폰 카메라가 더 정확하게 읽어요.';
      render();
    });
  }

  function spiceChip(n) { var s = SPICE[Math.max(0, Math.min(3, n | 0))]; return '<span class="mchip ' + s[1] + '">🌶 ' + s[0] + '</span>'; }
  function dishRow(d, src, i) {
    return '<button class="mdish" data-act="menu-dish" data-src="' + src + '" data-i="' + i + '">' +
      '<div class="mdish-main"><b>' + esc(d.ko) + '</b><span class="mzh">' + esc(d.zh) + '</span>' +
      '<div class="mchips">' + spiceChip(d.spice) + (/^(메뉴|요리)$/.test(d.cat) ? '' : '<span class="mchip">' + esc(d.cat) + '</span>') +
      (d.known ? '' : '<span class="mchip guess">이름으로 추정</span>') + (d.warn ? '<span class="mchip warn">⚠ ' + esc(d.warn) + '</span>' : '') + '</div>' +
      (d.taste && d.ai ? '<div class="mtaste">' + esc(d.taste) + '</div>' : '') + '</div>' +
      (d.price ? '<span class="mprice">' + esc(d.price) + '</span>' : '') + '<span class="arrow">›</span></button>';
  }
  function menuBookList() {
    var q = M.q.trim(), list = MB.dishes.filter(function (d) {
      if (M.cat !== '전체' && d.cat !== M.cat) return false;
      if (!q) return true;
      return d.zh.indexOf(q) >= 0 || d.ko.replace(/\s/g, '').indexOf(q.replace(/\s/g, '')) >= 0 || d.ing.indexOf(q) >= 0 || d.cat.indexOf(q) >= 0;
    });
    if (!list.length) return '<div class="empty small">찾는 메뉴가 없어요. 메뉴판 글자를 그대로 붙여넣어 보세요.</div>';
    return list.map(function (d) { return dishRow(Object.assign({ known: true }, d), 'book', MB.dishes.indexOf(d)); }).join('');
  }
  var MENU_PHRASES = [
    ['이거 주세요', '请给我这个', '칭 게이 워 쩌거'], ['맵지 않게 해 주세요', '不要辣', '부야오 라'],
    ['조금만 맵게 해 주세요', '少辣', '샤오 라'], ['고수 빼 주세요', '不要香菜', '부야오 샹차이'],
    ['땅콩 빼 주세요', '不要花生', '부야오 화성'], ['이거 매워요?', '这个辣吗？', '쩌거 라 마?'],
    ['계산할게요', '买单', '마이단']
  ];

  function viewMenu() {
    var hasRes = M.dishes !== null;
    var html = '<section class="view-head"><h1>메뉴판 번역</h1><p>찍거나 붙여넣으면 한국어 이름·재료·맛·맵기를 알려 드려요.</p></section>' +
      (aiKey()
        ? '<div class="mgo">' +
          '<button class="mgo-btn primary" data-act="menu-cam"><span class="mi">📷</span><b>메뉴판 찍기</b><small>AI가 전부 읽고 설명</small></button>' +
          '<button class="mgo-btn" data-act="menu-paste"><span class="mi">📋</span><b>글자 붙여넣기</b><small>복사한 메뉴도 AI로</small></button></div>'
        : '<div class="mgo">' +
          '<button class="mgo-btn primary" data-act="menu-cam"><span class="mi">📷</span><b>메뉴판 찍기</b><small>AI 키 넣으면 완벽하게</small></button>' +
          '<button class="mgo-btn" data-act="menu-paste"><span class="mi">📋</span><b>복사해서 붙여넣기</b><small>인터넷 없이 · 앱 사전</small></button></div>') +
      ((!aiKey() && !M.keyLater) || M.keyOpen ? aiKeyCard(true) : (aiKey() ? aiKeyCard(false) : '<div class="mlinks"><button class="linkbtn" data-act="ai-key-open">✨ AI 키 넣고 완벽하게 읽기</button></div>')) +
      '<input type="file" id="menuCam" accept="image/*" capture="environment" hidden data-act="menu-file">' +
      '<input type="file" id="menuPick" accept="image/*" hidden data-act="menu-file">' +
      '<div class="mlinks"><button class="linkbtn" data-act="menu-pick">앨범에서 사진 고르기</button><span>·</span>' +
      '<button class="linkbtn" data-act="menu-sample">예시 메뉴판으로 보기</button></div>';

    if (M.paste) {
      html += '<article class="card mpaste">' +
        '<b>아이폰 카메라로 글자 복사하는 법</b>' +
        '<ol class="msteps"><li><b>카메라</b> 앱을 열고 메뉴판을 비춰요.</li>' +
        '<li>오른쪽 아래 <b>글자 아이콘</b>(네모 안 줄 3개)을 눌러요.</li>' +
        '<li><b>모두 복사</b>를 누르고, 아래 칸을 길게 눌러 붙여넣어요.</li></ol>' +
        '<div class="small">사진 앱에서 메뉴판 사진의 글자를 길게 눌러도 복사할 수 있어요.</div>' +
        '<textarea id="menuText" placeholder="여기에 붙여넣기 (예: 小笼包 28元)"></textarea>' +
        '<div class="grid2"><button class="btn sm" data-act="menu-paste">닫기</button>' +
        '<button class="btn primary sm" data-act="menu-paste-go">번역하기</button></div></article>';
    }
    if (M.busy || M.img) {
      html += '<article class="card mscan">' + (M.img ? '<img class="mimg" src="' + M.img + '" alt="찍은 메뉴판">' : '') +
        (M.busy ? '<div class="mprog"><div class="bar"><i id="ocrBar" style="width:' + Math.round(M.prog * 100) + '%"></i></div>' +
          '<div class="small" id="ocrText">' + esc(M.stage) + '</div></div>' : '') + '</article>';
    }
    if (M.err) html += '<div class="errbox">' + esc(M.err) + (M.errDetail ? '<div class="tiny" style="margin-top:6px;opacity:.8;word-break:break-all">' + esc(M.errDetail) + '</div>' : '') + '</div>';
    if (hasRes && (M.dishes.length || M.unknown.length)) {
      html += '<div id="menuRes"><div class="mres-head"><h2>메뉴 ' + M.dishes.length + '개' + (M.shop ? ' <small>· ' + esc(M.shop) + '</small>' : '') + '</h2>' +
        '<button class="linkbtn" data-act="menu-clear">지우기</button></div>' +
        '<div class="small mres-sub">눌러서 재료·맛·먹는 법을 보고, 점원에게 화면을 보여 주세요.</div>' +
        (M.hidden ? '<div class="notebox mhid">사진에서 알아볼 수 없게 읽힌 글자 ' + M.hidden + '줄은 숨겼어요. 빠진 메뉴가 있으면 ‘복사해서 붙여넣기’로 다시 해 보세요.</div>' : '') +
        (M.raw ? '<button class="btn wide sm mpapago" data-act="menu-papago">파파고로 메뉴판 전체 번역 보기</button>' : '') +
        '<div class="mlist">' + M.dishes.map(function (d, i) { return dishRow(d, 'res', i); }).join('') + '</div>' +
        (M.unknown.length ? '<h2 class="grouptitle">앱 사전으로 풀지 못한 것 · 파파고 번역</h2><div class="card munk">' +
          M.unknown.map(function (u, i) {
            return '<div class="munk-row"><span class="mzh">' + esc(u.zh) + '</span>' +
              (u.price ? '<span class="mprice">' + esc(u.price) + '</span>' : '') +
              '<button class="mini" data-act="menu-unk-pg" data-i="' + i + '">번역</button>' +
              '<button class="mini" data-act="menu-unk" data-i="' + i + '">보여 주기</button></div>';
          }).join('') + '<div class="tiny">‘번역’은 파파고(인터넷 필요)로 열려요. ‘보여 주기’는 점원에게 무슨 요리인지 묻는 화면이에요.</div></div>' : '') + '</div>';
    }
    html += '<h2 class="grouptitle">식당에서 쓰는 말</h2><div class="mphr">' + MENU_PHRASES.map(function (p) {
      return '<button class="mphr-b" data-act="show-phrase" data-ko="' + esc(p[0]) + '" data-zh="' + esc(p[1]) + '" data-kr="' + esc(p[2]) + '">' +
        '<b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></button>';
    }).join('') + '</div>';
    html += '<h2 class="grouptitle">메뉴 사전 (' + MB.dishes.length + '개)</h2>' +
      '<div class="searchwrap"><input id="menuq" type="search" autocomplete="off" placeholder="한국어나 중국어로 찾기 (예: 만두, 小笼包)" value="' + esc(M.q) + '"></div>' +
      '<div class="chips mcats">' + ['전체'].concat(MB.cats).map(function (c) {
        return '<button class="chip' + (M.cat === c ? ' on' : '') + '" data-act="menu-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div><div class="mlist" id="menuBook">' + menuBookList() + '</div>';
    return html;
  }

  function openDish(d) {
    closeDish();
    var el = document.createElement('div');
    el.className = 'mdetail'; el.id = 'mdetail';
    el.innerHTML = '<div class="mdetail-bg" data-act="menu-dish-close"></div><section class="mdetail-sheet">' +
      '<div class="grab"><i></i></div>' +
      '<div class="md-zh">' + esc(d.zh) + '</div>' + (d.kr ? '<div class="md-kr">🔊 ' + esc(d.kr) + '</div>' : '') + '<h2 class="md-ko">' + esc(d.ko) + '</h2>' +
      '<div class="mchips">' + spiceChip(d.spice) + (/^(메뉴|요리)$/.test(d.cat) ? '' : '<span class="mchip">' + esc(d.cat) + '</span>') +
      (d.price ? '<span class="mchip">메뉴판 ' + esc(d.price) + '</span>' : '') + (d.known ? '' : '<span class="mchip guess">이름으로 추정</span>') + '</div>' +
      '<div class="md-info">' +
      '<div><span>🥬</span><div><small>주재료</small><p>' + esc(d.ing) + '</p></div></div>' +
      '<div><span>😋</span><div><small>맛</small><p>' + esc(d.taste) + '</p></div></div>' +
      (d.tip ? '<div><span>🍴</span><div><small>이렇게 드세요</small><p>' + esc(d.tip) + '</p></div></div>' : '') +
      (d.warn ? '<div class="md-warn"><span>⚠️</span><div><small>들어갈 수 있는 재료</small><p>' + esc(d.warn) + '</p></div></div>' : '') +
      '</div>' +
      (d.gloss && d.gloss.length ? '<div class="md-gloss"><small>글자 풀이</small><div>' + d.gloss.map(function (t) {
        return '<span class="gl' + (t[1] ? '' : ' none') + '"><b>' + esc(t[0]) + '</b><i>' + esc(t[1] || '?') + '</i></span>';
      }).join('') + '</div></div>' : '') +
      (d.known ? '' : '<div class="tiny">사전에 없는 메뉴라 이름에 들어간 글자로 추정했어요. 실제와 다를 수 있어요.</div>' +
        '<button class="btn wide sm" style="margin-top:8px" data-act="menu-pg" data-zh="' + esc(d.zh) + '">파파고로 번역 보기</button>') +
      '<button class="btn primary wide" data-act="menu-show" data-zh="' + esc(d.zh) + '" data-ko="' + esc(d.ko) + '" data-kr="' + esc(d.kr || '') + '">점원에게 “이거 주세요” 보여 주기</button>' +
      '<button class="btn wide sm" data-act="menu-dish-close">닫기</button></section>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
  }
  function closeDish() { var el = $('#mdetail'); if (el) el.remove(); }

  /* ── 라우팅 ─────────────────────────────────── */
  var state = { tab: 'home', q: '', cat: '전체', pcat: '전체', sort: 'rel', pos: null, posState: '', posAsking: false, online: null, onlineSeq: 0, open: {} };
  var VIEWS = {
    home: viewHome, places: viewPlaces, emergency: viewEmergency, more: viewMore,
    phrases: viewPhrases, info: viewInfo, install: viewInstall, about: viewAbout, menu: viewMenu
  };
  function tabOf(tab) {
    if (tab === 'menu') return 'home';
    if (tab === 'phrases' || tab === 'info' || tab === 'install' || tab === 'about') return 'more';
    return tab;
  }
  function render() {
    $('#main').innerHTML = VIEWS[state.tab]();
    if (state.tab === 'places' && state.online && state.online.list && state.online.list.length) applyTr();
    var active = tabOf(state.tab);
    $$('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === active); });
  }
  function go(tab) {
    state.tab = tab;
    if (tab !== 'places') { state.q = ''; state.online = null; }
    render();
    window.scrollTo(0, 0);
  }
  function subHead(title, backTo) {
    return '<div class="subhead"><button class="backbtn" data-act="tab" data-tab="' + backTo + '" aria-label="뒤로">‹</button>' +
      '<h1>' + esc(title) + '</h1></div>';
  }

  /* ── 숙소 폼 ─────────────────────────────────── */
  function editHotel() {
    var h = hotel() || {};
    var d = document.createElement('div');
    d.innerHTML = '<div class="screen" id="hotelForm" style="z-index:70">' +
      '<div class="s-top"><button class="back" data-act="close-hotel" aria-label="뒤로">‹</button>' +
      '<div class="s-title">내 숙소</div><div class="grow"></div>' +
      (hotel() ? '<button class="s-act danger" data-act="del-hotel">삭제</button>' : '') + '</div>' +
      '<div class="panel formpanel">' +
      '<div class="form">' +
      '<label>숙소 이름 (한국어)</label><input id="hName" value="' + esc(h.name || '') + '" placeholder="예) 더 페낭 호텔">' +
      '<label>중국어 주소</label><textarea id="hZh" placeholder="예) 上海市黄浦区南京东路123号">' + esc(h.zh || '') + '</textarea>' +
      '<label>메모</label><input id="hNote" value="' + esc(h.note || '') + '" placeholder="예) 2층 프런트, 체크인 15시">' +
      '<div class="small">중국어 주소는 호텔 예약 확인서에 있는 그대로 붙여넣으면 가장 정확해요.</div>' +
      '<button class="btn primary" data-act="save-hotel">저장</button>' +
      '</div></div></div>';
    document.body.appendChild(d.firstChild);
  }
  function saveHotel() {
    var name = ($('#hName') || {}).value || '';
    var zh = ($('#hZh') || {}).value || '';
    var note = ($('#hNote') || {}).value || '';
    if (!name.trim() && !zh.trim()) { toast('숙소 이름이나 중국어 주소를 적어 주세요.'); return; }
    store.set('hotel', { name: name.trim(), zh: zh.trim(), note: note.trim() });
    closeEl('#hotelForm');
    toast('숙소를 저장했어요. 주소 복사·택시 버튼이 바로 붙었어요.');
    rebuildIndex();
    render();
  }
  function closeEl(sel) { var e = $(sel); if (e && e.parentNode) e.parentNode.removeChild(e); }

  /* ══ 도보 안내 · 택시 모드 ══════════════════════ */
  var T = {
    mode: 'walk', place: null, from: null, route: null, pos: null, acc: null, heading: null,
    watchId: null, view: 'route', state: 'ready', started: false, err: '', note: '',
    lastReroute: 0, lastReroutePos: null, rerouting: false, tooFar: false,
    warnAt: {}, hist: [], wakeLock: null, audio: null, slowTimer: null, warnTimer: null,
    map: null, mapKind: '', field: null, q: '', res: { local: [], online: [], loading: false }, searchSeq: 0,
    picking: null, routeSeq: 0, drawnRouteAt: 0, steps: false
  };
  var NAV = window.SHNav || null;
  var SH_CENTER = { lat: 31.2304, lng: 121.4737 };

  function trackPoint(p) { return p.wgs ? p.wgs : ptWGS(p); }
  // 외부 검색 결과·지도에서 고른 점을 앱의 장소 모양으로
  function extPlace(r, label) {
    return {
      id: 'ext-' + r.lat.toFixed(5) + ',' + r.lng.toFixed(5),
      ko: r.nameKo || r.name || label || '고른 위치', zh: r.zh || r.name || '',
      addrZh: r.sub || '', addrKo: r.sub || '', lat: r.lat, lng: r.lng, wgs: { lat: r.lat, lng: r.lng }, ext: true
    };
  }

  function openTrack(mode, place) {
    T.mode = mode;
    var p = (place && typeof place === 'object') ? place : (place ? byId(place) : null);
    T.place = (p && (p.lat || p.wgs)) ? p : null;
    T.from = null;
    T.route = null; T.pos = null; T.err = ''; T.started = false; T.state = 'ready'; T.tooFar = false;
    T.hist = []; T.warnAt = {}; T.lastReroute = 0; T.lastReroutePos = null; T.view = 'route'; T.field = null; T.picking = null;
    T.snap = 'mid';
    renderScreen();
    document.body.classList.add('locked');
    if (p && !T.place) {
      // 좌표가 없는 곳(직접 적은 숙소 등)은 이름으로 찾아서 도착지로 넣어요
      resolveByName(p, function (pl) { T.place = pl; preview(); });
    } else if (T.place) {
      preview();
    } else {
      openField('to');
    }
  }
  function closeTrack() {
    stopWatch(); releaseLock();
    clearTimeout(T.slowTimer);
    if (T.map) { try { T.map.destroy(); } catch (e) { } T.map = null; }
    var s = $('#screen');
    s.hidden = true; s.innerHTML = ''; s.classList.remove('rtscreen');
    T.started = false; T.route = null; T.field = null;
    document.body.classList.remove('locked');
  }

  /* 화면 뼈대: 위(출발·도착 입력) · 가운데(지도) · 아래(안내 패널) — 카카오맵 길찾기처럼 */
  function renderScreen() {
    var s = $('#screen');
    s.hidden = false;
    s.classList.add('rtscreen');
    if (T.map) { try { T.map.destroy(); } catch (e) { } T.map = null; }
    T.mapGen = (T.mapGen || 0) + 1;
    s.innerHTML =
      '<div class="rt-map"><div id="nvmap" class="nvmap"></div><canvas id="cv" hidden></canvas></div>' +
      '<div class="rt-head" id="rtHead">' + headHTML() + '</div>' +
      '<div class="rt-pill" id="mapnote" hidden></div>' +
      '<div class="warn rt-warn" id="warn" hidden></div>' +
      '<button class="map-me" data-act="map-me" aria-label="내 위치로">◎</button>' +
      '<section class="sheet" id="sheet"><div class="grab" id="grab"><i></i></div>' +
      '<div class="sheet-body" id="panel">' + panelHTML() + '</div></section>';
    T.snap = T.snap || 'mid';
    sheetSetup();
    initMap();
    if (T.state === 'routing') startSlowTimer();
  }

  function headHTML() {
    var taxi = T.mode === 'taxi';
    return '<div class="rt-bar">' +
      '<button class="back" data-act="close-screen" aria-label="뒤로">‹</button>' +
      '<div class="rt-modes">' +
      '<button class="rt-mode' + (!taxi ? ' on' : '') + '" data-act="rt-mode" data-mode="walk">🚶 도보</button>' +
      '<button class="rt-mode' + (taxi ? ' on' : '') + '" data-act="rt-mode" data-mode="taxi">🚕 택시</button>' +
      '</div></div>' +
      '<div class="rt-fields" id="rtFields">' + fieldsHTML() + '</div>';
  }
  function refreshHead() { var h = $('#rtHead'); if (h) h.innerHTML = headHTML(); }

  /* ── 아래 시트: 위아래로 밀어서 크기 조절 (카카오맵·네이버지도처럼) ──
   * peek(지도만 크게, 요약 한 줄) · mid(요약 카드) · full(전부) */
  function sheetHeights() {
    var vh = window.innerHeight || 700;
    var head = $('#rtHead'), body = $('#panel');
    var headB = head ? head.getBoundingClientRect().bottom : 150;
    var safeB = safeBottom();
    var full = Math.max(260, vh - headB - 10);
    var peek = 92 + safeB;
    var content = body ? body.scrollHeight + 26 : 300;
    var mid = Math.min(full, Math.max(peek + 90, Math.min(content, vh * 0.5)));
    full = Math.max(mid, Math.min(full, content));   // 내용보다 크게 올리지 않아요
    return { peek: peek, mid: mid, full: full };
  }
  var _safeB = null;
  function safeBottom() {
    if (_safeB !== null) return _safeB;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);visibility:hidden';
    document.body.appendChild(d); _safeB = d.getBoundingClientRect().height || 0; d.remove();
    return _safeB;
  }
  function sheetApply(animate) {
    var sh = $('#sheet'); if (!sh) return;
    var hs = sheetHeights(), h = hs[T.snap] || hs.mid;
    sh.style.transition = animate === false ? 'none' : '';
    sh.style.height = h + 'px';
    sh.classList.toggle('is-peek', T.snap === 'peek');
    sh.classList.toggle('is-full', T.snap === 'full');
    $('#screen').style.setProperty('--sheet-h', h + 'px');
    var changed = Math.abs((T.sheetH || 0) - h) > 30;
    T.sheetH = h;
    return changed;
  }
  function setSnap(name, refit) {
    if (T.snap === name && !refit) { sheetApply(); return; }
    T.snap = name; sheetApply();
    if (refit !== false) setTimeout(function () { if (T.map) T.map.invalidate(); fitView(); }, 300);
  }
  function sheetSetup() {
    var sh = $('#sheet'), body = $('#panel'), grab = $('#grab');
    if (!sh) return;
    sheetApply(false);
    var y0 = null, h0 = 0, drag = false, decided = false, wasDrag = false, lastY = 0, lastT = 0, vel = 0, fromBody = false;
    function start(e) {
      var t = e.touches ? e.touches[0] : e;
      y0 = lastY = t.clientY; lastT = Date.now(); vel = 0;
      h0 = sh.getBoundingClientRect().height; drag = false; decided = false; wasDrag = false;
      fromBody = !grab.contains(e.target);
    }
    function move(e) {
      if (y0 === null) return;
      var t = e.touches ? e.touches[0] : e;
      var dy = t.clientY - y0;
      if (!decided) {
        if (Math.abs(dy) < 6) return;
        decided = true;
        // 안쪽 내용이 스크롤 중이면 시트는 그대로 둬요
        if (fromBody && T.snap === 'full' && (body.scrollTop > 0 || dy < 0)) { drag = false; return; }
        if (fromBody && body.scrollTop > 0) { drag = false; return; }
        drag = true; wasDrag = true; sh.style.transition = 'none';
      }
      if (!drag) return;
      if (e.cancelable) e.preventDefault();
      var now = Date.now();
      vel = (t.clientY - lastY) / Math.max(1, now - lastT); lastY = t.clientY; lastT = now;
      var hs = sheetHeights();
      var h = Math.max(hs.peek - 30, Math.min(hs.full + 20, h0 - dy));
      sh.style.height = h + 'px';
      $('#screen').style.setProperty('--sheet-h', h + 'px');
    }
    function end() {
      if (y0 === null) return;
      y0 = null;
      if (!drag) return;
      drag = false;
      var hs = sheetHeights(), h = sh.getBoundingClientRect().height, pick;
      if (vel > 0.45) pick = h > hs.mid + 10 ? 'mid' : 'peek';           // 아래로 휙
      else if (vel < -0.45) pick = h < hs.mid - 10 ? 'mid' : 'full';     // 위로 휙
      else {
        pick = 'peek'; var best = 1e9;
        ['peek', 'mid', 'full'].forEach(function (k) { var d = Math.abs(hs[k] - h); if (d < best) { best = d; pick = k; } });
      }
      setSnap(pick, true);
    }
    sh.addEventListener('touchstart', start, { passive: true });
    sh.addEventListener('touchmove', move, { passive: false });
    sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
    // 마우스(컴퓨터)로도
    grab.addEventListener('mousedown', function (e) {
      start(e); fromBody = false;
      function mm(ev) { move(ev); } function mu() { end(); document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); }
      document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
    });
    grab.addEventListener('click', function () {
      if (wasDrag) { wasDrag = false; return; }
      setSnap(T.snap === 'peek' ? 'mid' : 'peek', true);
    });
  }

  function fieldsHTML() {
    var fromName = T.from ? T.from.ko : '내 위치';
    var toName = T.place ? T.place.ko : '';
    return '<div class="rt-box">' +
      '<button class="rt-f" data-act="rt-field" data-f="from"><i class="dot g"></i><span class="lb">출발</span>' +
      '<b>' + esc(fromName) + '</b></button>' +
      '<button class="rt-f" data-act="rt-field" data-f="to"><i class="dot r"></i><span class="lb">도착</span>' +
      (toName ? '<b>' + esc(toName) + '</b>' : '<b class="ph">어디로 갈까요?</b>') + '</button>' +
      '</div><button class="rt-swap" data-act="rt-swap" aria-label="출발·도착 바꾸기">⇅</button>';
  }
  function refreshFields() { var f = $('#rtFields'); if (f) f.innerHTML = fieldsHTML(); }

  function showPill(text) {
    var n = $('#mapnote'); if (!n) return;
    n.textContent = text || ''; n.hidden = !text;
  }
  function mapNote() {
    if (T.picking) return '지도를 눌러 ' + (T.picking === 'from' ? '출발지' : '도착지') + '를 고르세요';
    if (T.route) return routeLabel();
    if (T.state === 'routing' || T.state === 'locating') return '경로를 찾는 중…';
    return T.place ? '경로를 준비하고 있어요' : '도착지를 고르면 경로가 그려져요';
  }

  function startSlowTimer() {
    clearTimeout(T.slowTimer);
    T.slowTimer = setTimeout(function () {
      var box = $('#phase');
      if (box) box.textContent = '아직 계산 중이에요. 신호가 약하면 조금 걸릴 수 있어요.';
    }, 3200);
  }

  function routeLabel() {
    if (!T.route) return '경로를 불러오는 중';
    return fmtDist(T.route.distance) + ' · ' + fmtDur(T.route.duration) + (T.route.source ? ' · ' + T.route.source : '');
  }

  function panelHTML() {
    if (T.state === 'tracking') return trackingPanel();
    return readyPanel();
  }

  /* 안내 시작 전: 경로 요약(카카오맵처럼 시간 크게) + 시작 버튼 + 상세 경로 */
  function readyPanel() {
    var err = T.err ? '<div class="errbox">' + esc(T.err) + '</div>' : '';
    if (!T.place) {
      var quick = ['bund', 'yuyuan', 'nanjing', 'xintiandi', 'hongqiao-airport', 'pudong-airport']
        .map(byId).filter(function (p) { return p && (p.lat || p.wgs); });
      return err + '<article class="card panelcard"><b>어디로 갈까요?</b>' +
        '<div class="small">위 ‘도착’ 칸을 눌러 한국어로 검색하거나, 지도를 길게 보다가 ‘지도에서 고르기’로 찍을 수 있어요.</div>' +
        '<div class="rt-quick">' + quick.map(function (p) {
          return '<button class="chip" data-act="rt-quick" data-id="' + p.id + '">' + esc(p.ko) + '</button>';
        }).join('') + '</div></article>';
    }
    if (T.state === 'locating' || T.state === 'routing') {
      return err + '<article class="card panelcard"><div class="phase" id="phase">' +
        (T.state === 'locating' ? '현재 위치를 확인하는 중이에요…' : '경로를 계산하는 중이에요…') + '</div></article>';
    }
    if (T.tooFar) {
      return err + '<article class="card panelcard"><b>걸어서 가기엔 너무 멀어요</b>' +
        '<div class="small">' + esc(T.note || '') + '</div>' +
        '<div class="grid2" style="margin-top:10px">' +
        '<button class="btn primary sm" data-act="rt-mode" data-mode="taxi">택시로 보기</button>' +
        '<button class="btn sm" data-act="apple-walk">애플 지도 앱</button></div></article>';
    }
    if (!T.route) {
      return err + '<article class="card panelcard"><div class="grid2">' +
        '<button class="btn primary sm" data-act="rt-retry">경로 다시 찾기</button>' +
        '<button class="btn sm" data-act="apple-walk">애플 지도 앱</button></div></article>';
    }
    var r = T.route, taxi = T.mode === 'taxi';
    var arrive = clockText(new Date(Date.now() + r.duration * 1000));
    var fare = taxi ? taxiFare(r.distance) : '';
    var walkFar = !taxi && r.distance > 3000
      ? '<div class="notebox" style="margin:10px 0 0">걷기엔 조금 먼 거리예요. <button class="linkbtn" data-act="rt-mode" data-mode="taxi">택시로 보기 ›</button></div>' : '';
    var ferry = (r.steps || []).some(function (s) { return s.mode === 'ferry' || s.maneuver && s.maneuver.type === 'ferry'; })
      ? '<div class="notebox" style="margin:10px 0 0">⛴ 경로에 황푸강 페리(轮渡)가 있어요. 페리 요금 2위안, 교통카드·현금.</div>' : '';
    var fromMe = !T.from;
    return err + '<article class="card panelcard rt-sum">' +
      '<div class="rt-big"><b>' + fmtDur(r.duration) + '</b><span>' + fmtDist(r.distance) + ' · ' + arrive + ' 도착' + (fare ? ' · ' + fare : '') + '</span></div>' +
      '<div class="tiny">' + esc(r.source || '') + (fromMe ? ' · 지금 내 위치에서' : ' · ' + esc(T.from.ko) + '에서') + '</div>' +
      walkFar + ferry +
      '<button class="btn primary wide" style="margin-top:12px" data-act="rt-start">' +
      (taxi ? '택시 탑승 · 실시간 경로 확인 시작' : (fromMe ? '도보 안내 시작' : '내 위치에서 도보 안내 시작')) + '</button>' +
      '<div class="grid2" style="margin-top:8px">' +
      '<button class="btn tiny" data-act="' + (taxi ? 'apple-drive' : 'apple-walk') + '">애플 지도 앱</button>' +
      '<button class="btn tiny" data-act="' + (taxi ? 'didi' : 'amap-walk') + '">' + (taxi ? '디디 호출' : '고덕지도') + '</button></div>' +
      '</article>' +
      '<div class="tiny" style="margin-top:10px">' + (taxi
        ? '요금은 상하이 택시 요금표로 계산한 예상값이에요. 실제 요금은 길·신호에 따라 달라요.'
        : '경로는 ' + esc(r.source || '지도 데이터') + ' 기준이에요. 공사·임시 통제는 반영이 늦을 수 있어요. 화면을 켜 두면 계속 안내해요.') + '</div>';
  }

  function taxiFare(m) {
    var km = m / 1000, night = new Date().getHours() >= 23 || new Date().getHours() < 5;
    var base = night ? 18 : 14, per = night ? 3.1 : 2.5, far = night ? 4.7 : 3.6;
    var fare = km <= 3 ? base : km <= 15 ? base + (km - 3) * per : base + 12 * per + (km - 15) * far;
    return '약 ' + Math.round(fare) + '위안';
  }

  function stepText(s) {
    if (s.text) {
      var t = s.text, ar = '↑';
      if (/좌회전|왼쪽|left/i.test(t)) ar = '↰'; else if (/우회전|오른쪽|right/i.test(t)) ar = '↱';
      else if (/유턴|u-turn/i.test(t)) ar = '⤸'; else if (/도착|arrive|목적지/i.test(t)) ar = '⚑';
      return { ar: ar, ko: t };
    }
    var m = maneuverText(s.maneuver);
    var name = s.name ? ' · ' + s.name : '';
    if (s.maneuver && s.maneuver.type === 'depart') return { ar: '↑', ko: '출발' + (s.name ? ' · ' + s.name + ' 쪽으로' : '') };
    return { ar: m.ar, ko: m.ko + name };
  }
  function stepsHTML() {
    var st = (T.route && T.route.steps) || [];
    if (!st.length) return '';
    return '<ol class="rt-steps">' + st.map(function (s) {
      var t = stepText(s);
      return '<li><span class="ar">' + t.ar + '</span><span class="tx">' + esc(t.ko) + '</span>' +
        (s.distance > 1 ? '<span class="ds">' + fmtDist(s.distance) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function trackingPanel() {
    var taxi = T.mode === 'taxi';
    return '<div class="turn"><div class="arrow" id="turnArrow">↑</div><div class="txt">' +
      '<b id="turnText">경로를 따라가세요</b><span id="turnSub">' + (taxi ? '지금 가는 길이 맞는지 계속 볼게요' : '안내를 준비하고 있어요') + '</span></div>' +
      '<button class="mini" data-act="toggle-view">' + (T.view === 'me' ? '전체' : '내 위치') + '</button></div>' +
      '<div class="metrics">' +
      '<div class="metric"><div class="k">' + (taxi ? '목적지까지' : '남은 거리') + '</div><div class="v" id="mRem">-</div></div>' +
      '<div class="metric"><div class="k">' + (taxi ? '도착 예정' : '예상 시간') + '</div><div class="v" id="mEta">-</div></div>' +
      '</div>' +
      '<div class="bar"><i id="barFill"></i></div>' +
      '<div class="row spread"><span class="small" id="mProg">진행 0%</span><span class="small" id="mDev">경로에서 -</span></div>' +
      '<div class="grid2" style="margin-top:12px">' +
      '<button class="btn tiny" data-act="copy-dest">주소 복사</button>' +
      (taxi ? '<button class="btn tiny" data-act="didi">디디</button>' : '<button class="btn tiny" data-act="apple-walk">애플 지도</button>') +
      '</div>' +
      '<button class="btn wide sm" style="margin-top:10px" data-act="rt-stop">안내 끝내기</button>' +
      '<div class="tiny" style="margin-top:10px">' +
      (taxi
        ? '차가 경로에서 80m 넘게 벗어나면 새 위치에서 경로를 다시 잡아요. 계속 멀어지면 소리로 알려 드려요. 우회로가 정당한지(유료도로 회피·공사 등)는 판단하지 못합니다.'
        : '경로에서 60m 넘게 벗어나면 지금 위치에서 경로를 다시 찾아요. iOS 웹은 화면이 꺼지면 위치 추적을 멈추니 화면을 켜 두세요.') +
      '</div>';
  }

  function refreshPanel() {
    var p = $('#panel'); if (!p) return;
    p.innerHTML = panelHTML();
    showPill(T.picking ? mapNote() : '');
    if (T.state === 'tracking') updateMetrics();
    // 내용에 맞게 시트 높이 다시 맞추기 (경로가 막 나오면 요약 카드 높이로)
    if (T.snap !== 'peek' && sheetApply() && T.route) setTimeout(fitView, 320);
    draw();
  }

  /* ── 지도 준비 ── */
  function initMap() {
    var el = $('#nvmap');
    if (!el) return;
    if (!NAV) { useCanvas(); return; }
    var gen = T.mapGen;
    NAV.create(el, { onTap: onMapTap }).then(function (m) {
      if (gen !== T.mapGen || !el.isConnected) { if (m) try { m.destroy(); } catch (e) { } return; }
      if (!m) { useCanvas(); return; }
      T.map = m; T.mapKind = m.kind; T.drawnRouteAt = 0;
      setTimeout(function () { if (T.map) T.map.invalidate(); draw(true); }, 60);
    });
  }
  function useCanvas() {
    var el = $('#nvmap'); if (el) el.hidden = true;
    var cv = $('#cv'); if (cv) cv.hidden = false;
    T.map = null; draw();
  }

  function onMapTap(pt) {
    if (!T.picking) return;
    var target = T.picking;
    T.picking = null;
    var pl = extPlace({ lat: pt.lat, lng: pt.lng, name: '지도에서 고른 위치' });
    setEndpoint(target, pl);
    if (NAV) NAV.reverse(pt).then(function (name) {
      if (!name) return;
      pl.ko = name + ' 부근'; pl.zh = name;
      refreshFields();
    });
  }

  /* ── 출발 · 도착 검색 (카카오맵처럼 칸을 누르면 검색 화면) ── */
  function openField(f) {
    T.field = f; T.q = ''; T.res = { local: [], online: [], loading: false };
    var old = $('#rtSearch'); if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.className = 'rt-search'; box.id = 'rtSearch';
    box.innerHTML = '<div class="rt-s-top"><button class="back" data-act="rt-field-close" aria-label="닫기">‹</button>' +
      '<input id="rtq" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="' +
      (f === 'from' ? '출발지 검색 (한국어 OK)' : '도착지 검색 (한국어 OK)') + '"></div>' +
      '<div class="rt-s-list" id="rtList">' + searchListHTML() + '</div>';
    $('#screen').appendChild(box);
    setTimeout(function () { var i = $('#rtq'); if (i) i.focus(); }, 50);
  }
  function closeField() {
    T.field = null;
    var el = $('#rtSearch'); if (el) el.parentNode.removeChild(el);
  }
  function searchListHTML() {
    var f = T.field, q = (T.q || '').trim(), out = '';
    if (!q) {
      out += '<div class="rt-s-sec">바로 넣기</div>';
      out += '<button class="rt-s-row" data-act="rt-pick-me"><span class="ic">📍</span><span><b>내 위치</b><small>지금 있는 곳 (GPS)</small></span></button>';
      out += '<button class="rt-s-row" data-act="rt-pick-hotel"><span class="ic">🏨</span><span><b>내 숙소</b><small>' +
        esc(hotel() ? (hotel().name || '등록한 숙소') : '아직 등록 안 함 · 눌러서 등록') + '</small></span></button>';
      out += '<button class="rt-s-row" data-act="rt-pick-map"><span class="ic">🗺</span><span><b>지도에서 고르기</b><small>지도를 눌러 위치 찍기</small></span></button>';
      out += '<div class="rt-s-sec">많이 가는 곳</div>';
      routable().slice(0, 12).forEach(function (p) {
        out += '<button class="rt-s-row" data-act="rt-pick" data-id="' + p.id + '"><span class="ic">⭐</span><span><b>' + esc(p.ko) + '</b><small>' + esc(p.zh || '') + '</small></span></button>';
      });
      return out;
    }
    var local = T.res.local || [], online = T.res.online || [];
    if (local.length) {
      out += '<div class="rt-s-sec">앱에 저장된 곳</div>';
      local.forEach(function (p) {
        out += '<button class="rt-s-row" data-act="rt-pick" data-id="' + p.id + '"><span class="ic">⭐</span><span><b>' + esc(p.ko) + '</b><small>' + esc(p.zh || p.addrKo || '') + '</small></span></button>';
      });
    }
    out += '<div class="rt-s-sec">지도에서 찾은 곳' + (T.res.loading ? ' · 찾는 중…' : '') + '</div>';
    if (!T.res.loading && !online.length) out += '<div class="rt-s-empty">찾지 못했어요. 중국어 이름이나 다른 말로 찾아보세요.</div>';
    online.forEach(function (r, k) {
      out += '<button class="rt-s-row" data-act="rt-pick-ext" data-k="' + k + '"><span class="ic">📌</span><span><b>' + esc(r.nameKo || r.name) + '</b><small>' +
        esc([r.zh && r.nameKo ? r.zh : '', r.catKo || '', r.sub, r.dist != null ? fmtDist(r.dist) : ''].filter(Boolean).join(' · ')) + '</small></span></button>';
    });
    var vs = NAV ? NAV.variants(q) : [];
    if (vs.length > 1) out += '<div class="rt-s-empty">검색어: ' + esc(vs.slice(0, 3).join(' / ')) + '</div>';
    return out;
  }
  var searchTimer = null;
  function onSearchInput(v) {
    T.q = v;
    var q = v.trim();
    T.res.local = q ? (searchAll(q) || []).filter(function (p) { return p.lat || p.wgs; }).slice(0, 8) : [];
    T.res.online = [];
    T.res.loading = !!q && !!NAV;
    var list = $('#rtList'); if (list) list.innerHTML = searchListHTML();
    clearTimeout(searchTimer);
    if (!q || !NAV) return;
    var seq = ++T.searchSeq;
    searchTimer = setTimeout(function () {
      window.SHSearch.online(q, T.pos || SH_CENTER).then(function (res) {
        if (seq !== T.searchSeq) return;
        T.res.online = res; T.res.loading = false;
        var l = $('#rtList'); if (l) l.innerHTML = searchListHTML();
      }).catch(function () {
        if (seq !== T.searchSeq) return;
        T.res.loading = false;
        var l = $('#rtList'); if (l) l.innerHTML = searchListHTML();
      });
    }, 380);
  }

  function setEndpoint(f, pl) {
    if (f === 'from') T.from = pl; else T.place = pl;
    closeField();
    T.route = null; T.started = false; T.state = 'ready'; T.err = ''; T.tooFar = false;
    stopWatch();
    refreshFields();
    preview();
  }

  // 좌표가 없는 장소(숙소를 글자로만 저장한 경우): 이름·주소로 지도에서 찾아요
  function resolveByName(p, done) {
    if (!NAV) { toast('이 장소는 위치가 없어 길을 찾을 수 없어요.'); return; }
    T.state = 'routing'; refreshPanel();
    NAV.search(p.addrZh || p.zh || p.ko, SH_CENTER).then(function (res) {
      if (!res.length) { T.state = 'ready'; T.err = '‘' + p.ko + '’ 위치를 지도에서 찾지 못했어요. 숙소 정보에 중국어 주소를 넣어 주세요.'; refreshPanel(); return; }
      var pl = extPlace(res[0]); pl.ko = p.ko; pl.zh = p.zh || pl.zh; pl.addrZh = p.addrZh || pl.addrZh;
      done(pl);
      refreshFields();
    }).catch(function () { T.state = 'ready'; T.err = '숙소 위치를 찾지 못했어요.'; refreshPanel(); });
  }

  /* ── 경로 미리보기 · 안내 ── */
  function getHere(ok, fail) {
    if (!navigator.geolocation) { fail({ code: 0 }); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      T.pos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      T.acc = pos.coords.accuracy;
      ok(T.pos);
    }, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
  }

  function preview() {
    if (!T.place) { refreshPanel(); return; }
    T.err = ''; T.tooFar = false;
    if (T.from) { fetchRoute(trackPoint(T.from), trackPoint(T.place), {}); return; }
    T.state = 'locating'; refreshPanel();
    getHere(function (here) {
      if (haversine(here, SH_CENTER) > 120000) {
        // 상하이 밖(예: 한국)에서 열었을 때: 내 위치 대신 출발지를 고르게 해요
        T.state = 'ready';
        T.err = '지금 위치가 상하이가 아니에요. 위 ‘출발’ 칸에서 출발지를 골라 미리 볼 수 있어요.';
        draw(); refreshPanel();
        return;
      }
      fetchRoute(here, trackPoint(T.place), {});
    }, function (e) {
      T.state = 'ready'; T.err = geoMessage(e) + ' 또는 위 ‘출발’ 칸에서 출발지를 고르세요.'; refreshPanel();
    });
  }

  function startGuide() {
    T.snap = 'mid';
    if (!T.place) { openField('to'); return; }
    unlockAudio(); requestLock();
    if (T.mode === 'walk' && T.from) {
      // 도보 안내는 지금 내 위치에서 시작해요
      T.from = null; refreshFields();
    }
    if (T.from) {
      // 택시: 고른 출발지 경로 그대로, 차가 움직이면 GPS로 따라가요
      T.pos = trackPoint(T.from); T.acc = null;
      T.state = 'tracking'; T.started = true; T.view = 'route';
      refreshPanel(); startWatch();
      return;
    }
    T.state = 'locating'; refreshPanel();
    getHere(function (here) {
      if (haversine(here, SH_CENTER) > 120000) {
        T.state = 'ready'; T.err = '지금 위치가 상하이가 아니라 안내를 시작할 수 없어요. 상하이에서 다시 눌러 주세요.'; refreshPanel(); return;
      }
      T.started = true; T.view = 'me';
      fetchRoute(here, trackPoint(T.place), { track: true });
      startWatch();
    }, function (e) { T.state = 'ready'; T.err = geoMessage(e); refreshPanel(); });
  }

  function stopGuide() {
    stopWatch(); releaseLock();
    T.started = false; T.state = T.route ? 'preview' : 'ready'; T.view = 'route';
    refreshPanel(); draw(true);
  }

  function geoMessage(e) {
    if (!e) return '위치를 가져오지 못했어요.';
    if (e.code === 1) return '위치 권한이 꺼져 있어요. 사파리 주소창 왼쪽 ‘aA’ → 웹사이트 설정에서 위치를 허용해 주세요.';
    if (e.code === 3) return '위치 확인이 오래 걸려요. 건물 밖으로 나가 다시 시도해 주세요.';
    return '위치를 가져오지 못했어요.';
  }

  function fetchRoute(from, to, opts) {
    opts = opts || {};
    if (!navigator.onLine) {
      T.rerouting = false;
      T.err = '오프라인이라 경로를 불러올 수 없어요. 애플 지도·고덕지도 버튼은 그대로 쓸 수 있어요.';
      if (!T.started) T.state = 'ready';
      refreshPanel();
      return;
    }
    if (!opts.silent) { T.state = 'routing'; T.err = ''; refreshPanel(); startSlowTimer(); }
    var seq = ++T.routeSeq;
    var go = NAV ? NAV.route(T.mode, from, to) : Promise.reject({ message: '길찾기 엔진을 불러오지 못했어요' });
    go.then(function (r) {
      if (seq !== T.routeSeq) return;
      T.rerouting = false;
      applyRoute(r, from, opts.track || T.started);
    }).catch(function (e) {
      if (seq !== T.routeSeq) return;
      var wasReroute = T.rerouting;
      T.rerouting = false;
      if (wasReroute) { toast('경로를 다시 잡지 못했어요. 기존 경로로 계속 볼게요.', 3200); return; }
      if (e && e.tooFar) { T.tooFar = true; T.note = e.message; T.state = 'ready'; T.route = null; refreshPanel(); draw(true); return; }
      T.state = T.started ? 'tracking' : 'ready';
      T.err = '경로를 불러오지 못했어요. 애플 지도 앱·고덕지도 버튼으로 이어가세요.';
      refreshPanel();
    });
  }

  function applyRoute(route, from, tracking) {
    var coords = route.coords;
    if (!coords || coords.length < 2) { T.err = '경로를 읽지 못했어요.'; T.state = 'ready'; refreshPanel(); return; }
    var steps = [], cum = 0;
    (route.steps || []).forEach(function (s) {
      steps.push({ start: cum, distance: s.distance, maneuver: { type: s.type, modifier: s.modifier, exit: s.exit },
                   name: s.name || '', text: s.text || '', mode: s.mode || '' });
      cum += s.distance;
    });
    T.route = {
      coords: coords, distance: route.distance || 1, duration: route.duration || 0, source: route.source || '',
      prep: prepRoute(coords), steps: steps, from: from, at: Date.now()
    };
    T.err = '';
    T.state = tracking ? 'tracking' : 'preview';
    refreshPanel();
    if (tracking) updateMetrics();
    draw(true);
  }

  function prepRoute(coords) {
    var lat0 = coords[0][0], kx = Math.cos(rad(lat0));
    var xs = [], ys = [], cum = [0];
    for (var i = 0; i < coords.length; i++) {
      xs.push(coords[i][1] * 111320 * kx);
      ys.push(coords[i][0] * 110574);
      if (i > 0) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
    }
    return { kx: kx, xs: xs, ys: ys, cum: cum, total: cum[cum.length - 1] };
  }

  function locateOnRoute(route, pos) {
    var g = route.prep, kx = g.kx;
    var px = pos.lng * 111320 * kx, py = pos.lat * 110574;
    var best = { dev: Infinity, along: 0 };
    for (var i = 1; i < g.xs.length; i++) {
      var ax = g.xs[i - 1], ay = g.ys[i - 1], bx = g.xs[i], by = g.ys[i];
      var dx = bx - ax, dy = by - ay;
      var len2 = dx * dx + dy * dy;
      var t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      var cx = ax + t * dx, cy = ay + t * dy;
      var d = Math.hypot(px - cx, py - cy);
      if (d < best.dev) {
        best.dev = d;
        best.along = g.cum[i - 1] + t * (g.cum[i] - g.cum[i - 1]);
      }
    }
    return best;
  }

  var TURNS = {
    'left': { ko: '좌회전', ar: '↰' },
    'right': { ko: '우회전', ar: '↱' },
    'slight left': { ko: '왼쪽으로 조금', ar: '↖' },
    'slight right': { ko: '오른쪽으로 조금', ar: '↗' },
    'sharp left': { ko: '왼쪽으로 크게', ar: '↺' },
    'sharp right': { ko: '오른쪽으로 크게', ar: '↻' },
    'straight': { ko: '직진', ar: '↑' },
    'uturn': { ko: '유턴', ar: '⤸' }
  };
  function maneuverText(m) {
    var t = (m && m.type) || '';
    var mod = (m && m.modifier) || '';
    if (t === 'arrive') return { ko: '도착지 근처예요', ar: '⚑' };
    if (t === 'depart') return { ko: '출발', ar: '↑' };
    if (t === 'roundabout' || t === 'rotary') return { ko: '회전교차로 ' + (m.exit ? m.exit + '번째 출구' : '출구'), ar: '↻' };
    if (TURNS[mod]) return TURNS[mod];
    if (t === 'merge') return { ko: '합류', ar: '↗' };
    if (t === 'fork') return { ko: '갈림길', ar: '↗' };
    if (t === 'end of road') return { ko: '도로 끝에서', ar: '↱' };
    return TURNS.straight;
  }

  function updateMetrics() {
    if (!T.route || !T.pos) return;
    var loc = locateOnRoute(T.route, T.pos);
    var total = T.route.distance || 1;
    var along = Math.max(0, Math.min(total, loc.along));
    var remaining = Math.max(0, total - along);
    var eta = T.route.duration * (remaining / total);

    var rem = $('#mRem'); if (rem) rem.textContent = fmtDist(remaining);
    var etaEl = $('#mEta');
    if (etaEl) {
      if (T.mode === 'taxi') {
        etaEl.innerHTML = clockText(new Date(Date.now() + eta * 1000)) + '<small>' + fmtDur(eta) + '</small>';
      } else {
        etaEl.textContent = fmtDur(eta);
      }
    }
    var bar = $('#barFill'); if (bar) bar.style.width = Math.max(2, Math.min(100, along / total * 100)).toFixed(0) + '%';
    var prog = $('#mProg'); if (prog) prog.textContent = '진행 ' + Math.round(along / total * 100) + '%';
    var dev = $('#mDev'); if (dev) dev.textContent = '경로에서 ' + Math.round(loc.dev) + 'm';

    var steps = T.route.steps || [];
    var next = null, nextDist = 0;
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      if (along < s.start + s.distance - 1) {
        if (i + 1 < steps.length) { next = steps[i + 1]; nextDist = (s.start + s.distance) - along; }
        else { next = { maneuver: { type: 'straight' } }; nextDist = (s.start + s.distance) - along; }
        break;
      }
    }
    var ta = $('#turnArrow'), tt = $('#turnText'), ts = $('#turnSub');
    if (ta && tt) {
      if (next) {
        var m = stepText(next);
        ta.textContent = m.ar;
        tt.textContent = m.ko;
        if (ts) ts.textContent = fmtDist(nextDist) + ' 앞' + (T.mode === 'taxi' ? ' · 길이 맞는지 계속 볼게요' : '');
      } else {
        ta.textContent = '⚑';
        tt.textContent = '도착지 근처예요';
        if (ts) ts.textContent = '남은 ' + fmtDist(remaining);
      }
    }
    draw();
  }

  function startWatch() {
    if (T.watchId != null || !navigator.geolocation) return;
    T.watchId = navigator.geolocation.watchPosition(onPos, function () { }, {
      enableHighAccuracy: true, maximumAge: 2000, timeout: 20000
    });
  }
  function stopWatch() {
    if (T.watchId != null && navigator.geolocation) { try { navigator.geolocation.clearWatch(T.watchId); } catch (e) { } }
    T.watchId = null;
  }

  function onPos(pos) {
    var p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    T.pos = p;
    T.acc = pos.coords.accuracy || null;
    if (pos.coords.heading != null && !isNaN(pos.coords.heading) && (pos.coords.speed || 0) > 0.4) T.heading = pos.coords.heading;
    if (!T.route) return;
    var loc = locateOnRoute(T.route, p);
    var toDest = haversine(p, trackPoint(T.place));
    T.hist.push({ t: Date.now(), d: toDest, dev: loc.dev, lat: p.lat, lng: p.lng });
    var cut = Date.now() - 400000;
    while (T.hist.length && T.hist[0].t < cut) T.hist.shift();

    var devTh = T.mode === 'taxi' ? 80 : 60;
    if (loc.dev > devTh) maybeReroute(false);
    checkWarnings(loc, toDest);
    updateMetrics();
  }

  function maybeReroute(force) {
    if (T.rerouting) return;
    var now = Date.now();
    if (!force) {
      if (now - T.lastReroute < 20000) return;
      if (T.lastReroutePos && haversine(T.pos, T.lastReroutePos) < 50) return;
    }
    T.rerouting = true;
    T.lastReroute = now;
    T.lastReroutePos = { lat: T.pos.lat, lng: T.pos.lng };
    showPill('경로를 다시 잡는 중…');
    fetchRoute(T.pos, trackPoint(T.place), { silent: true });
  }

  function distAgo(sec) {
    var now = Date.now(), best = null;
    for (var i = T.hist.length - 1; i >= 0; i--) {
      if (now - T.hist[i].t >= sec * 1000) { best = T.hist[i]; break; }
    }
    return best;
  }

  function checkWarnings(loc, toDest) {
    var taxi = T.mode === 'taxi';
    if (loc.dev > (taxi ? 800 : 400)) {
      warn('dev', '경로에서 많이 벗어났어요. 새 위치에서 경로를 다시 잡을게요.');
      maybeReroute(true); return;
    }
    var ref = distAgo(taxi ? 60 : 150);
    if (ref && (toDest - ref.d) > (taxi ? 80 : 150)) {
      warn('away', '목적지에서 멀어지고 있어요. 경로를 다시 잡을게요.');
      maybeReroute(true); return;
    }
    var ref5 = distAgo(300);
    if (ref5 && (toDest - ref5.d) > (taxi ? 1000 : 1500)) {
      var moveBearing = bearingOf({ lat: ref5.lat, lng: ref5.lng }, { lat: T.pos.lat, lng: T.pos.lng });
      if (angleDiff(moveBearing, bearingOf(T.pos, trackPoint(T.place))) > 110) {
        warn('opp', '목적지 반대 방향으로 가고 있어요. 확인해 보세요.');
        maybeReroute(true);
      }
    }
  }

  function warn(kind, msg) {
    var now = Date.now();
    if (T.warnAt[kind] && now - T.warnAt[kind] < 90000) return;
    T.warnAt[kind] = now;
    var w = $('#warn');
    if (w) { w.textContent = '⚠️ ' + msg; w.hidden = false; }
    vibrate([220, 120, 220]);
    beep();
    clearTimeout(T.warnTimer);
    T.warnTimer = setTimeout(function () { var el = $('#warn'); if (el) el.hidden = true; }, 9000);
  }

  function unlockAudio() {
    try {
      if (!T.audio) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) T.audio = new AC();
      }
      if (T.audio && T.audio.state === 'suspended') T.audio.resume();
    } catch (e) { }
  }
  function beep() {
    try {
      if (!T.audio) return;
      var t0 = T.audio.currentTime;
      [0, 0.3].forEach(function (off, i) {
        var o = T.audio.createOscillator(), g = T.audio.createGain();
        o.type = 'square';
        o.frequency.value = i ? 880 : 660;
        g.gain.value = 0.05;
        o.connect(g); g.connect(T.audio.destination);
        o.start(t0 + off); o.stop(t0 + off + 0.16);
      });
    } catch (e) { }
  }

  function requestLock() {
    try {
      if ('wakeLock' in navigator && navigator.wakeLock && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').then(function (l) {
          T.wakeLock = l;
          l.addEventListener('release', function () { T.wakeLock = null; });
        }).catch(function () { });
      }
    } catch (e) { }
  }
  function releaseLock() { try { if (T.wakeLock) { T.wakeLock.release(); T.wakeLock = null; } } catch (e) { } }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && T.started && !T.wakeLock) requestLock();
  });

  /* ── 캔버스 ─────────────────────────────────── */
  function makeProjection(bounds, w, h, pad) {
    var lat0 = 0, i;
    for (i = 0; i < bounds.length; i++) lat0 += bounds[i].lat;
    lat0 /= Math.max(1, bounds.length);
    var kx = Math.cos(rad(lat0));
    var minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    for (i = 0; i < bounds.length; i++) {
      var x = bounds[i].lng * kx, y = bounds[i].lat;
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
    var dx = Math.max(maxx - minx, 1e-7), dy = Math.max(maxy - miny, 1e-7);
    var s = Math.min((w - pad * 2) / dx, (h - pad * 2) / dy);
    var ox = pad + ((w - pad * 2) - dx * s) / 2;
    var oy = pad + ((h - pad * 2) - dy * s) / 2;
    return {
      kx: kx,
      pt: function (p) { return [ox + (p.lng * kx - minx) * s, h - oy - (p.lat - miny) * s]; },
      m2px: function (m) { return (m / 110574) * s; }
    };
  }

  /* 지도에 경로·출발/도착·내 위치 그리기 (지도를 못 불러오면 아래 그림 지도로) */
  function draw(fit) {
    if (!T.map) { drawCanvas(); return; }
    var m = T.map;
    try {
      if (T.route && T.drawnRouteAt !== T.route.at) {
        m.setRoute(T.route.coords, T.mode === 'taxi' ? '#1f6feb' : '#0f9d58');
        T.drawnRouteAt = T.route.at; fit = true;
      } else if (!T.route && T.drawnRouteAt) {
        m.setRoute(null); m.setDone(null); T.drawnRouteAt = 0;
      }
      if (T.route && T.pos && T.state === 'tracking') {
        var loc = locateOnRoute(T.route, T.pos), done = [];
        for (var i = 0; i < T.route.coords.length; i++) { if (T.route.prep.cum[i] <= loc.along) done.push(T.route.coords[i]); else break; }
        m.setDone(done);
      } else { m.setDone(null); }
      var from = T.from ? trackPoint(T.from) : (T.route ? { lat: T.route.coords[0][0], lng: T.route.coords[0][1] } : null);
      var to = T.place ? trackPoint(T.place) : null;
      m.setEnds(from, to);
      m.setMe(T.pos, T.heading, T.acc);
      if (T.state === 'tracking' && T.view === 'me' && T.pos) m.center(T.pos);
      else if (fit) {
        var pts = [from, to];
        if (T.route) { var c = T.route.coords, step = Math.max(1, Math.floor(c.length / 40)); for (var k = 0; k < c.length; k += step) pts.push({ lat: c[k][0], lng: c[k][1] }); }
        m.fit(pts.filter(Boolean), fitPad());
      }
    } catch (e) { }
  }

  window.addEventListener('resize', function () { if ($('#sheet')) { sheetApply(false); if (T.map) T.map.invalidate(); else drawCanvas(); } });
  function fitPad() {
    var head = $('#rtHead');
    return { top: (head ? head.getBoundingClientRect().bottom : 150) + 16, bottom: (T.sheetH || 260) + 24 };
  }
  function fitView() {
    if (T.state === 'tracking' && T.view === 'me') { if (T.map && T.pos) T.map.center(T.pos); return; }
    if (!T.map) { drawCanvas(); return; }
    draw(true);
  }

  function drawCanvas() {
    var cv = $('#cv'); if (!cv) return;
    var wrap = cv.parentElement;
    var w = wrap.clientWidth || 360, h = wrap.clientHeight || 260;
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var dark = isDark();
    var cBg = dark ? '#131c27' : '#eef2f7';
    var cGrid = dark ? '#1c2836' : '#e2e8f1';
    var cRoute = dark ? '#5b9cff' : '#1f6feb';
    var cDone = dark ? '#41546c' : '#a8bad2';
    var cCasing = dark ? '#131c27' : '#ffffff';
    var cText = dark ? '#93a3b6' : '#7b8899';
    ctx.fillStyle = cBg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = cGrid; ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 48) { ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, h); ctx.stroke(); }
    for (var gy = 0; gy < h; gy += 48) { ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(w, gy + .5); ctx.stroke(); }

    if (!T.route) {
      ctx.fillStyle = cText;
      ctx.font = '600 14px -apple-system, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T.mode === 'taxi' ? '경로를 확인하면 여기에 차 경로가 그려져요' : '안내를 시작하면 여기에 경로가 그려져요', w / 2, h / 2);
      ctx.textAlign = 'left';
      return;
    }

    var pts = T.route.coords.map(function (c) { return { lat: c[0], lng: c[1] }; });
    var dest = trackPoint(T.place);
    var proj;
    if (T.view === 'me' && T.pos) {
      var r = 170, mlat = 110574, mlng = 111320 * Math.cos(rad(T.pos.lat));
      proj = makeProjection([
        { lat: T.pos.lat + r / mlat, lng: T.pos.lng - r / mlng },
        { lat: T.pos.lat - r / mlat, lng: T.pos.lng + r / mlng }
      ], w, h, 22);
    } else {
      proj = makeProjection(pts.concat([dest]), w, h, 36);
    }

    var i, P = [];
    for (i = 0; i < pts.length; i++) P.push(proj.pt(pts[i]));

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = cCasing; ctx.lineWidth = 12; strokePts(ctx, P);
    ctx.strokeStyle = cRoute; ctx.lineWidth = 7; strokePts(ctx, P);

    if (T.pos) {
      var loc = locateOnRoute(T.route, T.pos);
      var traveled = [];
      for (i = 0; i < pts.length; i++) { if (T.route.prep.cum[i] <= loc.along) traveled.push(P[i]); else break; }
      if (traveled.length > 1) { ctx.strokeStyle = cDone; ctx.lineWidth = 7; strokePts(ctx, traveled); }
    }

    drawArrows(ctx, P, w, h);
    var dp = proj.pt(dest);
    drawPin(ctx, dp[0], dp[1], '#d92d20', T.place ? T.place.ko : '도착', dark);
    if (P.length) {
      ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 7, 0, Math.PI * 2);
      ctx.fillStyle = '#0f9d58'; ctx.fill();
      ctx.strokeStyle = cCasing; ctx.lineWidth = 3; ctx.stroke();
    }
    if (T.pos) {
      var mp = proj.pt(T.pos);
      if (T.acc) {
        var accPx = Math.max(10, proj.m2px(T.acc));
        ctx.beginPath(); ctx.arc(mp[0], mp[1], accPx, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(31,111,235,.14)'; ctx.fill();
      }
      if (T.heading != null) {
        var ang = rad(T.heading), len = 24;
        ctx.beginPath();
        ctx.moveTo(mp[0] + Math.sin(ang) * len, mp[1] - Math.cos(ang) * len);
        ctx.lineTo(mp[0] + Math.sin(ang + 2.5) * 8, mp[1] - Math.cos(ang + 2.5) * 8);
        ctx.lineTo(mp[0] + Math.sin(ang - 2.5) * 8, mp[1] - Math.cos(ang - 2.5) * 8);
        ctx.closePath(); ctx.fillStyle = 'rgba(31,111,235,.5)'; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(mp[0], mp[1], 9, 0, Math.PI * 2);
      ctx.fillStyle = cRoute; ctx.fill();
      ctx.strokeStyle = cCasing; ctx.lineWidth = 3.5; ctx.stroke();
    }

    var metersPerPx = 1 / Math.max(0.0000001, proj.m2px(1));
    var nice = niceNumber(metersPerPx * 54);
    var px = proj.m2px(nice);
    ctx.strokeStyle = cText; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w - 16 - px, h - 18); ctx.lineTo(w - 16, h - 18); ctx.stroke();
    ctx.fillStyle = cText;
    ctx.font = '600 11px -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(nice >= 1000 ? (nice / 1000) + 'km' : nice + 'm', w - 16, h - 24);
    ctx.textAlign = 'left';
  }

  function niceNumber(m) {
    var cands = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
    for (var i = 0; i < cands.length; i++) if (cands[i] >= m) return cands[i];
    return 10000;
  }
  function strokePts(ctx, P) {
    if (!P.length) return;
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    for (var i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
    ctx.stroke();
  }
  function drawArrows(ctx, P, w, h) {
    var acc = 0, next = 46;
    for (var i = 1; i < P.length; i++) {
      var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1];
      var len = Math.hypot(dx, dy);
      acc += len;
      if (acc >= next && len > 0.5) {
        next = acc + 46;
        var angle = Math.atan2(dy, dx);
        var cx = (P[i][0] + P[i - 1][0]) / 2, cy = (P[i][1] + P[i - 1][1]) / 2;
        if (cx < 10 || cy < 18 || cx > w - 10 || cy > h - 10) continue;
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(angle - 0.5) * 6, cy - Math.sin(angle - 0.5) * 6);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx - Math.cos(angle + 0.5) * 6, cy - Math.sin(angle + 0.5) * 6);
        ctx.stroke();
      }
    }
  }
  function drawPin(ctx, x, y, color, label, dark) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y - 4, 9, Math.PI, 0);
    ctx.lineTo(x, y + 10);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = dark ? '#131c27' : '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 4, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    if (label) {
      ctx.font = '700 12px -apple-system, system-ui, sans-serif';
      var tw = ctx.measureText(label).width;
      var bx = Math.min(Math.max(6, x - tw / 2 - 7), Math.max(6, ctx.canvas.width / 2 - tw - 20));
      var by = y + 15;
      ctx.fillStyle = dark ? 'rgba(23,32,44,.95)' : 'rgba(255,255,255,.95)';
      roundRect(ctx, bx, by, tw + 14, 22, 8); ctx.fill();
      ctx.fillStyle = dark ? '#dbe4ef' : '#0f2540';
      ctx.textAlign = 'left';
      ctx.fillText(label, bx + 7, by + 15);
    }
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ── 동작 처리 ───────────────────────────────── */
  function handleAct(act, el) {
    var id = el.getAttribute('data-id');
    var p = id ? byId(id) : null;
    switch (act) {
      case 'tab': go(el.getAttribute('data-tab')); break;
      case 'menu-cam': { var ic = $('#menuCam'); if (ic) { ic.value = ''; ic.click(); } break; }
      case 'menu-pick': { var ip = $('#menuPick'); if (ip) { ip.value = ''; ip.click(); } break; }
      case 'menu-paste': M.paste = !M.paste; render(); if (M.paste) { var ta = $('#menuText'); if (ta) ta.focus(); } break;
      case 'menu-paste-go': { var tx = $('#menuText'); var val = tx ? tx.value : ''; if (!val.trim()) { toast('메뉴판 글자를 붙여넣어 주세요.'); break; } M.paste = false; M.img = ''; M.hidden = 0; if (aiKey() && navigator.onLine) aiRun('', val); else menuApply(menuSplit(val), false); break; }
      case 'menu-sample': M.img = ''; M.paste = false; M.hidden = 0; menuApply(MB.samples, false); break;
      case 'menu-clear': M.dishes = null; M.unknown = []; M.img = ''; M.err = ''; render(); break;
      case 'menu-cat': M.cat = el.getAttribute('data-cat'); { var bk = $('#menuBook'); if (bk) bk.innerHTML = menuBookList(); $$('.mcats .chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cat') === M.cat); }); } break;
      case 'menu-dish': { var i = +el.getAttribute('data-i'); var d = el.getAttribute('data-src') === 'book' ? Object.assign({ price: '', known: true }, MB.dishes[i]) : M.dishes[i]; if (d) openDish(d); break; }
      case 'menu-dish-close': closeDish(); break;
      case 'ai-key-open': M.keyOpen = true; render(); { var ki = $('#aiKeyIn'); if (ki) ki.scrollIntoView({ block: 'center' }); } break;
      case 'ai-key-close': M.keyOpen = false; M.keyLater = true; render(); break;
      case 'ai-key-clip': {
        if (!navigator.clipboard || !navigator.clipboard.readText) { toast('아래 칸을 길게 눌러 붙여넣어 주세요.', 3000); break; }
        navigator.clipboard.readText().then(function (t) {
          var m = /(AQ\.[\w-]+|AIza[\w-]+|sk-ant-[\w-]+|sk-[\w-]+)/.exec(String(t || ''));
          if (!m) { toast('복사한 글에 키가 없어요. 받은 링크나 키를 먼저 복사해 주세요.', 3600); return; }
          try { localStorage.setItem(AI_KEY, m[1]); } catch (e4) { }
          M.keyOpen = false; render(); toast('메뉴판 AI가 연결됐어요. 이제 사진만 찍으면 돼요.', 3000);
        }).catch(function () { toast('붙여넣기가 허용되지 않았어요. 아래 칸을 길게 눌러 붙여넣어 주세요.', 3600); });
        break;
      }
      case 'ai-studio': openUrl('https://aistudio.google.com/apikey'); break;
      case 'ai-key-save': {
        var kv = ($('#aiKeyIn') || {}).value || ''; kv = kv.trim();
        var km = /(AQ\.[\w-]+|AIza[\w-]+|sk-ant-[\w-]+|sk-[\w-]+)/.exec(kv); if (km) kv = km[1];
        if (!aiProvider(kv)) { toast('키 모양이 달라요. AIza… / sk-ant-… / sk-… 로 시작하는 키를 넣어 주세요.', 3600); break; }
        try { localStorage.setItem(AI_KEY, kv); } catch (e2) { }
        M.keyOpen = false; render(); toast(AI_NAME[aiProvider(kv)] + ' 키를 저장했어요. 이제 메뉴판을 찍어 보세요.', 3000); break;
      }
      case 'ai-key-del': try { localStorage.removeItem(AI_KEY); } catch (e3) { } M.keyOpen = false; render(); toast('키를 지웠어요.'); break;
      case 'menu-papago': if (M.raw) openUrl(papagoUrl(M.raw)); break;
      case 'menu-pg': openUrl(papagoUrl(el.getAttribute('data-zh'))); break;
      case 'menu-unk-pg': { var uu = M.unknown[+el.getAttribute('data-i')]; if (uu) openUrl(papagoUrl(uu.zh)); break; }
      case 'menu-show': closeDish(); showZh({ label: '점원에게 보여 주는 화면', pre: '请给我这个 · 이거 주세요', zh: el.getAttribute('data-zh'), ko: el.getAttribute('data-ko'), kr: el.getAttribute('data-kr') || '' }); break;
      case 'menu-unk': { var u = M.unknown[+el.getAttribute('data-i')]; if (u) showZh({ label: '점원에게 보여 주는 화면', pre: '这是什么菜？ · 이건 무슨 요리예요?', zh: u.zh, ko: '사전에 없는 메뉴예요. 점원에게 물어보세요.' }); break; }
      case 'cat': {
        state.cat = el.getAttribute('data-cat'); state.q = ''; state.online = null; state.sort = 'rel';
        if (state.cat === '내 주변') requestPos(false);
        go('places');
        break;
      }
      case 'pcat': state.pcat = el.getAttribute('data-cat'); render(); break;
      case 'call': openUrl('tel:' + el.getAttribute('data-tel')); break;
      case 'copy': {
        var cp = el.getAttribute('data-copy');
        if (cp) { copy(cp); break; }
        copyPlace(p, el.getAttribute('data-kind') || 'full');
        break;
      }
      case 'sort': state.sort = el.getAttribute('data-sort') === 'dist' ? 'dist' : 'rel'; render(); break;
      case 'sug': {
        state.q = el.getAttribute('data-q') || ''; state.cat = '전체'; state.sort = 'rel';
        window.SHSearch.recent.add(state.q);
        render(); scheduleOnline(state.q);
        break;
      }
      case 'clear-q': {
        state.q = ''; state.online = null; state.onlineSeq = (state.onlineSeq || 0) + 1;
        clearTimeout(onlineTimer); render();
        var qi = $('#q'); if (qi) { try { qi.focus(); } catch (e) { } }
        break;
      }
      case 'near': {
        state.tab = 'places'; state.cat = '내 주변'; state.q = '';
        render();
        requestPos(true);
        break;
      }
      case 'fav': {
        if (!p) break;
        var fon = window.SHSearch.fav.toggle(p.id);
        toast(fon ? '★ 즐겨찾기에 넣었어요.' : '즐겨찾기에서 뺴어요.');
        render();
        break;
      }
      case 'grp': { var gk = el.getAttribute('data-g'); state.open[gk] = !state.open[gk]; render(); break; }
      case 'rec-open': {
        var rp = byId(id);
        if (rp) copyPlace(rp, 'full');
        else toast('그 장소 정보가 남아 있지 않아요. 복사 버튼을 눌러 주세요.');
        break;
      }
      case 'rec-clear': window.SHSearch.copied.clear(); render(); toast('최근 복사 기록을 지웠어요.'); break;
      case 'cs-close': closeCopySheet(); break;
      case 'cs-recopy': if (COPY_CUR && COPY_CUR.p) copyPlace(COPY_CUR.p, el.getAttribute('data-kind') || 'full'); break;
      case 'cs-didi': openUrl('diditaxi://'); break;
      case 'cs-amap': {
        var cq = COPY_CUR ? (COPY_CUR.p ? (COPY_CUR.p.zh || COPY_CUR.p.ko || COPY_CUR.text) : COPY_CUR.text) : '';
        openUrl('https://uri.amap.com/search?keyword=' + enc(cq) + '&city=上海&callnative=1&src=shanghai-trip');
        break;
      }
      case 'ext-copy': { var er = extAt(el.getAttribute('data-k')); if (er) copyExt(er); break; }
      case 'ext-show': {
        var es = extAt(el.getAttribute('data-k'));
        if (es) showZh({ pre: '师傅您好，请带我去：', zh: extCopyText(es), ko: (es.nameKo || es.catKo || '') + ' · 이 화면을 기사님께 보여 주세요' });
        break;
      }
      case 'ext-dest': { var ed = extAt(el.getAttribute('data-k')); if (ed) openTrack('walk', extAsPlace(ed)); break; }
      case 'ext-amap': {
        var ea = extAt(el.getAttribute('data-k'));
        if (ea) openUrl('https://uri.amap.com/search?keyword=' + enc(ea.zh || ea.name) + '&city=上海&callnative=1&src=shanghai-trip');
        break;
      }
      case 'amap-q': openUrl('https://uri.amap.com/search?keyword=' + enc(el.getAttribute('data-q') || '') + '&city=上海&callnative=1&src=shanghai-trip'); break;
      case 'papago-q': openUrl('https://papago.naver.com/?sk=ko&tk=zh-CN&st=' + enc(el.getAttribute('data-q') || '')); break;
      case 'update-close': closeUpdate(); break;
      case 'update-open': showUpdate(true); break;
      case 'show-zh':
        if (!p) break;
        showZh({ pre: '师傅您好，请带我去：', zh: copyTextOf(p), zh2: p.ko, ko: p.ko + ' · 이 화면을 기사님께 보여 주세요' });
        break;
      case 'show-food':
        showZh({ zh: el.getAttribute('data-zh'), ko: el.getAttribute('data-ko') + ' · 이 화면을 보여 주세요' });
        break;
      case 'show-phrase':
        showZh({ zh: el.getAttribute('data-zh'), ko: el.getAttribute('data-ko'), kr: el.getAttribute('data-kr') || '' });
        break;
      case 'apple': openUrl(isAndroid ? geoView(p) : appleView(p)); break;
      case 'amap': openUrl(amapSearch(p)); break;
      case 'apple-food':
        openUrl('https://maps.apple.com/?q=' + enc(el.getAttribute('data-copy')) + '&hl=ko'); break;
      case 'amap-food':
        openUrl('https://uri.amap.com/search?keyword=' + enc(el.getAttribute('data-copy')) + '&city=上海&callnative=1&src=shanghai-trip'); break;
      case 'didi': {
        var dest = p || T.place || (T.route ? T.place : null);
        if (!dest) { toast('목적지를 먼저 골라 주세요.'); break; }
        copy(copyTextOf(dest), '복사했어요. 디디 앱에서 붙여넣으세요.');
        setTimeout(function () { openUrl('diditaxi://'); }, 500);
        break;
      }
      case 'open-walk': openTrack('walk', id || null); break;
      case 'open-taxi': openTrack('taxi', id || null); break;
      case 'close-screen': closeTrack(); break;
      case 'start-walk': case 'start-taxi': case 'rt-start': startGuide(); break;
      case 'rt-stop': stopGuide(); break;
      case 'rt-retry': preview(); break;
      case 'rt-steps': T.steps = !T.steps; refreshPanel(); break;
      case 'rt-mode': {
        var md = el.getAttribute('data-mode');
        if (md && md !== T.mode) {
          stopWatch(); T.mode = md; T.route = null; T.started = false; T.state = 'ready'; T.tooFar = false; T.err = '';
          T.snap = 'mid'; refreshHead(); refreshPanel(); draw();
          if (T.place) preview();
        }
        break;
      }
      case 'rt-field': openField(el.getAttribute('data-f')); break;
      case 'rt-field-close': closeField(); break;
      case 'rt-swap': {
        if (!T.place) { toast('도착지를 먼저 골라 주세요.'); break; }
        var oldFrom = T.from, oldTo = T.place;
        if (oldFrom) { T.from = oldTo; T.place = oldFrom; refreshFields(); T.route = null; preview(); break; }
        getHere(function (here) {
          T.from = oldTo; T.place = extPlace({ lat: here.lat, lng: here.lng, name: '내 위치' });
          refreshFields(); T.route = null; preview();
        }, function (e) { T.err = geoMessage(e); refreshPanel(); });
        break;
      }
      case 'rt-pick': { var pp = byId(id); if (pp) setEndpoint(T.field || 'to', pp); break; }
      case 'rt-pick-ext': {
        var r = T.res.online[+el.getAttribute('data-k')];
        if (r) {
          var ep = extPlace(r), typed = (T.q || '').trim();
          // 한국어로 찾은 이름과 딱 맞는 곳이면 한국어 이름도 같이 (예: 와이탄 · 外滩)
          if (/[\uac00-\ud7a3]/.test(typed) && NAV && NAV.variants(typed)[0] === r.name) ep.ko = typed + ' · ' + r.name;
          setEndpoint(T.field || 'to', ep);
        }
        break;
      }
      case 'rt-pick-me': {
        var fld = T.field || 'from';
        if (fld === 'from') { setEndpoint('from', null); break; }
        getHere(function (here) { setEndpoint('to', extPlace({ lat: here.lat, lng: here.lng, name: '내 위치' })); },
          function (e) { toast(geoMessage(e), 3600); });
        break;
      }
      case 'rt-pick-hotel': {
        var fh = T.field || 'to';
        if (!hotel()) { closeField(); editHotel(); break; }
        closeField();
        resolveByName(hotelPlace(), function (pl) { setEndpoint(fh, pl); });
        break;
      }
      case 'rt-pick-map':
        T.picking = T.field || 'to'; closeField();
        showPill(mapNote()); setSnap('peek', false);
        toast('지도를 눌러 ' + (T.picking === 'from' ? '출발지' : '도착지') + '를 고르세요.');
        break;
      case 'rt-quick': { var qp = byId(id); if (qp) { T.place = qp; refreshFields(); preview(); } break; }
      case 'map-me':
        if (T.pos && T.map) { T.map.center(T.pos, 17); break; }
        getHere(function (here) { draw(); if (T.map) T.map.center(here, 17); }, function (e) { toast(geoMessage(e), 3600); });
        break;
      case 'copy-dest': if (T.place) copy(copyTextOf(T.place), '목적지 주소를 복사했어요. 붙여넣으세요.'); break;
      case 'apple-walk': if (T.place) openUrl(appleRoute(T.place, 'walking')); break;
      case 'amap-walk': if (T.place) openUrl(amapNav(T.place, T.mode === 'taxi' ? 'taxi' : 'walk')); break;
      case 'apple-drive': if (T.place) openUrl(appleRoute(T.place, 'driving')); break;
      case 'toggle-view': T.view = T.view === 'me' ? 'route' : 'me'; refreshPanel(); draw(true); break;
      case 'scroll': {
        var t = document.getElementById(el.getAttribute('data-target'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'edit-hotel': editHotel(); break;
      case 'save-hotel': saveHotel(); break;
      case 'close-hotel': closeEl('#hotelForm'); break;
      case 'del-hotel': store.del('hotel'); closeEl('#hotelForm'); toast('숙소를 삭제했어요.'); rebuildIndex(); render(); break;
      case 'zh-close': closeZh(); break;
      case 'zh-copy': copy(el.getAttribute('data-copy'), '중국어를 복사했어요. 붙여넣으세요.'); break;
      case 'a2hs-close': store.set('a2hsOff', Date.now()); $('#a2hs').hidden = true; break;
      case 'install':
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then(function () { deferredPrompt = null; $('#a2hs').hidden = true; });
        }
        break;
    }
  }

  var deferredPrompt = null;

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'pick-dest' || act === 'pick-origin' || act === 'menu-file') return;
    e.preventDefault();
    handleAct(act, el);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var act = el.getAttribute('data-act');
    if (act === 'menu-file') { menuScan(el.files && el.files[0]); return; }
    if (act === 'pick-dest') {
      T.place = byId(el.value) || null;
      T.route = null; T.started = false; T.state = 'ready'; T.err = '';
      renderScreen();
    } else if (act === 'pick-origin') {
      T.originId = el.value;
      renderScreen();
    }
  });

  var listTimer = null;
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'rtq') { onSearchInput(e.target.value); return; }
    if (e.target && e.target.id === 'menuq') { M.q = e.target.value; var bk = $('#menuBook'); if (bk) bk.innerHTML = menuBookList(); return; }
    if (!e.target || e.target.id !== 'q') return;
    state.q = e.target.value;
    var qv = (state.q || '').trim();
    // 지우기 버튼 붙였다 뗐다
    var wrap = e.target.parentNode;
    if (wrap && wrap.classList && wrap.classList.contains('searchwrap')) {
      var cb = wrap.querySelector('.clearq');
      if (qv && !cb) {
        var b = document.createElement('button');
        b.className = 'clearq'; b.setAttribute('data-act', 'clear-q'); b.setAttribute('aria-label', '지우기'); b.textContent = '×';
        wrap.appendChild(b);
      } else if (!qv && cb) cb.remove();
    }
    clearTimeout(listTimer);
    listTimer = setTimeout(function () {
      var list = $('#plist');
      if (list) list.innerHTML = placeList();
    }, qv ? 120 : 0);
    if (!qv) { state.online = null; state.onlineSeq = (state.onlineSeq || 0) + 1; clearTimeout(onlineTimer); }
    else scheduleOnline(qv);
  });
  // 검색어는 입력이 멈추고 잠시 지나면 '최근 검색'에 남겨요
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'q') {
      var v = (e.target.value || '').trim();
      if (v.length >= 2) window.SHSearch.recent.add(v);
    }
  });

  /* ── PWA ────────────────────────────────────── */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (!standalone) showA2HS(true);
  });

  function showA2HS(androidInstall) {
    if (standalone) return;
    var off = store.get('a2hsOff', 0);
    if (!androidInstall && off && (Date.now() - off) < 1000 * 60 * 60 * 24 * 7) return;
    var box = $('#a2hs'), inner = $('#a2hsIn');
    if (!box || !inner) return;
    if (androidInstall && deferredPrompt) {
      inner.innerHTML = '<b>앱처럼 설치해서 쓰세요</b><br>홈 화면에 추가하면 주소창 없이 열리고, 인터넷이 약해도 열려요.';
    } else if (isIOS) {
      inner.innerHTML = '<b>사파리로 열고 홈 화면에 추가하세요</b><br>' +
        '아래 공유 버튼 <span class="sharebox">↑</span> → “홈 화면에 추가” → “추가”<br>' +
        '<span style="color:#b9c7d8">카카오톡·인스타 안 브라우저에서는 안 돼요.</span>';
    } else {
      inner.innerHTML = '<b>홈 화면에 추가해서 앱처럼 쓰세요</b><br>브라우저 메뉴 → “홈 화면에 추가”';
    }
    box.hidden = false;
  }

  function setupSW() {
    if (!('serviceWorker' in navigator)) return;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloading) return;
      reloading = true;
      setTimeout(function () { window.location.reload(); }, 80);
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then(function (reg) {
          reg.update();
          setInterval(function () { reg.update(); }, 1000 * 60 * 30);
        }).catch(function () { });
    });
  }

  function setNet() {
    var net = $('#net');
    if (net) net.hidden = !!navigator.onLine;
  }
  function tickClock() {
    var el = $('#clock');
    if (el) el.textContent = clockText(new Date());
  }

  function boot() {
    rebuildIndex();
    render();
    setupSW();
    setNet();
    tickClock();
    setInterval(tickClock, 20000);
    window.addEventListener('online', setNet);
    window.addEventListener('offline', setNet);
    if (!standalone) setTimeout(function () { showA2HS(false); }, isIOS ? 2200 : 3200);
    setTimeout(function () { showUpdate(false); }, 1100);
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', function () { draw(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
