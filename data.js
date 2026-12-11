/* 상하이 여행 웹앱 데이터
 * - 장소·병원·비상연락처·회화·교통 정보를 한 곳에 모았습니다.
 * - 좌표계: 장소(lat/lng)는 WGS-84(OSM·OSRM 기준), 병원은 cs:'gcj' (고덕지도 GCJ-02).
 *   앱이 화면에 그릴 때·도보 경로를 계산할 때는 WGS-84로 변환해 쓰고,
 *   고덕지도(Amap)로 넘길 때는 GCJ-02로 변환해 씁니다.
 * - aliases: 검색용 다른 이름(줄임말·오타·영문·병음·중국어 다른 표기). 많이 넣을수록 잘 찾아요.
 * - 출처는 파일 맨 아래 sources 주석에 적어 두었습니다.
 */
window.SH_DATA = {
  meta: {
    updated: "2026-12-12",
    version: "2026-12-12-search",
    title: "Shang-Hi👋",
    note: "요금·운행시간은 2026-12-10에 확인한 값입니다. 현지 사정으로 바뀔 수 있어요."
  },

  /* ── 장소 ────────────────────────────────────────────── */
  places: [
    /* 공항 · 역 */
    {
      id: "pudong", ko: "푸둥 국제공항", zh: "浦东国际机场", cat: "공항·역", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区迎宾大道6000号", addrKo: "푸둥신구 잉빈따다오 6000호 (PVG)",
      lat: 31.1440, lng: 121.8060, en: "Pudong International Airport", py: "pudong guoji jichang", top: 1,
      aliases: ["푸동공항", "포동공항", "푸둥공항", "pvg", "상하이공항", "푸둥 국제공항", "푸둥공항역", "푸동 국제공항"],
      tags: ["공항", "비행기", "택시", "마그레브", "2호선"],
      tip: "1·2터미널. 마그레브(磁浮)로 룽양루까지 8분·50위안(당일 탑승권 40위안). 2호선으로 시내까지 약 1시간. 심야 도착이면 택시가 안전해요."
    },
    {
      id: "hongqiao-airport", ko: "훙차오 국제공항", zh: "虹桥国际机场", cat: "공항·역", region: "sh", district: "창닝구",
      addrZh: "上海市长宁区虹桥路2550号", addrKo: "창닝구 훙차오루 2550호 (SHA)",
      lat: 31.1979, lng: 121.3363, en: "Hongqiao International Airport", py: "hongqiao guoji jichang", top: 1,
      aliases: ["홍차오공항", "홍교공항", "훙차오공항", "sha", "훙차오 국제공항", "홍차오 국제공항"],
      tags: ["공항", "비행기", "2호선", "10호선"],
      tip: "1터미널은 10호선, 2터미널은 2·10호선. 시내까지 약 30분. 고속철 훙차오역이 2터미널 옆이에요."
    },
    {
      id: "hongqiao-rail", ko: "훙차오 기차역", zh: "虹桥火车站", cat: "공항·역", region: "sh", district: "민항구",
      addrZh: "上海市闵行区申贵路1500号", addrKo: "훙차오 국제공항 2터미널과 지하로 연결",
      lat: 31.1943, lng: 121.3208, en: "Hongqiao Railway Station", py: "hongqiao huochezhan", top: 1,
      aliases: ["홍차오역", "훙차오역", "홍차오기차역", "훙차오 기차역", "홍교역", "고속철"],
      tags: ["기차", "고속철", "2호선", "10호선", "17호선"],
      tip: "2·10·17호선. 공항 2터미널과 지하 통로로 이어져 있어요. 택시 기사에게는 '虹桥火车站'이라고 보여 주세요."
    },
    {
      id: "shanghai-station", ko: "상하이 기차역", zh: "上海火车站", cat: "공항·역", region: "sh", district: "징안구",
      addrZh: "上海市静安区秣陵路303号", addrKo: "징안구 모링루 303호 (북쪽 관문)",
      lat: 31.2490, lng: 121.4512, en: "Shanghai Railway Station", py: "shanghai huochezhan",
      aliases: ["상해역", "상하이역", "상하이 기차역", "상하이역전", "1호선 기차역"],
      tags: ["기차", "1호선", "3호선", "4호선"],
      tip: "1·3·4호선. 남쪽 광장에 택시 승강장이 있어요. 표는 중국어 이름으로 예매하면 찾기 쉬워요."
    },
    {
      id: "shanghai-south", ko: "상하이 남역", zh: "上海南站", cat: "공항·역", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区沪闵路9001号", addrKo: "쉬후이구 후민루 9001호",
      lat: 31.1581, lng: 121.4264, en: "Shanghai South Railway Station", py: "shanghai nanzhan",
      aliases: ["상해남역", "상하이남역", "남역"],
      tags: ["기차", "1호선", "3호선", "15호선"],
      tip: "1·3·15호선. 항저우·남쪽 방면 열차가 많아요."
    },
    {
      id: "longyang", ko: "룽양루역 (마그레브)", zh: "龙阳路", cat: "공항·역", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区龙阳路2100号", addrKo: "푸둥신구 룽양루 (2·7·16·18호선·자기부상)",
      lat: 31.2036, lng: 121.5540, en: "Longyang Road Station", py: "longyanglu",
      aliases: ["용양로", "룽양루", "용양로역", "마그레브역", "자기부상", "자기부상열차", "磁浮"],
      tags: ["지하철", "마그레브", "자기부상", "2호선", "7호선"],
      tip: "푸둥공항에서 자기부상(마그레브)을 타면 여기서 내려 2호선으로 갈아타요. 공항까지 8분."
    },
    {
      id: "suzhou-station", ko: "쑤저우역", zh: "苏州站", cat: "공항·역", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市姑苏区苏站路27号", addrKo: "쑤저우시 구쑤구 쑤짠루 27호",
      lat: 31.3318, lng: 120.6063, en: "Suzhou Railway Station", py: "suzhou zhan",
      aliases: ["쑤조우역", "소주역", "수주역", "쑤저우 기차역"],
      tags: ["기차", "쑤저우", "근교"],
      tip: "상하이 훙차오역에서 약 25~30분. 쑤저우는 역에서 지하철 4호선으로 시내에 들어가요."
    },
    {
      id: "hangzhou-east", ko: "항저우 동역", zh: "杭州东站", cat: "공항·역", region: "near", district: "항저우",
      addrZh: "浙江省杭州市上城区全福桥路2号", addrKo: "항저우시 상청구 취안푸차오루 2호",
      lat: 30.2936, lng: 120.2082, en: "Hangzhou East Railway Station", py: "hangzhou dongzhan",
      aliases: ["항주동역", "항저우동역", "항주역", "항저우역"],
      tags: ["기차", "항저우", "근교"],
      tip: "상하이 훙차오역에서 약 45~60분. 1·4호선과 연결돼요."
    },

    /* 명소 */
    {
      id: "bund", ko: "와이탄", zh: "外滩", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区中山东一路", addrKo: "황푸구 중산둥이루 (강변 산책로)",
      lat: 31.2400, lng: 121.4905, en: "The Bund", py: "waitan", top: 1,
      aliases: ["외탄", "번드", "와이탄 강변", "the bund", "bund", "중산둥이루", "외탄 야경", "와이탄 야경"],
      tags: ["야경", "산책", "사진", "강변", "루자쭈이 전망"],
      tip: "해 진 뒤 강변 산책로에서 강 건너 루자쭈이 야경이 정면으로 보여요."
    },
    {
      id: "yuyuan", ko: "예원", zh: "豫园", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区福佑路168号", addrKo: "황푸구 푸요우루 168호",
      lat: 31.2272, lng: 121.4921, en: "Yu Garden", py: "yuyuan", top: 1,
      aliases: ["위위안", "유원", "예원 정원", "yu garden", "예원상가", "위위안"],
      tags: ["정원", "전통", "사진", "시장", "먹거리"],
      tip: "정원은 입장권이 필요해요. 바로 옆 예원 상가(豫园商城)와 헷갈리지 마세요."
    },
    {
      id: "yuyuan-mall", ko: "예원 상가", zh: "豫园商城", cat: "쇼핑", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区福佑路", addrKo: "황푸구 푸요우루 일대 (예원 옆)",
      lat: 31.2285, lng: 121.4868, en: "Yuyuan Bazaar", py: "yuyuan shangcheng",
      aliases: ["예원상점가", "위위안상가", "예원시장", "예원 상점가"],
      tags: ["시장", "기념품", "먹거리", "군만두", "야시장"],
      tip: "남상만두(南翔馒头店) 본점이 여기 있어요. 줄이 길면 포장 줄을 이용하세요."
    },
    {
      id: "chenghuang", ko: "성황묘", zh: "上海城隍庙", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区方浜中路249号", addrKo: "황푸구 팡방중루 249호 (예원 옆)",
      lat: 31.2279, lng: 121.4882, en: "City God Temple", py: "chenghuangmiao",
      aliases: ["성황당", "청황먀오", "성황庙", "상하이성황묘", "city god temple"],
      tags: ["사찰", "전통", "예원"],
      tip: "예원 상가 한가운데 있는 도교 사당이에요. 입장 무료인 날이 많아요."
    },
    {
      id: "peoplesq", ko: "인민광장", zh: "人民广场", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区人民大道", addrKo: "황푸구 인민대로 일대",
      lat: 31.2320, lng: 121.4737, en: "People's Square", py: "renmin guangchang", top: 1,
      aliases: ["런민광장", "인민 공원", "인민광장역", "people's square"],
      tags: ["광장", "환승", "1호선", "2호선", "8호선", "박물관"],
      tip: "1·2·8호선이 만나는 큰 환승역이 있어요. 상하이 박물관도 바로 옆이에요."
    },
    {
      id: "museum", ko: "상하이 박물관", zh: "上海博物馆", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区人民大道201号", addrKo: "황푸구 런민따다오 201호",
      lat: 31.2283, lng: 121.4756, en: "Shanghai Museum", py: "shanghai bowuguan",
      aliases: ["상해박물관", "상하이박물관", "박물관", "본관"],
      tags: ["박물관", "실내", "무료", "비 오는 날"],
      tip: "인민광장 쪽 본관이에요. 푸둥에 있는 동관(东馆)과 헷갈리지 마세요. 월요일 휴관인 경우가 많아요."
    },
    {
      id: "museum-east", ko: "상하이 박물관 동관", zh: "上海博物馆东馆", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区世纪大道1952号", addrKo: "푸둥신구 스지따다오 1952호",
      lat: 31.2221, lng: 121.5344, en: "Shanghai Museum East", py: "shanghai bowuguan dongguan",
      aliases: ["박물관 동관", "상해박물관동관", "동관"],
      tags: ["박물관", "실내", "푸둥"],
      tip: "2024년에 문 연 새 관이에요. 예약이 필요한 날이 있으니 가기 전에 확인하세요."
    },
    {
      id: "kgov", ko: "대한민국 임시정부 청사", zh: "大韩民国临时政府旧址", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区马当路306弄4号", addrKo: "황푸구 마당루 306롱 4호 (신톈디 근처)",
      lat: 31.2160, lng: 121.4762, en: "Site of the Provisional Government of Korea", py: "dahanminguo linshi zhengfu jiuzhi",
      aliases: ["임정", "임시정부", "임시정부청사", "대한민국임시정부", "한국임시정부", "마당루"],
      tags: ["역사", "한국", "신톈디"],
      tip: "신톈디 근처 주택가 골목 안에 있어요. 찾기 어려우면 '马当路'라고 물어보세요."
    },
    {
      id: "xintiandi", ko: "신톈디", zh: "新天地", cat: "쇼핑", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区马当路", addrKo: "황푸구 마당루 일대",
      lat: 31.2197, lng: 121.4750, en: "Xintiandi", py: "xintiandi", top: 1,
      aliases: ["신천지", "신티엔디", "신톈디 광장", "xintiandi", "신톈디역"],
      tags: ["카페", "식당", "쇼핑", "야경", "10호선", "13호선"],
      tip: "옛 석고문 건물을 살린 식당·카페 거리예요. 10·13호선 신톈디역."
    },
    {
      id: "tianzifang", ko: "톈쯔팡", zh: "田子坊", cat: "쇼핑", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区泰康路210弄", addrKo: "황푸구 타이캉루 210롱 일대",
      lat: 31.2097, lng: 121.4693, en: "Tianzifang", py: "tianzifang",
      aliases: ["티엔즈팡", "전자방", "톈즈팡", "tian zi fang", "타이캉루"],
      tags: ["골목", "공방", "카페", "기념품", "9호선"],
      tip: "좁은 골목에 공방과 카페가 모여 있어요. 9호선 다푸차오역에서 걸어서 5분."
    },
    {
      id: "jingan", ko: "징안쓰", zh: "静安寺", cat: "명소", region: "sh", district: "징안구",
      addrZh: "上海市静安区南京西路1686号", addrKo: "징안구 난징시루 1686호",
      lat: 31.2236, lng: 121.4450, en: "Jing'an Temple", py: "jing'ansi", top: 1,
      aliases: ["정안사", "징안사", "징안쓰역", "jingan temple", "정안사역"],
      tags: ["사찰", "도심", "2호선", "7호선", "14호선", "야경"],
      tip: "도심 한가운데 있는 금빛 사찰이에요. 2·7·14호선 징안쓰역."
    },
    {
      id: "wukang", ko: "우캉루", zh: "武康路", cat: "산책", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区武康路", addrKo: "쉬후이구 우캉루 일대",
      lat: 31.2075, lng: 121.4385, en: "Wukang Road", py: "wukang lu", top: 1,
      aliases: ["무강로", "우캉로", "우캉루 가로수길", "wukang road", "우캉 맨션"],
      tags: ["산책", "카페", "사진", "가로수길", "프랑스조계"],
      tip: "플라타너스 가로수길이에요. 우캉 맨션(武康大楼) 앞이 사진 명소예요."
    },
    {
      id: "wukang-mansion", ko: "우캉 맨션", zh: "武康大楼", cat: "산책", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区淮海中路1850号", addrKo: "쉬후이구 화이하이중루 1850호",
      lat: 31.2063, lng: 121.4337, en: "Wukang Mansion", py: "wukang dalou",
      aliases: ["우캉빌딩", "무강대루", "우캉대루", "노르망디 아파트", "우캉맨션"],
      tags: ["사진", "건축", "산책", "카페"],
      tip: "1924년 지은 납작한 배 모양 아파트예요. 길 건너에서 찍는 게 가장 예뻐요."
    },
    {
      id: "anfu", ko: "안푸루", zh: "安福路", cat: "산책", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区安福路", addrKo: "쉬후이구 안푸루 (우캉루 옆)",
      lat: 31.2172, lng: 121.4439, en: "Anfu Road", py: "anfu lu",
      aliases: ["안복로", "안푸로", "안푸루 카페거리"],
      tags: ["카페", "산책", "편집숍", "사진"],
      tip: "카페·편집숍이 몰린 짧은 거리예요. 우캉루와 이어서 걸으면 좋아요."
    },
    {
      id: "huaihai", ko: "화이하이중루", zh: "淮海中路", cat: "산책", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区淮海中路", addrKo: "황푸구 화이하이중루 (쇼핑 거리)",
      lat: 31.2271, lng: 121.4747, en: "Middle Huaihai Road", py: "huaihai zhonglu",
      aliases: ["회해로", "회해중로", "화이하이루", "회해중로 쇼핑"],
      tags: ["쇼핑", "백화점", "산책", "13호선"],
      tip: "상하이의 대표 쇼핑 거리예요. 신톈디·예원과 걸어서 이어져요."
    },
    {
      id: "taikang", ko: "타이캉루", zh: "泰康路", cat: "산책", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区泰康路", addrKo: "황푸구 타이캉루 (톈쯔팡 거리)",
      lat: 31.2103, lng: 121.4675, en: "Taikang Road", py: "taikang lu",
      aliases: ["태강로", "타이캉로", "태강로 예술거리"],
      tags: ["산책", "예술", "카페", "톈쯔팡"],
      tip: "톈쯔팡이 이 길 골목 안에 있어요. 9호선 다푸차오역."
    },
    {
      id: "sannan", ko: "쓰난궁관", zh: "思南公馆", cat: "산책", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区复兴中路517号", addrKo: "황푸구 푸싱중루 517호",
      lat: 31.2161, lng: 121.4644, en: "Sinan Mansions", py: "sinan gongguan",
      aliases: ["사남공관", "쓰난공관", "시난만션", "사남공관거리"],
      tags: ["건축", "카페", "산책", "사진", "프랑스조계"],
      tip: "옛 저택을 고친 카페·레스토랑 거리예요. 주말엔 야시장(市集)이 서기도 해요."
    },
    {
      id: "pearl", ko: "동방명주", zh: "东方明珠", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区世纪大道1号", addrKo: "푸둥신구 스지따다오 1호",
      lat: 31.2397, lng: 121.4998, en: "Oriental Pearl Tower", py: "dongfang mingzhu", top: 1,
      aliases: ["동방명주탑", "오리엔탈펄", "동방명주 타워", "oriental pearl", "루자쭈이 탑"],
      tags: ["전망대", "야경", "루자쭈이", "2호선", "사진"],
      tip: "와이탄 강 건너편 루자쭈이에 있어요. 2호선 루자쭈이역."
    },
    {
      id: "tower", ko: "상하이 타워", zh: "上海中心大厦", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区银城中路501号", addrKo: "푸둥신구 인청중루 501호",
      lat: 31.2335, lng: 121.5055, en: "Shanghai Tower", py: "shanghai zhongxin dasha", top: 1,
      aliases: ["상해타워", "상하이센터", "상하이타워 전망대", "shanghai tower", "상해중심"],
      tags: ["전망대", "루자쭈이", "야경", "실내"],
      tip: "루자쭈이에서 가장 높은 빌딩이에요. 118층 전망대는 표를 미리 사 두면 덜 기다려요."
    },
    {
      id: "swfc", ko: "상하이 세계금융센터", zh: "上海环球金融中心", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区世纪大道100号", addrKo: "푸둥신구 스지따다오 100호",
      lat: 31.2366, lng: 121.5030, en: "Shanghai World Financial Center", py: "shanghai huanqiu jinrong zhongxin",
      aliases: ["세계금융센터", "병따개빌딩", "환구금융", "swfc", "병따개"],
      tags: ["전망대", "루자쭈이", "야경"],
      tip: "꼭대기가 병따개처럼 생긴 빌딩이에요. 100층 전망대 유리바닥이 유명해요."
    },
    {
      id: "jinmao", ko: "진마오 타워", zh: "金茂大厦", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区世纪大道88号", addrKo: "푸둥신구 스지따다오 88호",
      lat: 31.2373, lng: 121.5014, en: "Jin Mao Tower", py: "jinmao dasha",
      aliases: ["금무대하", "진마오", "진마오빌딩"],
      tags: ["전망대", "루자쭈이"],
      tip: "루자쭈이 3대 빌딩 중 하나예요. 그랜드 하얏트 호텔이 안에 있어요."
    },
    {
      id: "lujiazui", ko: "루자쭈이", zh: "陆家嘴", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区陆家嘴", addrKo: "푸둥신구 루자쭈이 일대",
      lat: 31.2380, lng: 121.5020, en: "Lujiazui", py: "lujiazui", top: 1,
      aliases: ["육가취", "루쟈주이", "lujiazui", "루자쭈이역", "푸둥 금융가"],
      tags: ["고층빌딩", "야경", "전망대", "2호선"],
      tip: "고층 빌딩 숲이에요. 와이탄 맞은편이라 2호선으로 한 정거장이에요."
    },
    {
      id: "bridge", ko: "와이바이두교", zh: "外白渡桥", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区中山东一路", addrKo: "와이탄 북쪽 끝의 오래된 철교",
      lat: 31.2453, lng: 121.4857, en: "Waibaidu Bridge", py: "waibaidu qiao",
      aliases: ["외백도교", "와이바이두", "철교", "waibaidu bridge"],
      tags: ["사진", "야경", "와이탄", "다리"],
      tip: "와이탄 북쪽 끝의 오래된 철교예요. 야경 사진 찍기 좋아요."
    },
    {
      id: "bundyuan", ko: "와이탄위안", zh: "外滩源", cat: "명소", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区中山东一路", addrKo: "황푸구 쑤저우허 남쪽 강변 (와이탄 북쪽)",
      lat: 31.2444, lng: 121.4842, en: "Bund Origin", py: "waitan yuan",
      aliases: ["외탄원", "와이탄 소스", "번드 오리진"],
      tags: ["사진", "카페", "건축", "와이탄"],
      tip: "와이탄이 시작되는 지점의 옛 건물 거리예요. 사람이 와이탄보다 적어요."
    },
    {
      id: "beibund", ko: "베이와이탄", zh: "北外滩", cat: "명소", region: "sh", district: "훙커우구",
      addrZh: "上海市虹口区东大名路", addrKo: "훙커우구 둥다밍루 일대",
      lat: 31.2540, lng: 121.4948, en: "North Bund", py: "bei waitan",
      aliases: ["북외탄", "베이와이탄 강변", "북와이탄"],
      tags: ["야경", "산책", "사진", "와이탄"],
      tip: "와이탄 건너 북쪽 강변이에요. 루자쭈이 야경이 정면으로 보이고 사람이 적어요."
    },
    {
      id: "binjiang", ko: "빈장대도 (루자쭈이 강변)", zh: "滨江大道", cat: "산책", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区滨江大道", addrKo: "푸둥신구 빈장따다오 (강변 산책로)",
      lat: 31.2357, lng: 121.4949, en: "Binjiang Avenue", py: "binjiang dadao",
      aliases: ["빈강대도", "루자쭈이 강변", "푸둥 강변", "강변 산책로"],
      tags: ["산책", "야경", "와이탄 전망", "루자쭈이"],
      tip: "루자쭈이에서 와이탄 쪽을 바라보는 산책로예요. 저녁 산책에 좋아요."
    },
    {
      id: "fuxing", ko: "푸싱공원", zh: "复兴公园", cat: "산책", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区雁荡路105号", addrKo: "황푸구 옌당루 105호",
      lat: 31.2187, lng: 121.4647, en: "Fuxing Park", py: "fuxing gongyuan",
      aliases: ["복흥공원", "푸싱 공원", "프랑스공원"],
      tags: ["공원", "산책", "쉼", "프랑스조계"],
      tip: "프랑스식 정원이에요. 아침에 춤추고 운동하는 현지인을 볼 수 있어요."
    },
    {
      id: "century", ko: "스지공원 (세기공원)", zh: "世纪公园", cat: "산책", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区锦绣路1001号", addrKo: "푸둥신구 진슈루 1001호",
      lat: 31.2188, lng: 121.5486, en: "Century Park", py: "shiji gongyuan",
      aliases: ["세기공원", "스지 공원", "世纪公园"],
      tags: ["공원", "산책", "자전거", "2호선"],
      tip: "상하이에서 가장 큰 도심 공원이에요. 2호선 스지공원역."
    },
    {
      id: "natmuseum", ko: "상하이 자연박물관", zh: "上海自然博物馆", cat: "명소", region: "sh", district: "징안구",
      addrZh: "上海市静安区北京西路510号", addrKo: "징안구 베이징시루 510호",
      lat: 31.2369, lng: 121.4577, en: "Shanghai Natural History Museum", py: "shanghai ziran bowuguan",
      aliases: ["자연박물관", "상해자연박물관", "공룡 박물관"],
      tags: ["박물관", "아이", "실내", "비 오는 날", "13호선"],
      tip: "공룡 뼈와 동물 표본이 많아요. 아이와 함께라면 여기 추천. 13호선 자연박물관역."
    },
    {
      id: "science", ko: "상하이 과기관", zh: "上海科技馆", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区世纪大道2000号", addrKo: "푸둥신구 스지따다오 2000호",
      lat: 31.2206, lng: 121.5367, en: "Shanghai Science and Technology Museum", py: "shanghai kejiguan",
      aliases: ["과기관", "과학기술관", "상해과기관", "science museum"],
      tags: ["박물관", "아이", "실내", "2호선"],
      tip: "2호선 상하이과기관역 바로 앞이에요. 하루에 다 보기 힘들 만큼 커요."
    },
    {
      id: "aquarium", ko: "상하이 해양수족관", zh: "上海海洋水族馆", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区陆家嘴环路1388号", addrKo: "푸둥신구 루자쭈이환루 1388호",
      lat: 31.2427, lng: 121.4973, en: "Shanghai Ocean Aquarium", py: "shanghai haiyang shuizuguan",
      aliases: ["수족관", "아쿠아리움", "해양수족관", "동방명주 수족관"],
      tags: ["수족관", "아이", "실내", "루자쭈이", "비 오는 날"],
      tip: "동방명주 바로 옆이에요. 지하 터널 수족관이 유명해요."
    },
    {
      id: "yufo", ko: "위포쓰 (옥불사)", zh: "玉佛禅寺", cat: "명소", region: "sh", district: "푸퉈구",
      addrZh: "上海市普陀区安远路170号", addrKo: "푸퉈구 안위안루 170호",
      lat: 31.2437, lng: 121.4398, en: "Jade Buddha Temple", py: "yufo chansi",
      aliases: ["옥불사", "위포사", "위포쓰", "옥불사찰", "jade buddha temple"],
      tags: ["사찰", "전통", "실내"],
      tip: "옥으로 만든 불상 두 개가 있어요. 조용하고 사진 찍기 좋아요."
    },
    {
      id: "longhua", ko: "룽화쓰", zh: "龙华寺", cat: "명소", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区龙华路2853号", addrKo: "쉬후이구 룽화루 2853호",
      lat: 31.1768, lng: 121.4473, en: "Longhua Temple", py: "longhua si",
      aliases: ["용화사", "룽화사", "룽화사찰"],
      tags: ["사찰", "전통", "탑"],
      tip: "상하이에서 가장 오래된 사찰이에요. 옆에 탑과 공원이 있어요."
    },
    {
      id: "zoo", ko: "상하이 동물원", zh: "上海动物园", cat: "명소", region: "sh", district: "창닝구",
      addrZh: "上海市长宁区虹桥路2381号", addrKo: "창닝구 훙차오루 2381호",
      lat: 31.1951, lng: 121.3579, en: "Shanghai Zoo", py: "shanghai dongwuyuan",
      aliases: ["동물원", "상해동물원", "10호선 동물원"],
      tags: ["동물원", "아이", "10호선"],
      tip: "10호선 상하이동물원역. 훙차오공항 가는 길에 들르기 좋아요."
    },
    {
      id: "disney", ko: "상하이 디즈니랜드", zh: "上海迪士尼度假区", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区申迪西路255弄", addrKo: "푸둥신구 선디시루 255롱",
      lat: 31.1430, lng: 121.6700, en: "Shanghai Disney Resort", py: "shanghai disini", top: 1,
      aliases: ["디즈니", "디즈니랜드", "상해디즈니", "디즈니 리조트", "disneyland", "disney", "상하이디즈니랜드"],
      tags: ["테마파크", "아이", "11호선", "하루종일"],
      tip: "11호선 디즈니(迪士尼)역. 하루 종일 걸리니 문 열 때 맞춰 가는 게 좋아요."
    },
    {
      id: "disney-town", ko: "디즈니小镇 (디즈니타운)", zh: "迪士尼小镇", cat: "쇼핑", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区申迪西路255弄", addrKo: "푸둥신구 선디시루 255롱 (디즈니랜드 옆)",
      lat: 31.1463, lng: 121.6563, en: "Disneytown", py: "disini xiaozhen",
      aliases: ["디즈니타운", "디즈니 타운", "디즈니小镇", "디즈니 마을"],
      tags: ["쇼핑", "식당", "디즈니", "무료입장"],
      tip: "디즈니랜드 입장권 없이도 갈 수 있는 쇼핑·식당 거리예요. 호수 쪽 산책로가 좋아요."
    },
    {
      id: "haichang", ko: "하이창 해양공원", zh: "上海海昌海洋公园", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区南汇新城镇沪城环路", addrKo: "푸둥신구 난후이신청전 후청환루 (먼 바다 쪽)",
      lat: 30.9158, lng: 121.9005, en: "Shanghai Haichang Ocean Park", py: "shanghai haichang haiyang gongyuan",
      aliases: ["해창", "하이창", "해양공원", "바다공원"],
      tags: ["테마파크", "아이", "바다", "16호선"],
      tip: "푸둥 남쪽 끝 대형 해양 테마파크예요. 시내에서 1시간 이상 걸려요."
    },
    {
      id: "libeast", ko: "상하이 도서관 동관", zh: "上海图书馆东馆", cat: "명소", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区合欢路300号", addrKo: "푸둥신구 허환루 300호",
      lat: 31.2221, lng: 121.5426, en: "Shanghai Library East", py: "shanghai tushuguan dongguan",
      aliases: ["도서관", "상하이도서관", "도서관 동관"],
      tags: ["도서관", "실내", "무료", "사진"],
      tip: "천장이 나무 계단처럼 생긴 새 도서관이에요. 무료이고 사진 찍기 좋아요."
    },
    {
      id: "consulate", ko: "주상하이 대한민국 총영사관", zh: "大韩民国驻上海总领事馆", cat: "영사관", region: "sh", district: "창닝구",
      addrZh: "上海市长宁区万山路60号", addrKo: "창닝구 완산루 60호",
      lat: 31.204521, lng: 121.401643, en: "Consulate General of the Republic of Korea in Shanghai", py: "dahanminguo zhu shanghai zonglingshiguan",
      aliases: ["영사관", "총영사관", "한국영사관", "한국대사관", "영사관 주소", "임시여권"],
      tags: ["영사관", "여권", "긴급", "한국어"],
      tip: "평일 09:00~17:30. 여권을 잃었다면 경찰 신고 접수증(报警回执)을 가지고 가면 여행증명서를 받을 수 있어요."
    },

    /* 쇼핑 · 시장 */
    {
      id: "nanjing", ko: "난징둥루 보행가", zh: "南京路步行街", cat: "쇼핑", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区南京东路", addrKo: "인민광장에서 와이탄까지 이어지는 보행자 거리",
      lat: 31.2368, lng: 121.4795, en: "Nanjing Road Pedestrian Street", py: "nanjing donglu", top: 1,
      aliases: ["난징루", "남경로", "난징동루", "난징둥루", "남경동로", "난징루 보행가", "nanking road"],
      tags: ["쇼핑", "백화점", "야경", "2호선", "10호선"],
      tip: "인민광장에서 와이탄까지 이어지는 보행자 거리예요. 밤에 사람이 가장 많아요."
    },
    {
      id: "jingankerry", ko: "징안 자리 센터", zh: "静安嘉里中心", cat: "쇼핑", region: "sh", district: "징안구",
      addrZh: "上海市静安区南京西路1515号", addrKo: "징안구 난징시루 1515호",
      lat: 31.2248, lng: 121.4453, en: "Jing An Kerry Centre", py: "jing'an jiali zhongxin",
      aliases: ["정안가리", "징안자리", "자리센터", "케리센터"],
      tags: ["쇼핑몰", "식당", "카페", "2호선"],
      tip: "징안쓰 바로 옆 쇼핑몰이에요. 지하 식당가가 깔끔해요."
    },
    {
      id: "ganghui", ko: "강후이 헝룽 플라자", zh: "港汇恒隆广场", cat: "쇼핑", region: "sh", district: "쉬후이구",
      addrZh: "上海市徐汇区虹桥路1号", addrKo: "쉬후이구 훙차오루 1호 (쉬자후이역)",
      lat: 31.1962, lng: 121.4331, en: "Grand Gateway 66", py: "ganghui henglong guangchang",
      aliases: ["항회항륭", "강후이", "그랜드게이트웨이", "쉬자후이 쇼핑몰"],
      tags: ["쇼핑몰", "1호선", "9호선", "11호선", "쉬자후이"],
      tip: "쉬자후이역과 바로 연결돼요. 비 오는 날 쇼핑하기 좋아요."
    },
    {
      id: "jiuguang", ko: "지우광 백화점", zh: "上海久光百货", cat: "쇼핑", region: "sh", district: "징안구",
      addrZh: "上海市静安区南京西路1618号", addrKo: "징안구 난징시루 1618호 (징안쓰역)",
      lat: 31.2258, lng: 121.4411, en: "Sogo / Jiu Guang Department Store", py: "shanghai jiuguang baihuo",
      aliases: ["구광백화점", "주광백화점", "지우광", "소고"],
      tags: ["백화점", "식품관", "2호선", "7호선"],
      tip: "지하 식품관(델리)이 유명해요. 한국 과자·라면도 조금 있어요."
    },
    {
      id: "dayuecheng", ko: "다웨청", zh: "大悦城", cat: "쇼핑", region: "sh", district: "징안구",
      addrZh: "上海市静安区西藏北路166号", addrKo: "징안구 시짱베이루 166호",
      lat: 31.2460, lng: 121.4675, en: "Joy City", py: "dayuecheng",
      aliases: ["대열성", "다웨성", "조이시티", "대열성 쇼핑몰"],
      tags: ["쇼핑몰", "회전목마", "8호선", "12호선"],
      tip: "옥상 회전목마와 미끄럼틀(대관람차)이 있는 쇼핑몰이에요. 8·12호선 취푸산루역."
    },
    {
      id: "qiantan", ko: "첸탄 타이구리", zh: "前滩太古里", cat: "쇼핑", region: "sh", district: "푸둥신구",
      addrZh: "上海市浦东新区东育路500弄", addrKo: "푸둥신구 둥위루 500롱 (첸탄)",
      lat: 31.1550, lng: 121.4770, en: "Taikoo Li Qiantan", py: "qiantan taiguli",
      aliases: ["전탄태고리", "타이쿨리", "태고리", "첸탄"],
      tags: ["쇼핑몰", "야외", "카페", "6호선", "8호선", "11호선"],
      tip: "야외형 럭셔리 쇼핑몰이에요. 6·8·11호선 둥팡티위역 근처."
    },

    /* 먹거리 거리 */
    {
      id: "huanghe", ko: "황허루 먹자골목", zh: "黄河路", cat: "먹거리", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区黄河路", addrKo: "황푸구 황허루 (인민광장·난징둥루 근처)",
      lat: 31.2351, lng: 121.4672, en: "Huanghe Road Food Street", py: "huanghelu",
      aliases: ["황하로", "황허로", "황허루", "먹자골목"],
      tags: ["맛집", "야식", "군만두", "간식"],
      tip: "영화 《파과》 배경으로 유명해진 먹자골목이에요. 밤에 간식 사 먹기 좋아요."
    },
    {
      id: "wujiang", ko: "우장루 먹자거리", zh: "吴江路", cat: "먹거리", region: "sh", district: "징안구",
      addrZh: "上海市静安区吴江路", addrKo: "징안구 우장루 (난징시루역 옆)",
      lat: 31.2324, lng: 121.4585, en: "Wujiang Road Food Street", py: "wujianglu",
      aliases: ["오강로", "우장루", "오강로 먹자골목"],
      tags: ["맛집", "간식", "2호선", "12호선", "13호선"],
      tip: "난징시루역 바로 옆 먹자거리예요. 군만두·꼬치·디저트가 많아요."
    },
    {
      id: "yunnan", ko: "윈난난루 먹자거리", zh: "云南南路", cat: "먹거리", region: "sh", district: "황푸구",
      addrZh: "上海市黄浦区云南南路", addrKo: "황푸구 윈난난루 (다스제 근처)",
      lat: 31.2295, lng: 121.4775, en: "Yunnan South Road Food Street", py: "yunnan nanlu",
      aliases: ["운남남로", "윈난루", "원난난루", "다스제 먹자골목"],
      tags: ["맛집", "상하이 음식", "간식", "8호선", "14호선"],
      tip: "상하이 전통 간식(小笼包·生煎·훈툰) 노포가 모여 있어요. 관광객이 적어요."
    },
    {
      id: "qibao", ko: "치바오 라오제", zh: "七宝老街", cat: "먹거리", region: "sh", district: "민항구",
      addrZh: "上海市闵行区七宝老街", addrKo: "민항구 치바오 라오제 (옛 거리)",
      lat: 31.1559, lng: 121.3478, en: "Qibao Old Street", py: "qibao laojie",
      aliases: ["치바오", "칠보", "칠보노가", "치바오 노가", "치바오고진"],
      tags: ["옛거리", "간식", "9호선", "근교", "먹거리"],
      tip: "9호선 치바오역에서 걸어서 10분. 반나절이면 충분한 옛 거리예요."
    },
    {
      id: "zhujiajiao", ko: "주자자오 수향", zh: "朱家角古镇", cat: "명소", region: "near", district: "칭푸구",
      addrZh: "上海市青浦区朱家角镇", addrKo: "칭푸구 주자자오진 (상하이 서쪽 수향 마을)",
      lat: 31.1164, lng: 121.0492, en: "Zhujiajiao Water Town", py: "zhujiajiao guzhen",
      aliases: ["주가각", "주자자오", "주자지아오", "수향마을", "상하이 근교 수향"],
      tags: ["수향", "근교", "당일치기", "17호선", "사진"],
      tip: "17호선 주자자오역에서 버스로 5분. 배 타고 골목 걷는 반나절 코스예요."
    },

    /* 근교 · 다른 도시 */
    {
      id: "wuzhen", ko: "우전 (서책)", zh: "乌镇西栅", cat: "명소", region: "near", district: "자싱",
      addrZh: "浙江省嘉兴市桐乡市乌镇镇", addrKo: "저장성 자싱시 퉁샹시 우전진",
      lat: 30.7570, lng: 120.4791, en: "Wuzhen Xizha", py: "wuzhen xizha",
      aliases: ["오진", "우전", "우전서책", "우전 서책", "wuzhen", "오진서책"],
      tags: ["수향", "근교", "1박추천", "야경", "사진"],
      tip: "밤 조명이 유명한 수향 마을이에요. 상하이에서 차로 1시간 30분, 1박을 추천해요."
    },
    {
      id: "xitang", ko: "시탕", zh: "西塘古镇", cat: "명소", region: "near", district: "자싱",
      addrZh: "浙江省嘉兴市嘉善县西塘镇", addrKo: "저장성 자싱시 자산현 시탕진",
      lat: 30.9461, lng: 120.8842, en: "Xitang Water Town", py: "xitang guzhen",
      aliases: ["서당", "시탕", "시탕고진", "xitang"],
      tags: ["수향", "근교", "야경", "당일치기"],
      tip: "지붕 있는 골목(랑棚)이 유명해요. 상하이에서 차로 약 1시간 30분."
    },
    {
      id: "tongli", ko: "퉁리", zh: "同里古镇", cat: "명소", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市吴江区同里镇", addrKo: "장쑤성 쑤저우시 우장구 퉁리진",
      lat: 31.1592, lng: 120.7140, en: "Tongli Water Town", py: "tongli guzhen",
      aliases: ["동리", "퉁리", "동리고진", "tongli"],
      tags: ["수향", "근교", "당일치기", "쑤저우"],
      tip: "쑤저우 지하철 4호선으로 접근할 수 있는 수향이에요. 쑤저우와 함께 묶기 좋아요."
    },
    {
      id: "zhouzhuang", ko: "저우좡", zh: "周庄古镇", cat: "명소", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市昆山市周庄镇", addrKo: "장쑤성 쑤저우시 쿤산시 저우좡진",
      lat: 31.1151, lng: 120.8459, en: "Zhouzhuang Water Town", py: "zhouzhuang guzhen",
      aliases: ["주장", "저우좡", "주장고진", "zhouzhuang"],
      tags: ["수향", "근교", "당일치기", "사진"],
      tip: "가장 유명한 수향 마을이에요. 주말엔 사람이 아주 많아요."
    },
    {
      id: "nanxun", ko: "난쉰", zh: "南浔古镇", cat: "명소", region: "near", district: "후저우",
      addrZh: "浙江省湖州市南浔区南浔镇", addrKo: "저장성 후저우시 난쉰구 난쉰진",
      lat: 30.8719, lng: 120.4240, en: "Nanxun Water Town", py: "nanxun guzhen",
      aliases: ["남심", "난쉰", "남심고진", "nanxun"],
      tags: ["수향", "근교", "한적", "당일치기"],
      tip: "수향 중에서도 사람이 적고 조용해요. 서양식 저택이 남아 있어요."
    },
    {
      id: "suzhou-museum", ko: "쑤저우 박물관", zh: "苏州博物馆", cat: "명소", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市姑苏区东北街204号", addrKo: "쑤저우시 구쑤구 둥베이제 204호",
      lat: 31.3253, lng: 120.6236, en: "Suzhou Museum", py: "suzhou bowuguan",
      aliases: ["소주박물관", "쑤저우박물관", "베이위밍 박물관"],
      tags: ["박물관", "쑤저우", "근교", "무료"],
      tip: "건축가 I.M. 페이가 설계한 새 관이에요. 무료지만 예약이 필요해요."
    },
    {
      id: "zhuozhengyuan", ko: "줘정위안 (졸정원)", zh: "拙政园", cat: "명소", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市姑苏区东北街178号", addrKo: "쑤저우시 구쑤구 둥베이제 178호",
      lat: 31.3264, lng: 120.6247, en: "Humble Administrator's Garden", py: "zhuozheng yuan",
      aliases: ["졸정원", "줘정원", "쑤저우 정원", "중국 4대 정원"],
      tags: ["정원", "쑤저우", "근교", "사진"],
      tip: "쑤저우 대표 정원이에요. 쑤저우 박물관과 걸어서 3분."
    },
    {
      id: "pingjiang", ko: "핑장루", zh: "平江路", cat: "산책", region: "near", district: "쑤저우",
      addrZh: "江苏省苏州市姑苏区平江路", addrKo: "쑤저우시 구쑤구 핑장루 (운하 옛 거리)",
      lat: 31.3175, lng: 120.6280, en: "Pingjiang Road", py: "pingjiang lu",
      aliases: ["평강로", "핑장루", "쑤저우 옛거리", "평강로 운하"],
      tags: ["옛거리", "운하", "쑤저우", "산책", "카페"],
      tip: "운하를 따라 이어진 옛 거리예요. 저녁 조명이 예뻐요."
    },
    {
      id: "westlake", ko: "시후 (서호)", zh: "西湖", cat: "산책", region: "near", district: "항저우",
      addrZh: "浙江省杭州市西湖区", addrKo: "항저우시 시후구 (호수 주변 산책로)",
      lat: 30.2460, lng: 120.1431, en: "West Lake", py: "xihu",
      aliases: ["서호", "시후", "항저우 서호", "west lake", "쑤디"],
      tags: ["호수", "항저우", "근교", "산책", "1박추천"],
      tip: "쑤디(苏堤) 산책로가 유명해요. 항저우 동역에서 지하철로 20분."
    },
    {
      id: "lingyin", ko: "링인쓰", zh: "灵隐寺", cat: "명소", region: "near", district: "항저우",
      addrZh: "浙江省杭州市西湖区法云弄1号", addrKo: "항저우시 시후구 파윈농 1호",
      lat: 30.2428, lng: 120.0968, en: "Lingyin Temple", py: "lingyin si",
      aliases: ["영은사", "링인사", "링인쓰", "항저우 사찰"],
      tags: ["사찰", "항저우", "근교", "산"],
      tip: "항저우에서 가장 유명한 사찰이에요. 서호에서 버스로 20분."
    },
    {
      id: "hefang", ko: "허팡제", zh: "河坊街", cat: "산책", region: "near", district: "항저우",
      addrZh: "浙江省杭州市上城区河坊街", addrKo: "항저우시 상청구 허팡제 (옛 거리)",
      lat: 30.2424, lng: 120.1679, en: "Hefang Street", py: "hefang jie",
      aliases: ["하방가", "허팡제", "항저우 옛거리", "하방제"],
      tags: ["옛거리", "간식", "항저우", "기념품"],
      tip: "항저우 전통 간식·기념품 거리예요. 서호 남쪽 끝과 가까워요."
    }
  ],

  /* ── 먹거리 · 카페 (이름으로 찾기 · 주변에서 찾기) ───────── */
  foods: [
    { id: "f-dintaifeng", ko: "딘타이펑", zh: "鼎泰丰", kind: "딤섬", tip: "샤오룽바오·볶음밥. 지점이 많아요.", aliases: ["딘타이펑", "딘타이퐁", "din tai fung", "딩타이펑"], tags: ["딤섬", "만두", "샤오룽바오"] },
    { id: "f-nanxiang", ko: "난샹 만터우", zh: "南翔馒头", kind: "샤오룽바오", tip: "예원 본점이 유명해요. 줄이 길어요.", aliases: ["난샹만두", "남상만두", "난샹만터우", "남상만투"], tags: ["샤오룽바오", "예원", "만두"] },
    { id: "f-xiaoyang", ko: "샤오양 성젠", zh: "小杨生煎", kind: "군만두", tip: "성젠바오(군만두). 육즙이 뜨거워요.", aliases: ["샤오양성젠", "소양생전", "양성젠", "성젠", "생전", "군만두"], tags: ["군만두", "성젠바오", "간식"] },
    { id: "f-dahuchun", ko: "다후춘", zh: "大壶春", kind: "성젠바오 노포", tip: "", aliases: ["다후춘", "대호춘"], tags: ["군만두", "노포"] },
    { id: "f-wangzisha", ko: "왕자사", zh: "王家沙", kind: "상하이 간식", tip: "새우 훈툰·국수.", aliases: ["왕자사", "왕가사"], tags: ["훈툰", "국수", "간식"] },
    { id: "f-luibolang", ko: "뤼보랑", zh: "绿波廊", kind: "상하이 요리", tip: "예원 안에 있어요.", aliases: ["뤼보랑", "녹파랑"], tags: ["상하이음식", "예원"] },
    { id: "f-haidilao", ko: "하이디라오", zh: "海底捞", kind: "훠궈", tip: "한국어 메뉴판이 있는 지점이 많아요.", aliases: ["하이디라오", "해저로", "하이디라오 훠궈", "haidilao"], tags: ["훠궈", "매운", "한국어메뉴"] },
    { id: "f-xiaolongkan", ko: "샤오룽칸", zh: "小龙坎", kind: "쓰촨 훠궈", tip: "매워요.", aliases: ["샤오룽칸", "소룡간"], tags: ["훠궈", "매운"] },
    { id: "f-taier", ko: "타이얼", zh: "太二酸菜鱼", kind: "생선탕", tip: "4인 이상은 안 받는 지점이 있어요.", aliases: ["타이얼", "태이", "쏸차이위"], tags: ["생선", "매운"] },
    { id: "f-waipojia", ko: "와이포자", zh: "外婆家", kind: "항저우 가정식", tip: "가격이 저렴해요.", aliases: ["와이포자", "외파가"], tags: ["가정식", "저렴"] },
    { id: "f-nanjingdapaidang", ko: "난징 다파이당", zh: "南京大牌档", kind: "난징 요리", tip: "오리 선지탕.", aliases: ["난징다파이당", "남경대패당"], tags: ["난징", "오리"] },
    { id: "f-hefulaomian", ko: "허푸 라오몐", zh: "和府捞面", kind: "국수", tip: "", aliases: ["허푸라오몐", "화부로면"], tags: ["국수"] },
    { id: "f-starbucks", ko: "스타벅스", zh: "星巴克", kind: "카페", tip: "영어 주문이 돼요.", aliases: ["스벅", "스타벅스", "starbucks", "성파극"], tags: ["카페", "커피"] },
    { id: "f-luckin", ko: "루이싱 커피", zh: "瑞幸", kind: "카페", tip: "앱 주문 위주라 매장이 작아요.", aliases: ["루이싱", "서행", "luckin"], tags: ["카페", "커피", "저렴"] },
    { id: "f-manner", ko: "매너 커피", zh: "Manner", kind: "카페", tip: "상하이 출신 커피 체인이에요.", aliases: ["매너", "매너커피", "manner coffee"], tags: ["카페", "커피"] },
    { id: "f-arabica", ko: "%아라비카", zh: "%Arabica", kind: "스페셜티 카페", tip: "우캉루·와이탄 지점이 유명해요.", aliases: ["아라비카", "아라비카 커피", "%arabica"], tags: ["카페", "커피", "사진"] },
    { id: "f-heytea", ko: "시차 (희차)", zh: "喜茶", kind: "버블티", tip: "모바일 주문이 빨라요.", aliases: ["시차", "희차", "heytea", "하이차"], tags: ["버블티", "차", "디저트"] },
    { id: "f-shakeshack", ko: "미쉐이크쉑", zh: "Shake Shack", kind: "버거", tip: "신톈디·징안 지점이 있어요.", aliases: ["쉑쉑", "쉐이크쉑", "shake shack"], tags: ["버거", "패스트푸드"] },
    { id: "f-papajohns", ko: "파파존스", zh: "棒约翰", kind: "피자", tip: "", aliases: ["파파존스", "papa johns"], tags: ["피자"] },
    { id: "f-mcdonalds", ko: "맥도날드", zh: "麦当劳", kind: "패스트푸드", tip: "키오스크에 영어 메뉴가 있어요.", aliases: ["맥날", "맥도날드", "mcdonalds"], tags: ["패스트푸드", "버거"] },
    { id: "f-kfc", ko: "KFC", zh: "肯德基", kind: "패스트푸드", tip: "중국 KFC는 치킨버거 종류가 많아요.", aliases: ["케이에프씨", "kfc", "肯德基"], tags: ["패스트푸드", "치킨"] },
    { id: "f-hotpot", ko: "훠궈", zh: "火锅", kind: "음식 종류", tip: "고기·채소를 끓여 먹는 냄비 요리예요.", aliases: ["훠궈", "hotpot", "火鍋"], tags: ["훠궈", "음식종류"] },
    { id: "f-xiaolongbao", ko: "샤오룽바오", zh: "小笼包", kind: "음식 종류", tip: "육즙이 든 작은 찐만두예요.", aliases: ["샤오룽바오", "소룡포", "샤오롱바오", "xiaolongbao"], tags: ["만두", "딤섬"] },
    { id: "f-shengjianbao", ko: "성젠바오", zh: "生煎包", kind: "음식 종류", tip: "바닥을 바삭하게 지진 군만두예요.", aliases: ["성젠바오", "생전포", "shengjian"], tags: ["군만두", "간식"] },
    { id: "f-wonton", ko: "훈툰", zh: "馄饨", kind: "음식 종류", tip: "얇은 피 완탕 수프예요.", aliases: ["훈툰", "완탕", "wonton"], tags: ["국수", "수프"] },
    { id: "f-malatang", ko: "마라탕", zh: "麻辣烫", kind: "음식 종류", tip: "재료를 골라 무게로 계산해요.", aliases: ["마라탕", "마라탕집", "malatang"], tags: ["매운", "국물"] },
    { id: "f-chaofan", ko: "볶음밥", zh: "炒饭", kind: "음식 종류", tip: "어디서나 맛이 무난해요.", aliases: ["볶음밥", "차오판", "fried rice"], tags: ["밥"] },
    { id: "f-noodle", ko: "국수", zh: "面", kind: "음식 종류", tip: "탕면(汤面)·비빔면(拌面) 중에 고르세요.", aliases: ["국수", "면", "미엔", "noodle"], tags: ["국수"] }
  ],

  /* ── 지역 (검색·추천용) ───────────────────────────────── */
  areas: [
    { ko: "푸둥신구", zh: "浦东新区", lat: 31.2210, lng: 121.5440, aliases: ["푸둥", "푸동", "포동", "pudong", "푸시 동쪽"], tags: ["지역"] },
    { ko: "황푸구", zh: "黄浦区", lat: 31.2310, lng: 121.4840, aliases: ["황푸", "황포", "huangpu", "시내 중심"], tags: ["지역"] },
    { ko: "징안구", zh: "静安区", lat: 31.2290, lng: 121.4480, aliases: ["징안", "정안", "jingan"], tags: ["지역"] },
    { ko: "쉬후이구", zh: "徐汇区", lat: 31.1880, lng: 121.4370, aliases: ["쉬후이", "서회", "xuhui", "쉬자후이 근처"], tags: ["지역"] },
    { ko: "창닝구", zh: "长宁区", lat: 31.2200, lng: 121.4240, aliases: ["창닝", "장녕", "changning"], tags: ["지역"] },
    { ko: "훙커우구", zh: "虹口区", lat: 31.2640, lng: 121.5050, aliases: ["훙커우", "홍커우", "hongkou"], tags: ["지역"] },
    { ko: "푸퉈구", zh: "普陀区", lat: 31.2500, lng: 121.3970, aliases: ["푸퉈", "보타", "putuo"], tags: ["지역"] },
    { ko: "양푸구", zh: "杨浦区", lat: 31.2600, lng: 121.5260, aliases: ["양푸", "양포", "yangpu"], tags: ["지역"] },
    { ko: "민항구", zh: "闵行区", lat: 31.1130, lng: 121.3810, aliases: ["민항", "minhang"], tags: ["지역"] },
    { ko: "칭푸구", zh: "青浦区", lat: 31.1500, lng: 121.1240, aliases: ["칭푸", "청포", "qingpu"], tags: ["지역"] },
    { ko: "쑹장구", zh: "松江区", lat: 31.0300, lng: 121.2270, aliases: ["쑹장", "송강", "songjiang"], tags: ["지역"] },
    { ko: "자딩구", zh: "嘉定区", lat: 31.3750, lng: 121.2650, aliases: ["자딩", "가정", "jiading"], tags: ["지역"] },
    { ko: "와이탄", zh: "外滩", lat: 31.2400, lng: 121.4905, aliases: ["외탄", "bund", "와이탄 일대"], tags: ["지역"] },
    { ko: "루자쭈이", zh: "陆家嘴", lat: 31.2380, lng: 121.5020, aliases: ["육가취", "lujiazui"], tags: ["지역"] },
    { ko: "신톈디", zh: "新天地", lat: 31.2197, lng: 121.4750, aliases: ["신천지", "xintiandi"], tags: ["지역"] },
    { ko: "프랑스 조계", zh: "法租界", lat: 31.2130, lng: 121.4560, aliases: ["프랑스조계", "구 프랑스 조계", "former french concession", "전조계", "프조"], tags: ["지역", "산책"] },
    { ko: "쑤저우", zh: "苏州", lat: 31.3000, lng: 120.6100, aliases: ["소주", "수주", "suzhou", "쑤조우"], tags: ["지역", "근교"] },
    { ko: "항저우", zh: "杭州", lat: 30.2500, lng: 120.1650, aliases: ["항주", "hangzhou"], tags: ["지역", "근교"] },
    { ko: "우전", zh: "乌镇", lat: 30.7570, lng: 120.4791, aliases: ["오진", "wuzhen"], tags: ["지역", "근교"] },
    { ko: "자싱", zh: "嘉兴", lat: 30.7460, lng: 120.7550, aliases: ["자싱", "가흥", "jiaxing"], tags: ["지역", "근교"] },
    { ko: "저장성", zh: "浙江省", lat: 30.2600, lng: 120.1500, aliases: ["저장", "절강", "zhejiang"], tags: ["지역"] },
    { ko: "장쑤성", zh: "江苏省", lat: 31.3000, lng: 120.6100, aliases: ["장쑤", "강소", "jiangsu"], tags: ["지역"] },
    { ko: "디즈니랜드", zh: "迪士尼", lat: 31.1430, lng: 121.6700, aliases: ["디즈니", "disney"], tags: ["지역"] },
    { ko: "인민광장", zh: "人民广场", lat: 31.2320, lng: 121.4737, aliases: ["인민광장", "people's square"], tags: ["지역"] }
  ],

  /* ── 긴급 연락처 ─────────────────────────────────────── */
  emergency: {
    hotlines: [
      { id: "police", ko: "경찰 (공안)", number: "110", note: "도난·분실·사기·교통사고 신고" },
      { id: "ambulance", ko: "구급차 (응급)", number: "120", note: "의식이 없거나 크게 다쳤을 때" },
      { id: "fire", ko: "화재 · 구조", number: "119", note: "불·연기·갇힌 사람" },
      { id: "traffic", ko: "교통사고", number: "122", note: "차량 사고 신고" }
    ],
    support: [
      { id: "consulate", ko: "주상하이 대한민국 총영사관", number: "+86-21-6295-5000", note: "평일 09:00~17:30 · 여권·사건사고 상담" },
      { id: "consulate-duty", ko: "총영사관 긴급 당직 (24시간)", number: "+86-138-1650-9503", note: "공관 근무시간 밖 · 사망·체포·실종 등 긴급 상황" },
      { id: "mofa", ko: "외교부 영사안전콜센터 (24시간)", number: "+82-2-3210-0404", note: "한국에서 24시간 영사 도움" }
    ],
    guides: [
      {
        id: "passport", title: "여권을 잃어버렸어요",
        steps: [
          "가까운 파출소(派出所)에 가서 분실 신고를 하고 报警回执(신고 접수증)을 받으세요.",
          "여권 사본(휴대폰 사진 가능)·여권용 사진 2장·신고 접수증을 챙겨 주상하이 총영사관으로 가세요. (평일 09:00~17:30)",
          "여행증명서(귀국용)를 만들면 공항에서 탑승할 수 있어요. 항공사에 미리 알려 두면 좋아요.",
          "현금은 조금만 들고 다니고, 여권과 따로 보관하세요."
        ]
      },
      {
        id: "theft", title: "도난 · 사기를 당했어요",
        steps: [
          "110(경찰)에 신고하고 报警回执을 받으세요. 호텔 프런트에 먼저 알리면 통역을 도와줘요.",
          "카드를 잃었다면 앱·은행 콜센터로 즉시 정지하세요. (해외 결제 정지 요청)",
          "여권까지 잃었다면 위의 '여권 분실' 순서로 진행하세요.",
          "택시를 탔다면 영수증의 차량번호를 보관하세요. 호출 앱 기록으로도 찾을 수 있어요."
        ]
      },
      {
        id: "medical", title: "갑자기 아파요 · 다쳤어요",
        steps: [
          "숨쉬기 힘들거나 의식이 없으면 120(구급차)에 전화하고, 호텔 이름과 주소를 중국어로 보여 주세요.",
          "여권·보험증·카드를 챙겨 가세요. 응급실은 진료비를 먼저 받고 보험 청구용 영수증을 줘요.",
          "한국어 통역이 필요하면 아래 병원 목록에서 '한국어'가 되는 곳을 고르세요.",
          "가벼운 증상이면 호텔 프런트에 약국(药店) 위치를 물어보는 게 가장 빨라요."
        ]
      },
      {
        id: "lost", title: "물건을 두고 내렸어요",
        steps: [
          "택시 영수증의 차량번호·시간을 확인하고 호출 앱(디디)의 '분실물' 메뉴에서 찾아보세요.",
          "지하철이면 역무실(客服中心)에 말하면 유실물 센터로 연결해 줘요.",
          "호텔 프런트에 부탁하면 경찰 신고와 통역을 도와주는 경우가 많아요."
        ]
      },
      {
        id: "traffic", title: "교통사고가 났어요",
        steps: [
          "다친 사람이 있으면 120, 차량 사고는 122에 신고하세요.",
          "차량 번호·현장 사진·상대 연락처를 남기고, 렌터카라면 업체에 바로 연락하세요.",
          "보험 처리를 위해 경찰 확인서(사고 접수증)를 받아 두세요."
        ]
      }
    ]
  },

  /* ── 외국인 진료가 되는 병원 (좌표는 GCJ-02) ─────────────── */
  hospitals: [
    {
      id: "huashan", ko: "화산병원 국제의료센터", zh: "复旦大学附属华山医院国际医疗中心",
      short: "화산병원 국제의료센터", district: "징안구",
      addrKo: "징안구 우루무치중로 12호 · 화산병원 1호관 8층",
      addrZh: "上海市静安区乌鲁木齐中路12号",
      phone: "+86-21-6248-3986", emergencyPhone: "",
      langs: "한국어 · 영어", deps: ["신경과", "피부과", "종합", "24시간 응급"],
      note: "신경과·피부과가 유명한 3차 병원. 1호관 8층 국제의료센터에서 한국어 통역을 도와줘요.",
      lat: 31.216713, lng: 121.443457, cs: "gcj"
    },
    {
      id: "ruijin", ko: "루이진병원 국제의료부", zh: "上海交通大学医学院附属瑞金医院国际医疗部",
      short: "루이진병원 국제의료부", district: "황푸구",
      addrKo: "황푸구 루이진얼로 197호 · 10호관 1층(지하 1층 접수)",
      addrZh: "上海市黄浦区瑞金二路197号",
      phone: "+86-21-6467-8970", emergencyPhone: "",
      langs: "한국어 · 영어", deps: ["내과", "외과", "화상", "종합", "응급"],
      note: "큰 종합병원(3차). 국제의료부는 10호관 1층이고, 접수는 지하 1층에서 해요.",
      lat: 31.211761, lng: 121.467617, cs: "gcj"
    },
    {
      id: "ufh-changning", ko: "유나이티드 패밀리 병원 (창닝)", zh: "上海和睦家医院(长宁院区)",
      short: "유나이티드 창닝", district: "창닝구",
      addrKo: "창닝구 핑탕루 699호",
      addrZh: "上海市长宁区平塘路699号",
      phone: "+86-21-2216-3999", emergencyPhone: "+86-21-2216-3999",
      langs: "한국어 · 영어", deps: ["사립 종합", "소아과", "산부인과", "외상", "24시간 응급실"],
      note: "외국인 가족이 많이 가는 사립 병원. 응급실이 24시간이고 한국어 통역이 있어요.",
      lat: 31.206590, lng: 121.364921, cs: "gcj"
    },
    {
      id: "ufh-pudong", ko: "유나이티드 패밀리 병원 (푸둥)", zh: "上海和睦家医院(浦东院区)",
      short: "유나이티드 푸둥", district: "푸둥신구",
      addrKo: "푸둥신구 신진차오로 1598호 (진차오)",
      addrZh: "上海市浦东新区新金桥路1598号",
      phone: "+86-21-3886-2999", emergencyPhone: "+86-21-3886-2999",
      langs: "한국어 · 영어", deps: ["사립 종합", "24시간 응급실", "소아과"],
      note: "푸둥·진차오 쪽 사립 종합병원. 응급실 24시간, 한국어 통역 가능.",
      lat: 31.257636, lng: 121.619392, cs: "gcj"
    },
    {
      id: "jiahui", ko: "자후이 국제병원", zh: "上海嘉会国际医院",
      short: "자후이 국제병원", district: "쉬후이구",
      addrKo: "쉬후이구 구이핑루 689호",
      addrZh: "上海市徐汇区桂平路689号",
      phone: "+86-400-868-3000", emergencyPhone: "+86-400-868-3000",
      langs: "한국어 · 영어", deps: ["24시간 외국인 종합", "내과", "외과", "소아", "응급"],
      note: "미국식 국제병원. 예약 없이 응급실 이용 가능하고 보험 직불이 돼요.",
      lat: 31.175458, lng: 121.400353, cs: "gcj"
    },
    {
      id: "dongfang", ko: "둥팡병원 특진부 (루자쭈이)", zh: "同济大学附属东方医院特诊部",
      short: "둥팡병원 특진부", district: "푸둥신구",
      addrKo: "푸둥신구 지모로 150호 · 특진부",
      addrZh: "上海市浦东新区即墨路150号",
      phone: "+86-21-5882-2171", emergencyPhone: "",
      langs: "한국어 · 영어", deps: ["심혈관", "외상", "종합", "응급"],
      note: "루자쭈이·와이탄 건너편에서 가장 가까운 큰 병원. 야간 특진부 운영.",
      lat: 31.237613, lng: 121.512287, cs: "gcj"
    },
    {
      id: "huadong", ko: "화동병원 특수의료부", zh: "复旦大学附属华东医院特需医疗部",
      short: "화동병원 특수의료부", district: "징안구",
      addrKo: "징안구 옌안시로 221호",
      addrZh: "上海市静安区延安西路221号",
      phone: "+86-21-6248-3180", emergencyPhone: "",
      langs: "영어 · 일본어", deps: ["24시간 내과", "종합", "응급"],
      note: "징안쓰·난징시루 근처. 특수의료부에서 영어·일본어 응대가 돼요.",
      lat: 31.218317, lng: 121.441656, cs: "gcj"
    }
  ],

  /* ── 회화 (택시 기사에게 보여 줄 문장 위주) ──────────────── */
  phrases: [
    { cat: "택시·이동", ko: "여기로 가 주세요", zh: "请带我去这里。", py: "Qǐng dài wǒ qù zhèlǐ.", kr: "칭 따이 워 취 쩌리" },
    { cat: "택시·이동", ko: "이 주소로 가 주세요", zh: "请到这个地址。", py: "Qǐng dào zhège dìzhǐ.", kr: "칭 따오 쩌거 띠즈" },
    { cat: "택시·이동", ko: "미터기 켜 주세요", zh: "请打表。", py: "Qǐng dǎ biǎo.", kr: "칭 다 비아오" },
    { cat: "택시·이동", ko: "영수증 주세요", zh: "请给我发票。", py: "Qǐng gěi wǒ fāpiào.", kr: "칭 게이 워 파피아오" },
    { cat: "택시·이동", ko: "여기서 세워 주세요", zh: "请在这里停车。", py: "Qǐng zài zhèlǐ tíng chē.", kr: "칭 짜이 쩌리 팅처" },
    { cat: "택시·이동", ko: "얼마예요?", zh: "多少钱？", py: "Duōshǎo qián?", kr: "뚜어샤오 치엔?" },
    { cat: "택시·이동", ko: "조금 천천히 가 주세요", zh: "请开慢一点。", py: "Qǐng kāi màn yīdiǎn.", kr: "칭 카이 만 이디엔" },
    { cat: "택시·이동", ko: "도착하면 알려 주세요", zh: "到了请告诉我。", py: "Dàole qǐng gàosù wǒ.", kr: "따오러 칭 까오쑤 워" },
    { cat: "택시·이동", ko: "훙차오 기차역으로 가 주세요", zh: "请去虹桥火车站。", py: "Qǐng qù Hóngqiáo huǒchēzhàn.", kr: "칭 취 홍치아오 훠처짠" },
    { cat: "호텔", ko: "체크인하려고 합니다", zh: "我要办入住。", py: "Wǒ yào bàn rùzhù.", kr: "워 야오 빤 루주" },
    { cat: "호텔", ko: "짐을 맡길 수 있나요?", zh: "可以寄存行李吗？", py: "Kěyǐ jìcún xínglǐ ma?", kr: "커이 지춘 싱리 마?" },
    { cat: "호텔", ko: "와이파이 비밀번호가 뭐예요?", zh: "无线网密码是多少？", py: "Wúxiànwǎng mìmǎ shì duōshǎo?", kr: "우시엔왕 미마 스 뚜어샤오?" },
    { cat: "호텔", ko: "택시 좀 불러 주세요", zh: "请帮我叫一辆出租车。", py: "Qǐng bāng wǒ jiào yí liàng chūzūchē.", kr: "칭 빵 워 지아오 이 량 추쭈처" },
    { cat: "식당", ko: "이거 주세요", zh: "我要这个。", py: "Wǒ yào zhège.", kr: "워 야오 쩌거" },
    { cat: "식당", ko: "맵지 않게 해 주세요", zh: "不要辣。", py: "Bùyào là.", kr: "부야오 라" },
    { cat: "식당", ko: "계산해 주세요", zh: "买单。", py: "Mǎidān.", kr: "마이딴" },
    { cat: "식당", ko: "포장해 주세요", zh: "打包。", py: "Dǎbāo.", kr: "다빠오" },
    { cat: "식당", ko: "물 주세요", zh: "请给我水。", py: "Qǐng gěi wǒ shuǐ.", kr: "칭 게이 워 쉐이" },
    { cat: "식당", ko: "한국어 하시는 분 계세요?", zh: "有会韩语的人吗？", py: "Yǒu huì Hányǔ de rén ma?", kr: "여우 후이 한위 더 런 마?" },
    { cat: "쇼핑", ko: "이거 얼마예요?", zh: "这个多少钱？", py: "Zhège duōshǎo qián?", kr: "쩌거 뚜어샤오 치엔?" },
    { cat: "쇼핑", ko: "카드 되나요?", zh: "可以刷卡吗？", py: "Kěyǐ shuākǎ ma?", kr: "커이 슈아카 마?" },
    { cat: "쇼핑", ko: "알리페이 되나요?", zh: "可以用支付宝吗？", py: "Kěyǐ yòng Zhīfùbǎo ma?", kr: "커이 융 즈푸바오 마?" },
    { cat: "쇼핑", ko: "너무 비싸요", zh: "太贵了。", py: "Tài guì le.", kr: "타이 꾸이 러" },
    { cat: "위급", ko: "도와주세요!", zh: "救命！", py: "Jiùmìng!", kr: "지우밍!" },
    { cat: "위급", ko: "경찰을 불러 주세요", zh: "请叫警察。", py: "Qǐng jiào jǐngchá.", kr: "칭 지아오 징차" },
    { cat: "위급", ko: "병원에 데려가 주세요", zh: "请带我去医院。", py: "Qǐng dài wǒ qù yīyuàn.", kr: "칭 따이 워 취 이위엔" },
    { cat: "위급", ko: "여권을 잃어버렸어요", zh: "我的护照丢了。", py: "Wǒ de hùzhào diū le.", kr: "워 더 후자오 띠우 러" },
    { cat: "위급", ko: "배가 아파요", zh: "我肚子疼。", py: "Wǒ dùzi téng.", kr: "워 뚜즈 텅" },
    { cat: "위급", ko: "열이 나요", zh: "我发烧了。", py: "Wǒ fāshāo le.", kr: "워 파샤오 러" },
    { cat: "기타", ko: "화장실이 어디예요?", zh: "洗手间在哪里？", py: "Xǐshǒujiān zài nǎlǐ?", kr: "시셔우지엔 짜이 나리?" },
    { cat: "기타", ko: "천천히 말해 주세요", zh: "请说慢一点。", py: "Qǐng shuō màn yīdiǎn.", kr: "칭 숴 만 이디엔" },
    { cat: "기타", ko: "사진 찍어 주시겠어요?", zh: "可以帮我拍照吗？", py: "Kěyǐ bāng wǒ pāizhào ma?", kr: "커이 빵 워 파이자오 마?" }
  ],

  /* ── 교통 정보 ──────────────────────────────────────── */
  transport: {
    airport: [
      {
        title: "푸둥 공항(PVG) → 시내",
        rows: [
          { k: "마그레브(磁浮)", v: "룽양루까지 8분 · 50위안(당일 탑승권 보이면 40위안) · 06:45~21:40(룽양루발), 07:02~21:42(공항발) · 15~20분 간격" },
          { k: "지하철 2호선", v: "시내까지 약 1시간 · 3위안부터 거리 비례 · 광란루에서 갈아타는 구간열차가 섞여 있어요" },
          { k: "시내까지 택시", v: "약 1시간(막히면 더) · 미터기 요금 · 23시 이후 30% 할증" },
          { k: "공항 간 이동", v: "시내를 거치지 않고 훙차오 T2까지 '시내 공항선(市域机场线)' 40분 · 26위안 · 15분 간격" }
        ]
      },
      {
        title: "훙차오 공항(SHA) → 시내",
        rows: [
          { k: "지하철 10호선", v: "T1·T2 모두 정차 · 신톈디·예원·난징둥루 방면" },
          { k: "지하철 2호선", v: "T2에서 시내(인민광장·난징둥루)까지 약 30분" },
          { k: "고속철", v: "훙차오역(虹桥火车站)이 T2와 지하로 연결" }
        ]
      }
    ],
    taxi: {
      rows: [
        { k: "기본요금", v: "14위안 / 3km (투안·전기차는 16위안)" },
        { k: "거리요금", v: "3km 넘으면 1km당 2.7위안" },
        { k: "심야 할증", v: "23:00~05:00 기본·거리요금 30% 할증" },
        { k: "장거리 할증", v: "15km 넘는 구간은 1km당 50% 더" },
        { k: "정체·대기", v: "4분마다 1.5km 요금" }
      ],
      tips: [
        "길에서 잡을 때는 앞 유리에 空车(빈 차) 불이 켜진 차를 세우세요.",
        "출발할 때 미터기(请打表)가 켜졌는지 확인하고, 내릴 때 영수증(发票)을 받으면 분실물·민원에 도움이 돼요.",
        "공항에서는 지정 택시 승강장에서만 타세요. 말을 걸어오는 사람은 따라가지 마세요.",
        "디디(滴滴出行) 앱을 깔아 두면 한국어로도 호출할 수 있어요. 결제는 알리페이·위챗페이로 붙입니다."
      ]
    },
    metro: {
      howto: [
        "요금은 3위안부터 거리 비례(2026-12-01부터 새 요금제, 시작요금은 그대로 3위안).",
        "역 입구에서 가방 검사만 하고, 표는 개찰구에서 교통카드나 QR로 찍어요.",
        "알리페이·위챗 '乘车码'(교통 QR)을 만들면 표를 따로 살 필요가 없어요.",
        "대부분 노선이 05:30쯤 첫차, 22:30쯤 막차예요. 노선마다 달라서 탈 때 역 안내를 확인하세요.",
        "역 이름은 중국어와 영어로 함께 나와요. 내릴 역의 중국어를 미리 외워 두면 편해요."
      ],
      lines: [
        { name: "2호선", color: "#8ec63f", note: "푸둥공항 · 루자쭈이 · 난징둥루 · 인민광장 · 훙차오공항/역을 한 줄로 잇는 여행자용 노선", stations: ["浦东1号2号航站楼", "广兰路", "龙阳路", "世纪大道", "陆家嘴", "南京东路", "人民广场", "南京西路", "静安寺", "中山公园", "虹桥2号航站楼", "虹桥火车站"] },
        { name: "10호선", color: "#b5a2c8", note: "훙차오공항 T1·T2 → 신톈디 → 예원 → 난징둥루", stations: ["虹桥1号航站楼", "虹桥2号航站楼", "陕西南路", "新天地", "老西门", "豫园", "南京东路"] },
        { name: "11호선", color: "#8b4a2f", note: "디즈니랜드로 가는 노선", stations: ["迪士尼", "交通大学", "徐家汇"] },
        { name: "1호선", color: "#e4002b", note: "인민광장을 지나는 대표 노선", stations: ["人民广场", "陕西南路", "徐家汇"] }
      ]
    },
    apps: [
      { ko: "고덕지도 (高德地图, Amap)", why: "중국 내 길찾기·택시가 가장 정확해요. 애플 지도보다 대중교통이 자세해요." },
      { ko: "디디 (滴滴出行, DiDi)", why: "택시 호출. 영어·한국어 화면이 있고 결제는 알리페이로 붙여요." },
      { ko: "알리페이 (支付宝, Alipay)", why: "결제·지하철 QR·택시까지 한 번에. 한국 카드를 등록할 수 있어요." },
      { ko: "위챗 (微信, WeChat)", why: "식당 예약·QR 주문·연락에 두루 쓰여요." }
    ]
  }
};

