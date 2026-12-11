/* Shang-Hi👋 장소 검색 엔진 (2026-12-12 업그레이드)
 *
 *  ① 내장 장소(상하이·근교·쑤저우·항저우·수향) + 병원 + 먹거리 이름을 색인으로 만들어
 *     한국어 · 중국어 · 영문 · 병음 · 초성(ㅇㅇㅌ) · 오타 · 줄임말로 찾아요.
 *  ② 정확히 맞는 곳이 적어도 '비슷한 곳 / 관련 검색 / 인기' 를 항상 같이 보여 줘요.
 *  ③ 인터넷이 있으면 오픈스트리트맵(Photon → Nominatim)에서 내장 DB에 없는 장소를 찾아
 *     상하이·쑤저우·항저우 범위에서 함께 보여 주고, 중국어 이름을 한국어로 옮겨(음역) 붙여요.
 *  ④ 내 위치 기준 거리 계산·가까운 순 정렬. 권한이 없으면 상하이 중심으로 조용히 동작해요.
 */
window.SHSearch = (function () {
  'use strict';

  var D = window.SH_DATA || {};
  var CENTER = { lat: 31.2304, lng: 121.4737 };
  // 상하이 + 가까운 지역(쑤저우·자싱·항저우까지) — 온라인 검색 범위
  var BBOX = { minLat: 29.85, maxLat: 32.60, minLng: 119.55, maxLng: 123.10 };

  /* ── 문자열 ───────────────────────────────────────── */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  var JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var JAMO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  var HANZI = /[\u3400-\u9fff\uf900-\ufaff]/;
  var HANGUL = /[\uac00-\ud7a3]/;

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\s\u00a0\u3000]+/g, '')
      .replace(/[·・,，.。\-_/\\()\[\]{}'"`~!@#$%^&*+=|?:;<>《》「」【】]/g, '');
  }
  function isChoseongChar(c) { return CHO.indexOf(c) >= 0; }
  function isJamoChar(c) { return JAMO.indexOf(c) >= 0; }
  function allChoseong(s) {
    if (!s) return false;
    for (var i = 0; i < s.length; i++) { if (!isChoseongChar(s[i])) return false; }
    return true;
  }
  function toJamo(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) {
        var n = c - 0xAC00;
        out += CHO[Math.floor(n / 588)] + JUNG[Math.floor((n % 588) / 28)] + JONG[n % 28];
      } else out += s[i];
    }
    return out;
  }
  function toChoseong(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) out += CHO[Math.floor((c - 0xAC00) / 588)];
      else if (isChoseongChar(s[i])) out += s[i];
      else if (!/[\s]/.test(s[i])) out += s[i];
    }
    return out;
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length;
    if (!m || !n) return Math.max(m, n);
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }
  function bigrams(s) {
    var o = [];
    for (var i = 0; i < s.length - 1; i++) o.push(s.substr(i, 2));
    return o;
  }
  function dice(a, b) {
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
    var A = bigrams(a), B = bigrams(b), hit = 0, used = {};
    for (var i = 0; i < A.length; i++) {
      for (var j = 0; j < B.length; j++) {
        if (A[i] === B[j] && !used[j]) { hit++; used[j] = 1; break; }
      }
    }
    return 2 * hit / (A.length + B.length);
  }
  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var maxLen = Math.max(a.length, b.length);
    var s1 = 1 - lev(a, b) / maxLen;
    var s2 = dice(a, b);
    return Math.max(s1, s2);
  }
  function hasHanzi(s) { return HANZI.test(String(s || '')); }

  /* ── 색인 ─────────────────────────────────────────── */
  var ENTRIES = [];
  var byIdMap = {};
  var AREAS = [];
  var built = false;

  function weightsFor(p) {
    return p.cat === '병원' ? 1 : 1;
  }
  function entryOf(p) {
    var keys = [];
    function add(t, w) {
      var n = norm(t);
      if (!n) return;
      for (var i = 0; i < keys.length; i++) { if (keys[i].t === n) { if (keys[i].w < w) keys[i].w = w; return; } }
      keys.push({ t: n, w: w });
    }
    add(p.ko, 1);
    add(p.short, 1);
    (p.aliases || []).forEach(function (a) { add(a, 0.95); });
    add(p.zh, 0.97);
    (p.zhVariants || []).forEach(function (a) { add(a, 0.94); });
    add(p.en, 0.9);
    add(p.py, 0.86);
    add(p.addrKo, 0.6);
    add(p.addrZh, 0.6);
    add(p.district, 0.5);
    add(p.cat, 0.55);
    add(p.kind, 0.55);
    (p.tags || []).forEach(function (t) { add(t, 0.58); });
    add(p.tip, 0.28);
    add(p.langs, 0.4);
    add((p.deps || []).join(' '), 0.4);
    var koN = norm(p.ko || '');
    return {
      p: p,
      id: p.id,
      keys: keys,
      koN: koN,
      koJ: toJamo(koN),
      koC: toChoseong(koN),
      aliasN: (p.aliases || []).map(norm).filter(Boolean),
      all: norm([p.ko, p.zh, (p.aliases || []).join(' '), p.en, p.py, p.addrKo, p.addrZh, p.district, p.cat, p.kind, (p.tags || []).join(' '), p.tip].filter(Boolean).join(' ')),
      cat: p.cat || '',
      district: p.district || ''
    };
  }

  function build(list) {
    ENTRIES = [];
    byIdMap = {};
    (list || []).forEach(function (p) {
      if (!p || !p.ko) return;
      var e = entryOf(p);
      ENTRIES.push(e);
      byIdMap[p.id] = p;
    });
    AREAS = (D.areas || []).map(function (a) {
      return { ko: a.ko, zh: a.zh, lat: a.lat, lng: a.lng, aliases: a.aliases || [], tags: a.tags || [], n: norm(a.ko), keys: [a.ko].concat(a.aliases || []) };
    });
    built = true;
  }

  function get(id) { return byIdMap[id] || null; }

  /* ── 점수 ─────────────────────────────────────────── */
  function fieldHit(qn, t) {
    if (!t || !qn) return 0;
    if (t === qn) return 1;
    if (t.indexOf(qn) === 0) return 0.94;
    var at = t.indexOf(qn);
    if (at > 0) return qn.length <= 1 ? 0.5 : 0.8;
    return 0;
  }
  function bestOf(e, qn) {
    var best = 0;
    for (var i = 0; i < e.keys.length; i++) {
      var s = fieldHit(qn, e.keys[i].t) * e.keys[i].w;
      if (s > best) best = s;
    }
    return best;
  }
  function scoreEntry(e, qn, tokens) {
    var best = bestOf(e, qn);

    // 여러 낱말: 모두 걸리는 곳을 크게, 일부만 걸리면 조금 낮게
    if (tokens && tokens.length > 1) {
      var sum = 0, all = true, arr = [];
      for (var i = 0; i < tokens.length; i++) {
        var b = bestOf(e, tokens[i]);
        if (b <= 0) all = false;
        sum += b; arr.push(b);
      }
      var avg = sum / tokens.length;
      var tok = all ? Math.min(0.99, avg * 1.08) : avg * 0.82;
      if (tok > best) best = tok;
    }

    // 초성 검색 (ㅇㅇㅌ → 와이탄)
    if (allChoseong(qn) && e.koC) {
      if (e.koC.indexOf(qn) === 0) best = Math.max(best, 0.93);
      else if (e.koC.indexOf(qn) >= 0) best = Math.max(best, 0.82);
    } else if (/[ㄱ-ㅎㅏ-ㅣ]/.test(qn)) {
      // 자모가 섞인 검색 (와ㅇ탄, ㅇㅇㅌ 등)
      var qj = toJamo(qn);
      if (e.koJ.indexOf(qj) === 0) best = Math.max(best, 0.9);
      else if (e.koJ.indexOf(qj) >= 0) best = Math.max(best, 0.8);
    }

    // 오타·발음 비슷한 말 (와이단 → 와이탄)
    if (best < 0.72 && qn.length >= 2) {
      var sim = similarity(qn, e.koN);
      for (var k = 0; k < e.aliasN.length; k++) { var s2 = similarity(qn, e.aliasN[k]); if (s2 > sim) sim = s2; }
      if (sim >= 0.56) best = Math.max(best, 0.54 + (sim - 0.56) * 0.75);
    }
    return Math.min(1, best);
  }

  function tokensOf(q) {
    return String(q || '').toLowerCase().split(/[\s\u00a0\u3000]+/).map(norm).filter(Boolean);
  }

  /* ── 관련 검색어·추천 ──────────────────────────────── */
  var REL = [
    { words: ['와이탄', '외탄', 'bund', '야경'], q: ['와이탄 야경', '루자쭈이', '와이탄위안', '베이와이탄'] },
    { words: ['디즈니', 'disney'], q: ['디즈니小镇', '디즈니랜드', '11호선', '푸둥'] },
    { words: ['샤오룽바오', '소룡포', '만두', '딤섬'], q: ['난샹 만터우', '딘타이펑', '예원 상가'] },
    { words: ['훠궈', 'hotpot'], q: ['하이디라오', '샤오룽칸'] },
    { words: ['카페', '커피', 'coffee'], q: ['우캉루', '안푸루', '신톈디'] },
    { words: ['맛집', '먹거리', '식당', 'food'], q: ['황허루', '우장루', '윈난난루', '톈쯔팡'] },
    { words: ['쇼핑', '백화점', '몰'], q: ['난징둥루', '신톈디', '강후이 헝룽', '다웨청'] },
    { words: ['병원', '응급', '아픈'], q: ['유나이티드', '자후이 국제병원', '화산병원'] },
    { words: ['공항', '푸둥', 'pvg'], q: ['푸둥 국제공항', '마그레브', '룽양루'] },
    { words: ['훙차오', '홍차오'], q: ['훙차오 국제공항', '훙차오 기차역'] },
    { words: ['쑤저우', '소주'], q: ['쑤저우 박물관', '졸정원', '핑장루'] },
    { words: ['항저우', '항주', '서호'], q: ['시후', '링인쓰', '허팡제'] },
    { words: ['수향', '근교', '당일치기', '옛거리'], q: ['주자자오', '우전', '시탕', '저우좡'] },
    { words: ['야경', '밤'], q: ['와이탄', '루자쭈이', '베이와이탄'] },
    { words: ['사진', '인생샷'], q: ['우캉 맨션', '와이탄', '톈쯔팡'] }
  ];

  /* ── 말의 뜻으로 찾기 (호텔·약국·맛집…) ──────────────── */
  var INTENT = [
    { w: ['호텔', '숙소', '숙박', '잠자리', '게스트하우스', '모텔', 'hotel'], q: '酒店', label: '숙소·호텔', note: '내 숙소를 등록해 두면 여기서 바로 택시·주소 복사가 돼요.', ids: ['myhotel'] },
    { w: ['약국', '상비약', '약사', 'pharmacy'], q: '药店', label: '약국', note: '호텔 프런트에 약국(药店) 위치를 물어보면 가장 빨라요. 아래 병원도 함께 봐 두세요.', ids: ['ufh-changning', 'huashan', 'jiahui'] },
    { w: ['편의점', '마트', '슈퍼', '편의'], q: '便利店', label: '편의점·마트', note: '훼미리마트(全家)·로손(罗森)이 가장 흔해요. 고덕지도에서 便利店로 찾으면 가까운 곳이 나와요.', ids: [] },
    { w: ['면세점', '면세'], q: '免税店', label: '면세점', note: '시내 면세점은 푸둥·난징둥루 쪽에 있어요. 여권을 꼭 챙기세요.', ids: [] },
    { w: ['놀이공원', '테마파크', '놀거리', '액티비티'], q: '游乐园', label: '놀거리·테마파크', note: '', ids: ['disney', 'haichang', 'aquarium', 'science', 'zoo', 'natmuseum'] },
    { w: ['라멘', '라면'], q: '拉面', label: '국수·라멘', note: '', ids: ['f-noodle', 'f-hefulaomian', 'f-wangzisha'] },
    { w: ['밥', '식사', '점심', '저녁', '뭐먹', '먹을', '배고', '맛집', '음식'], q: '餐厅', label: '먹거리', note: '상하이에서 먹어 볼 만한 곳과 먹자골목을 모았어요.', ids: ['huanghe', 'wujiang', 'yunnan', 'yuyuan-mall', 'tianzifang', 'f-xiaoyang', 'f-nanxiang'] },
    { w: ['짐', '캐리어', '수하물', '짐보관', '보관'], q: '寄存', label: '짐 보관', note: '짐은 호텔 프런트에 맡기거나, 큰 지하철역의 물품보관함(寄存柜)을 쓰면 편해요.', ids: [] },
    { w: ['데이트', '커플', '로맨틱'], q: '', label: '데이트 코스', note: '야경 → 카페 → 산책 순서로 묶으면 좋아요.', ids: ['bund', 'lujiazui', 'wukang', 'anfu', 'sannan', 'beibund'] },
    { w: ['사진', '인생샷', '포토', '사진찍'], q: '', label: '사진 찍기 좋은 곳', note: '', ids: ['wukang-mansion', 'bund', 'tianzifang', 'beibund', 'pearl'] },
    { w: ['비오는', '비와서', '우천', '실내'], q: '博物馆', label: '비 오는 날 실내', note: '', ids: ['museum', 'natmuseum', 'aquarium', 'science', 'ganghui', 'museum-east'] },
    { w: ['아이', '어린이', '가족', '키즈', '애랑'], q: '', label: '아이와 함께', note: '', ids: ['disney', 'natmuseum', 'science', 'aquarium', 'zoo', 'haichang'] },
    { w: ['야경', '야간', '밤에', '밤거리'], q: '', label: '야경', note: '', ids: ['bund', 'lujiazui', 'beibund', 'pearl', 'tower', 'swfc'] },
    { w: ['쇼핑', '백화점', '몰'], q: '商场', label: '쇼핑', note: '', ids: ['nanjing', 'xintiandi', 'jingankerry', 'ganghui', 'dayuecheng', 'qiantan', 'jiuguang'] },
    { w: ['공항', '비행기', 'airport'], q: '机场', label: '공항', note: '', ids: ['pudong', 'hongqiao-airport', 'longyang'] },
    { w: ['기차', '고속철', '열차', 'ktx'], q: '火车站', label: '기차역', note: '', ids: ['hongqiao-rail', 'shanghai-station', 'shanghai-south', 'suzhou-station', 'hangzhou-east'] },
    { w: ['지하철', '메트로', '전철', 'subway', 'metro'], q: '地铁站', label: '지하철역', note: '가까운 역을 찾아 드려요. 2호선이 여행자에게 가장 편해요.', ids: ['longyang', 'peoplesq', 'hongqiao-rail', 'shanghai-station', 'jingan'] },
    { w: ['택시', '디디', '카카오택시', '호출'], q: '', label: '택시', note: '아래 장소에서 [택시 모드]를 누르면 중국어 주소가 복사돼요.', ids: ['pudong', 'hongqiao-airport', 'bund'] },
    { w: ['환전', '돈', '현금', 'atm'], q: '外币兑换', label: '환전·현금', note: '공항·은행·호텔에서 환전해요. 알리페이에 한국 카드를 등록하면 현금이 거의 필요 없어요.', ids: [] },
    { w: ['마사지', '발마사지', '스파'], q: '足疗', label: '마사지', note: '', ids: [] },
    { w: ['pc방', '노래방', 'ktv'], q: 'KTV', label: '노래방', note: '', ids: [] }
  ];
  function intentOf(qn) {
    for (var i = 0; i < INTENT.length; i++) {
      for (var j = 0; j < INTENT[i].w.length; j++) {
        var w = norm(INTENT[i].w[j]);
        if (w && qn.indexOf(w) >= 0) return INTENT[i];
      }
    }
    return null;
  }

  function suggestTerms(q, items) {
    var out = [], seen = {};
    function push(v) { var k = norm(v); if (!v || seen[k]) return; seen[k] = 1; out.push(v); }
    var qn = norm(q);
    // ① 검색어와 같은 계열의 추천어
    REL.forEach(function (r) {
      var hit = r.words.some(function (w) { var wn = norm(w); return qn && (wn.indexOf(qn) >= 0 || qn.indexOf(wn) >= 0); });
      if (hit) r.q.forEach(push);
    });
    // ② 결과의 태그·지역에서
    var tags = {}, dists = {};
    (items || []).slice(0, 6).forEach(function (it) {
      ((it.p.tags) || []).forEach(function (t) { if (norm(t).length >= 2) tags[t] = (tags[t] || 0) + 1; });
      if (it.p.district && norm(it.p.district).length >= 2) dists[it.p.district] = (dists[it.p.district] || 0) + 1;
    });
    Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; }).slice(0, 3).forEach(push);
    Object.keys(dists).sort(function (a, b) { return dists[b] - dists[a]; }).slice(0, 2).forEach(push);
    return out.slice(0, 8);
  }

  function relatedOf(items, excludeIds) {
    var out = [], seen = {};
    (excludeIds || []).forEach(function (id) { seen[id] = 1; });
    var base = (items || [])[0];
    if (!base) return out;
    var tags = {}, cat = base.p.cat, dist = base.p.district;
    ((base.p.tags) || []).forEach(function (t) { tags[t] = 1; });
    ENTRIES.forEach(function (e) {
      if (seen[e.id]) return;
      var s = 0;
      if (e.cat === cat) s += 1;
      if (dist && e.district === dist) s += 1.2;
      ((e.p.tags) || []).forEach(function (t) { if (tags[t]) s += 1.4; });
      if (base.p.lat && e.p.lat) {
        var d = distance(base.p, e.p);
        if (d < 1500) s += 0.8; else if (d < 4000) s += 0.4;
      }
      if (s >= 1.4) out.push({ e: e, s: s });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, 6).map(function (o) { return { p: o.e.p, score: 0.3, related: true }; });
  }

  /* ── 검색 ─────────────────────────────────────────── */
  function popular(n) {
    var ids = ['bund', 'yuyuan', 'nanjing', 'xintiandi', 'disney', 'pearl', 'tower', 'pudong', 'hongqiao-rail', 'jingan', 'wukang', 'tianzifang'];
    var out = [];
    ids.forEach(function (id) { var p = byIdMap[id]; if (p) out.push({ p: p, score: 0.4, popular: true }); });
    ENTRIES.forEach(function (e) { if (e.p.top && !out.some(function (o) { return o.p.id === e.id; })) out.push({ p: e.p, score: 0.38, popular: true }); });
    return out.slice(0, n || 8);
  }

  function search(q, opts) {
    opts = opts || {};
    if (!built) build(opts.places || []);
    var raw = String(q || '').trim();
    var qn = norm(raw);
    if (!qn) return { qty: '', items: [], related: [], suggestions: [], exact: 0, intent: null };
    var tokens = tokensOf(raw);
    var intent = intentOf(qn);
    var matchedAreas = [];
    AREAS.forEach(function (a) {
      if (!a.keys || !a.keys.length) return;
      for (var i = 0; i < a.keys.length; i++) {
        var k = norm(a.keys[i]);
        if (k && (k === qn || qn.indexOf(k) >= 0 || (k.indexOf(qn) >= 0 && qn.length >= 2))) {
          matchedAreas.push({ ko: a.ko, __key: k, len: k.length });
          return;
        }
      }
    });
    var scored = [];
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i];
      var sc = scoreEntry(e, qn, tokens);
      // 지역 검색(푸둥·황푸·쑤저우…)이면 그 지역 장소를 끌어올려요
      if (matchedAreas.length && e.district) {
        for (var ai = 0; ai < matchedAreas.length; ai++) {
          var an = norm(matchedAreas[ai].ko);
          if (norm(matchedAreas[ai].__key || '').length < Math.ceil(qn.length * 0.6) && qn !== norm(matchedAreas[ai].__key)) continue;
          if (an === norm(e.district) || norm(e.district).indexOf(an) >= 0) { sc = Math.max(sc, 0.66); break; }
        }
      }
      if (sc > 0.18) scored.push({ p: e.p, score: sc, e: e });
    }
    // 뜻으로 찾기(호텔·약국·맛집…) — 해당 장소를 함께 올려요
    if (intent) {
      (intent.ids || []).forEach(function (id) {
        var p = byIdMap[id];
        if (!p) return;
        var hit2 = null;
        for (var k = 0; k < scored.length; k++) if (scored[k].p.id === id) { hit2 = scored[k]; break; }
        if (hit2) hit2.score = Math.max(hit2.score, 0.72);
        else scored.push({ p: p, score: 0.7, intent: true });
      });
    }
    scored.sort(function (a, b) {
      if (Math.abs(b.score - a.score) > 0.02) return b.score - a.score;
      var at = a.p.top ? 1 : 0, bt = b.p.top ? 1 : 0;
      if (at !== bt) return bt - at;
      return 0;
    });
    var strong = scored.filter(function (r) { return r.score >= 0.62; });
    var weak = scored.filter(function (r) { return r.score < 0.62; });
    var items = strong.slice(0, opts.limit || 24);
    var related = [];
    if (items.length) related = relatedOf(items, items.map(function (r) { return r.p.id; }));
    // 정확히 맞는 곳이 없거나 적으면 비슷한 곳을 앞에 세워요
    var exact = scored.filter(function (r) { return r.score >= 0.9; }).length;
    if (!items.length && weak.length && !intent) {
      items = weak.slice(0, 8);
      weak = [];
    }
    weak = weak.filter(function (w) { return w.score >= 0.45; });
    if (weak.length && items.length < 12) items = items.concat(weak.slice(0, 12 - items.length));
    var used = {};
    items.forEach(function (it) { used[it.p.id] = 1; });
    related.forEach(function (it) { used[it.p.id] = 1; });
    var recs = [];
    if (items.length < 4) {
      popular(8).forEach(function (it) { if (!used[it.p.id]) { used[it.p.id] = 1; recs.push(it); } });
      recs = recs.slice(0, 6);
    }
    var suggestions = suggestTerms(raw, items);
    if (intent) suggestions = (intent.label ? [intent.label] : []).concat(suggestions.filter(function (s) { return s !== intent.label; }));
    return {
      qty: raw, items: items, related: related, recommendations: recs, suggestions: suggestions,
      exact: exact, total: scored.length, empty: !items.length,
      intent: intent ? { label: intent.label || '', note: intent.note || '', q: intent.q || '' } : null
    };
  }

  // 길찾기 출발·도착 검색에서 쓰는 간단한 모양: 장소 배열
  function searchPlaces(q, limit) {
    var r = search(q, { limit: limit || 10 });
    var out = [];
    r.items.concat(r.related).forEach(function (it) {
      if (out.length >= (limit || 10)) return;
      if (!out.some(function (o) { return o.id === it.p.id; })) out.push(it.p);
    });
    return out;
  }

  /* ── 위치 ─────────────────────────────────────────── */
  function distance(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return Infinity;
    var R = 6371000, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function fmtDist(m) {
    if (!isFinite(m)) return '';
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + 'm';
    return (m / 1000).toFixed(m < 10000 ? 1 : 0) + 'km';
  }
  var geoCache = null, geoAt = 0;
  function locate() {
    if (geoCache && Date.now() - geoAt < 60000) return Promise.resolve(geoCache);
    return new Promise(function (ok, fail) {
      if (!navigator.geolocation) { fail({ code: 0 }); return; }
      navigator.geolocation.getCurrentPosition(function (pos) {
        geoCache = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
        geoAt = Date.now();
        ok(geoCache);
      }, function (e) { fail(e); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
    });
  }
  function nearBy(pos, limit, radius) {
    if (!pos) return [];
    var list = ENTRIES.filter(function (e) { return e.p && e.p.lat; }).map(function (e) {
      return { p: e.p, d: distance(pos, e.p) };
    }).filter(function (r) { return r.d <= (radius || 4000); });
    list.sort(function (a, b) { return a.d - b.d; });
    return list.slice(0, limit || 8).map(function (r) { return { p: r.p, d: r.d, score: 0.5, near: true }; });
  }

  /* ── 한국어로 옮기기(음역·번역) ─────────────────────── */
  var TR = 'sh.tr.';
  var trQueue = [], trBusy = false, trMem = {}, trFailed = {};
  function trKey(s) { return TR + s; }
  function trCached(s) {
    if (trMem[s] != null) return trMem[s];
    try {
      var v = localStorage.getItem(trKey(s));
      if (v != null) { trMem[s] = v; return v; }
    } catch (e) { }
    return null;
  }
  function trStore(s, v) {
    trMem[s] = v;
    try { localStorage.setItem(trKey(s), v); } catch (e) { }
  }
  function fetchJson(url, ms) {
    return new Promise(function (ok, fail) {
      var t = setTimeout(function () { fail(new Error('timeout')); }, ms || 6000);
      fetch(url, { mode: 'cors' }).then(function (r) {
        clearTimeout(t);
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(ok).catch(function (e) { clearTimeout(t); fail(e); });
    });
  }
  function trOne(s) {
    // 1) MyMemory (무료, 키 없음)
    var mm = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(s) + '&langpair=zh-CN|ko';
    return fetchJson(mm, 6000).then(function (j) {
      var t = j && j.responseData && j.responseData.translatedText;
      if (!t || /^MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(t)) throw new Error('mm');
      return String(t);
    }).catch(function () {
      // 2) 구글 번역(해외 데이터·VPN에서 열리는 경우가 많아요)
      var g = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=ko&dt=t&q=' + encodeURIComponent(s);
      return fetchJson(g, 6000).then(function (j) {
        var t = j && j[0] && j[0].map(function (x) { return x[0]; }).join('');
        if (!t) throw new Error('gtx');
        return String(t);
      });
    });
  }
  function trPump() {
    if (trBusy) return;
    var job = trQueue.shift();
    if (!job) return;
    trBusy = true;
    trOne(job.s).then(function (t) {
      var v = String(t || '').trim();
      // 번역이 원문과 같거나 너무 길면(설명문) 이름만 살짝 다듬어요
      if (v && v.length <= job.s.length * 4) trStore(job.s, v);
      else trStore(job.s, '');
      job.ok(v);
    }).catch(function () {
      trFailed[job.s] = Date.now();
      job.ok('');
    }).then(function () {
      trBusy = false;
      setTimeout(trPump, 420);
    });
  }
  function localize(name) {
    var s = String(name || '').trim();
    if (!s) return Promise.resolve('');
    if (!hasHanzi(s)) return Promise.resolve('');
    var c = trCached(s);
    if (c != null) return Promise.resolve(c);
    if (trFailed[s] && Date.now() - trFailed[s] < 1000 * 60 * 30) return Promise.resolve('');
    return new Promise(function (ok) {
      trQueue.push({ s: s, ok: ok });
      trPump();
    });
  }

  /* ── 온라인 검색 (오픈스트리트맵) ───────────────────── */
  var CAT_KO = {
    restaurant: '음식점', cafe: '카페', fast_food: '패스트푸드', bar: '술집', pub: '술집', food_court: '푸드코트',
    hotel: '호텔', hostel: '호스텔', guest_house: '게스트하우스', motel: '모텔', apartment: '숙소',
    hospital: '병원', clinic: '의원', pharmacy: '약국', dentist: '치과',
    bank: '은행', atm: 'ATM', bureau_de_change: '환전소', money_transfer: '송금',
    supermarket: '마트', convenience: '편의점', mall: '쇼핑몰', department_store: '백화점', clothes: '의류점',
    museum: '박물관', gallery: '미술관', attraction: '명소', viewpoint: '전망대', artwork: '조형물',
    theme_park: '테마파크', zoo: '동물원', aquarium: '수족관', park: '공원', garden: '정원', playground: '놀이터',
    place_of_worship: '사찰·교회', temple: '사찰', cinema: '영화관', theatre: '극장', library: '도서관',
    station: '역', subway_entrance: '지하철 출입구', bus_station: '버스터미널', airport: '공항', ferry_terminal: '페리터미널',
    parking: '주차장', fuel: '주유소', school: '학교', university: '대학', office: '사무실', company: '회사',
    residential: '주거지', commercial: '상업지', industrial: '산업단지', neighbourhood: '동네', suburb: '지구',
    quarter: '지구', city_district: '구', town: '마을', village: '마을', locality: '지역', city: '도시',
    pedestrian: '보행 거리', residential_road: '길', secondary: '길', tertiary: '길', primary: '큰길',
    trunk: '큰길', motorway: '고속도로', footway: '보행로', path: '오솔길', bridge: '다리',
    water: '물·호수', lake: '호수', river: '강', canal: '운하', reservoir: '저수지',
    marketplace: '시장', toilets: '화장실', police: '경찰서', post_office: '우체국', embassy: '대사관',
    sports_centre: '체육관', stadium: '경기장', swimming_pool: '수영장', fitness_centre: '헬스장',
    bakery: '빵집', confectionery: '디저트', ice_cream: '아이스크림', beverage: '음료', alcohol: '주류점',
    laundry: '세탁소', hairdresser: '미용실', travel_agency: '여행사', information: '안내소', ticket: '매표소'
  };
  function catKo(kv, type) {
    if (kv && CAT_KO[kv]) return CAT_KO[kv];
    if (type && CAT_KO[type]) return CAT_KO[type];
    return '';
  }
  var DIST_EN = {
    waitan: '와이탄', huangpu: '황푸구', 'jing\'an': '징안구', jingan: '징안구', xuhui: '쉬후이구', changning: '창닝구',
    hongkou: '훙커우구', putuo: '푸퉈구', yangpu: '양푸구', pudong: '푸둥신구', minhang: '민항구', baoshan: '바오산구',
    jiading: '자딩구', songjiang: '쑹장구', qingpu: '칭푸구', fengxian: '펑셴구', jinshan: '진산구', chongming: '충밍구',
    shanghai: '상하이', suzhou: '쑤저우', hangzhou: '항저우', jiaxing: '자싱', huzhou: '후저우', kunshan: '쿤산',
    lushan: '루산', nanhui: '난후이', 'nan jing dong lu': '난징둥루', 'nanjing east road': '난징둥루'
  };
  function distEn(s) {
    if (!s) return '';
    var k = String(s).toLowerCase().trim();
    if (DIST_EN[k]) return DIST_EN[k];
    for (var e in DIST_EN) { if (k.indexOf(e) >= 0) return DIST_EN[e]; }
    return '';
  }
  var DIST_KO = {
    '黄浦区': '황푸구', '静安区': '징안구', '徐汇区': '쉬후이구', '长宁区': '창닝구', '虹口区': '훙커우구',
    '普陀区': '푸퉈구', '杨浦区': '양푸구', '浦东新区': '푸둥신구', '闵行区': '민항구', '宝山区': '바오산구',
    '嘉定区': '자딩구', '松江区': '쑹장구', '青浦区': '칭푸구', '奉贤区': '펑셴구', '金山区': '진산구',
    '崇明区': '충밍구', '上海市': '상하이', '上海': '상하이', '苏州市': '쑤저우', '苏州': '쑤저우',
    '杭州市': '항저우', '杭州': '항저우', '嘉兴市': '자싱', '嘉兴': '자싱', '湖州市': '후저우',
    '昆山市': '쿤산', '嘉善县': '자산', '桐乡市': '퉁샹', '吴江区': '우장구', '姑苏区': '구쑤구',
    '上城区': '상청구', '西湖区': '시후구', '安亭镇': '안팅진', '南汇新城镇': '난후이신청전'
  };
  function distKo(s) {
    if (!s) return '';
    var t = String(s).trim();
    if (DIST_KO[t]) return DIST_KO[t];
    for (var k in DIST_KO) { if (t.indexOf(k) >= 0) return DIST_KO[k]; }
    var en = distEn(t);
    if (en) return en;
    return hasHanzi(t) ? t : '';
  }
  function inBox(lat, lng, b) {
    return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
  }
  function photon(q, near) {
    var c = near || CENTER;
    var url = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=10' +
      '&lat=' + c.lat.toFixed(4) + '&lon=' + c.lng.toFixed(4) + '&bbox=' + BBOX.minLng + ',' + BBOX.minLat + ',' + BBOX.maxLng + ',' + BBOX.maxLat;
    return fetchJson(url, 9000).then(function (j) {
      return (j.features || []).map(function (f) {
        var p = f.properties || {}, g = f.geometry && f.geometry.coordinates;
        if (!g) return null;
        var raw = p.name || p['name:zh'] || [p.street, p.housenumber].filter(Boolean).join(' ');
        if (!raw) return null;
        var zh = p['name:zh'] || (hasHanzi(raw) ? raw : '');
        var road = p.street ? (p.street + (p.housenumber ? ' ' + p.housenumber + '号' : '')) : '';
        var sub = [road, p.district || p.locality, p.city].filter(Boolean).join(' · ');
        return {
          name: zh || raw, zh: zh, raw: raw, nameKo: p['name:ko'] || '',
          sub: sub, lat: g[1], lng: g[0], source: 'osm',
          catKo: catKo(p.osm_key, p.osm_value), catKey: p.osm_value || p.osm_key || '',
          districtKo: distKo(p.district || p.city), districtZh: p.district || p.city || '',
          type: p.type || ''
        };
      }).filter(Boolean);
    });
  }
  function nominatim(q, near) {
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&addressdetails=1&namedetails=1' +
      '&accept-language=zh-CN,ko,en&q=' + encodeURIComponent(q) +
      '&viewbox=' + BBOX.minLng + ',' + BBOX.maxLat + ',' + BBOX.maxLng + ',' + BBOX.minLat + '&bounded=1';
    return fetchJson(url, 9000).then(function (j) {
      return (j || []).map(function (r) {
        var a = r.address || {}, nd = r.namedetails || {};
        var zn = nd['name:zh'] || (hasHanzi(r.name || '') ? r.name : '');
        var raw = r.name || zn;
        var road = a.road || a.pedestrian || a.footway || '';
        var sub = [road && (road + (a.house_number ? ' ' + a.house_number + '号' : '')),
                   a.neighbourhood || a.suburb, a.city_district || a.district, a.city].filter(Boolean).join(' · ');
        return {
          name: zn || raw, zh: zn, raw: raw, nameKo: nd['name:ko'] || '',
          sub: sub || (hasHanzi(r.display_name || '') ? r.display_name : ''),
          lat: parseFloat(r.lat), lng: parseFloat(r.lon), source: 'osm',
          catKo: catKo(r.category || r.class, r.type), catKey: r.type || '',
          districtKo: distKo(a.city_district || a.district || a.city), districtZh: a.city_district || a.district || a.city || '',
          type: r.type || ''
        };
      }).filter(function (r) { return (r.name || r.raw) && isFinite(r.lat); });
    });
  }

  function variants(q) {
    var out = [];
    function push(v) { v = String(v || '').trim(); if (v && out.indexOf(v) < 0) out.push(v); }
    try {
      if (window.SHNav && window.SHNav.variants) window.SHNav.variants(q).forEach(push);
    } catch (e) { }
    push(q);
    return out;
  }
  function localDup(r) {
    // 앱에 이미 있는 장소와 같은 곳이면 지도 결과에서 빼요 (같은 카드가 두 번 나오지 않게)
    var rn = norm(r.nameKo || r.zh || r.raw || '');
    var rz = norm(r.zh || '');
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i];
      if (!e.p.lat) continue;
      var dd = distance(e.p, r);
      if (dd > 500) continue;
      var koN2 = norm(e.p.ko), zhN2 = norm(e.p.zh);
      var sameName = (rn && (rn === koN2 || rn === zhN2)) || (rz && (rz === koN2 || rz === zhN2));
      if (sameName && dd < 400) return true;
      if (dd > 160) continue;
      var names = [norm(e.p.ko), norm(e.p.zh)].concat(e.aliasN);
      for (var j = 0; j < names.length; j++) {
        var n = names[j];
        if (!n) continue;
        if (n === rn || n === rz) return true;
        if (n.length >= 3 && (rn.indexOf(n) >= 0 || n.indexOf(rn) >= 0)) return true;
        if (rz && rz.length >= 3 && (n.indexOf(rz) >= 0 || rz.indexOf(n) >= 0)) return true;
      }
      if (similarity(norm(e.p.ko), rn) >= 0.7 || (rz && similarity(norm(e.p.zh), rz) >= 0.8)) return true;
    }
    return false;
  }
  function mergeInto(out, list, c) {
    (list || []).forEach(function (r) {
      if (!isFinite(r.lat) || !inBox(r.lat, r.lng, BBOX)) return;
      var near2 = null;
      for (var i = 0; i < out.length; i++) { if (distance(out[i], r) < 70) { near2 = out[i]; break; } }
      if (near2) {
        // 같은 곳이면 중국어 이름·주소·한국어 이름이 있는 쪽으로 채워요
        if (!near2.nameKo && r.nameKo) near2.nameKo = r.nameKo;
        if (!hasHanzi(near2.zh) && hasHanzi(r.zh)) { near2.zh = r.zh; if (!hasHanzi(near2.name)) near2.name = r.zh; }
        if (!hasHanzi(near2.sub) && hasHanzi(r.sub)) near2.sub = r.sub;
        if (!near2.sub && r.sub) near2.sub = r.sub;
        if (!near2.catKo && r.catKo) near2.catKo = r.catKo;
        if (!near2.districtKo && r.districtKo) near2.districtKo = r.districtKo;
        return;
      }
      r.dist = distance(c, r);
      out.push(r);
    });
  }
  function online(q, near) {
    var raw = String(q || '').trim();
    if (!raw || !navigator.onLine) return Promise.resolve([]);
    var c = near || CENTER;
    var qs = variants(raw).slice(0, 3);
    var it = intentOf(norm(raw));
    if (it && it.q) {
      if (!qs.length || !hasHanzi(qs[0])) qs.unshift(it.q);
      else qs.push(it.q);
    }
    qs = qs.slice(0, 3);
    if (!qs.length) return Promise.resolve([]);
    // 오픈스트리트맵 두 곳에 동시에 물어봐요:
    //  Photon = 중국어 이름·분류가 잘 나오고, Nominatim = 중국어/한국어 이름(namedetails)이 붙어 나와요.
    var jobs = [photon(qs[0], c).catch(function () { return []; }), nominatim(qs[0], c).catch(function () { return []; })];
    if (qs[1]) jobs.push(photon(qs[1], c).catch(function () { return []; }));
    if (qs[2]) jobs.push(photon(qs[2], c).catch(function () { return []; }));
    return Promise.all(jobs).then(function (lists) {
      var out = [];
      // 중국어·한국어 이름이 붙은 결과를 먼저 넣고 나머지를 합쳐요
      var flat = [];
      lists.forEach(function (l) { l.forEach(function (r) { flat.push(r); }); });
      flat.sort(function (a, b) {
        var sa = (hasHanzi(a.zh) ? 2 : 0) + (a.nameKo ? 1 : 0);
        var sb = (hasHanzi(b.zh) ? 2 : 0) + (b.nameKo ? 1 : 0);
        return sb - sa;
      });
      mergeInto(out, flat, c);
      out = out.filter(function (r) {
        var useful = hasHanzi(r.zh) || hasHanzi(r.sub) || !!r.nameKo;
        return useful && !localDup(r);
      });
      out.sort(function (a, b) {
        var ca = hasHanzi(a.zh) ? 0 : 1, cb = hasHanzi(b.zh) ? 0 : 1;
        if (ca !== cb) return ca - cb;
        return a.dist - b.dist;
      });
      // 가까운 결과가 있는데 아주 먼 곳(60km 밖)이 섞이면 빼요 (항저우·쑤저우를 찾을 땐 그대로 둠)
      var anyNear = out.some(function (r) { return r.dist < 30000; });
      if (anyNear) out = out.filter(function (r) { return r.dist < 60000; });
      return out.slice(0, 10);
    });
  }

  function reverse(p) {
    return fetchJson('https://photon.komoot.io/reverse?lat=' + p.lat.toFixed(6) + '&lon=' + p.lng.toFixed(6), 7000)
      .then(function (j) {
        var f = (j.features || [])[0]; if (!f) return '';
        var pr = f.properties || {};
        return pr.name || [pr.street, pr.housenumber].filter(Boolean).join(' ') || pr.district || '';
      }).catch(function () { return ''; });
  }

  /* ── 최근 검색 · 즐겨찾기 · 최근 복사 ───────────────── */
  function lsGet(k, d) { try { var v = localStorage.getItem('sh.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem('sh.' + k, JSON.stringify(v)); } catch (e) { } }
  var recent = {
    list: function () { return lsGet('search.recent', []) || []; },
    add: function (q) {
      var s = String(q || '').trim();
      if (!s) return;
      var l = this.list().filter(function (v) { return norm(v) !== norm(s); });
      l.unshift(s);
      lsSet('search.recent', l.slice(0, 8));
    },
    clear: function () { lsSet('search.recent', []); }
  };
  var fav = {
    list: function () { return lsGet('favs', []) || []; },
    has: function (id) { return this.list().indexOf(id) >= 0; },
    toggle: function (id) {
      var l = this.list();
      var i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.unshift(id);
      lsSet('favs', l.slice(0, 40));
      return i < 0;
    }
  };
  var copied = {
    list: function () { return lsGet('copy.recent', []) || []; },
    add: function (rec) {
      if (!rec || !rec.id) return;
      var l = this.list().filter(function (v) { return v.id !== rec.id; });
      l.unshift({ id: rec.id, ko: rec.ko, zh: rec.zh, addrZh: rec.addrZh || '', at: Date.now() });
      lsSet('copy.recent', l.slice(0, 8));
    },
    clear: function () { lsSet('copy.recent', []); }
  };

  return {
    build: build, get: get, entries: function () { return ENTRIES; }, popular: popular,
    search: search, searchPlaces: searchPlaces,
    online: online, variants: variants, reverse: reverse, localize: localize,
    nearBy: nearBy, locate: locate, distance: distance, fmtDist: fmtDist,
    catKo: catKo, distKo: distKo,
    recent: recent, fav: fav, copied: copied,
    CENTER: CENTER, BBOX: BBOX,
    norm: norm, hasHanzi: hasHanzi, similarity: similarity
  };
})();
