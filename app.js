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

  var FOODS = [
    { ko: '딘타이펑', zh: '鼎泰丰', kind: '딤섬', tip: '샤오룽바오·볶음밥. 지점이 많아요.' },
    { ko: '난샹 만터우', zh: '南翔馒头', kind: '샤오룽바오', tip: '예원 본점이 유명해요. 줄이 길어요.' },
    { ko: '샤오양 성젠', zh: '小杨生煎', kind: '군만두', tip: '성젠바오(군만두). 육즙이 뜨거워요.' },
    { ko: '다후춘', zh: '大壶春', kind: '성젠바오 노포', tip: '' },
    { ko: '왕자사', zh: '王家沙', kind: '상하이 간식', tip: '새우 훈툰·국수.' },
    { ko: '뤼보랑', zh: '绿波廊', kind: '상하이 요리', tip: '예원 안에 있어요.' },
    { ko: '하이디라오', zh: '海底捞', kind: '훠궈', tip: '한국어 메뉴판이 있는 지점이 많아요.' },
    { ko: '샤오룽칸', zh: '小龙坎', kind: '쓰촨 훠궈', tip: '매워요.' },
    { ko: '타이얼', zh: '太二酸菜鱼', kind: '생선탕', tip: '4인 이상은 안 받는 지점이 있어요.' },
    { ko: '와이포자', zh: '外婆家', kind: '항저우 가정식', tip: '가격이 저렴해요.' },
    { ko: '난징 다파이당', zh: '南京大牌档', kind: '난징 요리', tip: '오리 선지탕.' },
    { ko: '허푸 라오몐', zh: '和府捞面', kind: '국수', tip: '' },
    { ko: '스타벅스', zh: '星巴克', kind: '카페', tip: '영어 주문이 돼요.' },
    { ko: '루이싱', zh: '瑞幸', kind: '카페', tip: '앱 주문 위주라 매장이 작아요.' },
    { ko: '매너 커피', zh: 'Manner', kind: '카페', tip: '상하이 출신 커피 체인이에요.' },
    { ko: '아라비카', zh: '%Arabica', kind: '스페셜티 카페', tip: '우캉루·와이탄 지점이 유명해요.' }
  ].map(function (f, i) { return { id: 'food-' + i, ko: f.ko, zh: f.zh, cat: '먹거리', kind: f.kind, tip: f.tip }; });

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
    var all = allPlaces();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  /* ── 검색 ───────────────────────────────────── */
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  function haystack(p) {
    return norm([p.ko, p.zh, p.short, p.addrKo, p.addrZh, p.cat, p.tip, p.kind, p.langs, (p.deps || []).join(' ')].filter(Boolean).join(' '));
  }
  function searchAll(q) {
    var s = norm(q);
    if (!s) return null;
    return allPlaces().concat(FOODS).filter(function (p) { return haystack(p).indexOf(s) >= 0; });
  }

  /* ── 표기: 한국어 크게 · 중국어 아래 작게 ────────── */
  function pair(ko, zh, cls) {
    return '<div class="pair ' + (cls || '') + '"><b>' + esc(ko) + '</b>' +
      (zh ? '<span class="zh-sub">' + esc(zh) + '</span>' : '') + '</div>';
  }

  /* ── 딥링크 ─────────────────────────────────── */
  function enc(s) { return encodeURIComponent(s || ''); }
  function mapQuery(p) { return p ? (p.zh || p.addrZh || p.ko) : ''; }
  function copyTextOf(p) {
    if (!p) return '';
    var parts = [];
    if (p.zh) parts.push(p.zh);
    if (p.addrZh && p.addrZh !== p.zh) parts.push(p.addrZh);
    if (!parts.length) parts.push(p.ko);
    return parts.join(' ');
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
    var done = function () { toast(okMsg || '복사했어요. 붙여넣어 사용하세요.', 3200); vibrate(30); return true; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(done).catch(function () { return fallbackCopy(text, done); });
    }
    return Promise.resolve(fallbackCopy(text, done));
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { done(); return true; }
    } catch (e) { }
    toast('자동 복사가 안 됐어요. 큰 글씨 화면에서 직접 선택해 복사해 주세요.', 3800);
    showZh({ zh: text, ko: '길게 눌러 직접 복사해 주세요' });
    return false;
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

  /* ── 큰 글씨(중국어) 화면 ───────────────────────── */
  var zhOverlay = null;
  function showZh(opts) {
    closeZh();
    var el = document.createElement('div');
    el.className = 'showzh';
    el.innerHTML =
      '<div class="zh-top"><span class="zh-label">기사님께 보여 주는 화면</span>' +
      '<button class="close" data-act="zh-close">닫기</button></div>' +
      (opts.pre ? '<div class="pre">' + esc(opts.pre) + '</div>' : '') +
      '<div class="big">' + esc(opts.zh) + '</div>' +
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

  function placeCard(p) {
    var isH = !!p.hospital;
    var head = isH
      ? '<div class="pc-head"><div>' + pair(p.ko, p.zh) + (p.langs ? '<div class="langs">응대 ' + esc(p.langs) + '</div>' : '') + '</div>' +
        (p.phone ? '<button class="icon-btn" data-act="call" data-tel="' + esc(p.phone) + '" aria-label="전화">☎</button>' : '') + '</div>' +
        (p.addrKo ? '<div class="addr-ko">' + esc(p.addrKo) + '</div>' : '') +
        (p.addrZh ? '<div class="zh-sub">' + esc(p.addrZh) + '</div>' : '') +
        depsChips(p) +
        (p.tip ? '<div class="tip">' + esc(p.tip) + '</div>' : '')
      : '<button class="pc-tap" data-act="show-zh" data-id="' + p.id + '">' +
        '<div class="pc-title">' + esc(p.ko) + '</div>' +
        (p.zh ? '<div class="zh-sub">' + esc(p.zh) + '</div>' : '') +
        (p.addrKo ? '<div class="addr-ko">' + esc(p.addrKo) + '</div>' : '') +
        (p.addrZh ? '<div class="zh-sub small">' + esc(p.addrZh) + '</div>' : '') +
        '<span class="hint">눌러서 기사님께 크게 보여 주기</span>' +
        '</button>' +
        (p.tip ? '<div class="tip">' + esc(p.tip) + '</div>' : '');

    var actions;
    if (isH) {
      actions = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="call" data-tel="' + esc(p.phone) + '">전화 걸기</button>' +
        '<button class="btn sm" data-act="open-taxi" data-id="' + p.id + '">택시로 가기</button>' +
        '</div><div class="grid3">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플 지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕지도</button>' +
        '<button class="btn tiny" data-act="copy" data-id="' + p.id + '">주소 복사</button></div>';
    } else if (p.noRoute) {
      actions = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="open-taxi" data-id="' + p.id + '">택시로 가기</button>' +
        '<button class="btn sm" data-act="copy" data-id="' + p.id + '">주소 복사</button>' +
        '</div><div class="grid3">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플 지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕지도</button>' +
        '<button class="btn tiny" data-act="edit-hotel">숙소 수정</button></div>';
    } else {
      actions = '<div class="grid2 mb8">' +
        '<button class="btn primary sm" data-act="open-walk" data-id="' + p.id + '">도보 안내</button>' +
        '<button class="btn sm" data-act="open-taxi" data-id="' + p.id + '">택시 모드</button>' +
        '</div><div class="grid4">' +
        '<button class="btn tiny" data-act="apple" data-id="' + p.id + '">애플지도</button>' +
        '<button class="btn tiny" data-act="amap" data-id="' + p.id + '">고덕</button>' +
        '<button class="btn tiny" data-act="didi" data-id="' + p.id + '">디디</button>' +
        '<button class="btn tiny" data-act="copy" data-id="' + p.id + '">복사</button></div>';
    }
    return '<article class="card placecat">' + head + actions + '</article>';
  }

  function foodCard(f) {
    return '<article class="card placecat">' +
      '<button class="pc-tap" data-act="show-food" data-zh="' + esc(f.zh) + '" data-ko="' + esc(f.ko) + '">' +
      '<div class="pc-title">' + esc(f.ko) + '</div>' +
      '<div class="zh-sub">' + esc(f.zh) + '</div>' +
      (f.kind ? '<div class="addr-ko">' + esc(f.kind) + '</div>' : '') +
      '<span class="hint">눌러서 가게 이름 크게 보기</span></button>' +
      (f.tip ? '<div class="tip">' + esc(f.tip) + '</div>' : '') +
      '<div class="grid3">' +
      '<button class="btn tiny" data-act="amap-food" data-copy="' + esc(f.zh) + '">주변에서 찾기</button>' +
      '<button class="btn tiny" data-act="copy" data-copy="' + esc(f.zh) + '">이름 복사</button>' +
      '<button class="btn tiny" data-act="apple-food" data-copy="' + esc(f.zh) + '">애플 지도</button>' +
      '</div></article>';
  }

  function groupedCards() {
    var h = hotelPlace();
    var airports = PLACES.filter(function (p) { return p.cat === '공항·역'; });
    var sights = PLACES.filter(function (p) { return ['명소', '쇼핑', '산책', '영사관'].indexOf(p.cat) >= 0; });
    return (h ? placeCard(h) : '') +
      '<h2 class="grouptitle">공항 · 역</h2>' + airports.map(placeCard).join('') +
      '<h2 class="grouptitle">명소 · 거리</h2>' + sights.map(placeCard).join('') +
      '<h2 class="grouptitle">먹거리 · 카페</h2>' + FOODS.map(foodCard).join('') +
      '<h2 class="grouptitle">긴급 병원</h2>' + HOSPITAL_PLACES.map(placeCard).join('');
  }

  /* ── 홈 ─────────────────────────────────────── */
  function viewHome() {
    var h = hotelPlace();
    var hour = new Date().getHours();
    var greet = hour < 6 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
    return '<section class="hero"><p class="greet">' + greet + ' · 필요한 걸 바로 여세요</p></section>' +
      '<div class="big4">' +
      '<button class="bigbtn" data-act="open-walk"><span class="bi">🚶</span><span class="bt">도보 길찾기</span><span class="bs">지금 위치에서 걷는 길</span></button>' +
      '<button class="bigbtn" data-act="open-taxi"><span class="bi">🚕</span><span class="bt">택시</span><span class="bs">제대로 가는지 확인</span></button>' +
      '<button class="bigbtn" data-act="tab" data-tab="places"><span class="bi">🔎</span><span class="bt">장소 검색</span><span class="bs">한국어로 찾기</span></button>' +
      '<button class="bigbtn danger" data-act="tab" data-tab="emergency"><span class="bi">🆘</span><span class="bt">위급상황</span><span class="bs">연락처·병원</span></button>' +
      '</div>' +

      '<div class="quicktel">' +
      '<button data-act="call" data-tel="110"><b>110</b><span>경찰</span></button>' +
      '<button data-act="call" data-tel="120"><b>120</b><span>구급차</span></button>' +
      '<button data-act="call" data-tel="+86-21-6295-5000"><b>영사관</b><span>평일 9~17시</span></button>' +
      '</div>' +

      '<button class="card menuro" data-act="tab" data-tab="emergency">' +
      '<div><b>긴급 병원 7곳</b><div class="small">한국어 통역 되는 병원 · 전화·택시 바로</div></div>' +
      '<span class="arrow">›</span></button>' +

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
        return '<button class="card phraserow" data-act="show-phrase" data-ko="' + esc(p.ko) + '" data-zh="' + esc(p.zh) + '">' +
          '<b>' + esc(p.ko) + '</b><span class="zh-sub">' + esc(p.zh) + '</span><span class="arrow">›</span></button>';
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
  function viewPlaces() {
    var cat = state.cat || '전체';
    var cats = ['전체', '공항·역', '명소', '쇼핑', '산책', '먹거리', '병원', '숙소'];
    return '<section class="view-head"><h1>장소 검색</h1><p>한국어로 찾으세요. 중국어 이름과 주소도 함께 찾아 줍니다.</p></section>' +
      '<div class="searchwrap"><input id="q" type="search" inputmode="search" enterkeyhint="search" placeholder="예) 와이탄, 훙차오, 성젠, 병원" value="' + esc(state.q || '') + '" autocomplete="off"></div>' +
      '<div class="chips">' + cats.map(function (c) {
        return '<button class="chip' + (c === cat ? ' on' : '') + '" data-act="cat" data-cat="' + c + '">' + c + '</button>';
      }).join('') + '</div>' +
      '<div id="plist">' + placeList() + '</div>';
  }
  function placeList() {
    var cat = state.cat || '전체';
    var q = (state.q || '').trim();
    var found = searchAll(q);
    if (q) {
      if (!found.length) {
        return '<article class="card"><div class="small">“' + esc(q) + '”에 맞는 곳을 찾지 못했어요.</div>' +
          '<div class="small" style="margin-top:6px">다른 말로 찾아보거나, 고덕지도에 직접 입력해 보세요.</div></article>';
      }
      return '<div class="small" style="padding:0 4px 8px">검색 결과 ' + found.length + '개</div>' +
        found.map(function (p) { return p.cat === '먹거리' ? foodCard(p) : placeCard(p); }).join('');
    }
    if (cat !== '전체') {
      if (cat === '숙소' && !hotelPlace()) {
        return '<article class="card"><div class="small">아직 숙소를 등록하지 않았어요. 숙소 이름과 중국어 주소를 저장해 두면 택시·지도 버튼이 바로 붙어요.</div>' +
          '<button class="btn primary sm wide" style="margin-top:10px" data-act="edit-hotel">숙소 등록하기</button></article>';
      }
      var items = cat === '병원' ? HOSPITAL_PLACES
        : allPlaces().concat(FOODS).filter(function (p) { return p.cat === cat; });
      return items.map(function (p) { return p.cat === '먹거리' ? foodCard(p) : placeCard(p); }).join('');
    }
    return groupedCards();
  }

  /* ── 위급 ───────────────────────────────────── */
  function viewEmergency() {
    var E = D.emergency;
    return '<section class="view-head"><h1>위급상황</h1><p>버튼을 누르면 바로 걸려요. 인터넷이 없어도 열립니다.</p></section>' +
      '<div class="telgrid">' + E.hotlines.map(function (l) {
        return '<button class="tel red" data-act="call" data-tel="' + esc(l.number) + '">' +
          '<span class="k">' + esc(l.ko) + '</span><span class="n">' + esc(l.number) + '</span>' +
          '<span class="d">' + esc(l.note) + '</span></button>';
      }).join('') + '</div>' +

      '<button class="btn small wide" data-act="scroll" data-target="hospitals">한국어 되는 긴급 병원 7곳 보기 ↓</button>' +

      '<h2 class="grouptitle">영사 도움</h2>' +      E.support.map(function (l) {
        return '<button class="tel ink wide" data-act="call" data-tel="' + esc(l.number) + '">' +
          '<span class="k">' + esc(l.ko) + '</span><span class="n small-n">' + esc(l.number) + '</span>' +
          '<span class="d">' + esc(l.note) + '</span></button>';
      }).join('') +
      placeCard(byId('consulate')) +

      '<h2 class="grouptitle">이럴 땐 이렇게</h2>' +
      E.guides.map(function (g) {
        return '<details class="card guide"><summary>' + esc(g.title) + '</summary><div class="body"><ol>' +
          g.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div></details>';
      }).join('') +

      '<h2 class="grouptitle" id="hospitals">긴급 병원 7곳</h2>' +
      '<article class="card"><div class="small">한국어·영어 응대가 되는 곳 위주로 골랐어요. ☎ 버튼으로 바로 걸 수 있어요.</div></article>' +
      HOSPITAL_PLACES.map(placeCard).join('');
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
          '<div class="py">' + esc(p.py) + '</div>' +
          '<div class="grid2" style="margin-top:10px">' +
          '<button class="btn primary sm" data-act="show-phrase" data-ko="' + esc(p.ko) + '" data-zh="' + esc(p.zh) + '">크게 보여 주기</button>' +
          '<button class="btn sm" data-act="copy" data-copy="' + esc(p.zh) + '">중국어 복사</button>' +
          '</div></article>';
      }).join('') +
      '<article class="card"><div class="tiny">발음은 병음 표기예요. 숫자·금액은 계산기 화면이나 손가락으로 함께 보여 주면 가장 확실해요.</div></article>';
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
      { t: '회화', s: '택시·호텔·식당에서 쓸 문장', act: 'tab', tab: 'phrases' },
      { t: '교통', s: '공항에서 시내로 · 택시 요금 · 지하철', act: 'tab', tab: 'info' },
      { t: '내 숙소', s: h ? (h.name + ' · ' + (h.zh || '')) : '숙소를 등록하면 택시 버튼이 바로 붙어요', act: 'edit-hotel' },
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

  /* ── 라우팅 ─────────────────────────────────── */
  var state = { tab: 'home', q: '', cat: '전체', pcat: '전체' };
  var VIEWS = {
    home: viewHome, places: viewPlaces, emergency: viewEmergency, more: viewMore,
    phrases: viewPhrases, info: viewInfo, install: viewInstall, about: viewAbout
  };
  function tabOf(tab) {
    if (tab === 'phrases' || tab === 'info' || tab === 'install' || tab === 'about') return 'more';
    return tab;
  }
  function render() {
    $('#main').innerHTML = VIEWS[state.tab]();
    var active = tabOf(state.tab);
    $$('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === active); });
  }
  function go(tab) {
    state.tab = tab;
    if (tab !== 'places') { state.q = ''; }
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
    toast('숙소를 저장했어요.');
    render();
  }
  function closeEl(sel) { var e = $(sel); if (e && e.parentNode) e.parentNode.removeChild(e); }

  /* ══ 도보 안내 · 택시 모드 ══════════════════════ */
  var T = {
    mode: 'walk', place: null, origin: null, route: null, pos: null, acc: null, heading: null,
    watchId: null, view: 'route', state: 'ready', started: false, err: '', note: '',
    lastReroute: 0, lastReroutePos: null, rerouting: false,
    warnAt: {}, hist: [], wakeLock: null, audio: null, originId: '__me', slowTimer: null, warnTimer: null
  };

  function osrmUrl(mode, from, to) {
    var prof = mode === 'taxi' ? 'routed-car' : 'routed-foot';
    var kind = mode === 'taxi' ? 'driving' : 'foot';
    return 'https://routing.openstreetmap.de/' + prof + '/route/v1/' + kind + '/' +
      from.lng.toFixed(6) + ',' + from.lat.toFixed(6) + ';' +
      to.lng.toFixed(6) + ',' + to.lat.toFixed(6) +
      '?overview=full&geometries=polyline&steps=true&alternatives=false';
  }
  function trackPoint(p) { return p.wgs ? p.wgs : ptWGS(p); }

  function openTrack(mode, placeId) {
    T.mode = mode;
    T.place = placeId ? byId(placeId) : null;
    T.route = null; T.pos = null; T.err = ''; T.started = false; T.state = 'ready';
    T.hist = []; T.warnAt = {}; T.lastReroute = 0; T.lastReroutePos = null; T.view = 'route';
    if (mode === 'taxi' && !T.originId) T.originId = '__me';
    renderScreen();
    document.body.classList.add('locked');
  }
  function closeTrack() {
    stopWatch(); releaseLock();
    clearTimeout(T.slowTimer);
    var s = $('#screen');
    s.hidden = true; s.innerHTML = '';
    T.started = false; T.route = null;
    document.body.classList.remove('locked');
  }

  function renderScreen() {
    var s = $('#screen');
    s.hidden = false;
    var title = (T.mode === 'taxi' ? '택시 모드' : '도보 안내') + (T.place ? ' · ' + T.place.ko : '');
    var act = T.mode === 'taxi'
      ? '<button class="s-act" data-act="didi">디디 호출</button>'
      : '<button class="s-act" data-act="apple-walk">애플 지도</button>';
    s.innerHTML =
      '<div class="s-top">' +
      '<button class="back" data-act="close-screen" aria-label="뒤로">‹</button>' +
      '<div class="s-title">' + esc(title) + '</div><div class="grow"></div>' + act +
      '</div>' +
      '<div class="warn" id="warn" hidden></div>' +
      '<div class="mapwrap"><canvas id="cv"></canvas>' +
      '<div class="mapbadge"><span id="mapnote">' + (T.route ? routeLabel() : '안내를 시작하면 경로가 그려져요') + '</span></div></div>' +
      '<div class="panel" id="panel">' + panelHTML() + '</div>';
    draw();
    if (T.state === 'routing') startSlowTimer();
  }

  function startSlowTimer() {
    clearTimeout(T.slowTimer);
    T.slowTimer = setTimeout(function () {
      var el = $('#slowNote');
      if (el) el.textContent = '아직 계산 중이에요. 신호가 약하면 조금 걸릴 수 있어요.';
      else {
        var box = $('#phase');
        if (box) box.textContent = '아직 계산 중이에요. 신호가 약하면 조금 걸릴 수 있어요.';
      }
    }, 3200);
  }

  function routeLabel() {
    if (!T.route) return '경로를 불러오는 중';
    return '경로 ' + fmtDist(T.route.distance) + ' · ' + fmtDur(T.route.duration);
  }

  function panelHTML() {
    if (T.state === 'tracking') return trackingPanel();
    return readyPanel();
  }
  function destPicker() {
    var opts = routable().map(function (p) {
      return '<option value="' + p.id + '"' + (T.place && T.place.id === p.id ? ' selected' : '') + '>' + esc(p.ko) + '</option>';
    }).join('');
    return '<div class="field"><label for="pickDest">도착</label><select id="pickDest" data-act="pick-dest">' +
      (T.place ? '' : '<option value="">— 목적지 고르기 —</option>') + opts + '</select></div>';
  }
  function originPicker() {
    if (T.mode !== 'taxi') return '';
    var opts = '<option value="__me"' + (T.originId === '__me' ? ' selected' : '') + '>내 위치 (지금 있는 곳)</option>' +
      routable().map(function (p) {
        return '<option value="' + p.id + '"' + (T.originId === p.id ? ' selected' : '') + '>' + esc(p.ko) + '</option>';
      }).join('');
    return '<div class="field"><label for="pickOrigin">출발</label><select id="pickOrigin" data-act="pick-origin">' + opts + '</select></div>';
  }

  function readyPanel() {
    var p = T.place;
    var head = p
      ? '<div class="destb">' + pair(p.ko, p.zh) + (p.addrKo ? '<div class="small">' + esc(p.addrKo) + '</div>' : '') +
        (p.addrZh ? '<div class="zh-sub">' + esc(p.addrZh) + '</div>' : '') + '</div>'
      : '<div class="small" style="margin-bottom:10px">목적지를 고르면 바로 안내를 시작할 수 있어요.</div>';

    var body;
    if (T.mode === 'taxi') {
      body = originPicker() + destPicker() +
        '<div class="grid2 mb8">' +
        '<button class="btn primary" data-act="start-taxi">경로 확인</button>' +
        '<button class="btn" data-act="didi">디디로 호출</button></div>' +
        '<div class="grid3">' +
        '<button class="btn tiny" data-act="copy-dest">주소 복사</button>' +
        '<button class="btn tiny" data-act="apple-drive">애플 길안내</button>' +
        '<button class="btn tiny" data-act="amap-walk">고덕 길안내</button></div>';
    } else {
      body = destPicker() +
        '<button class="btn primary wide mb8" data-act="start-walk"' + (p ? '' : ' disabled') + '>지금 위치에서 도보 안내 시작</button>' +
        '<div class="grid2">' +
        '<button class="btn sm" data-act="apple-walk">애플 지도 걷기</button>' +
        '<button class="btn sm" data-act="amap-walk">고덕 도보</button></div>';
    }

    var phase = '';
    if (T.state === 'locating') phase = '<div class="phase" id="phase">현재 위치를 확인하는 중이에요…</div>';
    if (T.state === 'routing') phase = '<div class="phase" id="phase">경로를 계산하는 중이에요…</div>';
    var err = T.err ? '<div class="errbox">' + esc(T.err) + '</div>' : '';
    var limit = T.mode === 'taxi'
      ? '도로 사정을 모두 반영하진 못해요. 실제 경로와 다를 수 있고, 유료도로 회피나 공사 같은 사정은 판단하지 못합니다.'
      : 'iOS 웹에서는 화면이 꺼지면 위치 추적이 멈추고 음성 안내는 없어요. 화면을 켜 두고 보세요.';
    return '<article class="card panelcard">' + head + body + '</article>' + err + phase +
      '<div class="tiny" style="margin-top:10px">' + limit + '</div>';
  }

  function trackingPanel() {
    var taxi = T.mode === 'taxi';
    var far = '';
    if (!taxi && T.route) {
      var from = T.route.from, dest = trackPoint(T.place);
      var straight = from ? haversine(from, dest) : 0;
      if (straight > 2500) {
        far = '<div class="notebox" style="margin-bottom:10px">걸어서 가기에는 먼 거리예요(직선 ' + fmtDist(straight) + '). 택시 모드도 함께 보세요.' +
          '<button class="btn tiny" style="margin-top:8px" data-act="open-taxi" data-id="' + esc(T.place ? T.place.id : '') + '">택시 모드로 바꾸기</button></div>';
      }
    }
    return far +
      '<div class="turn"><div class="arrow" id="turnArrow">↑</div><div class="txt">' +
      '<b id="turnText">경로를 따라가세요</b><span id="turnSub">' + (taxi ? '지금 가는 길이 맞는지 계속 볼게요' : '안내를 준비하고 있어요') + '</span></div>' +
      '<button class="mini" data-act="toggle-view">' + (T.view === 'me' ? '전체' : '확대') + '</button></div>' +
      '<div class="metrics">' +
      '<div class="metric"><div class="k">' + (taxi ? '목적지까지' : '남은 거리') + '</div><div class="v" id="mRem">-</div></div>' +
      '<div class="metric"><div class="k">' + (taxi ? '도착 예정' : '예상 시간') + '</div><div class="v" id="mEta">-</div></div>' +
      '</div>' +
      '<div class="bar"><i id="barFill"></i></div>' +
      '<div class="row spread"><span class="small" id="mProg">진행 0%</span><span class="small" id="mDev">경로에서 -</span></div>' +
      '<div class="grid2" style="margin-top:12px">' +
      '<button class="btn sm" data-act="copy-dest">목적지 주소 복사</button>' +
      (taxi ? '<button class="btn sm" data-act="didi">디디로 호출</button>'
        : '<button class="btn sm" data-act="apple-walk">애플 지도로 계속</button>') +
      '</div>' +
      '<div class="tiny" style="margin-top:10px">' +
      (taxi
        ? '차가 경로에서 80m 넘게 벗어나면 새 위치에서 경로를 다시 잡아요. 계속 멀어지면 소리로 알려 드려요. 우회로가 정당한지(유료도로 회피·공사 등)는 판단하지 못합니다.'
        : '화면이 꺼지면 iOS 웹은 위치 추적을 멈춰요. 실제 안내는 애플 지도·고덕지도로 이어가는 게 가장 정확해요.') +
      ' 길 안내 데이터(OSM) 사정에 따라 실제보다 길게 나올 수 있어요.' +
      '</div>';
  }

  function refreshPanel() {
    var p = $('#panel'); if (!p) return;
    p.innerHTML = panelHTML();
    if (T.state === 'tracking') updateMetrics();
    draw();
  }

  function startWalk() {
    if (!T.place) { toast('먼저 목적지를 골라 주세요.'); return; }
    if (!navigator.geolocation) { T.err = '이 브라우저에서는 위치를 쓸 수 없어요. 아래 지도 버튼을 사용해 주세요.'; refreshPanel(); return; }
    T.err = ''; T.state = 'locating'; refreshPanel();
    unlockAudio(); requestLock();
    navigator.geolocation.getCurrentPosition(function (pos) {
      T.pos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      T.acc = pos.coords.accuracy;
      T.origin = T.pos;
      fetchRoute(T.pos, trackPoint(T.place), {});
      startWatch();
    }, function (e) {
      T.state = 'ready'; T.err = geoMessage(e); refreshPanel();
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  function startTaxi() {
    if (!T.place) { toast('먼저 목적지를 골라 주세요.'); return; }
    unlockAudio(); requestLock();
    if (T.originId === '__me') {
      if (!navigator.geolocation) { T.err = '이 브라우저에서는 위치를 쓸 수 없어요.'; refreshPanel(); return; }
      T.state = 'locating'; T.err = ''; refreshPanel();
      navigator.geolocation.getCurrentPosition(function (pos) {
        T.pos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        T.acc = pos.coords.accuracy;
        fetchRoute(T.pos, trackPoint(T.place), {});
        startWatch();
      }, function (e) {
        T.state = 'ready'; T.err = geoMessage(e); refreshPanel();
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } else {
      var from = byId(T.originId);
      if (!from) { toast('출발지를 골라 주세요.'); return; }
      T.origin = trackPoint(from);
      T.pos = T.origin;          // 출발지에서 시작하는 것으로 보고 바로 남은 거리·도착 시각을 계산
      T.acc = null;
      fetchRoute(T.origin, trackPoint(T.place), {});
      startWatch();
    }
  }

  function geoMessage(e) {
    if (!e) return '위치를 가져오지 못했어요.';
    if (e.code === 1) return '위치 권한이 꺼져 있어요. 사파리 주소창 왼쪽 ‘aA’ → 웹사이트 설정에서 위치를 허용하거나, 아래 지도 앱 버튼을 눌러 주세요.';
    if (e.code === 3) return '위치 확인이 오래 걸려요. 건물 밖으로 나가 다시 시도하거나, 아래 지도 앱 버튼을 눌러 주세요.';
    return '위치를 가져오지 못했어요. 아래 지도 앱 버튼으로 안내를 이어가세요.';
  }

  function fetchRoute(from, to, opts) {
    opts = opts || {};
    if (!navigator.onLine) {
      T.rerouting = false;
      T.err = '오프라인이라 경로를 불러올 수 없어요. 애플 지도·고덕지도 버튼은 그대로 쓸 수 있어요.';
      if (!T.started) { T.state = 'ready'; }
      refreshPanel();
      return;
    }
    if (!opts.silent) { T.state = 'routing'; T.err = ''; refreshPanel(); }
    var url = osrmUrl(T.mode, from, to);
    var ctl = null, timer = null, init = {};
    if (window.AbortController) {
      ctl = new AbortController();
      init.signal = ctl.signal;
      timer = setTimeout(function () { try { ctl.abort(); } catch (e) { } }, 12000);
    }
    fetch(url, init).then(function (r) { return r.json(); }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (!j || !j.routes || !j.routes.length) throw new Error('no route');
      T.rerouting = false;
      applyRoute(j.routes[0], from);
    }).catch(function () {
      if (timer) clearTimeout(timer);
      var wasReroute = T.rerouting;
      T.rerouting = false;
      if (wasReroute) { toast('경로를 다시 잡지 못했어요. 기존 경로로 계속 볼게요.', 3200); return; }
      T.state = T.started ? 'tracking' : 'ready';
      T.err = '경로를 불러오지 못했어요. 애플 지도·고덕지도 버튼으로 안내를 이어가세요.';
      refreshPanel();
    });
  }

  function applyRoute(route, from) {
    var coords = decodePolyline(route.geometry);
    if (!coords || coords.length < 2) { T.err = '경로를 읽지 못했어요.'; T.state = 'ready'; refreshPanel(); return; }
    var steps = [];
    var leg = route.legs && route.legs[0];
    if (leg && leg.steps) {
      var cum = 0;
      leg.steps.forEach(function (s) {
        steps.push({ start: cum, distance: s.distance, maneuver: s.maneuver || {} });
        cum += s.distance;
      });
    }
    T.route = {
      coords: coords, distance: route.distance || 1, duration: route.duration || 0,
      prep: prepRoute(coords), steps: steps, from: from, at: Date.now()
    };
    T.started = true; T.state = 'tracking'; T.err = '';
    refreshPanel();
    updateMetrics();
    var note = $('#mapnote');
    if (note) note.textContent = routeLabel();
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
        var m = maneuverText(next.maneuver);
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
    var note = $('#mapnote');
    if (note) note.textContent = '경로를 다시 잡는 중…';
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

  function draw() {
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
      case 'cat': state.cat = el.getAttribute('data-cat'); state.q = ''; go('places'); break;
      case 'pcat': state.pcat = el.getAttribute('data-cat'); render(); break;
      case 'call': openUrl('tel:' + el.getAttribute('data-tel')); break;
      case 'copy': copy(el.getAttribute('data-copy') || copyTextOf(p)); break;
      case 'show-zh':
        if (!p) break;
        showZh({ pre: '师傅您好，请带我去：', zh: copyTextOf(p), zh2: p.ko, ko: p.ko + ' · 이 화면을 기사님께 보여 주세요' });
        break;
      case 'show-food':
        showZh({ zh: el.getAttribute('data-zh'), ko: el.getAttribute('data-ko') + ' · 이 화면을 보여 주세요' });
        break;
      case 'show-phrase':
        showZh({ zh: el.getAttribute('data-zh'), ko: el.getAttribute('data-ko') });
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
      case 'start-walk': startWalk(); break;
      case 'start-taxi': startTaxi(); break;
      case 'copy-dest': if (T.place) copy(copyTextOf(T.place), '목적지 주소를 복사했어요. 붙여넣으세요.'); break;
      case 'apple-walk': if (T.place) openUrl(appleRoute(T.place, 'walking')); break;
      case 'amap-walk': if (T.place) openUrl(amapNav(T.place, T.mode === 'taxi' ? 'taxi' : 'walk')); break;
      case 'apple-drive': if (T.place) openUrl(appleRoute(T.place, 'driving')); break;
      case 'toggle-view': T.view = T.view === 'me' ? 'route' : 'me'; renderScreen(); break;
      case 'scroll': {
        var t = document.getElementById(el.getAttribute('data-target'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'edit-hotel': editHotel(); break;
      case 'save-hotel': saveHotel(); break;
      case 'close-hotel': closeEl('#hotelForm'); break;
      case 'del-hotel': store.del('hotel'); closeEl('#hotelForm'); toast('숙소를 삭제했어요.'); render(); break;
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
    if (act === 'pick-dest' || act === 'pick-origin') return;
    e.preventDefault();
    handleAct(act, el);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var act = el.getAttribute('data-act');
    if (act === 'pick-dest') {
      T.place = byId(el.value) || null;
      T.route = null; T.started = false; T.state = 'ready'; T.err = '';
      renderScreen();
    } else if (act === 'pick-origin') {
      T.originId = el.value;
      renderScreen();
    }
  });

  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'q') return;
    state.q = e.target.value;
    var list = $('#plist');
    if (list) list.innerHTML = placeList();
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
    render();
    setupSW();
    setNet();
    tickClock();
    setInterval(tickClock, 20000);
    window.addEventListener('online', setNet);
    window.addEventListener('offline', setNet);
    if (!standalone) setTimeout(function () { showA2HS(false); }, isIOS ? 1600 : 2600);
    if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', function () { draw(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