/* 출처 (2026-12-12 확인)
 * - 장소·병원·비상연락처·행동요령: 사용자의 iOS 앱 리포 woosgi/shanghai (Models.swift 등) — 원래 앱에 확인해 둔 값.
 * - 새로 넣은 장소 좌표(성황묘·자연박물관·과기관·수족관·위포쓰·룽화쓰·우캉 맨션·동물원·쇼핑몰·근교 수향·쑤저우·항저우 등):
 *   OpenStreetMap(Photon)에서 2026-12-12에 이름으로 찾은 실제 좌표(WGS-84)를 그대로 옮겼습니다.
 * - 주소는 각 장소 공개 주소를 옮겼고, 확실하지 않은 곳은 도로명·구역까지만 적고 이름으로 찾게 했습니다.
 * - 푸둥공항 주소: 上海市浦东新区迎宾大道6000号 / 훙차오공항 주소: 上海市长宁区虹桥路2550号
 * - 마그레브 운행·요금: shanghaiairport.com 푸둥 자기부상 안내(2025-08-13 갱신), smtdc.com
 * - 택시 요금: 상하이시 교통위원회·발개위 공개 자료(jtw.sh.gov.cn, fgw.sh.gov.cn), english.shanghai.gov.cn
 * - 시내 공항선(市域机场线): 解放日报·상관뉴스 2024-12-25 개통 보도 + 2026-04-01 새 운행도표 보도
 * - 지하철 2호선 역·첫차·막차: 上海地铁 전노선 시각표(2026-04), 고덕지도 노선 안내
 */
