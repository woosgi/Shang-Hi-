/* Shang-Hi👋 지도 · 길찾기 · 장소 검색 엔진
 *
 * 지도:   config.js에 애플 MapKit JS 토큰이 있으면 애플 지도(중국에서는 Amap 데이터),
 *         없으면 오픈스트리트맵 지도(Leaflet). 둘 다 못 불러오면 app.js의 그림 지도로 대신해요.
 * 길찾기: 애플(토큰 있을 때) → OSRM → Valhalla 순서. 앞에서 실패하면 다음으로 넘어가요.
 * 검색:   한국어 → 중국어·영어로 바꿔서(아이폰 앱 KoreanSearch 사전 그대로) 애플 또는 Photon(오픈스트리트맵)에서 찾아요.
 *
 * 좌표:   앱 안에서는 전부 WGS-84(휴대폰 GPS·오픈스트리트맵과 같은 좌표)로 다뤄요.
 *         애플 지도는 중국 본토에서 GCJ-02를 쓰기 때문에 애플에 넘길 때·받을 때만 바꿔요.
 */
(function () {
  'use strict';
  var CFG = window.SH_CONFIG || {};
  var CENTER = { lat: 31.2304, lng: 121.4737 };
  var BBOX = '120.85,30.66,122.2,31.9';

  /* ── 좌표 변환 (WGS-84 ↔ GCJ-02) ── */
  var A = 6378245.0, EE = 0.00669342162296594323;
  function inMainland(lat, lng) {
    if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return false;
    if (lat > 22.13 && lat < 22.57 && lng > 113.83 && lng < 114.43) return false;   // 홍콩
    if (lat > 21.9 && lat < 25.4 && lng > 119.9 && lng < 122.1) return false;       // 대만
    if (lng > 124.3 && lat > 33.0) return false;                                     // 한반도·일본
    return true;
  }
  function delta(lat, lng) {
    var x = lng - 105.0, y = lat - 35.0;
    var dLat = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    dLat += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    dLat += (20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin(y / 3.0 * Math.PI)) * 2.0 / 3.0;
    dLat += (160.0 * Math.sin(y / 12.0 * Math.PI) + 320 * Math.sin(y * Math.PI / 30.0)) * 2.0 / 3.0;
    var dLng = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    dLng += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0;
    dLng += (20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin(x / 3.0 * Math.PI)) * 2.0 / 3.0;
    dLng += (150.0 * Math.sin(x / 12.0 * Math.PI) + 300.0 * Math.sin(x / 30.0 * Math.PI)) * 2.0 / 3.0;
    var radLat = lat / 180.0 * Math.PI, magic = Math.sin(radLat);
    magic = 1 - EE * magic * magic;
    var sq = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((A * (1 - EE)) / (magic * sq) * Math.PI);
    dLng = (dLng * 180.0) / (A / sq * Math.cos(radLat) * Math.PI);
    return [dLat, dLng];
  }
  function wgsToGcj(p) {
    if (!inMainland(p.lat, p.lng)) return { lat: p.lat, lng: p.lng };
    var d = delta(p.lat, p.lng);
    return { lat: p.lat + d[0], lng: p.lng + d[1] };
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
  function haversine(a, b) {
    var R = 6371000, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  /* ── 공통 ── */
  function loadScript(src, attrs) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      if (attrs) Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
      s.onload = function () { ok(); };
      s.onerror = function () { fail(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadCss(href) {
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    document.head.appendChild(l);
  }
  function timeout(p, ms) {
    return new Promise(function (ok, fail) {
      var t = setTimeout(function () { fail(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); fail(e); });
    });
  }
  function getJSON(url, init, ms) {
    return timeout(fetch(url, init || {}).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }), ms || 12000);
  }

  /* ── 지도 엔진 불러오기 ── */
  var engine = null, loading = null;
  function ready() {
    if (engine) return Promise.resolve(engine);
    if (loading) return loading;
    loading = (CFG.mapkitToken ? loadApple() : Promise.reject(new Error('no token')))
      .then(function () { engine = 'apple'; return engine; })
      .catch(function () {
        return loadLeaflet().then(function () { engine = 'osm'; return engine; });
      })
      .catch(function () { engine = null; loading = null; return null; });
    return loading;
  }
  function loadApple() {
    return timeout(loadScript('https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js'), 9000).then(function () {
      return new Promise(function (ok, fail) {
        var done = false;
        window.mapkit.addEventListener('configuration-change', function (e) {
          if (done) return;
          if (e.status === 'Initialized' || e.status === 'Refreshed') { done = true; ok(); }
        });
        window.mapkit.addEventListener('error', function () { if (!done) { done = true; fail(new Error('mapkit auth')); } });
        window.mapkit.init({
          authorizationCallback: function (cb) { cb(CFG.mapkitToken); },
          language: 'ko'
        });
        setTimeout(function () { if (!done) { done = true; ok(); } }, 4000);
      });
    });
  }
  function loadLeaflet() {
    // 앱 안에 같이 넣어 둔 지도 프로그램을 먼저 써요 (외부 서버가 막혀도 지도가 떠요)
    var cdns = ['./vendor/leaflet/', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/', 'https://unpkg.com/leaflet@1.9.4/dist/'];
    function attempt(i) {
      if (i >= cdns.length) return Promise.reject(new Error('leaflet'));
      loadCss(cdns[i] + 'leaflet.css');
      return timeout(loadScript(cdns[i] + 'leaflet.js'), i === 0 ? 6000 : 8000).then(function () {
        if (!window.L) throw new Error('no L');
      }).catch(function () { return attempt(i + 1); });
    }
    return window.L ? Promise.resolve() : attempt(0);
  }

  /* ── 지도 화면 (애플 / 오픈스트리트맵 공통 모양) ──
   * create(el, { onTap(pt) }) → { setRoute(coords, color), setDone(coords), setEnds(from, to), setMe(pos, heading, acc),
   *                               fit(points), center(pt, meters), invalidate(), destroy() }
   * coords: [[lat, lng], …] (WGS-84) / pt: { lat, lng } (WGS-84)
   */
  function pinHTML(color, text) {
    return '<div class="nv-pin" style="--c:' + color + '"><span>' + text + '</span></div>';
  }
  function meHTML(heading) {
    return '<div class="nv-me">' + (heading != null ? '<i class="nv-cone" style="transform:rotate(' + Math.round(heading) + 'deg)"></i>' : '') + '<b></b></div>';
  }

  function osmMap(el, opts) {
    var L = window.L;
    var map = L.map(el, { zoomControl: false, attributionControl: true }).setView([CENTER.lat, CENTER.lng], 14);
    // 밝고 깔끔한 바탕(Carto Voyager) — 안 열리면 오픈스트리트맵 기본 지도로 바꿔요.
    var errors = 0, fallen = false;
    var carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 20, detectRetina: true,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);
    carto.on('tileerror', function () {
      errors++;
      if (errors > 6 && !fallen) {
        fallen = true;
        map.removeLayer(carto);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(map);
      }
    });
    map.on('click', function (e) { if (opts.onTap) opts.onTap({ lat: e.latlng.lat, lng: e.latlng.lng }); });
    var layers = { casing: null, line: null, done: null, from: null, to: null, me: null, acc: null };
    function rm(k) { if (layers[k]) { map.removeLayer(layers[k]); layers[k] = null; } }
    return {
      kind: 'osm',
      setRoute: function (coords, color) {
        rm('casing'); rm('line'); rm('done');
        if (!coords || coords.length < 2) return;
        layers.casing = L.polyline(coords, { color: '#ffffff', weight: 11, opacity: 0.95, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(map);
        layers.line = L.polyline(coords, { color: color || '#1f6feb', weight: 7, opacity: 1, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(map);
      },
      setDone: function (coords) {
        rm('done');
        if (coords && coords.length > 1) layers.done = L.polyline(coords, { color: '#9fb2cb', weight: 7, lineCap: 'round', interactive: false }).addTo(map);
      },
      setEnds: function (from, to) {
        rm('from'); rm('to');
        if (from) layers.from = L.marker([from.lat, from.lng], { icon: L.divIcon({ className: 'nv-icon', html: pinHTML('#0f9d58', '출발'), iconSize: [44, 44], iconAnchor: [22, 44] }), interactive: false }).addTo(map);
        if (to) layers.to = L.marker([to.lat, to.lng], { icon: L.divIcon({ className: 'nv-icon', html: pinHTML('#d92d20', '도착'), iconSize: [44, 44], iconAnchor: [22, 44] }), interactive: false, zIndexOffset: 500 }).addTo(map);
      },
      setMe: function (pos, heading, acc) {
        rm('me'); rm('acc');
        if (!pos) return;
        if (acc && acc < 300) layers.acc = L.circle([pos.lat, pos.lng], { radius: acc, color: '#1f6feb', weight: 0, fillOpacity: 0.12, interactive: false }).addTo(map);
        layers.me = L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: 'nv-icon', html: meHTML(heading), iconSize: [60, 60], iconAnchor: [30, 30] }), interactive: false, zIndexOffset: 1000 }).addTo(map);
      },
      fit: function (points, pad) {
        pad = pad || {};
        var pts = (points || []).filter(Boolean).map(function (p) { return [p.lat, p.lng]; });
        if (!pts.length) return;
        var tl = [30, pad.top || 70], br = [30, pad.bottom || 40];
        if (pts.length === 1) {
          // 가리지 않는 가운데에 오도록
          map.setView(pts[0], 16, { animate: false });
          map.panBy([0, (br[1] - tl[1]) / 2], { animate: false });
          return;
        }
        map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: tl, paddingBottomRight: br, maxZoom: 17 });
      },
      center: function (p, zoom) { if (p) map.setView([p.lat, p.lng], zoom || Math.max(map.getZoom(), 17), { animate: true }); },
      invalidate: function () { map.invalidateSize(); },
      destroy: function () { map.remove(); }
    };
  }

  function appleMap(el, opts) {
    var mk = window.mapkit;
    function toMap(p) { var g = wgsToGcj(p); return new mk.Coordinate(g.lat, g.lng); }
    function fromMap(c) { return gcjToWgs({ lat: c.latitude, lng: c.longitude }); }
    var map = new mk.Map(el, {
      showsUserLocation: false, isRotationEnabled: false,
      showsCompass: mk.FeatureVisibility.Hidden, showsScale: mk.FeatureVisibility.Adaptive,
      showsZoomControl: true, showsMapTypeControl: false,
      colorScheme: (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? mk.Map.ColorSchemes.Dark : mk.Map.ColorSchemes.Light
    });
    map.region = new mk.CoordinateRegion(toMap(CENTER), new mk.CoordinateSpan(0.04, 0.04));
    map.addEventListener('single-tap', function (e) {
      if (!opts.onTap) return;
      try { opts.onTap(fromMap(map.convertPointOnPageToCoordinate(e.pointOnPage))); } catch (err) { }
    });
    var L = { casing: null, line: null, done: null, from: null, to: null, me: null };
    function rmO(k) { if (L[k]) { map.removeOverlay(L[k]); L[k] = null; } }
    function rmA(k) { if (L[k]) { map.removeAnnotation(L[k]); L[k] = null; } }
    function poly(coords, color, width) {
      return new mk.PolylineOverlay(coords.map(function (c) { return toMap({ lat: c[0], lng: c[1] }); }),
        { style: new mk.Style({ strokeColor: color, lineWidth: width, lineJoin: 'round', lineCap: 'round' }) });
    }
    function htmlAnn(p, html, anchorY) {
      return new mk.Annotation(toMap(p), function () {
        var d = document.createElement('div'); d.className = 'nv-icon'; d.innerHTML = html; return d;
      }, { anchorOffset: new DOMPoint(0, anchorY || 0), enabled: false });
    }
    return {
      kind: 'apple',
      setRoute: function (coords, color) {
        rmO('casing'); rmO('line'); rmO('done');
        if (!coords || coords.length < 2) return;
        L.casing = map.addOverlay(poly(coords, '#ffffff', 11));
        L.line = map.addOverlay(poly(coords, color || '#1f6feb', 7));
      },
      setDone: function (coords) {
        rmO('done');
        if (coords && coords.length > 1) L.done = map.addOverlay(poly(coords, '#9fb2cb', 7));
      },
      setEnds: function (from, to) {
        rmA('from'); rmA('to');
        if (from) L.from = map.addAnnotation(htmlAnn(from, pinHTML('#0f9d58', '출발'), -22));
        if (to) L.to = map.addAnnotation(htmlAnn(to, pinHTML('#d92d20', '도착'), -22));
      },
      setMe: function (pos, heading) {
        rmA('me');
        if (pos) L.me = map.addAnnotation(htmlAnn(pos, meHTML(heading), 0));
      },
      fit: function (points, pad) {
        var items = [L.line, L.from, L.to].filter(Boolean);
        pad = pad || {};
        if (items.length) map.showItems(items, { animate: true, padding: new mk.Padding(pad.top || 70, 34, pad.bottom || 40, 34) });
        else if (points && points[0]) map.setCenterAnimated(toMap(points[0]));
      },
      center: function (p) {
        if (!p) return;
        map.region = new mk.CoordinateRegion(toMap(p), new mk.CoordinateSpan(0.004, 0.004));
      },
      invalidate: function () { },
      destroy: function () { map.destroy(); }
    };
  }

  function create(el, opts) {
    return ready().then(function (kind) {
      if (kind === 'apple') return appleMap(el, opts || {});
      if (kind === 'osm') return osmMap(el, opts || {});
      return null;
    });
  }

  /* ── 길찾기 ──
   * route(mode 'walk'|'taxi', from, to) → { coords, distance(m), duration(s), steps:[{distance, type, modifier, exit, name, text}], source }
   */
  function decodePoly(str, prec) {
    var f = Math.pow(10, prec || 5), i = 0, lat = 0, lng = 0, out = [];
    while (i < str.length) {
      var b, shift = 0, result = 0;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lat += (result & 1) ? ~(result >> 1) : (result >> 1);
      shift = 0; result = 0;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      lng += (result & 1) ? ~(result >> 1) : (result >> 1);
      out.push([lat / f, lng / f]);
    }
    return out;
  }

  function osrm(mode, from, to) {
    var prof = mode === 'taxi' ? 'routed-car' : 'routed-foot';
    var kind = mode === 'taxi' ? 'driving' : 'foot';
    var url = 'https://routing.openstreetmap.de/' + prof + '/route/v1/' + kind + '/' +
      from.lng.toFixed(6) + ',' + from.lat.toFixed(6) + ';' + to.lng.toFixed(6) + ',' + to.lat.toFixed(6) +
      '?overview=full&geometries=polyline&steps=true&alternatives=false';
    return getJSON(url).then(function (j) {
      if (!j || j.code !== 'Ok' || !j.routes || !j.routes.length) throw new Error('osrm no route');
      var r = j.routes[0], steps = [];
      (r.legs || []).forEach(function (leg) {
        (leg.steps || []).forEach(function (s) {
          var m = s.maneuver || {};
          steps.push({ distance: s.distance || 0, type: m.type || '', modifier: m.modifier || '', exit: m.exit,
                       name: s.name || '', mode: s.mode || '' });
        });
      });
      return { coords: decodePoly(r.geometry, 5), distance: r.distance, duration: r.duration, steps: steps, source: '오픈스트리트맵(OSRM)' };
    });
  }

  var VALHALLA_TYPE = {
    1: ['depart'], 2: ['depart'], 3: ['depart'], 4: ['arrive'], 5: ['arrive'], 6: ['arrive'],
    9: ['turn', 'slight right'], 10: ['turn', 'right'], 11: ['turn', 'sharp right'], 12: ['turn', 'uturn'], 13: ['turn', 'uturn'],
    14: ['turn', 'sharp left'], 15: ['turn', 'left'], 16: ['turn', 'slight left'], 26: ['roundabout'], 27: ['roundabout'],
    28: ['ferry'], 29: ['ferry']
  };
  function valhalla(mode, from, to) {
    var body = {
      locations: [{ lat: from.lat, lon: from.lng }, { lat: to.lat, lon: to.lng }],
      costing: mode === 'taxi' ? 'auto' : 'pedestrian',
      directions_options: { units: 'kilometers', language: 'en-US' }
    };
    return getJSON('https://valhalla1.openstreetmap.de/route', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (j) {
      var trip = j && j.trip;
      if (!trip || !trip.legs || !trip.legs.length) throw new Error('valhalla no route');
      var leg = trip.legs[0], steps = [];
      (leg.maneuvers || []).forEach(function (m) {
        var t = VALHALLA_TYPE[m.type] || ['continue'];
        steps.push({ distance: (m.length || 0) * 1000, type: t[0], modifier: t[1] || '', name: (m.street_names || [])[0] || '',
                     mode: (m.type === 28 || m.type === 29) ? 'ferry' : '' });
      });
      return { coords: decodePoly(leg.shape, 6), distance: trip.summary.length * 1000, duration: trip.summary.time,
               steps: steps, source: '오픈스트리트맵(Valhalla)' };
    });
  }

  function appleRoute(mode, from, to) {
    if (engine !== 'apple' || !window.mapkit) return Promise.reject(new Error('no apple'));
    var mk = window.mapkit;
    return timeout(new Promise(function (ok, fail) {
      var g1 = wgsToGcj(from), g2 = wgsToGcj(to);
      new mk.Directions({ language: 'ko' }).route({
        origin: new mk.Coordinate(g1.lat, g1.lng),
        destination: new mk.Coordinate(g2.lat, g2.lng),
        transportType: mode === 'taxi' ? mk.Directions.Transport.Automobile : mk.Directions.Transport.Walking,
        requestsAlternateRoutes: false
      }, function (err, data) {
        if (err || !data || !data.routes || !data.routes.length) { fail(err || new Error('apple no route')); return; }
        var r = data.routes[0];
        var pts = (r.polyline && r.polyline.points) || r.path && [].concat.apply([], r.path) || [];
        var coords = pts.map(function (c) { var w = gcjToWgs({ lat: c.latitude, lng: c.longitude }); return [w.lat, w.lng]; });
        var steps = (r.steps || []).map(function (s) {
          return { distance: s.distance || 0, type: '', modifier: '', name: '', text: s.instructions || '' };
        });
        ok({ coords: coords, distance: r.distance, duration: r.expectedTravelTime, steps: steps, source: '애플 지도' });
      });
    }), 12000);
  }

  var lastError = '';
  function route(mode, from, to) {
    var straight = haversine(from, to);
    if (mode === 'walk' && straight > 25000) {
      return Promise.reject({ tooFar: true, message: '직선거리 ' + (straight / 1000).toFixed(1) + 'km — 걸어서 가기엔 너무 멀어요' });
    }
    var tries = [appleRoute, osrm, valhalla];
    function attempt(i) {
      if (i >= tries.length) return Promise.reject({ message: lastError || '경로를 찾지 못했어요' });
      return tries[i](mode, from, to).then(function (r) {
        if (!r.coords || r.coords.length < 2 || !isFinite(r.distance)) throw new Error('bad route');
        if (mode === 'walk' && r.distance > 25000) throw { tooFar: true, message: '도보 경로가 25km를 넘어요' };
        return r;
      }).catch(function (e) {
        if (e && e.tooFar) throw e;
        lastError = (e && e.message) || String(e);
        return attempt(i + 1);
      });
    }
    return attempt(0);
  }

  /* ── 한국어 → 중국어·영어 (아이폰 앱 KoreanSearch 사전) ── */
  var TERMS = [[["jw메리어트", "제이더블유메리어트"], "JW万豪", "JW Marriott"], [["메리어트", "매리어트"], "万豪", "Marriott"], [["리츠칼튼", "리츠칼턴", "리츠"], "丽思卡尔顿", "Ritz-Carlton"], [["힐튼가든인"], "希尔顿花园", "Hilton Garden Inn"], [["힐튼"], "希尔顿", "Hilton"], [["콘래드"], "康莱德", "Conrad"], [["월도프아스토리아", "월도프"], "华尔道夫", "Waldorf Astoria"], [["더블트리"], "逸林", "DoubleTree"], [["햄프턴", "햄튼"], "欢朋", "Hampton"], [["쉐라톤", "셰라톤"], "喜来登", "Sheraton"], [["웨스틴"], "威斯汀", "Westin"], [["르메르디앙", "메르디앙"], "艾美", "Le Meridien"], [["더블유호텔", "w호텔"], "W酒店", "W Hotel"], [["코트야드"], "万怡", "Courtyard"], [["포포인츠"], "福朋", "Four Points"], [["르네상스"], "万丽", "Renaissance"], [["에디션"], "艾迪逊", "EDITION"], [["불가리"], "宝格丽", "Bulgari"], [["그랜드하얏트"], "君悦", "Grand Hyatt"], [["파크하얏트"], "柏悦", "Park Hyatt"], [["하얏트"], "凯悦", "Hyatt"], [["안다즈"], "安达仕", "Andaz"], [["인터컨티넨탈", "인터콘티넨탈"], "洲际", "InterContinental"], [["크라운플라자"], "皇冠假日", "Crowne Plaza"], [["홀리데이인"], "假日", "Holiday Inn"], [["페닌슐라"], "半岛", "Peninsula"], [["포시즌스", "포시즌"], "四季", "Four Seasons"], [["만다린오리엔탈"], "文华东方", "Mandarin Oriental"], [["샹그릴라", "샹그리라"], "香格里拉", "Shangri-La"], [["페어몬트"], "费尔蒙", "Fairmont"], [["래플스"], "莱佛士", "Raffles"], [["로즈우드"], "瑰丽", "Rosewood"], [["반얀트리"], "悦榕庄", "Banyan Tree"], [["풀만"], "铂尔曼", "Pullman"], [["소피텔"], "索菲特", "Sofitel"], [["노보텔"], "诺富特", "Novotel"], [["머큐어"], "美居", "Mercure"], [["이비스"], "宜必思", "ibis"], [["한팅"], "汉庭", "Hanting"], [["전계", "취안지"], "全季", "JI Hotel"], [["아토르", "야둬", "아투어"], "亚朵", "Atour"], [["진장", "금강"], "锦江", "Jinjiang"], [["홈인", "루자"], "如家", "Home Inn"], [["상하이", "상해"], "上海", "Shanghai"], [["와이탄", "외탄", "번드"], "外滩", "The Bund"], [["난징둥루", "난징동루", "남경동로"], "南京东路", "Nanjing East Road"], [["난징시루", "난징서로", "남경서로"], "南京西路", "Nanjing West Road"], [["난징루", "남경로"], "南京路", "Nanjing Road"], [["인민광장"], "人民广场", "People's Square"], [["인민공원"], "人民公园", "People's Park"], [["루자쭈이", "육가취", "루쟈주이"], "陆家嘴", "Lujiazui"], [["푸둥공항", "푸동공항", "포동공항"], "浦东机场", "Pudong Airport"], [["훙차오공항", "홍차오공항", "홍교공항"], "虹桥机场", "Hongqiao Airport"], [["훙차오역", "홍차오역", "홍차오기차역"], "虹桥火车站", "Hongqiao Railway Station"], [["상하이역", "상해역"], "上海火车站", "Shanghai Railway Station"], [["푸둥", "푸동", "포동"], "浦东", "Pudong"], [["푸시"], "浦西", "Puxi"], [["훙차오", "홍차오", "홍교"], "虹桥", "Hongqiao"], [["징안쓰", "징안사", "정안사"], "静安寺", "Jing'an Temple"], [["징안", "정안"], "静安", "Jing'an"], [["쉬자후이", "서가회"], "徐家汇", "Xujiahui"], [["신톈디", "신천지", "신티엔디"], "新天地", "Xintiandi"], [["톈쯔팡", "티엔즈팡", "전자방"], "田子坊", "Tianzifang"], [["예원", "위위안", "유원"], "豫园", "Yu Garden"], [["디즈니랜드", "디즈니"], "迪士尼", "Disneyland"], [["우캉루", "무강로"], "武康路", "Wukang Road"], [["황푸", "황포"], "黄浦", "Huangpu"], [["창닝", "장녕"], "长宁", "Changning"], [["쉬후이", "서회"], "徐汇", "Xuhui"], [["훙커우", "홍커우", "홍구"], "虹口", "Hongkou"], [["주자자오", "주가각"], "朱家角", "Zhujiajiao"], [["치바오", "칠보"], "七宝", "Qibao"], [["동방명주"], "东方明珠", "Oriental Pearl Tower"], [["상하이타워", "상해타워", "상하이중심"], "上海中心大厦", "Shanghai Tower"], [["세계금융센터", "병따개빌딩"], "上海环球金融中心", "Shanghai World Financial Center"], [["진마오"], "金茂大厦", "Jin Mao Tower"], [["프랑스조계", "프랑스조계지"], "法租界", "French Concession"], [["임시정부", "임정"], "大韩民国临时政府旧址", "Korean Provisional Government"], [["윤봉길", "루쉰공원", "노신공원"], "鲁迅公园", "Lu Xun Park"], [["한국영사관", "총영사관", "영사관"], "大韩民国驻上海总领事馆", "Korean Consulate General"], [["스타벅스", "스벅"], "星巴克", "Starbucks"], [["맥도날드", "맥날"], "麦当劳", "McDonald's"], [["케이에프씨", "kfc"], "肯德基", "KFC"], [["하이디라오"], "海底捞", "Haidilao"], [["딘타이펑"], "鼎泰丰", "Din Tai Fung"], [["애플스토어"], "Apple Store", "Apple Store"], [["유니클로"], "优衣库", "Uniqlo"], [["이케아"], "宜家", "IKEA"], [["패밀리마트", "훼미리마트"], "全家", "FamilyMart"], [["로손"], "罗森", "Lawson"], [["세븐일레븐"], "7-ELEVEn", "7-Eleven"], [["허마"], "盒马", "Freshippo"], [["루이싱"], "瑞幸", "Luckin Coffee"], [["시차", "희차"], "喜茶", "Heytea"], [["호텔", "숙소"], "酒店", "Hotel"], [["지하철역"], "地铁站", "Metro Station"], [["기차역"], "火车站", "Railway Station"], [["공항"], "机场", "Airport"], [["백화점"], "百货", "Department Store"], [["쇼핑몰", "몰"], "商场", "Mall"], [["공원"], "公园", "Park"], [["박물관"], "博物馆", "Museum"], [["미술관"], "美术馆", "Art Museum"], [["병원"], "医院", "Hospital"], [["약국"], "药店", "Pharmacy"], [["편의점"], "便利店", "Convenience Store"], [["카페", "커피"], "咖啡", "Cafe"], [["식당", "레스토랑", "맛집"], "餐厅", "Restaurant"], [["한식당", "한식", "한국식당"], "韩国料理", "Korean Restaurant"], [["훠궈"], "火锅", "Hotpot"], [["샤오룽바오", "샤오롱바오", "소룡포"], "小笼包", "Xiaolongbao"], [["은행"], "银行", "Bank"], [["환전소", "환전"], "外币兑换", "Currency Exchange"], [["마트", "슈퍼"], "超市", "Supermarket"], [["대사관"], "大使馆", "Embassy"], [["야경"], "夜景", "Night View"], [["역"], "站", "Station"]];
  var SPOTS = [[["상하이디즈니랜드", "상하이디즈니", "디즈니랜드", "디즈니리조트", "디즈니"], "上海迪士尼度假区"], [["대한민국임시정부청사", "대한민국임시정부", "임시정부청사", "임시정부", "임정"], "大韩民国临时政府旧址"], [["푸둥국제공항", "푸동국제공항", "푸둥공항", "푸동공항", "포동공항"], "浦东国际机场"], [["훙차오국제공항", "홍차오공항", "훙차오공항", "홍교공항"], "虹桥国际机场"], [["훙차오기차역", "훙차오역", "홍차오역", "홍차오기차역"], "虹桥火车站"], [["상하이남역", "상해남역"], "上海南站"], [["상하이역", "상해역", "상하이기차역"], "上海火车站"], [["난징동루보행가", "난징둥루보행가", "난징루보행가", "남경로보행가", "난징동루", "난징둥루", "남경동로", "난징루", "남경로"], "南京东路"], [["난징시루", "남경서로"], "南京西路"], [["인민광장", "런민광장"], "人民广场"], [["인민공원"], "人民公园"], [["와이탄위안", "외탄원"], "外滩源"], [["베이와이탄", "북외탄"], "北外滩"], [["와이탄", "외탄", "번드", "bund"], "外滩"], [["예원상가", "예원상점가", "위위안상가"], "豫园商城"], [["예원", "위위안", "유원", "yu garden"], "豫园"], [["청황먀오", "성황묘", "성황庙"], "城隍庙"], [["상하이노제", "상하이옛거리"], "上海老街"], [["신천지", "신톈디", "xintiandi"], "新天地"], [["티엔즈팡", "톈쯔팡", "전자방", "tianzifang"], "田子坊"], [["타이캉루", "태강로"], "泰康路"], [["루자쭈이", "육가취", "루쟈주이", "lujiazui"], "陆家嘴"], [["동방명주", "동방명주탑"], "东方明珠"], [["상하이타워", "상해타워", "상하이중심", "상해중심"], "上海中心大厦"], [["세계금융센터", "병따개빌딩", "환구금융"], "上海环球金融中心"], [["진마오", "진마오타워", "금무대하"], "金茂大厦"], [["빈장대도", "빈강대도"], "滨江大道"], [["우캉루", "무강로", "우캉맨션", "우캉빌딩"], "武康路"], [["안푸루", "안복로"], "安福路"], [["신러루", "신악로"], "新乐路"], [["둥핑루", "동평로"], "东平路"], [["화이하이루", "회해로", "회해중로"], "淮海中路"], [["쓰난궁관", "사남공관"], "思南公馆"], [["난창루", "남창로"], "南昌路"], [["정안사", "징안쓰", "징안사"], "静安寺"], [["상하이박물관", "상해박물관"], "上海博物馆"], [["상하이자연박물관", "자연박물관"], "上海自然博物馆"], [["상하이과학기술관", "상하이과기관", "과기관"], "上海科技馆"], [["상하이수족관", "해양수족관"], "上海海洋水族馆"], [["위포쓰", "옥불사"], "玉佛寺"], [["룽화쓰", "용화사"], "龙华寺"], [["루쉰공원", "노신공원"], "鲁迅公园"], [["중산공원"], "中山公园"], [["푸싱공원", "복흥공원"], "复兴公园"], [["스지공원", "세기공원"], "世纪公园"], [["인민광장역", "인민광장 지하철"], "人民广场站"], [["주자자오", "주가각"], "朱家角"], [["치바오라오제", "치바오", "칠보노가"], "七宝老街"], [["쉬자후이", "서가회"], "徐家汇"], [["쉬후이", "서회"], "徐汇区"], [["항저우루", "항주로"], "杭州路"], [["윈난난루", "운남남로"], "云南南路"], [["황허루", "황하로"], "黄河路"], [["우장루", "오강로"], "吴江路"], [["헝룽광장", "항륭광장"], "恒隆广场"], [["강후이헝룽", "항회항륭"], "港汇恒隆广场"], [["환마오", "환마오iapm", "iapm"], "环贸iapm商场"], [["주광백화점", "구광백화점"], "久光百货"], [["다웨청", "대열성"], "大悦城"], [["환추강", "환구항"], "环球港"], [["신톈디광장"], "新天地广场"], [["징안자리", "정안가리중심"], "静安嘉里中心"], [["첸탄타이구리", "전탄타이쿨리", "타이쿨리"], "前滩太古里"], [["베이와이탄라이포스", "라이포스"], "北外滩来福士"], [["1933라오창팡", "1933노장방", "1933"], "1933老场坊"], [["M50", "엠오십"], "M50创意园"], [["상하이동물원"], "上海动物园"], [["상하이야생동물원"], "上海野生动物园"], [["천산식물원", "천산식물원"], "辰山植物园"], [["동팡뤼저우", "동방녹주"], "东方绿舟"], [["예원역", "위위안역"], "豫园站"], [["난징동루역", "난징둥루역"], "南京东路站"], [["루자쭈이역", "육가취역"], "陆家嘴站"], [["신톈디역", "신천지역"], "新天地站"], [["산시난루역", "섬서남로역"], "陕西南路站"], [["징안쓰역", "정안사역"], "静安寺站"], [["자오퉁대학역", "교통대학역"], "交通大学站"], [["상하이도서관역"], "上海图书馆站"], [["다푸차오역", "타포교역"], "打浦桥站"], [["라오시먼역", "노서문역"], "老西门站"], [["루자방루역", "육가빈로역"], "陆家浜路站"], [["스지대도역", "세기대로역"], "世纪大道站"], [["룽양루역", "용양로역"], "龙阳路站"], [["우자오창역", "오각장역"], "五角场站"], [["중산공원역"], "中山公园站"], [["황피난루역", "일대회지황피남로역"], "一大会址·黄陂南路站"]];
  var KO = /[가-힣]/;
  function squash(s) { return String(s || '').toLowerCase().replace(/[\s·・\-_,.()]/g, ''); }
  function variants(q) {
    var raw = String(q || '').trim();
    if (!raw) return [];
    if (!KO.test(raw)) return [raw];
    var s = squash(raw);
    // ① 명소 이름 통째로 (가장 긴 이름부터)
    var spot = null, spotLen = 0;
    SPOTS.forEach(function (sp) {
      sp[0].forEach(function (k) { var kk = squash(k); if (s.indexOf(kk) >= 0 && kk.length > spotLen) { spot = sp; spotLen = kk.length; } });
    });
    // ② 낱말 사전: 긴 낱말부터 한국어 → 중국어·영어로 바꿔요. 사전에 없는 한국어는 빼요.
    var list = [];
    TERMS.forEach(function (t) { t[0].forEach(function (k) { list.push([squash(k), t[1], t[2]]); }); });
    list.sort(function (a, b) { return b[0].length - a[0].length; });
    var zh = '', en = [], i = 0, rest = s;
    if (spot) rest = s.replace(squash(sp0(spot)), '');
    while (i < rest.length) {
      var hit = null;
      for (var j = 0; j < list.length; j++) { if (list[j][0] && rest.substr(i, list[j][0].length) === list[j][0]) { hit = list[j]; break; } }
      if (hit) { zh += hit[1]; en.push(hit[2]); i += hit[0].length; continue; }
      var ch = rest.charAt(i);
      if (!KO.test(ch)) { zh += ch; en.push(ch); }
      i++;
    }
    function sp0(sp) { var best = ''; sp[0].forEach(function (k) { if (s.indexOf(squash(k)) >= 0 && squash(k).length > best.length) best = k; }); return best; }
    var out = [];
    if (spot) out.push(spot[1] + (zh ? zh : ''), spot[1]);
    if (zh) out.push(zh);
    var enq = en.join(' ').replace(/\s+/g, ' ').trim();
    if (enq && /[a-z]/i.test(enq)) out.push(enq);
    out.push(raw);
    return out.filter(function (v, k, a) { return v && a.indexOf(v) === k; });
  }

  /* ── 장소 검색 ── search(q, near) → [{ name, sub, lat, lng, source }] (WGS-84) */
  function photon(q, near) {
    var c = near || CENTER;
    var url = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&lat=' + c.lat.toFixed(4) + '&lon=' + c.lng.toFixed(4) +
      '&limit=10&bbox=' + BBOX;
    return getJSON(url, null, 9000).then(function (j) {
      return (j.features || []).map(function (f) {
        var p = f.properties || {}, g = f.geometry && f.geometry.coordinates;
        if (!g) return null;
        var name = p.name || [p.street, p.housenumber].filter(Boolean).join(' ');
        if (!name) return null;
        var sub = [p.street && p.name ? p.street + (p.housenumber ? ' ' + p.housenumber : '') : '', p.district || p.locality || '', p.city || '']
          .filter(Boolean).join(' · ');
        return { name: name, sub: sub, lat: g[1], lng: g[0], source: 'osm' };
      }).filter(Boolean);
    });
  }
  function appleSearch(q, near) {
    var mk = window.mapkit, c = wgsToGcj(near || CENTER);
    return timeout(new Promise(function (ok, fail) {
      var s = new mk.Search({ language: 'ko', region: new mk.CoordinateRegion(new mk.Coordinate(c.lat, c.lng), new mk.CoordinateSpan(0.4, 0.4)) });
      s.search(q, function (err, data) {
        if (err) { fail(err); return; }
        ok((data.places || []).map(function (p) {
          var w = gcjToWgs({ lat: p.coordinate.latitude, lng: p.coordinate.longitude });
          return { name: p.name, sub: p.formattedAddress || '', lat: w.lat, lng: w.lng, source: 'apple' };
        }));
      });
    }), 9000);
  }
  function search(q, near) {
    var qs = variants(q).slice(0, 3);
    if (!qs.length) return Promise.resolve([]);
    var one = engine === 'apple' && window.mapkit ? appleSearch : photon;
    return Promise.all(qs.map(function (v) { return one(v, near).catch(function () { return []; }); })).then(function (lists) {
      var out = [];
      lists.forEach(function (l) {
        l.forEach(function (r) {
          if (!out.some(function (o) { return o.name === r.name && haversine(o, r) < 60; })) out.push(r);
        });
      });
      var c = near || CENTER;
      out.forEach(function (r) { r.dist = haversine(c, r); });
      return out.slice(0, 14);
    });
  }
  function reverse(p) {
    return getJSON('https://photon.komoot.io/reverse?lat=' + p.lat.toFixed(6) + '&lon=' + p.lng.toFixed(6), null, 7000)
      .then(function (j) {
        var f = (j.features || [])[0]; if (!f) return '';
        var pr = f.properties || {};
        return pr.name || [pr.street, pr.housenumber].filter(Boolean).join(' ') || pr.district || '';
      }).catch(function () { return ''; });
  }

  window.SHNav = {
    ready: ready, create: create, route: route, search: search, reverse: reverse, variants: variants,
    engine: function () { return engine; },
    geo: { wgsToGcj: wgsToGcj, gcjToWgs: gcjToWgs, inMainland: inMainland, haversine: haversine },
    CENTER: CENTER
  };
})();
