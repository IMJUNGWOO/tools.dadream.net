// ==UserScript==
// @name         우리웹 카톡접수 자동채우기
// @namespace    dadream-tools
// @version      0.8.1
// @description  카톡 접수 메시지를 붙여넣으면 우리웹 고객등록 화면을 자동으로 채워요. 저장은 직접 누르세요. 상부 인증·접수 화면(SKB, LG U+, KT) 자동입력.
// @match        http://dadream.net/customer_i/*regist*
// @match        https://dadream.net/customer_i/*regist*
// @match        http://www.dadream.net/customer_i/*regist*
// @match        https://www.dadream.net/customer_i/*regist*
// @match        https://yes.skbroadband.com/normal.do*
// @match        https://www.kmcert.com/kmcis/*
// @match        https://hcoc.uplus.co.kr/*
// @match        https://online.kt.com/itg/simple/simpleCustomerInfoPop.do*
// @match        https://online.kt.com/api-client-info/auth-edge/*
// @match        https://nice.checkplus.co.kr/cert/*
// @match        https://workline.kr/*
// @match        https://ontongworks.kr/*
// @match        https://postcode.map.daum.net/*
// @match        https://postcode.map.kakao.com/*
// @updateURL    https://tools.dadream.net/wooriweb_kakao_fill.user.js
// @downloadURL  https://tools.dadream.net/wooriweb_kakao_fill.user.js
// @grant        none
// @run-at       document-start
// ==/UserScript==
(function () {
  try { if (location.hostname === 'hcoc.uplus.co.kr' && window.opener && !window.__kkfOpener) Object.defineProperty(window, '__kkfOpener', { value: window.opener, enumerable: false }); } catch (e) {}
  // 홈 청약: 우리웹이 붙여 보낸 표시(#kkf_lgu=1)를 기억만 하고 주소에서 바로 지움 (화면이 이 표시를 읽고 오류를 낼 수 있어서)
  try {
    if (location.hostname === 'hcoc.uplus.co.kr' && /kkf_lgu=1/.test(location.hash)) {
      sessionStorage.setItem('kkfLgu', '1');
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  } catch (e) {}
  if (window.__kkfLoaded) return;
  var __kkfRun = function () {
    if (window.__kkfLoaded) return; window.__kkfLoaded = true;
// 카톡 접수 메시지 파서 (브라우저/Node 공용)
(function (root) {
  'use strict';

  // ── 항목 이름 사전: 위에서부터 먼저 맞는 것을 사용 ──
  const LABELS = [
    ['giftCombo',   /사은품.*금액.*계좌/],
    ['usimShip',    /유심\s*배송|배송\s*요청/],
    ['limit3',      /가입\s*제한/],
    ['auth',        /인증\s*정보/],
    ['prevCarrier', /^전\s*통신사/],
    ['plan',        /요금제/],
    ['promiseM',    /선택\s*약정|약정\s*개월/],
    ['discount',    /^할인/],
    ['usimNo',      /유심\s*번호/],
    ['oss_prev',    /이전\s*통신사/],
    ['oss_cancel',  /해지\s*희망\s*일/],
    ['oss_addr',    /해지\s*주소/],
    ['oss_prod',    /해지\s*희망\s*상품/],
    ['wishDate',    /설치\s*희망\s*일|희망\s*설치\s*일/],
    ['manager',     /담당자/],
    ['agency',      /접수\s*[처점]|유치\s*점|판매\s*점\s*명?$/],
    ['carrier',     /진행\s*통신사|^통신사$/],
    ['name',        /고객\s*명|고객\s*이름|명의자/],
    ['rrn',         /주민/],
    ['addr',        /설치.*주소|^주소지?$/],
    ['giftAcct',    /사은품\s*계좌|사은품\s*입금/],
    ['giftTo',      /지급처/],
    ['giftAmt',     /사은품|상품권|현금/],
    ['mobile',      /휴대폰|핸드폰|^연락처|개통\s*(전화)?\s*번호/],
    ['pay',         /자동\s*이체|납부/],
    ['email',       /이메일|메일/],
    ['combo',       /결합/],
    ['product',     /인터넷\s*상품|^상품명?$/],
    ['wifi',        /와이파이|wifi/i],
    ['tv1',         /셋탑\s*①|셋탑\s*1|TV.*①/i],
    ['tv2',         /셋탑\s*②|셋탑\s*2|TV.*②/i],
    ['tv3',         /셋탑\s*③|셋탑\s*3|TV.*③/i],
    ['tel',         /시내\s*전화/],
    ['voip',        /인터넷\s*전화/],
    ['fee',         /월\s*요금/],
    ['installFee',  /설치비/],
    ['memo',        /요청\s*사항|^기타$|비고|메모/],
  ];

  const BANKS = [
    ['KB국민은행',   /국민|kb/i],
    ['신한은행',     /신한/],
    ['우리은행',     /우리은행|(^|[\s:])우리(?=[\s\d-]|$)/],
    ['하나은행',     /하나|keb/i],
    ['NH농협',       /농협|nh/i],
    ['IBK기업은행',  /기업|ibk/i],
    ['카카오뱅크',   /카카오|카뱅/],
    ['토스뱅크',     /토스/],
    ['케이뱅크',     /케이\s*뱅크|k\s*뱅크/i],
    ['새마을금고',   /새마을|mg/i],
    ['신협',         /신협/],
    ['우체국',       /우체국/],
    ['수협',         /수협/],
    ['iM뱅크(대구)', /대구|dgb|im\s*뱅크/i],
    ['부산은행',     /부산은행|^부산$/],
    ['경남은행',     /경남/],
    ['광주은행',     /광주은행/],
    ['전북은행',     /전북/],
    ['제주은행',     /제주은행/],
    ['SC제일은행',   /sc|제일/i],
    ['씨티은행',     /씨티|citi/i],
    ['KDB산업은행',  /산업/],
  ];

  const PROVINCES = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|제주|충북|충남|전북|전남|경북|경남|충청[남북]|전라[남북]|경상[남북])(특별시|광역시|특별자치시|특별자치도|시|도)?\s/;

  // ── 정리 함수들 ──
  function moneyOne(s) {
    s = String(s || '').replace(/\s|원|₩/g, '');
    if (!s) return null;
    const m = s.match(/(\d+(?:\.\d+)?)만(?:(\d+)천)?/);
    if (m) return Math.round(parseFloat(m[1]) * 10000 + (m[2] ? +m[2] * 1000 : 0));
    const n = s.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    if (!n) return null;
    return parseFloat(n[0]);
  }
  // 반환: {value, note, warn}
  function money(s) {
    const raw = String(s || '').trim();
    if (!raw || !/\d/.test(raw)) return { value: '' };
    const parts = raw.split('+').map(p => p.trim()).filter(Boolean);
    let total = 0, assumed = false;
    for (const p of parts) {
      let v = moneyOne(p);
      if (v == null) continue;
      if (!/만/.test(p) && v > 0 && v < 1000) { if (v >= 100) assumed = true; v = Math.round(v * 10000); }
      total += v;
    }
    const r = { value: total };
    if (parts.length > 1) r.note = '합계 계산: ' + parts.join(' + ');
    if (assumed) { r.warn = '만원 단위로 해석함'; }
    return r;
  }
  function fmtMoney(v) { return v === '' || v == null ? '' : Number(v).toLocaleString('ko-KR'); }

  const PHONE_RE = /01[016789][\s\-.]?\d{3,4}[\s\-.]?\d{4}/;
  function phone(s) {
    const m = String(s || '').match(PHONE_RE);
    if (!m) return '';
    const d = m[0].replace(/\D/g, '');
    return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  }
  function mobileCarrier(s) {
    s = String(s || '').replace(PHONE_RE, ' ');
    if (/알뜰|mvno/i.test(s)) return '알뜰폰';
    if (/sk/i.test(s)) return 'SKT';
    if (/kt/i.test(s)) return 'KT';
    if (/lg|u\+|유플/i.test(s)) return 'LG U+';
    return '';
  }
  function carrierOf(s) {
    s = String(s || '');
    const hits = [];
    if (/소호|soho/i.test(s)) hits.push('LG SOHO');
    if (/헬로/.test(s)) hits.push('LG HelloVision');
    if (/스카이|skylife/i.test(s)) hits.push('KT Skylife');
    if (/skb|브로드|sk\s*b\b/i.test(s)) hits.push('SK브로드밴드');
    else if (/sk\s*telecom|skt|텔레콤/i.test(s)) hits.push('SKT');
    else if (/\bsk\b|sk(?=[.\s,/]|$)/i.test(s)) hits.push('SK(구분 필요)');
    if (!hits.includes('LG SOHO') && !hits.includes('LG HelloVision') && /lg|u\+|유플|엘지/i.test(s)) hits.push('LG U+');
    if (!hits.includes('KT Skylife') && /kt/i.test(s.replace(/skt|sk\s*telecom/ig, ''))) hits.push('KT');
    return hits;
  }
  function bankOf(s) {
    for (const [name, re] of BANKS) if (re.test(s)) return name;
    return '';
  }
  const STOP = /^(예금주|은행|카드|결제|카드번호|상동|동일|자동이체|계좌|납부자|납부|생년월일|본인|명의)$/;
  function holderOf(s, bank) {
    const m = String(s).match(/예금주\s*[:：]?\s*([가-힣]{2,4})/);
    if (m) return m[1];
    const toks = String(s).replace(/[\d\-\/().,:：]/g, ' ').split(/\s+/).filter(Boolean);
    for (const t of toks) {
      if (!/^[가-힣]{2,4}$/.test(t)) continue;
      if (STOP.test(t) || bankOf(t) || /은행|뱅크|금고|카드/.test(t)) continue;
      return t;
    }
    return '';
  }
  function account(s) {
    const cleaned = String(s).replace(PHONE_RE, ' ');
    const m = cleaned.match(/\d[\d\-]{7,}\d/g);
    return m ? m.sort((a, b) => b.length - a.length)[0] : '';
  }
  const REL = /남편|와이프|아내|배우자|부인|아버지|어머니|아빠|엄마|아들|딸|자녀|사위|며느리|형|누나|언니|오빠|동생|시어머니|시아버지|장모|장인/;
  function payment(s) {
    s = String(s || '').trim();
    const r = { method: '', bank: '', account: '', card: '', expiry: '', holder: '' };
    if (!s) return r;
    const card = s.match(/\d{4}[\s\-]?[\d*]{4}[\s\-]?[\d*]{4}[\s\-]?[\d*]{3,4}/);
    if (/카드/.test(s) || card) {
      r.method = '카드';
      if (card) r.card = card[0].replace(/[^\d*]/g, '').replace(/([\d*]{4})(?=[\d*])/g, '$1-');
      const ex = s.replace(card ? card[0] : '', '').match(/(\d{1,2})\s*\/\s*(\d{2,4})/);
      if (ex) r.expiry = ex[1].padStart(2, '0') + '/' + ex[2].slice(-2);
      r.holder = holderOf(s.replace(/카드\S*/g, ' '), '');
      return r;
    }
    r.method = '계좌';
    r.bank = bankOf(s);
    const rel = s.match(REL);
    let s2 = s;
    if (rel) { r.relation = rel[0]; s2 = s.replace(REL, ' '); }
    // 예금주 생년월일 6자리 (계좌번호 뒤에 띄어 쓴 경우)
    const bm = rel && s2.match(/([가-힣]{2,4})\s+(\d{6})\s*$/);
    if (bm) { r.holderBirth = bm[2]; s2 = s2.replace(/\s+\d{6}\s*$/, ''); }
    r.account = account(s2);
    r.holder = holderOf(s2, r.bank);
    return r;
  }
  function rrn(s) {
    const m = String(s || '').match(/(\d{6})\s*-?\s*(\d{7}|\d\*{6}|\d)/);
    if (!m) return { value: '' };
    const v = m[1] + '-' + m[2];
    const g = m[2][0];
    const century = (g === '1' || g === '2' || g === '5' || g === '6') ? '19' : (g === '3' || g === '4' || g === '7' || g === '8') ? '20' : (g === '9' || g === '0') ? '18' : '';
    const birth = century ? century + m[1].slice(0, 2) + '-' + m[1].slice(2, 4) + '-' + m[1].slice(4, 6) : '';
    return { value: v, birth, warn: m[2].length < 7 ? '뒷자리 불완전' : '' };
  }
  function address(s) {
    let main = String(s || '').replace(/\s+/g, ' ').trim();
    const details = [];
    main = main.replace(/\(([^)]*)\)/g, (_, d) => { if (d.trim()) details.push(d.trim()); return ' '; });
    const ci = main.indexOf(',');
    if (ci > -1) { const d = main.slice(ci + 1).trim(); if (d) details.unshift(d); main = main.slice(0, ci); }
    main = main.replace(/\s(지하\s*)?(\d+)\s*층\s*$/, (m0) => { details.unshift(m0.trim()); return ''; });
    main = main.replace(/(\d{2,4})\s*-\s*(\d{2,4})\s*호/g, '$1동 $2호').replace(/\.\s+/g, ' ').replace(/\s+/g, ' ').trim();
    // "무삼지로 10604동" → "무삼지로 10 604동" (건물번호와 동이 붙은 경우: 끝 3자리를 동으로)
    main = main.replace(/((?:로|길)\s*(?:\d+\s*번?\s*길\s*)?)(\d{1,4})(\d{3})(?=\s*동)/, '$1$2 $3');
    // 도로명+건물번호(또는 지번)까지가 검색용 주소, 그 뒤는 상세주소
    const cut = main.match(/^(.*?(?:로|길)\s*(?:\d+\s*번?\s*길\s*)?\d+(?:-\d+)?)(?![\d-])/) ||
                main.match(/^(.*?[가-힣]+(?:동|리|가)\d*가?\s+(?:산\s*)?\d+(?:-\d+)?)(?![\d-])/);
    if (cut) {
      const rest = main.slice(cut[1].length).replace(/^[\s.,]+/, '').trim();
      if (rest) details.unshift(rest);
      main = cut[1].trim();
    }
    const r = { value: main, detail: details.join(', ') };
    if (main && !PROVINCES.test(main)) r.warn = '시/도가 없음 — 주소 검색으로 확인';
    return r;
  }
  function product(s, wifiField) {
    const raw = String(s || '').trim();
    const r = { speed: '', wifi: '', parts: [], combo: '', extras: [] };
    if (!raw) return r;
    const pieces = raw.split(/\s*\+\s*|\s*,\s*/).filter(Boolean);
    for (let p of pieces) {
      let used = false;
      if (!r.speed && !/\d\s*(m|메가|mb|g|기가|gb)/i.test(p)) {
        if (/기가\s*라이트|기가\s*슬림/i.test(p)) { r.speed = '500M'; used = true; }
        else if (/광랜/.test(p)) { r.speed = '100M'; used = true; }
      }
      p = p.replace(/기가\s*라이트|기가\s*슬림|광랜/g, ' ');
      const sp = p.match(/(\d+(?:\.\d+)?)\s*(m|메가|mb|g|기가|gb)/i);
      if (!r.speed && sp) {
        let n = parseFloat(sp[1]); const unit = sp[2].toLowerCase();
        if (/g|기가/.test(unit)) r.speed = (n === 1 ? '1' : n) + 'G';
        else r.speed = n >= 1000 ? (n / 1000) + 'G' : n + 'M';
        used = true;
      }
      if (/와이파이|wifi|와파/i.test(p)) {
        const noSpeed = p.replace(/\d+(?:\.\d+)?\s*(기가|g)/i, '');
        r.wifi = /없|미포함|x|무/i.test(p) ? '없음' : (/기가\s*(와이파이|wifi)/i.test(noSpeed) ? '기가와이파이' : '포함');
        used = true;
      }
      if (/단품/.test(p) && !r.wifi) { r.wifi = '없음'; used = true; }
      if (/결합|요가결|가결/.test(p)) { r.combo = p; used = true; continue; }
      const q = p.match(/(cctv|씨씨티비)\s*(\d+)\s*대?/i);
      if (q) { r.extras.push('CCTV ×' + q[2]); used = true; continue; }
      const rest = p.replace(/(\d+(?:\.\d+)?)\s*(m|메가|mb|g|기가|gb)/i, '').replace(/기가\s*(와이파이|wifi)/ig, '').replace(/기가\s*인터넷|인터넷/g, '').replace(/와이파이(포함)?|wifi|단품|lg\s*소호|소호|skb|kt|lg/ig, '').trim();
      if (rest && /[0-9a-z가-힣]/i.test(rest)) r.parts.push(rest.replace(/^[\s\/,+]+|[\s\/,+]+$/g, ''));
      else if (rest) { /* 구분 기호만 남은 경우 버림 */ }
      else if (!used && !/인터넷/.test(p)) r.parts.push(p);
    }
    if (!r.speed && /기가(?!\s*(와이파이|wifi|라이트|슬림))/i.test(raw)) r.speed = '1G';
    if (wifiField) {
      const w = String(wifiField).trim();
      if (/^(유|o|있|포함|y)/i.test(w)) r.wifi = r.wifi || '포함';
      else if (/^(무|x|없|n)/i.test(w)) r.wifi = '없음';
    }
    return r;
  }
  function dateMD(s, now) {
    const m = String(s || '').match(/(\d{1,2})\s*[\/.월]\s*(\d{1,2})/);
    if (!m) return '';
    now = now || new Date();
    let y = now.getFullYear();
    const mo = +m[1], d = +m[2];
    if (mo < now.getMonth() + 1 - 2) y += 1;
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  // ── 줄 단위로 항목 나누기 ──
  function cleanLabel(l) {
    return l.replace(/^[\s*●★☆○◆◇■□▶▷•·\-]+/, '').replace(/^\d+\s*[.)]\s*/, '').replace(/\(.*?\)/g, '').replace(/[*★]+$/,'').trim();
  }
  function labelKey(label) {
    const parts = label.split('/').map(s => s.trim());
    for (const [key, re] of LABELS) if (re.test(label)) return key;
    for (const p of parts) for (const [key, re] of LABELS) if (re.test(p)) return key;
    return null;
  }
  function splitFields(text) {
    const lines = String(text).replace(/\r/g, '').split('\n');
    const fields = {}; const raw = {}; const extra = []; let header = '';
    let pendingKey = null;
    for (let line of lines) {
      const t = line.trim();
      if (!t) continue;
      const ci = t.search(/[:：;]/);
      let key = null, label = '', value = '';
      if (ci > -1) {
        label = cleanLabel(t.slice(0, ci));
        key = labelKey(label);
        value = t.slice(ci + 1).trim();
      }
      const numbered = /^\d+\s*[.)]/.test(t);
      if (!key && (numbered || ci > -1) && !(pendingKey === 'memo' && !numbered)) {
        // 모르는 항목 줄: 윗줄에 이어 붙이지 않음
        pendingKey = null;
        if (value) extra.push(t);
        continue;
      }
      if (key) {
        if (fields[key] && key !== 'memo') key = key === 'tv1' ? 'tv2' : key;
        if (key === 'memo' && fields.memo) { if (value) fields.memo += ' / ' + value; raw.memo += ' / ' + t; }
        else { fields[key] = value; raw[key] = t; } pendingKey = value ? (key === 'memo' || key === 'pay' || key === 'addr' ? key : null) : key;
        if (!value) pendingKey = key;
        continue;
      }
      const br = t.match(/^\[([^\]]+)\]$/);
      if (br && !header) { header = br[1].trim(); continue; }
      if (ci === -1 && /양식|전환해지요청|접수양식/.test(t)) continue;
      if (pendingKey) {
        fields[pendingKey] = fields[pendingKey] ? fields[pendingKey] + (pendingKey === 'memo' ? ' / ' : ' ') + t : t;
        raw[pendingKey] = (raw[pendingKey] || '') + ' / ' + t;
        continue;
      }
      extra.push(t);
    }
    return { fields, raw, extra, header };
  }

  // ── 메인 ──
  function parse(text, opts) {
    opts = opts || {};
    const { fields: f, raw, extra, header } = splitFields(text);
    const title = (String(text).match(/^\s*<([^>]+)>/m) || [])[1] || '';
    // 사은품/금액/계좌 한 줄 → 종류/금액/계좌
    let giftType = '';
    if (f.giftCombo) {
      const gp = f.giftCombo.split('/').map(x => x.trim());
      const ai = gp.findIndex(x => /\d/.test(x) && /만|원|^\d{1,3}$|,/.test(x) && !/\d{6,}/.test(x.replace(/[\s,-]/g, '')));
      if (ai > -1) { f.giftAmt = gp[ai]; giftType = gp.slice(0, ai).join(' '); f.giftAcct = gp.slice(ai + 1).join(' '); raw.giftAmt = raw.giftCombo; raw.giftAcct = raw.giftCombo; }
    }
    if (!giftType && f.giftAmt && !/\d/.test(f.giftAmt)) giftType = f.giftAmt.trim();
    const out = []; // {key,label,value,warn,note,raw}
    const add = (key, label, value, extra2) => out.push(Object.assign({ key, label, value: value == null ? '' : String(value) }, extra2 || {}));

    // 접수처 / 담당자
    const mgr = String(f.manager || '');
    const mgrPhone = phone(mgr);
    const mgrName = holderOf(mgr.replace(PHONE_RE, ' '), '');
    let agency = (f.agency || '').trim();
    let agencyWarn = '';
    if (!agency && header) { agency = header; agencyWarn = '메시지 머리말에서 가져옴'; }
    if (!agency) agencyWarn = '접수처 없음 — 담당자 번호로 거래처 확인 필요';
    if (agency && header && agency !== header && agency.replace(/\s/g,'').length && header.replace(/\s/g,'') !== agency.replace(/\s/g,'')) agencyWarn = '머리말 [' + header + ']과 다름 — 오타 확인';
    add('agency', '접수처', agency, { warn: agencyWarn, raw: raw.agency });
    add('managerName', '담당자명', mgrName, { raw: raw.manager, warn: mgr && !mgrName ? '이름 없음' : '' });
    add('managerPhone', '담당자 연락처', mgrPhone, { raw: raw.manager });

    // 통신사
    const prodRaw = f.product || '';
    let carriers = carrierOf(f.carrier);
    let cWarn = '';
    const fromProd = carrierOf(prodRaw);
    if (carriers.length !== 1) {
      if (fromProd.length === 1) { cWarn = f.carrier ? '통신사 칸이 애매해서 상품명으로 판단' : '상품명으로 판단'; carriers = fromProd; }
      else cWarn = carriers.length ? '여러 통신사가 적힘 — 확인 필요' : '통신사 없음';
    }
    if (carriers[0] === 'SK(구분 필요)') cWarn = 'SKT/SKB 구분 필요';
    add('carrier', '통신사', carriers.length === 1 ? carriers[0] : carriers.join(' / '), { warn: cWarn, raw: raw.carrier });

    // 고객
    add('name', '고객명', (f.name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/\s/g, ''), { raw: raw.name, warn: f.name ? '' : '고객명 없음' });
    const rr = rrn(f.rrn);
    add('rrn', '주민번호', rr.value, { raw: raw.rrn, warn: rr.value ? rr.warn : '주민번호 없음', sensitive: true });
    add('birth', '생년월일', rr.birth || '');
    const ad = address(f.addr);
    add('addr', '설치주소', ad.value, { raw: raw.addr, warn: ad.value ? ad.warn : '주소 없음' });
    add('addrDetail', '상세주소/메모', ad.detail);

    // 휴대폰
    const mob = f.mobile || '';
    const mobCar = mobileCarrier(mob) || mobileCarrier(f.prevCarrier || '');
    add('mobile', '휴대폰번호', phone(mob), { raw: raw.mobile, warn: phone(mob) ? '' : '휴대폰번호 없음' });
    add('mobileCarrier', '휴대폰 통신사', mobCar, { warn: phone(mob) && !mobCar ? '통신사 미기재' : '' });
    add('email', '이메일', ((f.email || '').match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0], { raw: raw.email });

    // 납부
    const pay = payment(f.pay);
    add('payMethod', '납부방법', pay.method, { raw: raw.pay, warn: f.pay ? '' : '납부정보 없음' });
    if (pay.method === '카드') {
      add('payCard', '카드번호', pay.card, { sensitive: true, warn: pay.card ? '' : '카드번호 없음' });
      add('payExpiry', '유효기간', pay.expiry, { warn: pay.card && !pay.expiry ? '유효기간 없음' : '' });
    } else {
      add('payBank', '납부 은행', pay.bank, { warn: pay.account && !pay.bank ? '은행 확인' : '' });
      add('payAccount', '납부 계좌', pay.account, { sensitive: true });
    }
    add('payRelation', '예금주 관계', pay.relation || '');
    add('payHolderBirth', '예금주 생년월일', pay.holderBirth || '', { sensitive: true });
    add('payHolder', '예금주/납부자', pay.holder, { warn: f.pay && !pay.holder ? '예금주 없음 — 고객 본인인지 확인' : '' });

    // 사은품
    const gm = money(f.giftAmt);
    const NONE = /^(무|없음|x|-|해당\s*없음|미지급|0)$/i;
    let giftTo = (f.giftTo || '').trim(); if (NONE.test(giftTo)) giftTo = '';
    if (!giftTo) { const gt = (Object.values(f).join(' ') + ' ' + extra.join(' ')).match(/센터|본사|유치자|자체\s*지급/); if (gt && (f.giftAmt || f.giftCombo)) giftTo = gt[0]; }
    // 금액이 애매하면 알림(alert) 표시
    const gRaw = String(f.giftAmt || '').trim();
    let gAlert = '';
    if (gm.value) {
      if (gm.warn) gAlert = '"' + gRaw + '" → ' + fmtMoney(gm.value) + '원으로 넣었어요 (만원 단위인지 확인)';
      else if (gm.value < 10000) gAlert = '"' + gRaw + '" → ' + fmtMoney(gm.value) + '원 — 금액이 너무 작아요';
      else if (gm.value > 1000000) gAlert = '"' + gRaw + '" → ' + fmtMoney(gm.value) + '원 — 100만원이 넘어요';
    } else if (gRaw && !/^(없음|x|-|무|해당\s*없음)$/i.test(gRaw) && /[\d일이삼사오육칠팔구십백천만원]/.test(gRaw)) gAlert = '"' + gRaw + '" — 금액을 읽지 못했어요';
    add('giftAmt', '사은품 금액', fmtMoney(gm.value), { raw: raw.giftAmt, note: gm.note, alert: gAlert, warn: gAlert || gm.warn || (!gm.value && giftTo ? '지급처는 있는데 금액 없음' : '') });
    const giftToN = /본사|센터/.test(giftTo) ? '본사' : /유치|자체/.test(giftTo) ? '유치자' : giftTo;
    add('giftTo', '사은품 지급처', giftToN, { raw: raw.giftTo, alert: gm.value && !/본사|유치자/.test(giftToN) ? '사은품 지급처(센터/유치자/자체지급)가 없어요 — 확인' : '' });
    add('giftType', '사은품 종류', giftType);
    let gaRaw = (f.giftAcct || '').trim(); if (NONE.test(gaRaw)) gaRaw = '';
    let gBank = '', gAcc = '', gHolder = '', gWarn = '';
    if (/상동|동일|위와|같음/.test(gaRaw)) {
      gBank = pay.bank; gAcc = pay.account; gHolder = pay.holder;
      gWarn = '“상동” → 납부계좌와 같음' + (gHolder ? '' : ', 예금주 확인');
    } else if (gaRaw) {
      gBank = bankOf(gaRaw); gAcc = account(gaRaw); gHolder = holderOf(gaRaw, gBank);
      if (!gHolder) {
        if (pay.account && pay.account.replace(/\D/g,'') === gAcc.replace(/\D/g,'')) { gHolder = pay.holder; gWarn = '납부계좌와 같은 계좌'; }
        else gWarn = '예금주 없음';
      }
    } else if (gm.value) gWarn = '사은품 계좌 없음';
    add('giftBank', '사은품 은행', gBank, { raw: raw.giftAcct, warn: gWarn });
    add('giftAccount', '사은품 계좌', gAcc, { sensitive: true });
    add('giftHolder', '사은품 예금주', gHolder);

    // 상품
    const pr = product(prodRaw, f.wifi);
    add('speed', '인터넷 속도', pr.speed, { raw: raw.product, warn: prodRaw && !pr.speed ? '속도 인식 못함' : (prodRaw ? '' : '상품 없음') });
    add('wifi', '와이파이', pr.wifi || (prodRaw ? '미기재' : ''), { warn: prodRaw && !pr.wifi ? '와이파이 여부 확인' : '' });
    const tv = [f.tv1, f.tv2, f.tv3].filter(x => x && x.trim()).join(' / ');
    add('tv', 'TV/셋탑·기타 구성', [pr.parts.join(' + '), tv].filter(Boolean).join(' / '));
    add('extras', '추가 상품', pr.extras.join(', '));
    add('combo', '결합', [pr.combo, (f.combo || '').trim()].filter(Boolean).join(' / '), { raw: raw.combo });
    add('tel', '일반전화', (f.tel || '').trim());
    add('voip', '인터넷전화', (f.voip || '').trim());

    const fee = money(f.fee);
    add('fee', '월요금', fmtMoney(fee.value), { raw: raw.fee, note: fee.note, warn: fee.warn });
    const inst = money(f.installFee);
    add('installFee', '설치비', fmtMoney(inst.value), { raw: raw.installFee, warn: inst.warn });

    // 기타
    let memo = (f.memo || '').trim();
    let wish = dateMD(f.wishDate, opts.now);
    if (!wish) { const m = memo.match(/희망\s*설치\s*일?\s*[:：]?\s*(\d{1,2}\s*[\/.월]\s*\d{1,2})/); if (m) wish = dateMD(m[1], opts.now); }
    add('wishDate', '희망설치일', wish, { warn: wish ? '연도는 자동으로 붙임' : '' });
    const hc = memo.match(/해피콜[^0-9]*(\d[\d,.]*\s*만?\s*원?)/);
    add('happycall', '해피콜 가이드 금액', hc ? fmtMoney(money(hc[1]).value) : '', { note: hc ? '요청사항에서 찾음 (사은품 금액과 별개)' : '' });
    add('memo', '요청사항', [memo, extra.join(' / ')].filter(Boolean).join(' / '), { raw: raw.memo });

    // OSS 전환해지
    const oss = ['oss_prev', 'oss_cancel', 'oss_addr', 'oss_prod'].map(k => (f[k] || '').trim());
    if (oss.some(Boolean)) {
      add('oss_prev', '[전환] 이전통신사', oss[0], { warn: '전환해지 요청 있음' });
      add('oss_cancel', '[전환] 해지희망일', oss[1]);
      add('oss_addr', '[전환] 해지주소', oss[2]);
      add('oss_prod', '[전환] 해지상품', oss[3]);
    }
    // 유심 접수
    const isUsim = /유심|usim/i.test(title) || !!(f.plan || f.usimShip || f.promiseM);
    if (isUsim) {
      let uc = '';
      const tc = carrierOf(title.replace(/유심|usim|개통|접수|양식/ig, ' '));
      if (/sk/i.test(title) && !/skb|브로드/i.test(title)) uc = 'SKT';
      else if (tc.length === 1) uc = tc[0];
      if (!uc) { const cc = carrierOf(String(f.combo || '').replace(/skb|브로드/ig, '')); if (cc.length === 1) uc = cc[0]; }
      if (!uc) { const pl = String(f.plan || ''); if (/라이트|베스트|zem|t\s*플랜|0\s*청년/i.test(pl)) uc = 'SKT'; else if (/베이직|요고|슬림|스페셜/i.test(pl)) uc = 'KT'; else if (/lte|5g\s*시그니처|너겟|유쓰/i.test(pl)) uc = 'LG U+'; }
      if (uc === 'SK(구분 필요)' || uc === 'SK브로드밴드') uc = 'SKT';
      add('usim', '유심 접수', 'Y');
      add('usimCarrier', '유심 통신사', uc, { warn: uc ? '' : '유심 통신사 확인' });
      add('plan', '요금제', (f.plan || '').trim(), { warn: f.plan ? '' : '요금제 없음' });
      const pm = String(f.promiseM || '').match(/24|12/);
      add('promiseM', '선택약정', pm ? pm[0] + '개월' : '', { warn: pm ? '' : '약정 개월 확인' });
      add('discount', '할인', (f.discount || '').trim());
      add('limit3', '3사 가입제한 해제', (f.limit3 || '').trim());
      add('auth', '인증정보', (f.auth || '').trim());
      const ship = (f.usimShip || '').trim();
      const looksAddr = /[가-힣]+(로|길|동|구|시|군)\s*\d|[가-힣]+(시|구|군)\s/.test(ship);
      add('usimNo', '유심번호', (f.usimNo || '').trim() || (ship && !looksAddr ? ship : ''));
      add('usimShipAddr', '유심 배송지', looksAddr ? ship : '');
      out.forEach(o => { if (o.key === 'carrier' || o.key === 'speed' || o.key === 'wifi') o.warn = ''; });
    }
    return out;
  }

  const api = { parse, money, phone, rrn, address, product, payment, carrierOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KakaoParser = api;
})(typeof window !== "undefined" ? window : this);

// 학습 사전: 직원이 고친 내용을 공용 구글 시트에 기록하고, 승인된 것만 다음부터 적용
(function () {
  'use strict';
  const W = window;
  if (!/dadream\.net$/.test(location.hostname)) return;
  const CFG = 'https://tools.dadream.net/learn.json'; // {"url": "Apps Script 웹앱 주소"}
  const norm = s => String(s || '').toLowerCase().replace(/\(주\)|주식회사|\s|[()\[\]·.,\-_/:：]/g, '');
  const $n = n => document.querySelector('[name="' + n + '"]');
  let URL_ = '', dict = [], track = [], names = [];

  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = '__kkfLearn' + Date.now() + Math.floor(Math.random() * 1e4);
      const s = document.createElement('script');
      const done = () => { clearTimeout(tm); try { delete W[cb]; } catch (e) { W[cb] = undefined; } s.remove(); };
      const tm = setTimeout(() => { done(); rej(new Error('응답 없음')); }, 10000);
      W[cb] = d => { done(); res(d); };
      s.onerror = () => { done(); rej(new Error('연결 실패')); };
      s.src = url + (url.includes('?') ? '&' : '?') + 'cb=' + cb + '&t=' + Date.now();
      document.head.appendChild(s);
    });
  }
  function cacheGet() { try { return JSON.parse(localStorage.getItem('kkfLearnDict') || '[]'); } catch (e) { return []; } }
  function cacheSet(d) { try { localStorage.setItem('kkfLearnDict', JSON.stringify(d)); } catch (e) {} }

  async function load() {
    dict = cacheGet();
    try {
      const r = await fetch(CFG + '?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) URL_ = ((await r.json()).url || '').trim();
      if (!/^https:\/\/script\.google\.com\//.test(URL_)) { URL_ = ''; return; }
      const d = await jsonp(URL_);
      if (d && Array.isArray(d.items)) { dict = d.items; cacheSet(dict); }
    } catch (e) { /* 연결이 안 되면 마지막으로 받은 사전 사용 */ }
  }
  const ready = load();

  // 개인정보 빼기: 6자리 이상 숫자, 고객/예금주 이름
  function clean(phrase) {
    let p = String(phrase || '').replace(/^[^:：\n]{0,20}[:：]/, ' ').replace(/[\d*][\d*\-\s]{5,}[\d*]/g, ' ');
    names.forEach(nm => { if (nm && nm.length >= 2) p = p.split(nm).join(' '); });
    return p.replace(/\s+/g, ' ').trim().slice(0, 100);
  }
  function lookup(field, scope, phrase) {
    const p = norm(clean(phrase)); if (!p) return null;
    let best = null, bl = 0;
    for (const it of dict) {
      if (it.f !== field) continue;
      if (it.s && norm(it.s) !== norm(scope)) continue;
      const q = norm(it.p);
      if (q && p.includes(q) && q.length > bl) { best = it; bl = q.length; }
    }
    return best ? best.v : null;
  }
  const selText = n => { const e = $n(n); if (!e) return ''; return e.tagName === 'SELECT' ? (e.selectedIndex > 0 && e.value !== '0' ? e.options[e.selectedIndex].text.trim() : '') : e.value; };

  function reset(nameList) { track = []; names = (nameList || []).filter(Boolean); }
  function add(name, field, scope, phrase, label) {
    const p = clean(phrase);
    if (p) track.push({ name, field, scope: scope || '', phrase: p, label: label || field });
  }
  // 승인된 사전으로 덮어쓰기. 반환: 적용한 항목 라벨들
  async function apply(onSet) {
    const used = [];
    for (const t of track) {
      const v = lookup(t.field, t.scope, t.phrase); if (!v) continue;
      const el = $n(t.name); if (!el || el.tagName !== 'SELECT') continue;
      const o = Array.from(el.options).find(op => norm(op.text) === norm(v));
      if (!o) continue;
      if (el.value !== o.value) { el.value = o.value; onSet(el); await new Promise(r => setTimeout(r, 350)); }
      used.push(t.label);
    }
    return used;
  }
  function markManual(name) { track.forEach(t => { if (t.name === name) t.auto = ''; }); }
  function snapshot() { track.forEach(t => { t.auto = selText(t.name); }); }
  function changes() {
    return track.map(t => ({ field: t.field, scope: t.scope, phrase: t.phrase, auto: t.auto || '', value: selText(t.name) }))
      .filter(c => c.value && c.value !== c.auto);
  }
  function staffName() {
    const s = Array.from(document.querySelectorAll('span')).find(e => /님$/.test(e.textContent.trim()) && /로그인/.test((e.nextElementSibling || {}).textContent || ''));
    return s ? s.textContent.trim().replace(/님$/, '') : '';
  }
  let sent = false;
  function send() {
    if (sent || !URL_ || !track.length) return;
    const items = changes(); if (!items.length) return;
    sent = true;
    const body = JSON.stringify({ user: staffName(), items });
    try { if (navigator.sendBeacon && navigator.sendBeacon(URL_, body)) return; } catch (e) {}
    try { fetch(URL_, { method: 'POST', mode: 'no-cors', body, keepalive: true }); } catch (e) {}
  }
  // 「저장하기」 누를 때 고친 내용 기록
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('span,a,button,input');
    const t = b ? (b.textContent || b.value || '').trim() : '';
    if (/^저장(하기)?$/.test(t)) send();
  }, true);

  W.KkfLearn = { ready, lookup, reset, add, apply, snapshot, markManual, changes, send, get count() { return dict.length; }, get on() { return !!URL_; } };
})();

// 우리웹 고객등록 자동채우기 (parser.js의 KakaoParser 사용)
(function () {
  'use strict';
  const W = window;
  const $n = n => document.querySelector('[name="' + n + '"]');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => String(s || '').toLowerCase().replace(/\(주\)|주식회사|\s|[()\[\]·.,\-_/]/g, '');

  // ── 우리웹 코드 매핑 ──
  const COMPANY = { 'SK브로드밴드': '1', 'KT': '3', 'LG U+': '2', 'SKT': '6', 'KT Skylife': '10', 'LG HelloVision': '9', 'LG SOHO': '11' };
  const MOBILE = { 'SKT': 'SK', 'KT': 'KT', 'LG U+': 'LG', '알뜰폰': '' };
  // 파서 은행명 → 우리웹 은행 목록 글자
  const BANK = {
    'KB국민은행': '국민은행', '신한은행': '신한은행', '우리은행': '우리은행', '하나은행': '하나은행', 'NH농협': '농협',
    'IBK기업은행': '기업은행', '카카오뱅크': '카카오뱅크', '토스뱅크': '토스뱅크', '케이뱅크': 'K뱅크', '새마을금고': '새마을금고',
    '신협': '신협', '우체국': '우체국', '수협': '수협중앙회', 'iM뱅크(대구)': '대구은행', '부산은행': '부산은행', '경남은행': '경남은행',
    '광주은행': '광주은행', '전북은행': '전북은행', '제주은행': '제주은행', 'SC제일은행': '제일은행', '씨티은행': '씨티은행', 'KDB산업은행': '산업은행'
  };

  // ── 입력 도우미 ──
  const filled = [], warns = [], alerts = [];
  const alertLater = m => alerts.push(m);
  function mark(el, ok) {
    if (!el) return;
    el.style.outline = ok ? '2px solid #34a853' : '2px solid #f1c232';
    el.style.background = ok ? '#eefaf0' : '#fff6d6';
  }
  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (W.jQuery) { try { W.jQuery(el).trigger('change'); } catch (e) {} }
  }
  function setText(name, val, label, warn) {
    const el = $n(name);
    if (!el || val === '' || val == null) return false;
    el.value = String(val);
    fire(el); mark(el, !warn);
    filled.push(label || name);
    if (warn) warns.push((label || name) + ': ' + warn);
    return true;
  }
  function setSelectBy(name, test, label, warn) {
    const el = $n(name);
    if (!el) return false;
    const opts = Array.from(el.options);
    const o = opts.find(op => op.value !== '' && op.value !== '0' && test(op));
    if (!o) return false;
    el.value = o.value; fire(el); mark(el, !warn);
    filled.push(label || name);
    if (warn) warns.push((label || name) + ': ' + warn);
    return true;
  }
  const byValue = v => op => op.value === v;
  const byText = t => op => norm(op.text) === norm(t);
  const textHas = re => op => re.test(op.text.replace(/\s/g, ''));
  function clickRadio(name, value) {
    const el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el && !el.checked) el.click();
    return !!el;
  }
  function setCheck(name, on) {
    const el = $n(name);
    if (el && el.checked !== on) el.click();
  }
  async function waitOptions(name, timeout) {
    const el = $n(name); if (!el) return false;
    const t0 = Date.now();
    while (Date.now() - t0 < (timeout || 5000)) {
      if (el.options.length > 1) return true;
      await sleep(150);
    }
    return el.options.length > 1;
  }
  function needCheck(name, label, why) {
    const el = $n(name); mark(el, false);
    warns.push(label + ': ' + why);
  }

  // ── 거래처(유치자 회사) 찾기 ──
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function score(q, t) {
    q = norm(q).replace(/점$/, ''); t = norm(t).replace(/점$/, '');
    if (!q || !t) return 0;
    if (q === t) return 1;
    let s = 1 - lev(q, t) / Math.max(q.length, t.length);
    if (t.includes(q) || q.includes(t)) s = Math.max(s, 0.85 * Math.min(q.length, t.length) / Math.max(q.length, t.length) + 0.15);
    return s;
  }
  function dealerCandidates(names) {
    const el = $n('dealer_code'); if (!el) return [];
    const list = Array.from(el.options).filter(o => o.value && o.value !== '0').map(o => {
      const s = Math.max(...names.filter(Boolean).map(n => score(n, o.text)), 0);
      return { value: o.value, text: o.text.trim(), s };
    });
    return list.sort((a, b) => b.s - a.s);
  }
  async function chooseDealer(value, managerName, managerPhone) {
    const el = $n('dealer_code');
    el.value = value; fire(el); mark(el, true);
    filled.push('유치자(회사)');
    // 담당자 목록이 뜰 때까지 기다렸다가 이름으로 선택
    const ok = await waitOptions('g_yuchi_m_id', 5000);
    const m = $n('g_yuchi_m_id');
    let found = false;
    if (ok && managerName) found = setSelectBy('g_yuchi_m_id', op => norm(op.text).includes(norm(managerName)), '유치자(담당자)');
    if (!found && ok && managerPhone) found = setSelectBy('g_yuchi_m_id', op => op.text.replace(/\D/g, '').includes(managerPhone.replace(/\D/g, '').slice(-4)), '유치자(담당자)');
    if (!found) {
      mark(m, false);
      const who = [managerName, managerPhone].filter(Boolean).join(' / ') || '메시지에 담당자 없음';
      warns.push('유치자(담당자): 못 찾음 — 확인 필요 (' + who + ')');
      alertLater('유치자 담당자를 찾지 못했어요 (' + who + ') — 직접 선택');
    }
  }

  // ── 상품 채우기 (우리웹 실제 코드 이름 기준) ──
  const nz = s => norm(s).replace(/\+/g, '플러스');
  function optList(name) {
    const el = $n(name); if (!el) return [];
    return Array.from(el.options).filter(o => o.value !== '' && o.value !== '0' && !/숨김|단종/.test(o.text));
  }
  function pickOpt(name, o, label, warn) {
    const el = $n(name); if (!el || !o) return false;
    el.value = o.value; fire(el); mark(el, !warn);
    filled.push(label); if (warn) warns.push(label + ': ' + warn);
    return true;
  }
  function pickNone(name, label) {
    const o = optList(name).find(op => norm(op.text) === '없음');
    return pickOpt(name, o, label);
  }
  // 목록에 '없음' 하나만 있으면 그걸로
  function onlyNone(name, label) {
    const os = optList(name);
    if (os.length && os.every(o => norm(o.text) === '없음')) return pickOpt(name, os[0], label);
    return false;
  }
  function speedTest(sp) {
    if (!sp) return null;
    if (/G$/.test(sp)) { const n = sp.replace('G', ''); return t => new RegExp('(^|[^\\d.])' + n.replace('.', '\\.') + '(g|기가)', 'i').test(t) || (n === '1' && /(^|\D)1000m/i.test(t)); }
    const n = sp.replace('M', ''); return t => new RegExp('(^|[^\\d])' + n + '(m|메가)', 'i').test(t);
  }
  // 인터넷 옵션: 속도 + (패밀리/따살결/안심/30%) 같은 특별 상품은 메시지에 있을 때만
  const SPECIAL = [['패밀리', /패밀리/], ['따살결', /따살결/], ['안심보상', /안심보상/], ['안심', /안심/], ['30%', /30%/]];
  function internetOption(name, speed, kw) {
    const st = speedTest(speed); if (!st) return null;
    let c = optList(name).filter(o => st(o.text.replace(/\s/g, '')));
    c = c.filter(o => SPECIAL.every(([k, re]) => !re.test(o.text) || kw.includes(norm(k))));
    if (kw.includes('안심') && !kw.includes('안심보상')) c = c.filter(o => !/안심보상/.test(o.text)).sort((a, b) => /안심/.test(b.text) - /안심/.test(a.text));
    c.sort((a, b) => SPECIAL.filter(([k, re]) => re.test(b.text) && kw.includes(norm(k))).length - SPECIAL.filter(([k, re]) => re.test(a.text) && kw.includes(norm(k))).length);
    return c[0] || null;
  }
  // TV 요금제 이름 맞추기
  function byWords(name, words, strip) {
    const os = optList(name).map(o => ({ o, t: nz(o.text.replace(strip || /^$/, '')) }));
    for (let w of words) {
      w = nz(w).replace(/^(btv|비티비|b티비|티비|tv)/, '').replace(/^올$/, 'all').replace(/^올(플러스)$/, 'all$1');
      if (w.length < 2 && w !== 'all') continue;
      let hit = os.find(x => x.t === w);
      if (!hit) hit = os.filter(x => x.t.startsWith(w)).sort((a, b) => a.t.length - b.t.length)[0];
      if (!hit) hit = os.filter(x => x.t.length >= 2 && w.includes(x.t)).sort((a, b) => b.t.length - a.t.length)[0];
      if (hit) return hit.o;
    }
    return null;
  }
  // 셋탑 이름 맞추기
  const SETOP = [
    [/스마트3미니/, /스마트3미니/], [/스마트3/, /스마트3일반/], [/ai2/, /AI2/], [/ai4/, /AI4/], [/ai5/, /AI5/],
    [/애플/, /애플TV/], [/air4/, /AIR4/], [/air3/, /AIR3/], [/지니a2/, /지니A2/], [/지니2a/, /지니2A/], [/(기가)?지니4/, /기가지니4/],
    [/사운드바/, /사운드바/], [/uhd4/, /UHD4/], [/uhd3/, /UHD3/], [/프리5/, /프리\s*5/], [/고급형/, /고급형/],
    [/안드로이드/, /안드로이드/], [/기가지니/, /기가지니/], [/uhd/, /^UHD$/], [/(^|[^u])hd/, /^HD$/],
  ];
  const VARIANT = ['케어', '임대', '단독', '판매', '자급', '블랙', '화이트', 'ipad', 'se'];
  const DEFAULT_SETOP = { '1': /스마트3일반/, '2': /UHD4/, '11': /UHD4/, '3': /지니A2\(케어형\)/ };
  function setopPick(name, kw, comp, label) {
    const os = optList(name);
    for (const [k, target] of SETOP) {
      if (!k.test(kw)) continue;
      let c = os.filter(o => target.test(o.text.replace(/\s+(?=\d)/g, '')) || target.test(o.text));
      if (!c.length) continue;
      if (c.length > 1) {
        const v = c.filter(o => VARIANT.some(w => kw.includes(w) && norm(o.text).includes(w)));
        if (v.length) c = v;
      }
      const sure = c.length === 1 || /지니A2/.test(c[0].text);
      return pickOpt(name, c[0], label, sure ? '' : '종류 확인 (' + c.map(o => o.text).join(' / ') + ')');
    }
    const d = DEFAULT_SETOP[comp];
    const o = d && os.find(x => d.test(x.text));
    if (o) return pickOpt(name, o, label + '(기본값)');
    needCheck(name, label, '셋탑 이름 없음');
    return false;
  }
  function promise(i) {
    const pr = 'g_code_promise' + i;
    if (!setSelectBy(pr, textHas(/3년|36/), '약정' + i)) needCheck(pr, '약정' + i, '3년 약정을 못 찾음');
  }
  function showRow(i) {
    const el = $n('g_article2_idx' + i); const tr = el && el.closest('tr');
    if (tr && tr.style.display === 'none') { tr.style.display = ''; warns.push('상품' + i + ': 숨어 있던 줄을 열어서 채움 — 결합 구성 확인'); }
  }

  async function fillProductRow(i, r, d) {
    const p2 = 'g_article2_idx' + i, p3 = 'g_article3_idx' + i, sv = 'g_code_service' + i, sb = 'g_code_sale' + i;
    showRow(i);
    await waitOptions(p2, 5000);
    const PROD = { internet: /^인터넷$/, tv: /^tv$/, phone: /^전화$/, cctv: /^cctv$/, multi: /다셋탑/ };
    const LBL = { internet: '인터넷', tv: 'TV', phone: '전화', cctv: 'CCTV', multi: '다셋탑' };
    const po = optList(p2).find(o => PROD[r.kind].test(norm(o.text).replace(/^▶/, '')));
    if (!pickOpt(p2, po, '상품' + i + ' ' + LBL[r.kind])) { needCheck(p2, '상품' + i, LBL[r.kind] + ' 상품을 못 찾음'); return; }
    await waitOptions(p3, 4000);
    await sleep(150);
    const L = '상품' + i + ' ';
    if (r.kind === 'internet') {
      const o = internetOption(p3, d.speed, d.kw);
      if (!pickOpt(p3, o, L + '옵션')) needCheck(p3, L + '옵션', d.speed ? d.speed + ' 옵션을 못 찾음' : '속도 정보 없음');
      // 부가서비스(와이파이)
      if (d.wifi === '없음') { if (!pickNone(sv, L + '부가서비스')) needCheck(sv, L + '부가서비스', '"없음" 항목을 못 찾음'); }
      else if (d.wifi === '포함' || d.wifi === '기가와이파이') {
        const os = optList(sv);
        const want = [[/wifi7|와이파이7/, /WIFI\s*7/i], [/윙즈/, /윙즈/], [/버디/, /버디/], [/클락/, /클락/], [/wifi6|와이파이6/, /WIFI6/i]].find(([k]) => k.test(d.kw));
        let o = want && os.find(x => want[1].test(x.text));
        if (!o) o = os.find(x => /^(통합)?wifi$/.test(norm(x.text))) || os.find(x => /wifi/i.test(x.text));
        if (!pickOpt(sv, o, L + '부가서비스')) needCheck(sv, L + '부가서비스', '와이파이 항목을 못 찾음');
      } else needCheck(sv, L + '부가서비스', '와이파이 여부가 메시지에 없음');
      // 셋탑박스 칸 = 진행 구분
      const os = optList(sb);
      if (d.oss) {
        const o = os.find(x => norm(x.text) === 'oss전환');
        if (!pickOpt(sb, o, L + '진행구분(OSS전환)')) { pickNone(sb, L + '진행구분'); needCheck(sb, L + '진행구분', 'OSS 전환해지 요청이 있는데 OSS전환 항목이 없음'); }
      } else if (d.comp === '3' && d.kw.includes('따살결')) pickOpt(sb, os.find(x => /따살결/.test(x.text)), L + '진행구분');
      else if (d.comp === '3' && d.kw.includes('패밀리')) needCheck(sb, L + '진행구분', '패밀리할인 단독/번들 선택');
      else if (d.comp === '9' && d.kw.includes('안심')) pickOpt(sb, os.find(x => /안심케어/.test(x.text)), L + '진행구분');
      else if (pickNone(sb, L + '진행구분')) { if (d.comp === '1') { mark($n(sb), false); warns.push(L + '진행구분: "없음"으로 넣음 — 소매/소상공인이면 바꿔주세요'); } }
      else needCheck(sb, L + '진행구분', '확인 필요');
    } else if (r.kind === 'tv' || r.kind === 'multi') {
      const strip = r.kind === 'multi' ? /^\(추셋\)\s*/ : null;
      const words = r.kind === 'multi' && d.tv2Words.length ? d.tv2Words.concat(d.tvWords) : d.tvWords;
      const o = byWords(p3, words, strip);
      if (!pickOpt(p3, o, L + '옵션')) needCheck(p3, L + '옵션', 'TV 요금제 확인 (' + (words.join(', ') || '이름 없음') + ')');
      await waitOptions(sb, 3000);
      setopPick(sb, r.kind === 'multi' && d.tv2kw ? d.tv2kw : d.tvkw, d.comp, L + '셋탑');
      const so = optList(sv);
      if (d.kw.includes('30%') && so.some(x => /30%/.test(x.text))) pickOpt(sv, so.find(x => /30%/.test(x.text)), L + '부가서비스');
      else if (!pickNone(sv, L + '부가서비스') && so.length) needCheck(sv, L + '부가서비스', '확인 필요');
    } else if (r.kind === 'phone') {
      const t = norm(r.text);
      const move = /번이|번호이동|이동/.test(t) ? '번호이동' : /신규/.test(t) ? '신규' : '';
      let os = optList(p3);
      const typed = os.filter(o => (r.voip ? /070|인터넷전화/ : /일반전화/).test(o.text));
      if (typed.length) os = typed;
      const named = os.filter(o => norm(o.text).length > 2 && t.includes(norm(o.text).replace(/^(일반전화|070전화|인터넷전화)-?/, '')) && !/^(일반전화|070전화|인터넷전화)-?(신규|번호이동)?$/.test(norm(o.text)));
      if (named.length) os = named; else if (move && os.some(o => o.text.includes(move))) os = os.filter(o => o.text.includes(move));
      if (os.length === 1 || (os.length > 1 && !os.some(o => /신규|번호이동/.test(o.text)) && named.length)) pickOpt(p3, os[0], L + '옵션');
      else needCheck(p3, L + '옵션', '전화 종류 확인 (' + (r.text || '내용 없음') + ')');
      await waitOptions(sb, 2000);
      const ss = optList(sb);
      const sn = ss.find(o => norm(o.text) !== '없음' && (t.includes(norm(o.text).replace(/요금제$/, '')) || (move && norm(o.text) === move)));
      if (sn) pickOpt(sb, sn, L + '요금제/구분');
      else if (ss.length && ss.every(o => norm(o.text) === norm(ss[0].text))) pickOpt(sb, ss[0], L + '요금제/구분');
      else if (ss.length) needCheck(sb, L + '요금제/구분', '확인 필요');
      const vs = optList(sv);
      const vn = vs.find(o => norm(o.text) !== '없음' && norm(o.text).length > 1 && t.includes(norm(o.text).replace(/\d{4}$/, '')));
      if (vn) pickOpt(sv, vn, L + '부가서비스');
      else if (d.comp === '2' || d.comp === '11') { if (vs.length) needCheck(sv, L + '부가서비스', '요금제/단말 확인'); }
      else if (!pickNone(sv, L + '부가서비스') && vs.length) needCheck(sv, L + '부가서비스', '확인 필요');
    } else if (r.kind === 'cctv') {
      const io = /실외/.test(d.kw) ? '실외' : /실내/.test(d.kw) ? '실내' : '';
      const o = io && optList(p3).find(x => x.text.trim() === io);
      if (!pickOpt(p3, o, L + '옵션')) needCheck(p3, L + '옵션', '실내/실외 확인');
      setText('g_article_cnt' + i, r.count, L + '대수');
      onlyNone(sv, L + '부가서비스'); onlyNone(sb, L + '셋탑');
    }
    await waitOptions('g_code_promise' + i, 3000);
    promise(i);
  }

  // ── 카드사 ──
  const CARDS = [[/신한/, '신한카드'], [/국민|kb/i, 'KB카드'], [/삼성/, '삼성카드'], [/현대/, '현대카드'], [/롯데/, '롯데카드'],
    [/하나/, '하나카드'], [/우리/, '우리카드'], [/농협|nh/i, '농협(BC)카드'], [/비씨|bc/i, '비씨카드'], [/씨티|citi/i, '씨티카드'],
    [/카카오/, '카카오뱅크'], [/광주/, '광주카드'], [/수협/, '수협카드'], [/전북/, '전북은행카드'], [/제주/, '제주은행카드'], [/새마을|mg/i, '새마을금고']];
  function cardCompany(raw) {
    const t = String(raw || '').replace(/[\d*\-\/\s]/g, '');
    const hit = CARDS.find(([re]) => re.test(t));
    return hit ? hit[1] : '';
  }

  // ── 우편번호 (도로명주소 API) ──
  const JUSO_KEY = 'U01TX0FVVEgyMDI2MTIwMzE4NDc1OTEyMTQ2MjY=';
  const zipCands = [];
  function jsonp(url) {
    return new Promise((res, rej) => {
      const cb = '__kkfJuso' + Date.now() + Math.floor(Math.random() * 1e4);
      const s = document.createElement('script');
      const done = () => { clearTimeout(tm); try { delete W[cb]; } catch (e) { W[cb] = undefined; } s.remove(); };
      const tm = setTimeout(() => { done(); rej(new Error('응답 없음')); }, 8000);
      W[cb] = d => { done(); res(d); };
      s.onerror = () => { done(); rej(new Error('연결 실패')); };
      s.src = url + '&callback=' + cb;
      document.head.appendChild(s);
    });
  }
  async function jusoSearch(keyword) {
    const url = 'https://business.juso.go.kr/addrlink/addrLinkApiJsonp.do?confmKey=' + encodeURIComponent(JUSO_KEY) +
      '&currentPage=1&countPerPage=10&resultType=json&keyword=' + encodeURIComponent(keyword);
    let d = await jsonp(url);
    if (typeof d === 'string') d = JSON.parse(d);
    const c = d && d.results && d.results.common;
    if (!c) throw new Error('응답 형식 오류');
    if (c.errorCode !== '0') throw new Error(c.errorMessage || ('오류 ' + c.errorCode));
    return d.results.juso || [];
  }
  function applyJuso(j) {
    setText('c_zipcode1', j.zipNo, '우편번호');
    setText('c_address', (j.roadAddr || j.roadAddrPart1 || '').slice(0, 60), '주소(도로명)');
    for (let k = warns.length - 1; k >= 0; k--) if (/^주소:/.test(warns[k])) warns.splice(k, 1);
  }
  function exactJuso(list, q) {
    const s = String(q).replace(/\s+/g, '');
    const m = s.match(/([가-힣A-Za-z0-9]+?(?:로|길)(?:\d+번?길)?)(\d+)(?:-(\d+))?$/);
    if (!m) return null;
    const rn = m[1], mn = +m[2], sn = +(m[3] || 0);
    const hit = list.filter(j => { const r = String(j.rn || '').replace(/\s+/g, ''); return r && rn.endsWith(r) && +j.buldMnnm === mn && +(j.buldSlno || 0) === sn; });
    const area = s.slice(0, s.length - m[0].length) + m[1];
    const hit2 = hit.filter(j => !area || [j.siNm, j.sggNm, j.emdNm].some(x => x && area.includes(String(x).replace(/(특별시|광역시|특별자치시|특별자치도|도)$/, '').slice(0, 2))));
    const h = hit2.length ? hit2 : hit;
    if (h.length && new Set(h.map(j => j.zipNo)).size === 1) return h[0];
    return null;
  }
  async function fillZip(addr) {
    zipCands.length = 0;
    const base = String(addr || '').replace(/\(.*?\)/g, ' ').replace(/[%=><\[\]{}"'`;|]/g, ' ').replace(/\s+/g, ' ').trim();
    const tries = [base];
    const road = base.match(/^(.*?(?:로|길)\s*\d+(?:-\d+)?)(?!\d)/); if (road) tries.push(road[1]);
    const jibun = base.match(/^(.*?(?:동|리|가)\s*\d+(?:-\d+)?)(?!\d)/); if (jibun) tries.push(jibun[1]);
    try {
      for (const k of Array.from(new Set(tries))) {
        if (k.length < 4) continue;
        const list = await jusoSearch(k);
        if (!list.length) continue;
        const zips = new Set(list.map(j => j.zipNo));
        if (list.length === 1 || (zips.size === 1 && list.length <= 3)) { applyJuso(list[0]); return; }
        // 도로명+건물번호가 똑같은 결과가 있으면 그걸로
        const ex = exactJuso(list, k);
        if (ex) { applyJuso(ex); return; }
        zipCands.push(...list.slice(0, 8));
        needCheck('c_zipcode1', '우편번호', '주소 후보가 여러 개 — 오른쪽 목록에서 골라주세요');
        return;
      }
      needCheck('c_zipcode1', '우편번호', '주소 검색 결과 없음 — 「검색」으로 직접 선택');
    } catch (e) {
      needCheck('c_zipcode1', '우편번호', '자동 검색 실패(' + e.message + ') — 「검색」으로 직접 선택');
    }
  }

  // ── 기타 내용 ──
  // ── 유심 ──
  const USIM_COMPANY = { 'SKT': '8', 'KT': '12', 'LG U+': '13' };
  const SKT_TIER = [
    [/베스트\s*(89|99|109|pro|max)/i, 89], [/라이트\s*59.*(50|75)\s*g/i, 69], [/라이트\s*(69|79)/, 69],
    [/퍼펙트/, 50], [/라이트\s*59/, 50], [/zem\s*플?랜?\s*베스트/i, 43], [/라이트\s*(39|45|49|55)/, 43],
    [/세이브|zem\s*플?랜?\s*스마트/i, 33]];
  const choices = [];
  function recentKey(v) { const s = (v.name || '') + '|' + (v.birth || ''); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'k' + (h >>> 0).toString(36); }
  function recentGet() { try { const a = JSON.parse(localStorage.getItem('kkfRecent') || '[]'); const day = new Date().toDateString(); return a.filter(x => x.d === day); } catch (e) { return []; } }
  function recentAdd(v, comp) {
    if (!v.name || !comp) return;
    try { const a = recentGet().filter(x => x.h !== recentKey(v)); a.push({ h: recentKey(v), c: comp, d: new Date().toDateString() }); localStorage.setItem('kkfRecent', JSON.stringify(a.slice(-200))); } catch (e) {}
  }
  // KT 무선 통합 요금제 정책군 (26.9.1~, 일반 기준). 0 = 37K 미만
  function ktTier(p) {
    let m;
    if (/초이스\s*더블/.test(p)) return 120;
    if ((m = p.match(/초이스\s*(130|110|90)/))) return { 130: 120, 110: 110, 90: 90 }[m[1]];
    if ((m = p.match(/베이직\s*(\d+(?:\.\d+)?)\s*(gb|g|mb|m)?(?![\d.])/i))) {
      const n = m[1], u = (m[2] || '').toLowerCase();
      if (/^m/.test(u) || n === '600') return 0;
      const T = { '100': 100, '80': 69, '110': 69, '90': 61, '70': 61, '50': 61, '30': 61, '21': 55, '14': 55, '10': 37, '7': 37, '4': 37, '1.4': 0 };
      if (n in T) return T[n];
    }
    if ((m = p.match(/키즈\s*(\d+)/))) return { '38': 61, '28': 37 }[m[1]] || 0;
    if ((m = p.match(/웰컴\s*(\d)/))) return { '5': 69, '3': 55, '1': 37 }[m[1]];
    if (/음성\s*\d/.test(p)) return 0;
    return undefined;
  }
  function tierOf(plan, carrier) {
    const p = String(plan || '');
    if (carrier === 'SKT') { const t = SKT_TIER.find(([re]) => re.test(p.replace(/\s+/g, ' '))); if (t) return { n: t[1], by: '요금제 이름' }; }
    if (carrier === 'KT') { const n = ktTier(p); if (n === 0) return { n: 0, by: '요금제 이름', below: true }; if (n) return { n, by: '요금제 이름' }; }
    const k = p.match(/(\d{2,3}(?:\.\d)?)\s*k/i) || p.match(/(\d{2,3}),?\d{3}\s*원/);
    if (k) return { n: parseFloat(k[1]), by: '금액' };
    return null;
  }
  async function fillUsim(v, Lr) {
    const uc = v.usimCarrier, comp = USIM_COMPANY[uc];
    if (!comp) { needCheck('g_article1_idx', '회사 선택', '유심 통신사 확인'); return; }
    setSelectBy('g_article1_idx', byValue(comp), '회사 선택(USIM_' + (uc === 'LG U+' ? 'LGU' : uc) + ')');
    setSelectBy('g_article_set', byValue('A'), '결합 구성(단독)');
    await sleep(300);
    const p2 = 'g_article2_idx1', p3 = 'g_article3_idx1', sb = 'g_code_sale1', sv = 'g_code_service1';
    await waitOptions(p2, 5000);
    // 요금 구간: 맞는 구간이 없으면 바로 아래 구간
    const t = tierOf(v.plan, uc);
    const tiers = optList(p2).map(o => ({ o, n: parseFloat((o.text.match(/(\d+(?:\.\d+)?)\s*k/i) || [])[1]) })).filter(x => !isNaN(x.n)).sort((a, b) => a.n - b.n);
    let pick = null;
    if (t) for (const x of tiers) if (x.n <= t.n) pick = x;
    if (t && t.below) needCheck(p2, '상품1 요금구간', '37K 미만 요금제 (' + v.plan + ') — 직접 선택');
    else if (pick) pickOpt(p2, pick.o, '상품1 요금구간', pick.n !== t.n && t.by === '금액' ? t.n + 'k → 아래 구간 ' + pick.o.text.trim() + ' 선택' : '');
    else needCheck(p2, '상품1 요금구간', '요금제 확인 (' + (v.plan || '없음') + ')');
    await waitOptions(p3, 4000); await sleep(150);
    const want = /선납/.test((v.plan || '') + ' ' + (v.memo || '') + ' ' + (v.discount || '')) ? '유심선납' : '유심후납';
    if (!pickOpt(p3, optList(p3).find(o => norm(o.text) === want), '상품1 옵션(' + want + ')')) needCheck(p3, '상품1 옵션', want + ' 항목 없음');
    await waitOptions('g_code_promise1', 3000);
    const pm = v.promiseM || '';
    if (!(pm && setSelectBy('g_code_promise1', textHas(new RegExp('^' + pm.replace('개월', '') + '\\s*개월')), '약정(' + pm + ')'))) needCheck('g_code_promise1', '약정', '약정 개월 확인');
    // 셋탑 칸(동판/결합 구분)·부가서비스: 직원 선택
    const recent = recentGet().find(x => x.h === recentKey(v));
    if (uc === 'SKT') {
      const rec = recent && recent.c === '1' ? 'B동판' : '';
      choices.push({ name: sb, label: '결합 구분', rec, why: rec ? '오늘 이 PC에서 같은 고객의 SKB 유선을 넣었어요' : '' });
      needCheck(sb, '상품1 결합 구분', 'B동판/미결합/T동판 — 오른쪽 버튼으로 선택');
      onlyNone(sv, '상품1 부가서비스');
    } else if (uc === 'KT') {
      choices.push({ name: sb, label: '결합 구분', rec: '', why: '' });
      choices.push({ name: sv, label: '부가서비스', rec: '', why: '' });
      choices.push({ name: p3, label: '옵션 (인터넷 동시접수: UI, 인터넷+TV: UIT)', rec: '', why: '' });
      needCheck(sb, '상품1 결합 구분', '오른쪽 버튼으로 선택');
      needCheck(sv, '상품1 부가서비스', '오른쪽 버튼으로 선택');
    } else { onlyNone(sb, '상품1 셋탑'); onlyNone(sv, '상품1 부가서비스'); }
    Lr(p2, '유심요금구간', uc, v.plan, '상품1 요금구간');
    Lr(sb, '유심결합구분', uc, v.combo || '결합없음', '상품1 결합 구분');
  }
  function buildUsimBigo(v) {
    const el = $n('g_bigo'); if (!el) return;
    const L = [];
    if (v.usimNo) L.push('ㅁ 유심번호 : ' + v.usimNo);
    L.push('ㅁ 진행 통신사 : ' + (v.usimCarrier || '') + ' 유심');
    L.push('ㅁ 요금제 : ' + (v.plan || ''));
    L.push('ㅁ 선택약정 : ' + (v.promiseM || ''));
    L.push('ㅁ 결합 : ' + (v.combo || ''));
    if (v.discount) L.push('ㅁ 할인 : ' + v.discount);
    L.push('ㅁ 사은품 : ' + (v.giftAmt ? [v.giftType, v.giftAmt + '원', '(' + (v.giftTo || '지급처 미기재') + ')'].filter(Boolean).join(' ') : ''));
    L.push('ㅁ 3사 가입제한 해제 : ' + (v.limit3 || ''));
    L.push('ㅁ 인증정보 : ' + (v.auth || ''));
    if (v.usimShipAddr) L.push('ㅁ 유심 배송지 : ' + v.usimShipAddr);
    if (v.managerName || v.managerPhone) L.push('ㅁ 접수 담당자 : ' + [v.managerName, v.managerPhone].filter(Boolean).join(' '));
    if (v.memo) L.push('ㅁ 기타 메모 : ' + v.memo);
    el.value = L.join('\n'); fire(el); mark(el, true); filled.push('기타 내용');
  }

  function buildBigo(v, raw) {
    const el = $n('g_bigo'); if (!el) return;
    let t = el.value || '';
    const put = (label, val) => {
      if (!val) return;
      const re = new RegExp('(ㅁ\\s*' + label + '[^:\\n]*:)[^\\n]*');
      if (re.test(t)) t = t.replace(re, '$1 ' + val); else t += '\nㅁ ' + label + ' : ' + val;
    };
    put('진행\\s*통신사', v.carrier);
    put('상품', raw.productRaw);
    put('결합', v.combo);
    put('월요금', v.fee ? v.fee + '원' : '');
    put('설치비', v.installFee ? v.installFee + '원' : '');
    put('사은품', v.giftAmt ? v.giftAmt + '원 (' + (v.giftTo || '지급처 미기재') + ')' : '');
    const extra = [];
    if (v.wishDate) extra.push('ㅁ 희망설치일 : ' + v.wishDate);
    if (v.happycall) extra.push('ㅁ 해피콜 가이드 금액 : ' + v.happycall + '원');
    if (v.managerName || v.managerPhone) extra.push('ㅁ 접수 담당자 : ' + [v.managerName, v.managerPhone].filter(Boolean).join(' '));
    if (v.oss_prev || v.oss_cancel) extra.push('ㅁ 전환해지 : ' + [v.oss_prev, v.oss_cancel, v.oss_addr, v.oss_prod].filter(Boolean).join(' / '));
    if (v.memo) extra.push('ㅁ 요청사항 : ' + v.memo);
    t = t.replace(/\s+$/, '') + (extra.length ? '\n' + extra.join('\n') : '');
    el.value = t; fire(el); mark(el, true); filled.push('기타 내용');
  }

  // ── 메인: 정리 결과를 화면에 채우기 ──
  async function fillAll(rows, text, dealerValue, manualDealer) {
    filled.length = 0; warns.length = 0; alerts.length = 0; choices.length = 0;
    const L = W.KkfLearn;
    if (L) { try { await L.ready; } catch (e) {} const v0 = {}; rows.forEach(r => { v0[r.key] = r.value; }); L.reset([v0.name, v0.payHolder, v0.giftHolder]); }
    await fillCore(rows, text, dealerValue);
    const vF = {}; rows.forEach(r => { vF[r.key] = r.value; }); lastV = vF;
    if (!L) { await finishFields(vF); showAlerts(); return; }
    let used = [];
    try { used = await L.apply(el => { fire(el); mark(el, true); }); } catch (e) {}
    used.forEach(lb => {
      filled.push(lb + '(학습)');
      for (let k = warns.length - 1; k >= 0; k--) if (warns[k].startsWith(lb)) warns.splice(k, 1);
    });
    L.snapshot();
    if (manualDealer) L.markManual('dealer_code');
    try { await finishFields(vF); } catch (e) {}
    showAlerts();
  }
  // 상세주소·지역은 맨 마지막에 넣고, 우리웹이 지우면 다시 넣기
  // 거래처를 나중에 고를 때
  let lastV = null;
  async function setDealer(value) {
    if (!value) return;
    for (let k = warns.length - 1; k >= 0; k--) if (/^유치자/.test(warns[k])) warns.splice(k, 1);
    alerts.length = 0;
    await chooseDealer(value, lastV && lastV.managerName, lastV && lastV.managerPhone);
    const L = W.KkfLearn;
    if (L) {
      const dEl = $n('dealer_code');
      const dt = dEl && dEl.selectedIndex > 0 ? dEl.options[dEl.selectedIndex].text.trim() : '';
      if (dt) L.add('g_yuchi_m_id', '담당자', dt, (lastV && lastV.managerName) || '담당자없음', '유치자(담당자)');
      L.markManual('dealer_code');
    }
    showAlerts();
  }
  function showAlerts() {
    if (alerts.length) setTimeout(() => alert('[자동채우기] 확인해 주세요\n\n- ' + alerts.join('\n- ')), 50);
  }
  async function finishFields(v) {
    const det = v.addrDetail;
    const putDetail = () => { const e = $n('c_address_etc'); if (det && e && e.value !== det) { e.value = det; fire(e); mark(e, true); return true; } return false; };
    putDetail();
    setSelectBy('c_auth_chk', byValue('A'), '고객인증(인증대기)');
    const ok = await waitOptions('g_code_area', 8000);
    const area = $n('g_code_area');
    if (area) {
      const o = Array.from(area.options).find(op => op.text.replace(/\s/g, '') === '전국') || Array.from(area.options).find(op => /전국/.test(op.text));
      if (o) { area.value = o.value; fire(area); mark(area, true); filled.push('지역 선택(전국)'); for (let k = warns.length - 1; k >= 0; k--) if (warns[k].startsWith('지역 선택')) warns.splice(k, 1); }
      else needCheck('g_code_area', '지역 선택', ok ? '"전국" 항목을 못 찾음' : '지역 목록이 안 뜸 — 직접 선택');
    }
    for (const ms of [500, 1500]) { await sleep(ms); if (putDetail()) warns.push('상세주소: 우리웹이 지운 것을 다시 넣었어요 — 확인'); }
    const e = $n('c_address_etc');
    if (det && e && !e.value) needCheck('c_address_etc', '상세주소', '상세주소가 들어가지 않음 — 직접 입력: ' + det);
    if (!det && v.addr) needCheck('c_address_etc', '상세주소', '메시지에서 상세주소를 못 나눔');
  }

  async function fillCore(rows, text, dealerValue) {
    const v = {}; rows.forEach(r => { v[r.key] = r.value; });
    const rowWarn = {}; rows.forEach(r => { if (r.warn) rowWarn[r.key] = r.warn; });
    const productRaw = (text.match(/(?:인터넷\s*상품|^\s*\*?\s*상품)[^:\n]*[:：]\s*(.*)/m) || [])[1] || '';

    const Lr = W.KkfLearn ? (n, f, sc, p, lb) => W.KkfLearn.add(n, f, sc, p, lb) : () => {};
    const rawOf = k => (rows.find(r => r.key === k) || {}).raw || '';
    // 고객
    try {
      setText('c_name', v.name, '고객명');
      if (v.rrn) {
        const [a, b] = v.rrn.split('-');
        setText('c_jumin1', a, '주민번호 앞');
        setText('c_jumin2', b, '주민번호 뒤', /\*/.test(b || '') ? '뒷자리 불완전' : '');
      }
      if (v.addr) { setText('c_address', v.addr, '주소', rowWarn.addr); await fillZip(v.addr); }
      setText('c_address_etc', v.addrDetail, '상세주소');
      Lr('c_tel2_com', '핸드폰통신사', '', rawOf('mobile') || rawOf('mobileCarrier'), '핸드폰 통신사');
      if (v.mobileCarrier && MOBILE[v.mobileCarrier]) setSelectBy('c_tel2_com', byValue(MOBILE[v.mobileCarrier]), '핸드폰 통신사');
      else if (v.mobile) needCheck('c_tel2_com', '핸드폰 통신사', '통신사 확인');
      setText('c_tel2', v.mobile, '핸드폰');
      setText('c_email', v.email, '이메일');
    } catch (e) { warns.push('고객 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }

    // 납부
    try {
      const jumin = (v.rrn || '').split('-');
      if (v.payMethod === '카드') {
        clickRadio('g_give_type', 'B');
        setText('g_card_no', v.payCard, '카드번호', /\*/.test(v.payCard || '') ? '카드번호 불완전' : '');
        if (v.payExpiry) { const [mm, yy] = v.payExpiry.split('/'); setText('g_card_gigan', '20' + yy + '년 ' + mm + '월', '카드 유효기간'); }
        const payRaw = (rows.find(r => r.key === 'payMethod') || {}).raw || '';
        Lr('g_card_idx', '카드사', '', payRaw, '카드사');
        const cc = cardCompany(payRaw.replace(/^[^:：]*[:：]/, ''));
        if (!(cc && setSelectBy('g_card_idx', byText(cc), '카드사'))) needCheck('g_card_idx', '카드사', cc ? cc + '를 목록에서 못 찾음' : '메시지에 카드사 없음 — 직접 선택');
        const holder = v.payHolder || v.name;
        setText('g_card_name', holder, '카드주명', v.payHolder ? '' : '카드주가 없어 고객 본인으로 채움');
        if (holder === v.name && jumin[0]) { setText('g_card_jumin1', jumin[0], '카드주 주민번호'); setText('g_card_jumin2', jumin[1], '카드주 주민번호 뒤'); }
      } else if (v.payMethod === '계좌') {
        clickRadio('g_give_type', 'A');
        await sleep(100);
        Lr('g_bank_idx', '납부은행', '', rawOf('payMethod'), '납부 은행');
        const bn = BANK[v.payBank];
        if (!(bn && setSelectBy('g_bank_idx', byText(bn), '납부 은행'))) needCheck('g_bank_idx', '납부 은행', '은행 확인 (' + (v.payBank || '미기재') + ')');
        setText('g_bank_no', v.payAccount, '납부 계좌');
        const holder = v.payHolder || v.name;
        setText('g_bank_name', holder, '예금주', v.payHolder ? '' : '예금주가 없어 고객 본인으로 채움');
        if (holder === v.name) { setText('g_bank_relation', '본인', '고객과 관계'); setCheck('g_info_chk', true); }
      else if (v.payHolder) {
        if (v.payRelation) setText('g_bank_relation', v.payRelation, '고객과 관계', '관계 확인');
        else needCheck('g_bank_relation', '고객과 관계', '예금주가 고객과 다름 — 관계 입력');
        if (v.payHolderBirth) setText('g_bank_jumin1', v.payHolderBirth, '예금주 생년월일', '확인');
        alertLater('예금주가 고객과 다른 사람이에요 (' + v.payHolder + (v.payRelation ? ', ' + v.payRelation : '') + ') — 관계 확인');
      }
      } else {
        needCheck('g_bank_no', '납부 정보', '납부 정보 없음');
      }
    } catch (e) { warns.push('납부 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }

    // 사은품
    try {
      if (v.giftAmt) setText('g_sp_price', v.giftAmt.replace(/\D/g, ''), '사은품 금액', rowWarn.giftAmt);
      const gRow = rows.find(r => r.key === 'giftAmt');
      if (gRow && gRow.alert) {
        if (!v.giftAmt) needCheck('g_sp_price', '사은품 금액', gRow.alert);
        alertLater('사은품 금액 확인: ' + gRow.alert);
      }
      const gtRow = rows.find(r => r.key === 'giftTo');
    if (gtRow && gtRow.alert) alertLater(gtRow.alert);
    if (v.giftTo === '유치자') setSelectBy('g_sp_give_type', byValue('A'), '사은품 지급처');
      else if (v.giftTo === '본사') setSelectBy('g_sp_give_type', byValue('B'), '사은품 지급처');
      else if (v.giftAmt) needCheck('g_sp_give_type', '사은품 지급처', '지급처 확인');
      if (!v.giftAmt && v.giftTo) needCheck('g_sp_price', '사은품 금액', '지급처는 있는데 금액 없음');
      if (/상동|동일|납부계좌와 같은/.test(rows.find(r => r.key === 'giftBank')?.warn || '') && v.payMethod === '계좌') {
        setCheck('g_sp_bank_chk', true); filled.push('사은품계좌(위 은행과 동일)');
      } else if (v.giftAccount) {
        Lr('g_sp_bank_idx', '사은품은행', '', rawOf('giftBank') || rawOf('giftAccount'), '사은품 은행');
        const gb = BANK[v.giftBank];
        if (!(gb && setSelectBy('g_sp_bank_idx', byText(gb), '사은품 은행'))) needCheck('g_sp_bank_idx', '사은품 은행', '은행 확인 (' + (v.giftBank || '미기재') + ')');
        setText('g_sp_bank_no', v.giftAccount, '사은품 계좌');
        if (!setText('g_sp_bank_name', v.giftHolder, '사은품 예금주')) needCheck('g_sp_bank_name', '사은품 예금주', '예금주 없음');
      }
    } catch (e) { warns.push('사은품 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }

    // 기타 내용(상품 채우기 전에 먼저)
    try {
      if (v.usim === 'Y') buildUsimBigo(v); else buildBigo(v, { productRaw });
    } catch (e) { warns.push('기타 내용 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }

    // 거래처
    try {
      const headerName = (text.match(/^\s*\[([^\]]+)\]/) || [])[1] || '';
      Lr('dealer_code', '거래처', '', v.agency || headerName, '유치자(회사)');
      if (dealerValue) await chooseDealer(dealerValue, v.managerName, v.managerPhone);
      const dEl = $n('dealer_code');
      const dealerText = dEl && dEl.selectedIndex > 0 ? dEl.options[dEl.selectedIndex].text.trim() : '';
      if (dealerText) Lr('g_yuchi_m_id', '담당자', dealerText, v.managerName || '담당자없음', '유치자(담당자)');
      else needCheck('dealer_code', '유치자(회사)', '거래처를 못 찾음 — 직접 선택');
    } catch (e) { warns.push('거래처 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }

    // 상품
    try {
      if (v.usim === 'Y') { await fillUsim(v, Lr); return; }
      const comp = COMPANY[v.carrier];
      recentAdd(v, comp);
      if (!comp) { needCheck('g_article1_idx', '회사 선택', '통신사 확인 (' + (v.carrier || '미기재') + ')'); return; }
      setSelectBy('g_article1_idx', byValue(comp), '회사 선택');
      const tvText = v.tv || '';
      const tvParts = tvText.split(/\s*[+/]\s*/).filter(Boolean);
      const TVWORD = /스탠다드|베이직|이코노미|프라임|라이트|에센스|모든g|all|올|실속형|기본형|일반형|프리미엄|포인트|초이스|pro|pop\d+|btv|tv|티비|셋탑|스마트3|uhd|지니|ai\d|애플|사운드바|안드로이드/i;
      const tvWords = tvParts.filter(t => TVWORD.test(t));
      const kw = norm([productRaw, tvText, v.combo, v.extras, v.memo, v.tel, v.voip].join(' '));
      const tvN = re => ((text.match(re) || [])[1] || '').trim();
      const tv2Raw = tvN(/셋탑\s*②[^:：;\n]*[:：;][ \t]*(.*)/) || tvN(/셋탑\s*③[^:：;\n]*[:：;][ \t]*(.*)/);
      const rowsP = [];
      if (v.speed || /인터넷|기가/.test(productRaw)) rowsP.push({ kind: 'internet' });
      const isTv = tvWords.length > 0;
      if (isTv) rowsP.push({ kind: 'tv' });
      const none = s => !s || /^(x|없음|무|-|해당없음)$/i.test(String(s).trim());
      if (!none(v.tel)) rowsP.push({ kind: 'phone', text: v.tel });
      if (!none(v.voip)) rowsP.push({ kind: 'phone', text: v.voip, voip: true });
      const cctv = (v.extras || '').match(/CCTV ×(\d+)/);
      if (cctv) rowsP.push({ kind: 'cctv', count: cctv[1] });
      const mainKinds = new Set(rowsP.map(r => r.kind)).size;
      if (isTv && (tv2Raw || /다셋탑|추가\s*셋탑|추셋|tv\s*2대|셋탑\s*2대/i.test(productRaw + ' ' + (v.memo || '')))) rowsP.push({ kind: 'multi' });
      const set = mainKinds >= 3 ? 'C' : mainKinds === 2 ? 'B' : 'A';
      setSelectBy('g_article_set', byValue(set), '결합 구성');
      await sleep(300);
      const d = { comp, speed: v.speed, wifi: v.wifi, kw, tvWords, tvkw: norm(tvText), tv2kw: norm(tv2Raw), tv2Words: tv2Raw.split(/\s*[+/]\s*/).filter(Boolean), oss: !!(v.oss_prev || v.oss_cancel || v.oss_addr || v.oss_prod) };
      if (!rowsP.length) needCheck('g_article2_idx1', '상품1', '상품 정보 없음');
      const compText = (Object.keys(COMPANY).find(k => COMPANY[k] === comp)) || '';
      const LBL = { internet: '인터넷', tv: 'TV', phone: '전화', cctv: 'CCTV', multi: '다셋탑' };
      for (let i = 0; i < rowsP.length && i < 5; i++) {
        const r = rowsP[i], n = i + 1, lb = LBL[r.kind];
        try { await fillProductRow(n, r, d); } catch (e) { warns.push('상품' + n + ' 입력 중 오류: ' + e.message + ' — 이 줄만 직접 확인'); }
        const ph = r.kind === 'internet' ? productRaw + ' ' + (v.wifi || '') : r.kind === 'tv' ? tvText : r.kind === 'multi' ? (tv2Raw || tvText) :
          r.kind === 'phone' ? (r.voip ? '인터넷전화 ' : '일반전화 ') + r.text : 'CCTV ' + productRaw;
        Lr('g_article3_idx' + n, lb + '옵션', compText, ph, '상품' + n + ' 옵션');
        Lr('g_code_sale' + n, lb + (r.kind === 'internet' ? '진행구분' : r.kind === 'phone' ? '요금제' : '셋탑'), compText, ph, '상품' + n + (r.kind === 'internet' ? ' 진행구분' : r.kind === 'phone' ? ' 요금제/구분' : ' 셋탑'));
        Lr('g_code_service' + n, lb + '부가서비스', compText, ph, '상품' + n + ' 부가서비스');
      }
      if (tvParts.length && !isTv) warns.push('기타 구성 확인: ' + v.tv);
    } catch (e) { warns.push('상품 입력 중 오류: ' + e.message + ' — 이 부분만 직접 확인'); }
  }

  function choose(name, value) {
    const el = $n(name); if (!el) return;
    el.value = value; fire(el); mark(el, true);
    const c = choices.find(x => x.name === name);
    if (c) for (let k = warns.length - 1; k >= 0; k--) if (warns[k].includes(c.label)) warns.splice(k, 1);
  }
  W.WooriwebFiller = { fillAll, dealerCandidates, setDealer, choose, choices, filled, warns, zipCands, applyJuso };
})();

// 화면 오른쪽 패널
(function () {
  'use strict';
  if (!document.querySelector('[name="c_name"]') || !document.querySelector('[name="dealer_code"]')) return;
  const P = window.KakaoParser, F = window.WooriwebFiller;

  const css = `
  #kkf-btn{position:fixed;right:16px;bottom:16px;z-index:99999;background:#2f5bea;color:#fff;border:0;border-radius:24px;padding:12px 18px;font:bold 14px 'Malgun Gothic',sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
  #kkf{position:fixed;right:16px;top:16px;bottom:16px;width:380px;z-index:99999;background:#fff;border:1px solid #cfd5df;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.25);display:none;flex-direction:column;font:13px/1.5 'Malgun Gothic',sans-serif;color:#1d2330}
  #kkf.on{display:flex}
  #kkf header{padding:10px 14px;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center;font-weight:bold;font-size:14px}
  #kkf header button{border:0;background:none;font-size:18px;cursor:pointer;color:#888}
  #kkf .body{padding:12px 14px;overflow:auto;flex:1}
  #kkf textarea{width:100%;height:220px;box-sizing:border-box;border:1px solid #cfd5df;border-radius:8px;padding:8px;font:12px/1.5 Consolas,monospace;resize:vertical}
  #kkf .row{display:flex;gap:6px;margin:8px 0;flex-wrap:wrap}
  #kkf .b{border:1px solid #cfd5df;background:#fff;border-radius:8px;padding:7px 12px;cursor:pointer;font:inherit}
  #kkf .b.p{background:#2f5bea;border-color:#2f5bea;color:#fff;font-weight:bold}
  #kkf .box{border-radius:8px;padding:8px 10px;margin-top:8px}
  #kkf .ok{background:#eefaf0;border:1px solid #b7e1c1}
  #kkf .w{background:#fff6d6;border:1px solid #f1c232}
  #kkf .w li{margin:2px 0 2px 16px;list-style:disc}
  #kkf .note{color:#6b7280;font-size:12px;margin-top:8px}
  #kkf .cand .b{display:block;width:100%;text-align:left;margin:4px 0}
  #kkf .cand.ch .b{display:inline-block;width:auto;margin:3px 4px 3px 0}#kkf .cand .b.on{background:#34a853;color:#fff}
  #kkf .lrn{font-size:11px;color:#777;margin-top:6px}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement('button'); btn.id = 'kkf-btn'; btn.textContent = '카톡 접수 붙여넣기';
  const box = document.createElement('div'); box.id = 'kkf';
  box.innerHTML = `
    <header>카톡 접수 → 우리웹 자동채우기<button title="닫기">✕</button></header>
    <div class="body">
      <textarea placeholder="카톡 접수 메시지를 붙여넣으세요"></textarea>
      <div class="row"><button class="b p" data-a="go">정리하고 채우기</button><button class="b" data-a="clear">지우기</button></div>
      <div class="out"></div>
      <div class="note">초록색 = 채운 칸, 노란색 = 확인이 필요한 칸이에요.<br>모두 확인한 뒤 「저장하기」는 직접 눌러주세요.</div>
    </div>`;
  document.body.appendChild(btn); document.body.appendChild(box);
  const ta = box.querySelector('textarea'), out = box.querySelector('.out');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  btn.onclick = () => { box.classList.add('on'); btn.style.display = 'none'; ta.focus(); };
  box.querySelector('header button').onclick = () => { box.classList.remove('on'); btn.style.display = ''; };
  box.querySelector('[data-a=clear]').onclick = () => { ta.value = ''; out.innerHTML = ''; };
  box.querySelector('[data-a=go]').onclick = start;

  function showResult() {
    const L = window.KkfLearn, nL = F.filled.filter(x => /\(학습\)$/.test(x)).length;
    let h = `<div class="box ok">채운 항목 ${F.filled.length}개${nL ? ` (학습 사전으로 ${nL}개)` : ''}</div>`;
    if (F.warns.length) h += `<div class="box w"><b>확인 필요 ${F.warns.length}개</b><ul>${F.warns.map(w => '<li>' + esc(w) + '</li>').join('')}</ul></div>`;
    if (F.zipCands.length) {
      h += `<div class="box w"><b>주소를 골라주세요</b> (우편번호 자동 입력)</div><div class="cand zip">` +
        F.zipCands.map((j, k) => `<button class="b" data-z="${k}">[${esc(j.zipNo)}] ${esc(j.roadAddr)}</button>`).join('') + `</div>`;
    }
    (F.choices || []).forEach((c, ci) => {
      const el = document.querySelector('[name="' + c.name + '"]'); if (!el) return;
      const opts = Array.from(el.options).filter(o => o.value && o.value !== '0' && !/숨김|단종/.test(o.text));
      if (!opts.length) return;
      const cur = el.selectedIndex > 0 ? el.options[el.selectedIndex].text.trim() : '';
      h += `<div class="box ${cur ? 'ok' : 'w'}"><b>${esc(c.label)}</b> ${cur ? '→ ' + esc(cur) : '— 골라주세요'}${c.why ? '<br><span class="lrn">★ ' + esc(c.why) + '</span>' : ''}</div><div class="cand ch">` +
        opts.map(o => `<button class="b${o.text.trim() === cur ? ' on' : ''}" data-c="${ci}" data-cv="${esc(o.value)}">${o.text.trim() === c.rec ? '★ ' : ''}${esc(o.text.trim())}</button>`).join('') + `</div>`;
    });
    if (dealerCands) {
      h += `<div class="box w"><b>거래처를 골라주세요</b> (나머지는 이미 채웠어요)<br>메시지의 접수처: ${esc(dealerMsg)}</div><div class="cand dl">` +
        dealerCands.map(c => `<button class="b" data-v="${esc(c.value)}">${esc(c.text)}</button>`).join('') +
        `<div class="lrn">목록에 없으면 우리웹 칸에서 직접 고르세요.</div></div>`;
    }
    h += `<div class="lrn">${L && L.on ? '틀린 칸을 고치고 「저장하기」를 누르면 고친 내용이 학습 기록에 올라가요.' : '학습 기능 꺼짐 (설정 전)'}</div>`;
    out.innerHTML = h;
    out.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => {
      b.textContent = '선택 중…';
      await F.setDealer(b.dataset.v);
      dealerCands = null; showResult();
    });
    out.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { F.choose(F.choices[+b.dataset.c].name, b.dataset.cv); showResult(); });
    out.querySelectorAll('[data-z]').forEach(b => b.onclick = () => {
      F.applyJuso(F.zipCands[+b.dataset.z]);
      F.warns.splice(0, F.warns.length, ...F.warns.filter(w => !/^우편번호/.test(w)));
      F.zipCands.length = 0; showResult();
    });
  }
  let dealerCands = null, dealerMsg = '';
  async function run(rows, text, dealerValue, manual) {
    out.innerHTML = '<div class="box ok">채우는 중… (상품 목록을 불러오는 동안 잠시 기다려 주세요)</div>';
    try { await F.fillAll(rows, text, dealerValue, manual); }
    catch (e) { F.warns.push('오류: ' + e.message); }
    showResult();
  }
  async function start() {
    const text = ta.value.trim();
    if (!text) { out.innerHTML = '<div class="box w">메시지를 먼저 붙여넣어 주세요.</div>'; return; }
    const rows = P.parse(text);
    const v = {}; rows.forEach(r => v[r.key] = r.value);
    const header = (text.match(/^\s*\[([^\]]+)\]/) || [])[1] || '';
    dealerCands = null;
    const L = window.KkfLearn;
    if (L) {
      try { await L.ready; } catch (e) {}
      const lv = L.lookup('거래처', '', v.agency || header);
      const dEl = document.querySelector('[name="dealer_code"]');
      const lo = lv && dEl && Array.from(dEl.options).find(o => o.text.replace(/\s/g, '') === lv.replace(/\s/g, ''));
      if (lo) return run(rows, text, lo.value, false);
    }
    const cands = F.dealerCandidates([v.agency, header]);
    const best = cands[0], second = cands[1];
    if (best && best.s >= 0.8 && (!second || best.s - second.s >= 0.08)) return run(rows, text, best.value, false);
    // 애매하면 거래처만 비워 두고 나머지는 바로 채움 → 결과 화면에서 후보 고르기
    dealerCands = cands.filter(c => c.s >= 0.4).slice(0, 6);
    dealerMsg = v.agency || header || '(없음)';
    return run(rows, text, '', false);
  }
})();

// ── 우리웹 → SKB 상부 웹(사전동의) 보내기 ──
(function () {
  'use strict';
  const W = window;
  const KT_WOORI_URL = 'https://online.kt.com/itg/simple/simpleCustomerInfoPop.do?prdcId=5EBCA846-3409-4AC6-8E49-674F1D57B78E';   // 우리정보 전용 KT 간편 신청서
  const WL_URL = 'https://workline.kr/#customer-individual?view=register';   // 우리정보 고객관리시스템 접수등록 (상부점 전송)
  const HC_URL = 'https://ontongworks.kr/?p=registration_inquiry_add';   // 힘콤 접수 등록 (LG U+ 상부점 전송)
  const LGU_URL = 'https://hcoc.uplus.co.kr/service/main?menuId=HOME_NEW';
  const SKB_URL = 'https://yes.skbroadband.com/normal.do?serviceId=S_DUMY0001&viewId=V_COMM0065';
  // 우리웹 상부점 → SKB 유치대리점 코드 (중부(스마일)은 제외)
  const AGENCY = [
    [/^pop\(?스마일\)?$/, 'E04054'],
    [/^서부\(?스마일\)?$|^스마일\(?서부\)?$/, 'E04252'],
    [/^중부\(?스마일\)?$|^스마일\(?중부\)?$/, ''],
    [/^스마일$/, 'E02864'],
    [/^씨엘$/, 'E03818'],
  ];
  const norm = s => String(s || '').replace(/\s/g, '').toLowerCase();
  // 본인인증용 이름: 맨 앞 한글 이름(2~5자)만. 뒤에 붙은 님/고객/대표 등 제거
  function pureName(raw) {
    let t = String(raw || '').replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g, ' ').trim();
    t = t.replace(/^([가-힣])\s+([가-힣]{1,3})(?![가-힣])/, '$1$2');
    const m = t.match(/[가-힣]{2,}/);
    if (m && t.indexOf(m[0]) <= 1) {
      let n = m[0].replace(/(고객님|고객|님|대표님|대표|사장님|사장|명의|본인|외)$/, '');
      if (n.length > 5) n = n.slice(0, 5);
      if (n.length >= 2) return n;
    }
    return (t.split(/[\s\/_,.\-]+/)[0] || '').slice(0, 20);
  }

  // ── 1) 우리웹 고객 화면: 「상부로 보내기」 버튼 ──
  function initWooriweb() {
    const sel = document.querySelector('[name="g_trans_out_dealer"]');
    if (!sel || !/g_goods_idx=\d+/.test(location.search)) return;
    const val = n => { const e = document.querySelector('[name="' + n + '"]'); return e ? String(e.value || '').trim() : ''; };
    // U+ 홈 청약 탭이 요청하면 접수용 고객정보를 브라우저 안에서만 넘김
    const selText = n => { const e = document.querySelector('[name="' + n + '"]'); return e && e.selectedIndex > 0 ? e.options[e.selectedIndex].text.trim() : ''; };
    function lguCust() {
      // 가입 상품 목록 표에서 상품명·셋탑박스 읽기
      const prods = [], sets = [];
      document.querySelectorAll('table').forEach(t => {
        const head = Array.from(t.querySelectorAll('tr:first-child th')).map(th => th.textContent.replace(/\s/g, ''));
        const pi = head.indexOf('상품명'), si = head.indexOf('셋탑박스');
        if (pi < 0 || t.querySelector('table')) return;
        Array.from(t.querySelectorAll('tr')).slice(1).forEach(tr => { const td = tr.querySelectorAll('td'); if (td.length > pi && td.length >= head.length) { prods.push(td[pi].textContent.trim()); if (si > -1) sets.push(td[si].textContent.trim()); } });
      });
      if (!prods.length) prods.push(selText('g_article2_idx'));
      sets.push(selText('g_code_sale'));
      const all = prods.join(' ');
      const pay = (document.querySelector('[name="g_give_type"]:checked') || {}).value || '';
      const gg = val('g_card_gigan');
      let mmyy = '';
      let m = gg.match(/(\d{1,2})\s*월\s*\/?\s*(\d{2,4})\s*년/); if (m) mmyy = m[1].padStart(2, '0') + m[2].slice(-2);
      if (!mmyy) { m = gg.match(/(\d{2,4})\s*년\s*(\d{1,2})\s*월/); if (m) mmyy = m[2].padStart(2, '0') + m[1].slice(-2); }
      if (!mmyy) { m = gg.match(/^(\d{2})\s*\/\s*(\d{2})$/); if (m) mmyy = m[1] + m[2]; }
      const detail = val('c_address_etc');
      let addr = val('c_address'); if (detail && addr.endsWith(detail)) addr = addr.slice(0, -detail.length).trim();
      return {
        name: pureName(val('c_name')), j1: val('c_jumin1').replace(/\D/g, '').slice(0, 6), j2: val('c_jumin2').replace(/\D/g, '').slice(0, 7),
        phone: val('c_tel2').replace(/\D/g, ''), com: val('c_tel2_com'), zip: val('c_zipcode1'), addr, detail,
        svc: { internet: /인터넷/.test(all.replace(/인터넷\s*전화/g, '')), tv: /tv|셋탑/i.test(all), phone: /전화/.test(all) },
        prodText: all,
        oss: /oss/i.test(sets.join(' ')) || /전환\s*(해지|가입)|oss/i.test(val('g_bigo')),
        pay, bank: selText('g_bank_idx'), bankNo: val('g_bank_no').replace(/\D/g, ''),
        card: selText('g_card_idx'), cardNo: val('g_card_no').replace(/\D/g, ''), cardMMYY: mmyy,
      };
    }
    W.addEventListener('message', e => {
      if (e.origin !== 'https://hcoc.uplus.co.kr' || !e.data || e.data.kkf !== 'need-lgu-cust') return;
      // 홈 청약 화면은 모르는 신호를 받으면 "시스템 에러"를 띄움 → 그 화면으로는 아무것도 보내지 않고,
      // 물어본 쪽이 같이 건네준 전용 통로(port)로만 답함. 통로가 없으면 답하지 않음
      const port = e.ports && e.ports[0]; if (!port) return;
      let msg;
      try { msg = { kkf: 'lgu-cust', cust: lguCust() }; } catch (x) { msg = { kkf: 'lgu-err', msg: String(x && x.message || x) }; }
      try { port.postMessage(msg); } catch (y) {}
    });
    // KT 간편 신청서 탭이 요청하면 이름·생년월일·성별자리·휴대폰·통신사·상품만 넘김 (주민번호 뒷자리 전체는 넘기지 않음)
    function ktCust() {
      const l = lguCust(), yy = l.j1.slice(0, 2), g = l.j2.slice(0, 1);
      const cen = /[1256]/.test(g) ? '19' : /[3478]/.test(g) ? '20' : /[90]/.test(g) ? '18' : (Number(yy) > new Date().getFullYear() % 100 ? '19' : '20');
      const t = l.prodText.replace(/\s/g, '');
      const voip = /인터넷전화|070|voip/i.test(t), pstn = /일반전화|집전화|유선전화|pstn/i.test(t);
      return { name: l.name, y: l.j1.length === 6 ? cen + yy : '', m: l.j1.slice(2, 4), d: l.j1.slice(4, 6), phone: l.phone, j1: l.j1, g, com: l.com,
        svc: { internet: /인터넷/.test(t.replace(/인터넷전화/g, '')), tv: /tv|셋탑|지니/i.test(t), voip, pstn, phoneUnknown: /전화/.test(t) && !voip && !pstn } };
    }
    W.addEventListener('message', e => {
      if (e.origin !== 'https://online.kt.com' || !e.data || e.data.kkf !== 'need-kt-cust') return;
      e.source.postMessage({ kkf: 'kt-cust', cust: ktCust() }, e.origin);
    });
    // 우리정보 고객관리시스템(workline.kr) 탭이 요청하면 접수등록용 고객정보를 브라우저 안에서만 넘김 (KT + 상부점 우리정보일 때만)
    const isKtWoori = () => {
      const comp = document.querySelector('[name="g_article1_idx"]');
      const ct = comp && comp.selectedIndex > -1 ? comp.options[comp.selectedIndex].text : '';
      return /^\s*kt\s*$/i.test(ct) && /^우리정보$/.test(norm(selText('g_trans_out_dealer')));
    };
    async function wlCust() {
      const l = lguCust();
      const cur = (location.search.match(/g_goods_idx=(\d+)/) || [])[1] || '';
      const cell = td => { const s = td && td.querySelector('[title]'); return ((s && s.getAttribute('title')) || (td ? td.textContent : '') || '').trim(); };
      const rows = [];
      document.querySelectorAll('table').forEach(t => {
        if (t.querySelector('table')) return;
        const head = Array.from(t.querySelectorAll('tr:first-child th')).map(th => th.textContent.replace(/\s/g, ''));
        const ci = head.indexOf('통신사'), pi = head.indexOf('상품명'), oi = head.indexOf('옵션'), si = head.indexOf('셋탑박스');
        if (pi < 0 || oi < 0) return;
        Array.from(t.querySelectorAll('tr')).slice(1).forEach(tr => {
          const td = tr.querySelectorAll('td'); if (td.length < head.length) return;
          const a = tr.querySelector('a[href*="g_goods_idx="]');
          rows.push({ com: ci > -1 ? cell(td[ci]) : '', prod: cell(td[pi]), opt: cell(td[oi]), settop: si > -1 ? cell(td[si]) : '', service: null,
            idx: a ? ((a.getAttribute('href').match(/g_goods_idx=(\d+)/) || [])[1] || '') : '', href: a ? a.href : '' });
        });
      });
      let list = rows.filter(r => /^\s*kt\s*$/i.test(r.com));
      if (!list.length) list = [{ com: 'KT', prod: selText('g_article2_idx'), opt: selText('g_article3_idx'), settop: selText('g_code_sale'), service: null, idx: cur, href: '' }];
      // 부가서비스(와이파이 등)는 목록 표에 없어서: 지금 화면 상품은 화면에서, 다른 상품은 그 상품 화면을 읽어 옴
      await Promise.all(list.map(async r => {
        if (!r.idx || r.idx === cur) { r.service = selText('g_code_service'); return; }
        if (!r.href || !/인터넷/.test(r.prod) || /전화/.test(r.prod)) return;
        try {
          const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 4000);
          const res = await fetch(r.href, { credentials: 'include', signal: ac.signal }); clearTimeout(tm);
          const doc = new DOMParser().parseFromString(new TextDecoder(document.characterSet || 'euc-kr').decode(await res.arrayBuffer()), 'text/html');
          const o = doc.querySelector('[name="g_code_service"] option[selected]');
          if (o && o.value !== '0') r.service = o.textContent.trim();
        } catch (e) {}
      }));
      const ctype = (document.querySelector('[name="c_type"]:checked') || {}).value || '';
      const memo = document.querySelector('textarea[name="g_bigo"]');
      return {
        key: cur, name: l.name, personal: !ctype || ctype === 'A', j1: l.j1, j2: l.j2, zip: l.zip, addr: [l.addr, l.detail].filter(Boolean).join(' '),
        phone: l.phone, com: l.com, email: val('c_email'), date: val('g_date_yuchi'),
        pay: l.pay, bank: l.bank, bankNo: val('g_bank_no'), card: l.card, cardNo: val('g_card_no'), cardMMYY: l.cardMMYY, cardName: val('g_card_name'),
        gBank: selText('g_sp_bank_idx'), gNo: val('g_sp_bank_no'), gName: val('g_sp_bank_name'),
        memo: memo ? memo.value.trim() : '',
        rows: list.map(r => ({ prod: r.prod, opt: r.opt, settop: r.settop, service: r.service })),
      };
    }
    W.addEventListener('message', e => {
      if (e.origin !== 'https://workline.kr' || !e.data || e.data.kkf !== 'need-wl-cust' || !isKtWoori()) return;
      const src = e.source, org = e.origin;
      wlCust().then(cust => { try { src.postMessage({ kkf: 'wl-cust', cust }, org); } catch (x) {} });
    });
    // 힘콤 접수 화면(ontongworks.kr) 탭이 요청하면 접수용 고객정보를 브라우저 안에서만 넘김 (LG U+ + 상부점 힘콤일 때만)
    const isLguHim = () => {
      const comp = document.querySelector('[name="g_article1_idx"]');
      const ct = comp && comp.selectedIndex > -1 ? comp.options[comp.selectedIndex].text : '';
      return /^\s*lg\s*u\+?\s*$/i.test(ct) && /^힘콤$/.test(norm(selText('g_trans_out_dealer')));
    };
    function hcCust() {
      const l = lguCust(), g = l.j2.slice(0, 1);
      const cen = /[1256]/.test(g) ? '19' : /[3478]/.test(g) ? '20' : /[90]/.test(g) ? '18' : '';
      const cell = td => { const s = td && td.querySelector('[title]'); return ((s && s.getAttribute('title')) || (td ? td.textContent : '') || '').trim(); };
      const rows = [];
      document.querySelectorAll('table').forEach(t => {
        if (t.querySelector('table')) return;
        const head = Array.from(t.querySelectorAll('tr:first-child th')).map(th => th.textContent.replace(/\s/g, ''));
        const ci = head.indexOf('통신사'), pi = head.indexOf('상품명'), oi = head.indexOf('옵션');
        if (pi < 0 || oi < 0) return;
        Array.from(t.querySelectorAll('tr')).slice(1).forEach(tr => { const td = tr.querySelectorAll('td'); if (td.length >= head.length && (ci < 0 || /lg\s*u/i.test(cell(td[ci])))) rows.push({ prod: cell(td[pi]), opt: cell(td[oi]) }); });
      });
      if (!rows.length) rows.push({ prod: selText('g_article2_idx'), opt: selText('g_article3_idx') });
      const memo = document.querySelector('textarea[name="g_bigo"]');
      return {
        key: (location.search.match(/g_goods_idx=(\d+)/) || [])[1] || '', name: l.name, j1: l.j1, j2: l.j2, birth8: cen && l.j1.length === 6 ? cen + l.j1 : '',
        phone: l.phone, com: l.com, addr: l.addr, detail: l.detail, email: val('c_email'), hope: val('g_date_hope'),
        pay: l.pay, bank: l.bank, bankNo: l.bankNo, bankName: val('g_bank_name'), card: l.card, cardNo: l.cardNo, cardMMYY: l.cardMMYY, cardName: val('g_card_name'),
        gBank: selText('g_sp_bank_idx'), gNo: val('g_sp_bank_no').replace(/\D/g, ''), gName: val('g_sp_bank_name'),
        memo: memo ? memo.value.trim() : '', rows,
        oss: l.oss ? ossInfo(Array.from(document.querySelectorAll('textarea[name="g_bigo"]')).map(t => t.value).join('\n')) : null,
      };
    }
    // 기타내용에 적힌 원스탑(OSS 전환) 양식 읽기: 신청인/생년월일/휴대폰번호/해지신청 통신사·상품·주소/설치희망일/해지희망일
    function ossInfo(text) {
      const g = re => { const m = String(text || '').match(re); return m ? m[1].trim() : ''; };
      return {
        owner: g(/신청인\s*[:：]\s*([^\n]+)/), birth: g(/생년월일\s*[:：]\s*(\d{6,8})/), phone: g(/휴대폰\s*번호\s*[:：]\s*([\d\- ]+)/).replace(/\D/g, ''),
        telco: g(/해지\s*신청\s*통신사\s*[:：]\s*([^\n]+)/), prod: g(/해지\s*신청\s*상품[^:：\n]*[:：]\s*([^\n]+)/), addr: g(/해지\s*신청\s*주소\s*[:：]\s*([^\n]+)/),
        open: g(/설치\s*희망일\s*[:：]\s*([^\n]+)/), cancel: g(/해지\s*희망일\s*[:：]\s*([^\n]+)/),
      };
    }
    W.addEventListener('message', e => {
      if (e.origin !== 'https://ontongworks.kr' || !e.data || e.data.kkf !== 'need-hc-cust' || !isLguHim()) return;
      e.source.postMessage({ kkf: 'hc-cust', cust: hcCust() }, e.origin);
    });
    // SKB 탭이 요청하면 본인인증용 고객정보를 브라우저 안에서만 넘김 (주소창에 싣지 않음)
    W.addEventListener('message', e => {
      if (e.origin !== 'https://yes.skbroadband.com' || !e.data || e.data.kkf !== 'need-cust') return;
      const cust = {
        name: pureName(val('c_name')),
        birth: val('c_jumin1').replace(/\D/g, '').slice(0, 6),
        nameCheck: !/^[가-힣]{2,5}$/.test(pureName(val('c_name'))),
        g: val('c_jumin2').replace(/\D/g, '').slice(0, 1),
        phone: val('c_tel2').replace(/\D/g, ''),
        com: val('c_tel2_com'),
      };
      e.source.postMessage({ kkf: 'cust', cust }, e.origin);
    });
    const btn = document.createElement('span');
    btn.className = 'btn_m_blue01';
    btn.id = 'kkf-skb-send';
    btn.textContent = '인증 전송';
    btn.style.marginLeft = '4px';
    btn.style.background = '#ff9000'; btn.style.color = '#fff'; btn.style.borderColor = '#ff9000';
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    const send = kind => {   // kind: 'auth' = 인증 전송, 'reg' = 상부점 전송(실제 고객등록)
      const TAG = kind === 'reg' ? '[상부점 전송]' : '[인증 전송]';
      const comp = document.querySelector('[name="g_article1_idx"]');
      const ct = comp && comp.selectedIndex > -1 ? comp.options[comp.selectedIndex].text : '';
      const st = sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text.trim() : '';
      if (/^\s*lg\s*u\+?\s*$/i.test(ct)) {
        // LG U+ → 홈 청약 시스템 (상부점 힘콤만)
        // 힘콤: 「인증 전송」은 U+ 홈 청약, 「상부점 전송」은 힘콤 접수 등록 화면
        if (/^힘콤$/.test(norm(st)) && kind === 'reg') { const w = W.open(HC_URL, 'kkf_hc'); setTimeout(() => { try { w.postMessage({ kkf: 'hc-new' }, 'https://ontongworks.kr'); } catch (x) {} }, 700); return; }
        if (/^힘콤$/.test(norm(st))) { W.open(LGU_URL + '#kkf_lgu=1', 'kkf_lgu'); return; }
        if (/^두웰$/.test(norm(st))) { alert(TAG + ' 두웰은 아직 U+ 홈 청약 시스템에 전송대리점 선택이 없어요.'); return; }
        alert(TAG + ' LG U+는 상부점이 힘콤일 때만 보낼 수 있어요. (현재: ' + (st || '없음') + ')'); return;
      }
      if (kind === 'reg' && /^\s*kt\s*$/i.test(ct)) {
        // KT → 상부점 우리정보의 고객관리시스템 접수등록. 이미 열려 있으면 새 고객으로 바꾸라고 알림
        if (/^우리정보$/.test(norm(st))) { const w = W.open(WL_URL, 'kkf_wl'); setTimeout(() => { try { w.postMessage({ kkf: 'wl-new' }, 'https://workline.kr'); } catch (x) {} }, 700); return; }
        alert(TAG + ' KT는 아직 상부점 "우리정보"만 보낼 수 있어요. (현재: ' + (st || '없음') + ')'); return;
      }
      if (kind === 'reg') { alert(TAG + ' ' + (ct.trim() || '이 통신사') + '의 상부 고객등록 화면은 아직 준비 중이에요.\n(인증 화면은 「인증 전송」 버튼을 눌러주세요)'); return; }
      if (/^\s*kt\s*$/i.test(ct)) {
        // KT → 상부점 우리정보의 간편 신청서
        if (/^우리정보$/.test(norm(st))) { W.open(KT_WOORI_URL + '#kkf_kt=1', 'kkf_kt'); return; }
        alert(TAG + ' KT는 아직 상부점 "우리정보"만 보낼 수 있어요. (현재: ' + (st || '없음') + ')'); return;
      }
      if (!/sk브로드|skb/i.test(ct)) { alert(TAG + ' 인증 화면은 아직 SKB, KT(우리정보)만 있어요 (통신사: ' + (ct.trim() || '없음') + ')'); return; }
      if (!st) { alert(TAG + ' 상부점이 선택되어 있지 않아요. 상부점을 먼저 골라주세요.'); return; }
      const hit = AGENCY.find(([re]) => re.test(norm(st)));
      if (!hit) { alert(TAG + ' "' + st + '" 상부점은 SKB 사전동의 연결이 없어요.'); return; }
      if (!hit[1]) {
        if (!confirm(TAG + ' "' + st + '"은(는) 자동 대리점 연결에서 제외돼 있어요.\n대리점은 직접 검색해서 고르세요. 그래도 열까요?')) return;
      }
      W.open(SKB_URL + '#kkf_agency=' + encodeURIComponent(hit[1] || '') + '&kkf_from=' + encodeURIComponent(st), 'kkf_skb');
    };
    btn.onclick = () => send('auth');
    const btn2 = btn.cloneNode(false);
    btn2.id = 'kkf-upper-send';
    btn2.textContent = '상부점 전송';
    btn2.style.background = '#2f6fed'; btn2.style.borderColor = '#2f6fed';
    btn.parentNode.insertBefore(btn2, btn.nextSibling);
    btn2.onclick = () => send('reg');
  }


  // ── 2) SKB 사전동의 화면: 대리점 자동 선택 + 서비스 체크 ──
  function initSkb() {
    if (!/viewId=V_COMM0065/.test(location.search) || !document.authForm) return;
    const hp = new URLSearchParams(location.hash.slice(1));
    let code = hp.get('kkf_agency');
    let fromS = '';
    const from = hp.get('kkf_from') || '';
    try {
      if (code !== null) sessionStorage.setItem('kkfAgency', JSON.stringify({ code, from }));
      else { const s = JSON.parse(sessionStorage.getItem('kkfAgency') || 'null'); if (s) { code = s.code; fromS = s.from; } }
    } catch (e) {}

    const box = document.createElement('div');
    box.id = 'kkf-skb';
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;width:300px;background:#fff;border:2px solid #ff9000;border-radius:12px;padding:10px 12px;font:13px/1.5 "Malgun Gothic",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    document.body.appendChild(box);
    const lines = { agency: '대리점: 확인 중…', svc: '서비스: 본인인증 후 자동 체크', cust: '본인인증: 고객정보 받는 중…' };
    const draw = () => { box.innerHTML = '<b>우리웹 자동입력</b><br>' + lines.agency + '<br>' + lines.cust + '<br>' + lines.svc + '<br><span style="color:#777;font-size:11px">보안문자·인증번호 입력과 문자 발송은 직접 해주세요.</span>'; };
    draw();

    // 대리점: 팝업이 쓰는 검색을 직접 불러서 코드 → 이름 확인 후 선택
    if (code) {
      W.__kkfAgencyCb = function (result) {
        const list = (result && result.AGENCY) || [];
        const a = list.find(x => String(x.org_cd).toUpperCase() === code.toUpperCase()) || (list.length === 1 ? list[0] : null);
        if (a && typeof W.fnSetAgency === 'function') { W.fnSetAgency(a.org_cd, a.org_nm); lines.agency = '대리점: <b style="color:#1a7f37">' + a.org_nm + '</b> (' + a.org_cd + ')'; }
        else lines.agency = '대리점: <b style="color:#c00">' + code + ' 검색 결과 없음 — 직접 선택</b>';
        draw();
      };
      try {
        const act = new W.Action('S_COMM0030', 'V_COMM0034', '__kkfAgencyCb', false);
        act.addParam('s_type', 's_cd');
        act.addParam('s_val', code.toUpperCase());
        act.run('');
      } catch (e) { lines.agency = '대리점: <b style="color:#c00">자동 검색 실패 — 직접 선택</b>'; draw(); }
    } else {
      lines.agency = '대리점: <b style="color:#c00">' + ((from || fromS) ? (from || fromS) + ' 상부점은 자동 연결 제외 — ' : '') + '직접 검색해서 고르세요</b>';
      draw();
    }

    // 서비스 체크: 신청 서비스 전체 + SKT결합상품 체크 / 전환가입·제휴결합은 해제
    const WANT_ON = ['chk1_1', 'chk1_2', 'chk1_3', 'chk1_4', 'chk1_5', 'chk2_1'];
    function applyChecks() {
      document.querySelectorAll('form[name="authForm"] input[type="checkbox"]').forEach(el => {
        if (el.id === 'agree_txt_chk' || el.id === 'chk1_6') return;
        const want = WANT_ON.includes(el.id);
        if (el.checked !== want) el.click();
      });
      lines.svc = '서비스: <b style="color:#1a7f37">신청 서비스 전체, SKT결합 체크됨</b>';
      draw();
    }
    // 본인인증이 끝나면(SKB가 체크를 모두 풀어버림) 다시 체크
    // 본인인증용 고객정보: 우리웹 탭에서 받아 두고, 본인인증 창(kmcert)이 요청하면 넘김
    let cust = null;
    W.addEventListener('message', e => {
      if (!e.data) return;
      if (/^https?:\/\/(www\.)?dadream\.net$/.test(e.origin) && e.data.kkf === 'cust' && e.data.cust) {
        cust = e.data.cust;
        lines.cust = '본인인증: <b style="color:#1a7f37">' + (cust.name || '이름 없음') + '</b> 정보 준비됨 (창에 자동 입력)';
        draw();
      } else if (e.origin === 'https://www.kmcert.com' && e.data.kkf === 'need-cust' && cust) {
        e.source.postMessage({ kkf: 'cust', cust }, e.origin);
      }
    });
    if (W.opener) {
      let n = 0;
      const ask = setInterval(() => { if (cust || ++n > 15) return clearInterval(ask); try { W.opener.postMessage({ kkf: 'need-cust' }, '*'); } catch (e) {} }, 1000);
      try { W.opener.postMessage({ kkf: 'need-cust' }, '*'); } catch (e) {}
    } else { lines.cust = '본인인증: 우리웹에서 열지 않아 고객정보 없음'; draw(); }
    // 「동의합니다」는 항상 체크 (본인인증 전에 필요)
    const agree = document.getElementById('agree_txt_chk');
    if (agree && !agree.checked) agree.click();
    const pass = document.getElementById('pass');
    let last = pass ? pass.value : '';
    setInterval(() => {
      const v = pass ? pass.value : '';
      if (v === 'OK' && last !== 'OK') setTimeout(applyChecks, 300);
      last = v;
    }, 500);
    if (pass && pass.value === 'OK') applyChecks();
  }

  // ── 3) 본인인증 창(한국모바일인증): 통신사 선택, SMS 선택, 이름·생년월일·휴대폰 미리 입력 ──
  //    보안문자·인증번호·약관 동의·「다음」 진행은 직원/고객이 직접
  function initKmc() {
    if (!W.opener || !/^\/kmcis\//.test(location.pathname)) return;
    const COM = { 'SK': 'SKT', 'KT': 'KTF', 'LG': 'LGT', 'SK알뜰폰': 'SKM', 'KT알뜰폰': 'KTM', 'LG알뜰폰': 'LGM' };
    const set = (id, v) => {
      const el = document.getElementById(id); if (!el || !v) return false;
      el.value = v;
      ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
      return true;
    };
    const note = msg => {
      let b = document.getElementById('kkf-kmc');
      if (!b) { b = document.createElement('div'); b.id = 'kkf-kmc'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff7e6;border:2px solid #ff9000;border-radius:10px;padding:6px 10px;font:12px/1.5 "Malgun Gothic",sans-serif'; document.body.appendChild(b); }
      b.textContent = msg;
    };
    let done = false;
    W.addEventListener('message', e => {
      if (done || e.origin !== 'https://yes.skbroadband.com' || !e.data || e.data.kkf !== 'cust') return;
      done = true;
      const c = e.data.cust || {};
      const page = location.pathname;
      if (/kmcisHp00\.jsp/.test(page)) {
        const code = COM[String(c.com || '').replace(/\s/g, '')];
        const btn = code && document.querySelector('.mobileCo[value="' + code + '"]');
        let flag = ''; try { flag = sessionStorage.getItem('kkfCoClicked') || ''; } catch (x) {}
        if (btn && flag !== code) { try { sessionStorage.setItem('kkfCoClicked', code); } catch (x) {} note('우리웹 통신사(' + c.com + ')로 선택해요'); btn.click(); }
        else note(code ? '우리웹 통신사: ' + c.com + ' — 맞는 통신사를 눌러주세요' : '우리웹에 통신사가 없어요 — 직접 선택해 주세요');
      } else if (/kmcisHp01\.jsp/.test(page)) {
        const sms = document.querySelector('.certAuthCheck[value="SMS"]');
        if (sms) sms.click();
        setTimeout(() => {   // 본인확인 이용 동의 자동 체크
          const ag = document.getElementById('mobileCertAgree');
          if (ag && !ag.checked) ag.click();
          if (!(ag && ag.checked)) { note('문자(SMS) 인증을 골랐어요. 본인확인 이용 동의는 직접 체크 후 「다음」'); return; }
          note('문자(SMS) 인증 선택, 본인확인 이용 동의 체크 — 「다음」으로 넘어가요');
          setTimeout(() => {   // 「다음」 자동 클릭
            const nx = document.getElementById('btnCertAuthStart');
            if (nx && ag.checked) nx.click(); else note('문자(SMS) 인증 선택, 본인확인 이용 동의 체크 — 「다음」을 눌러주세요');
          }, 400);
        }, 300);
      } else if (/kmcisSms01\.jsp/.test(page)) {
        const vals = { userName: c.name, myNum1: c.birth, myNum2: c.g, mobileNo: c.phone };
        const ok = Object.keys(vals).map(id => set(id, vals[id])).filter(Boolean).length;
        if (!ok) { note('우리웹 고객정보가 비어 있어요 — 직접 입력해 주세요'); return; }
        if (c.nameCheck) { note('우리웹 고객정보로 채웠어요 (이름 확인 필요) — 확인하며 「다음」, 보안문자는 직접 입력'); return; }
        note('우리웹 고객정보로 채웠어요 — 중간 「다음」은 자동, 보안문자 입력 후 마지막 「다음」은 직접');
        // 중간 단계의 「다음」 자동 클릭 (보안문자 단계의 마지막 「다음」은 누르지 않음)
        const clicked = new Set(); let n = 0;
        const t = setInterval(() => {
          if (++n > 40) return clearInterval(t);
          const cap = document.querySelector('.step_captcha');
          const b = Array.from(document.querySelectorAll('button.btn_next')).find(x => !x.classList.contains('btnLayerClose') && x.offsetParent !== null);
          if (!b) return;
          if (b.classList.contains('btnSubmit') || (cap && cap.classList.contains('on'))) { clearInterval(t); note('우리웹 고객정보로 채웠어요 — 보안문자를 입력하고 「다음」을 눌러주세요'); return; }
          const ins = Array.from(document.querySelectorAll('.step_item.on input')).filter(i => i.type !== 'hidden' && i.id !== 'securityNum');
          ins.forEach(i => { if (!i.value && vals[i.id]) set(i.id, vals[i.id]); });   // 사이트가 칸을 비웠으면 다시 넣음
          if (ins.some(i => !i.value)) { if (n > 12) { clearInterval(t); note('비어 있는 칸이 있어요 — 직접 입력 후 「다음」'); } return; }
          const key = b.className;
          if (clicked.has(key)) return;
          clicked.add(key); b.click();
        }, 500);
      }
    });
    try { W.opener.postMessage({ kkf: 'need-cust' }, 'https://yes.skbroadband.com'); } catch (e) {}
    setTimeout(() => { if (!done) try { W.opener.postMessage({ kkf: 'need-cust' }, 'https://yes.skbroadband.com'); } catch (e) {} }, 1500);
  }

  if (/dadream\.net$/.test(location.hostname)) initWooriweb();
  if (/(^|\.)kmcert\.com$/.test(location.hostname)) initKmc();
  if (/yes\.skbroadband\.com$/.test(location.hostname)) {
    // 로그인 화면으로 먼저 가더라도 대리점 정보는 이 탭에 기억해 둠
    try {
      const hp = new URLSearchParams(location.hash.slice(1));
      if (hp.has('kkf_agency')) sessionStorage.setItem('kkfAgency', JSON.stringify({ code: hp.get('kkf_agency'), from: hp.get('kkf_from') || '' }));
    } catch (e) {}
    initSkb();
  }
})();

// ── 우리웹 → LG U+ 홈 청약 시스템(hcoc.uplus.co.kr) 고객정보 입력 도우미 ──
// 로그인·실명인증 인증번호·문자인증·「확인」「다음」 버튼은 직원이 직접
(function () {
  'use strict';
  const W = window;
  if (!/^hcoc\.uplus\.co\.kr$/.test(location.hostname)) return;
  try { if (/kkf_lgu=1/.test(location.hash)) sessionStorage.setItem('kkfLgu', '1'); } catch (e) {}
  let on = false; try { on = sessionStorage.getItem('kkfLgu') === '1'; } catch (e) {}
  // 홈 청약 화면은 '자기를 연 창'을 지워 버리므로, 페이지 시작 때 기억해 둔 것(__kkfOpener)을 먼저 씀
  const OPENER = W.__kkfOpener || W.opener;
  if (!on || !OPENER) return;

  const BANK = [[/국민|kb/i, 'KB국민'], [/농협|nh/i, 'NH농협은행'], [/기업|ibk/i, '기업'], [/신한/, '신한'], [/우리/, '우리'], [/하나|외환/, '하나'],
    [/카카오/, '카카오뱅크'], [/k뱅크|케이뱅크/i, '케이뱅크'], [/토스/, '토스뱅크'], [/새마을/, '새마을금고'], [/신협/, '신협'], [/우체국/, '우체국'],
    [/수협/, '수협중앙회'], [/대구/, '대구'], [/부산/, '부산'], [/경남/, '경남'], [/광주/, '광주'], [/전북/, '전북'], [/제주/, '제주'],
    [/제일|sc/i, 'SC제일'], [/씨티/, '한국씨티'], [/산업/, '산업']];
  const CARD = [[/신한/, '신한카드'], [/kb|국민/i, '국민카드'], [/삼성/, '삼성카드'], [/현대/, '현대카드'], [/롯데/, '롯데(구 아멕스)카드'],
    [/우리/, '우리카드'], [/농협|nh/i, 'NH카드'], [/비씨|bc/i, 'BC카드'], [/하나|외환/, 'KEB하나'], [/씨티/, '씨티카드']];
  const TELECOM = { 'SK': 'SKT', 'KT': 'KT', 'LG': 'LG U+', 'SK알뜰폰': '[알뜰폰] SKT', 'KT알뜰폰': '[알뜰폰] KT', 'LG알뜰폰': '[알뜰폰] LG U+' };

  let c = null;            // 우리웹 고객정보
  const pickState = {};   // 은행·카드 선택 창별 시도 기록
  const T = { dealSeen: 0, dealGone: 0, formSeen: 0 };   // 판매자 창이 뜬/닫힌 시각, 신규가입 화면이 보인 시각
  const log = [];          // 한 일
  const once = new Set();  // 한 번만 하는 동작
  const by = suffix => Array.from(document.querySelectorAll('[id$="' + suffix + '"]')).filter(vis);
  // 화면에 보이는지. (창이 '고정 위치'로 떠 있으면 offsetParent 가 비어서 안 보이는 것으로 잘못 판단하던 문제가 있어, 실제 그려진 영역으로 판단)
  const vis = el => { try { return !!(el && el.getClientRects().length && W.getComputedStyle(el).visibility !== 'hidden'); } catch (e) { return false; } };
  const say = (k, msg) => { if (!log.some(x => x[0] === k)) { log.push([k, msg]); draw(); } };

  // WebSquare 컴포넌트에 값 넣기: 컴포넌트 API → 안 되면 화면 값 + 이벤트
  function comp(el) { try { return W.WebSquare && W.WebSquare.util && W.WebSquare.util.getComponentById ? W.WebSquare.util.getComponentById(el.id) : null; } catch (e) { return null; } }
  function setVal(el, v) {
    if (!el || v == null || v === '') return false;
    if (el.dataset.kkf === String(v)) return false;
    if (el.value && el.value !== v && el.dataset.kkf === undefined && el.value.trim() !== '') { el.dataset.kkf = ''; return false; } // 직원이 넣은 값은 건드리지 않음
    try { el.focus(); } catch (e) {}
    let ok = false;
    const cp = comp(el);
    try { if (cp && typeof cp.setValue === 'function') { cp.setValue(v); ok = true; } } catch (e) {}
    if (el.value !== v) {
      const d = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value');
      try { d.set.call(el, v); } catch (e) { el.value = v; }
    }
    ['keydown', 'input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
    try { el.blur(); } catch (e) {}
    el.dataset.kkf = String(v);
    return true;
  }
  const clickOnce = (key, el) => { if (!el || once.has(key)) return false; once.add(key); el.click(); return true; };

  function keyword(addr) {
    const t = String(addr || '').replace(/\([^)]*\)/g, ' ');
    let m = t.match(/([가-힣0-9]+(?:로|길)(?:\s*\d+번?길)?)\s*(\d+(?:-\d+)?)/);
    if (m) return m[1].replace(/\s+/g, '') + ' ' + m[2];
    m = t.match(/([가-힣0-9]+(?:동|리|가))\s+(산\s*)?(\d+(?:-\d+)?)/);
    return m ? m[1] + ' ' + (m[2] ? '산 ' : '') + m[3] : t.trim().split(/\s+/).slice(-2).join(' ');
  }
  function detailParts(d) {
    // 괄호 안(법정동·아파트 이름)은 빼고 읽음. 동은 숫자 동(1902동)을 먼저, 없으면 한 글자 동(A동, 가동)만 — "호평동" 같은 동네 이름은 동으로 보지 않음
    const t = String(d || '').replace(/\([^)]*\)/g, ' ');
    // 동·층·호 칸에는 한글이 들어가면 안 됨 → 숫자 동(1902동)만, 없으면 영문 한 글자 동(A동)만 읽음. "가동"·"호평동"은 넣지 않음
    const dong = (t.match(/(\d+)\s*동(?![가-힣])/) || t.match(/(?:^|[^0-9A-Za-z가-힣])([A-Za-z])\s*동(?![가-힣])/) || [])[1] || '';
    // 호: "1901호" → 뒤 두 자리가 호(1), 그 앞이 층(19). "15층"처럼 층이 따로 적혀 있으면 그 층을 씀. 두 자리 이하(5호)는 호만
    let flr = (t.match(/(\d+)\s*층/) || [])[1] || '', ho = (t.match(/(\d+)\s*호/) || [])[1] || '';
    if (ho.length > 2) { if (!flr) flr = String(Number(ho.slice(0, -2))); ho = String(Number(ho.slice(-2))); }
    else if (ho) ho = String(Number(ho));
    return { dong, flr, ho };
  }

  function tick() {
    if (!c) return;
    // 0) 로그인과 「홈 신규 가입」 화면으로 가는 것은 직원이 직접 (자동으로 메뉴를 누르지 않음)

    // 1) 판매자 정보 창: 전송대리점 확인 (「확인」은 직접)
    const deal = document.getElementById('posSelect_wframe_deal_select_input_0');
    const now = Date.now();
    if (deal && vis(deal)) { if (!T.dealSeen) T.dealSeen = now; T.dealGone = 0; } else if (T.dealSeen && !T.dealGone) T.dealGone = now;
    // 판매자 창이 뜨고 1.5초쯤 지나 화면이 자리 잡은 뒤에 고름 (뜨자마자 건드리면 화면이 오류를 낼 수 있음)
    if (deal && vis(deal) && now - T.dealSeen > 1500) {
      const o = Array.from(deal.options).find(x => x.text.includes('힘콤'));
      if (o && !once.has('deal')) { once.add('deal'); if (deal.value !== o.value) { deal.value = o.value; deal.dispatchEvent(new Event('change', { bubbles: true })); } say('deal', '전송대리점: ' + o.text.trim() + ' — 「확인」을 눌러주세요'); }
      else if (!o) say('deal', '⚠ 전송대리점에 힘콤이 없어요 — 직접 확인');
    }

    // 2) 우편번호 검색 창(설치주소·청구주소): 검색어 넣고 검색, 결과 선택은 직접
    by('_wframe_srchTgt').concat(by('_wframe_addrKey')).forEach(inp => {
      if (inp.dataset.kkf !== undefined) return;
      if (setVal(inp, keyword(c.addr))) {
        const btn = Array.from(inp.closest('.w2window_content, .w2wframe').querySelectorAll('input[type="button"]')).find(b => b.value === '검색' && vis(b));
        if (btn) setTimeout(() => btn.click(), 200);
        say('addr' + inp.id, '주소 검색: "' + keyword(c.addr) + '" — 주소와 건물을 고른 뒤, 상세주소 칸(동)을 누르면 동·층·호를 채워요' + (c.detail ? ' (우리웹: ' + c.detail + ')' : ''));
      }
    });
    // 2-1) 검색 결과에서 주소를 고르는 것과 건물 선택은 직원이 직접.
    //      동·층·호는 직원이 상세주소 칸(동/층/호)을 눌렀을 때 채움 (아래 focusin 처리)

    // 3) 실명인증(본인인증) 창: 통신사·이름·주민번호·휴대폰. 인증번호받기/인증번호는 직접
    const tel = by('_wframe_telecomDiv_input_0')[0];
    if (tel) {
      const want = TELECOM[String(c.com || '').replace(/\s/g, '')];
      const o = want && Array.from(tel.options).find(x => x.text.trim() === want);
      if (o && !once.has('tel' + tel.id)) { once.add('tel' + tel.id); tel.value = o.value; tel.selectedIndex = o.index; tel.dispatchEvent(new Event('change', { bubbles: true })); }
      const root = tel.closest('.w2wframe') || document;
      const q = s => Array.from(root.querySelectorAll('[id$="' + s + '"]')).filter(vis)[0];
      let n = 0;
      n += setVal(q('_wframe_custName'), c.name) ? 1 : 0;
      n += setVal(q('_wframe_custIdCard_1A'), c.j1) ? 1 : 0; setVal(q('_wframe_custIdCard_2A'), c.j2);
      n += setVal(q('_wframe_custIdCard_1'), c.j1) ? 1 : 0; setVal(q('_wframe_custIdCard_2'), (c.j2 || '').slice(0, 1));
      n += setVal(q('_wframe_hpNumber'), c.phone) ? 1 : 0;
      if (n) say('real', '실명인증 창 입력' + (o ? '' : ' (통신사는 직접 선택)') + ' — 「인증번호받기」와 인증번호는 직접');
    }

    // 4) 은행/카드 선택 창
    document.querySelectorAll('.w2popup_window').forEach(p => {
      if (!vis(p)) return;
      const title = (p.querySelector('.w2window_header_title') || {}).textContent || '';
      const isBank = /은행 선택/.test(title), isCard = /카드 선택/.test(title);
      if (!isBank && !isCard) return;
      const src = isBank ? c.bank : c.card, map = isBank ? BANK : CARD;
      const hit = map.find(([re]) => re.test(src || ''));
      const lab = hit && Array.from(p.querySelectorAll('label')).find(l => l.textContent.trim() === hit[1]);
      if (lab) {
        // 목록이 뜨고 0.8초 뒤부터, 반영될 때까지 방식을 바꿔 가며 최대 3번 시도 (반영되면 창이 닫힘)
        const st = pickState[p.id] || (pickState[p.id] = { seen: Date.now(), n: 0, last: 0 });
        const tnow = Date.now();
        if (tnow - st.seen < 800 || tnow - st.last < 1200 || st.n >= 3) { if (st.n >= 3) say((isBank ? 'bank' : 'card') + 'f', '⚠ ' + (isBank ? '은행' : '카드사') + ' "' + hit[1] + '"을 자동으로 고르지 못했어요 — 목록에서 직접 눌러주세요'); return; }
        st.n++; st.last = tnow;
        const inp = (lab.htmlFor && document.getElementById(lab.htmlFor)) || (lab.previousElementSibling && lab.previousElementSibling.tagName === 'INPUT' ? lab.previousElementSibling : null);
        const mouse = (el, evs) => evs.forEach(ev => el.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: W })));
        try { lab.scrollIntoView({ block: 'center' }); } catch (x) {}
        if (st.n === 1) { mouse(lab, ['mouseover', 'mousedown', 'mouseup']); lab.click(); }                 // 사람이 글자를 누르는 것과 같게
        else if (st.n === 2 && inp) { mouse(inp, ['mousedown', 'mouseup']); inp.click(); }                // 선택 버튼을 직접
        else {                                                                                             // 화면 부품(WebSquare)에 직접 지정
          const li = lab.closest('li'), ul = lab.closest('ul');
          try { const cp = ul && comp(ul); if (cp && cp.setSelectedIndex) cp.setSelectedIndex(Number(lab.getAttribute('index'))); } catch (x) {}
          if (inp) { inp.checked = true; ['click', 'input', 'change'].forEach(t => inp.dispatchEvent(new Event(t, { bubbles: true }))); }
          if (li) mouse(li, ['mousedown', 'mouseup', 'click']);
        }
        say(isBank ? 'bank' : 'card', (isBank ? '은행' : '카드사') + ': ' + hit[1] + ' (우리웹: ' + src + ')');
      }
      else say((isBank ? 'bank' : 'card') + 'x', '⚠ ' + (isBank ? '은행' : '카드사') + ' 선택 창: 우리웹 "' + (src || '없음') + '"' + (hit ? ' → "' + hit[1] + '"' : '') + '을 목록(' + p.querySelectorAll('label').length + '개)에서 못 찾음 — 직접 선택');
    });

    // 5) 고객정보 화면
    const body = document.querySelector('[id$="_content01_body_containerGrp"]');
    if (!body || !vis(body)) return;
    const g = s => document.querySelector('[id$="_content01_body_' + s + '"]');
    // 설치주소가 제일 먼저라서, 비어 있으면 「우편번호 검색」 창을 자동으로 엶 (판매자 창이 닫힌 뒤, 한 번만)
    const as = g('addrSearch'), ba = g('baseAddr');
    // 신규가입 화면에 들어가자마자 누르면 화면이 "시스템 에러"를 내므로: 판매자 창이 떴다가 닫히고 1.5초 뒤에만 엶.
    // 판매자 창이 안 뜨는 경우에는 화면이 보인 지 2.5초 뒤에 엶
    if (!T.formSeen) T.formSeen = now;
    const ready = (T.dealSeen && T.dealGone && now - T.dealGone > 1000) || (!T.dealSeen && now - T.formSeen > 2500);
    if (ready && as && vis(as) && !as.disabled && ba && !ba.value && !(deal && vis(deal)) && !by('_wframe_srchTgt').length && clickOnce('addropen', as)) say('addropen', '설치주소 「우편번호 검색」 창을 열었어요');
    // ── 여기부터는 설치주소가 들어간 뒤에만 진행 (이 화면은 설치주소가 제일 먼저라서, 그 전에 다른 칸을 건드리면 "시스템 에러"가 남) ──
    if (!ba || !ba.value) { T.addrAt = 0; return; }
    if (!T.addrAt) T.addrAt = now;
    const anyPop = Array.from(document.querySelectorAll('.w2popup_window')).some(vis) || (deal && vis(deal));
    if (now - T.addrAt < 1500 || anyPop) return;          // 주소 창이 닫히고 화면이 자리 잡을 때까지, 그리고 다른 창이 떠 있는 동안은 기다림
    // 누르는 동작은 한 번에 하나씩, 1.5초 간격으로 (연달아 누르면 화면이 오류를 낼 수 있음)
    const turn = () => { if (now - (T.lastAct || 0) < 1500) return false; T.lastAct = now; return true; };

    // ① 서비스 체크
    const svc = [['인터넷', 0, c.svc.internet], ['TV', 1, c.svc.tv], ['인터넷 전화', 3, c.svc.phone]];
    if (vis(g('ckbxServiceType')) && !once.has('svc')) {
      if (!turn()) return;
      once.add('svc');
      svc.forEach(([nm, i, want]) => { const cb = g('ckbxServiceType_input_' + i); if (cb && !cb.disabled && cb.checked !== !!want) cb.click(); });
      say('svc', '서비스 체크: ' + (svc.filter(x => x[2]).map(x => x[0]).join(', ') || '없음') + ' — 확인 필요');
      return;
    }
    // ② 휴대폰번호, 청구주소 상세 (값만 넣음)
    if (setVal(g('hpNumber'), c.phone)) say('hp', '휴대폰번호 입력');
    if (g('roadAndIotAddr') && g('roadAndIotAddr').value && setVal(g('roadAndIotDatAddr'), c.detail)) say('bill', '청구주소 상세 입력');
    // ③ 전환가입 (보일 때만)
    if (vis(g('smhOscvWrap')) && !once.has('oss')) {
      if (!turn()) return;
      once.add('oss');
      const b = g(c.oss ? 'btnSmhOscvApply' : 'btnSmhOscvRevoke');
      if (b && !/btnInputS/.test(b.className)) b.click();
      say('oss', '전환가입: ' + (c.oss ? '신청' : '미신청'));
      return;
    }
    // ④ 납부방법: 탭 → 번호 입력 → 은행·카드 선택 창 (맨 마지막)
    if (c.pay === 'A' || c.pay === 'B') {
      const tab = g('payMentGroup_tab_tabs' + (c.pay === 'A' ? '11' : '13'));
      if (tab && !/w2tabcontrol_selected/.test(tab.className) && !once.has('paytab')) { if (!turn()) return; clickOnce('paytab', tab.querySelector('a')); return; }
      const openList = (id, key) => { const a = g(id); if (a && vis(a) && /선택/.test(a.textContent) && !once.has(key) && turn()) clickOnce(key, a); };
      if (c.pay === 'A') {
        if (vis(g('bankNo')) && setVal(g('bankNo'), c.bankNo)) say('pay', '납부: 은행 계좌번호 입력');
        if (vis(g('bankNo')) && g('bankNo').value) { if (BANK.some(([re]) => re.test(c.bank || ''))) openList('bankList', 'bankopen'); else say('bankx', '⚠ 은행 "' + (c.bank || '없음') + '"을 목록과 맞추지 못함 — 「-은행선택-」에서 직접 선택'); }
      } else {
        if (vis(g('cardNumber')) && setVal(g('cardNumber'), c.cardNo)) say('pay', '납부: 카드번호 입력');
        if (vis(g('cardYymm'))) { if (c.cardMMYY) setVal(g('cardYymm'), c.cardMMYY); else say('yymm', '⚠ 카드 유효기간을 읽지 못함 — 직접 입력 (MMYY)'); }
        if (vis(g('cardNumber')) && g('cardNumber').value) { if (CARD.some(([re]) => re.test(c.card || ''))) openList('cardList', 'cardopen'); else say('cardx', '⚠ 카드사 "' + (c.card || '없음') + '"을 목록과 맞추지 못함 — 「-카드선택-」에서 직접 선택'); }
      }
    } else say('payx', '⚠ 우리웹 납부방법이 계좌/카드가 아니에요 — 직접 선택');
  }

  // 상세주소 칸(동/층/호)을 직원이 눌렀을 때 동·층·호를 채움. 이미 값이 있는 칸은 건드리지 않음
  let fillingDetail = false;
  document.addEventListener('focusin', e => {
    const t = e.target;
    if (fillingDetail || !c || !t || !t.id || !/_wframe_(bldDongCd|flrCd|bldHoCd)$/.test(t.id)) return;
    const pre = t.id.replace(/(bldDongCd|flrCd|bldHoCd)$/, ''), dp = detailParts(c.detail);
    fillingDetail = true;
    try {
      let n = 0;
      [['bldDongCd', dp.dong], ['flrCd', dp.flr], ['bldHoCd', dp.ho]].forEach(([s, v]) => {
        if (/[^0-9A-Za-z]/.test(String(v || ''))) return;   // 한글·기호가 섞인 값은 넣지 않음
        const el = document.getElementById(pre + s);
        // 비어 있거나, 화면이 넣어 둔 값에 한글·기호가 섞여 있으면(건물 이름 등) 우리웹 값으로 바꿈. 직원이 넣은 숫자·영문 값은 그대로 둠
        const bad = el && /[^0-9A-Za-z]/.test(el.value);
        if (el && (!el.value || bad)) {
          delete el.dataset.kkf;
          if (v) { if (bad) { const d = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value'); try { d.set.call(el, ''); } catch (x) { el.value = ''; } } if (setVal(el, v)) n++; }
          else if (bad) { try { const cp = comp(el); if (cp && cp.setValue) cp.setValue(''); } catch (x) {} el.value = ''; ['input', 'change'].forEach(t2 => el.dispatchEvent(new Event(t2, { bubbles: true }))); n++; }
        }
      });
      if (n) say('detail', '상세주소 입력: ' + [dp.dong && dp.dong + '동', dp.flr && dp.flr + '층', dp.ho && dp.ho + '호'].filter(Boolean).join(' ') + ' — 확인 필요' + (c.detail ? ' (우리웹: ' + c.detail + ')' : ''));
      else if (!dp.dong && !dp.flr && !dp.ho) say('detail', '⚠ 우리웹 상세주소에서 동·층·호를 읽지 못했어요 — 직접 입력' + (c.detail ? ' (우리웹: ' + c.detail + ')' : ''));
    } finally { setTimeout(() => { try { t.focus(); } catch (x) {} fillingDetail = false; }, 50); }
  }, true);

  // ── 안내창 ──
  const box = document.createElement('div');
  box.id = 'kkf-lgu';
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483000;width:300px;max-height:60vh;overflow:auto;background:#fff;border:2px solid #e6007e;border-radius:12px;padding:10px 12px;font:12px/1.5 "Malgun Gothic",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);color:#222';
  function draw() {
    const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
    box.innerHTML = '<b>우리웹 자동입력</b> <span style="color:#999;font-size:11px">v0.8.1</span> ' + (c ? '— ' + esc(c.name || '') : '') + '<br>' +
      (c ? (log.length ? log.map(x => '· ' + esc(x[1])).join('<br>') : '로그인 후 「홈 신규 가입」 화면으로 직접 가주세요 — 화면이 뜨면 채워요') : (err ? '<b style="color:#c00">우리웹에서 고객정보를 읽다가 오류: ' + esc(err) + '</b>' : '우리웹 고객정보를 받는 중…' + (typeof asks === 'number' && asks >= 15 ? '<br><b style="color:#c00">아직 못 받았어요.</b> 「인증 전송」을 누른 우리웹 고객 화면 탭이 그대로 열려 있는지 확인하고, 그 탭에서 「인증 전송」을 다시 눌러주세요.' : ' (우리웹 고객 화면 탭을 닫지 마세요)'))) +
      '<br><span style="color:#777;font-size:11px">청구서 App·요금납부자 "가입자와 동일"은 기본값 그대로예요. 실명인증·문자인증·「다음」은 직접 눌러주세요.</span>';
  }
  const mount = () => { if (document.body && !document.getElementById('kkf-lgu')) { document.body.appendChild(box); draw(); } };

  // 고객정보 받기. 홈 청약 화면은 모르는 신호를 받으면 "시스템 에러"를 띄우므로, 이 화면으로는 어떤 신호도 오지 않게 함:
  //  - 우리웹 창에 물어볼 때 전용 통로(MessageChannel)를 같이 건네고, 답은 그 통로로만 받음
  //  - 홈 청약 창끼리는 별도 통로(BroadcastChannel)로만 주고받음
  let err = '', bc = null;
  const take = d => {
    if (!d) return;
    if (d.kkf === 'lgu-err') { err = String(d.msg || ''); draw(); return; }
    if (d.kkf !== 'lgu-cust' || !d.cust || c) return;
    c = d.cust; draw();
    if (bc) try { bc.postMessage({ kkf: 'cust', cust: c }); } catch (x) {}
  };
  try {
    bc = new BroadcastChannel('kkf-lgu');
    bc.onmessage = ev => {
      const d = ev.data || {};
      if (d.kkf === 'need' && c) bc.postMessage({ kkf: 'cust', cust: c });
      if (d.kkf === 'cust' && d.cust && !c) { c = d.cust; draw(); }
    };
  } catch (x) {}
  // 기억해 둔 '연 창'부터, 그 창을 연 창…까지 거슬러 올라가되 홈 청약 창(같은 사이트)에는 보내지 않음
  const ups = () => {
    const a = []; let w = W, first = true;
    for (let i = 0; i < 4; i++) {
      try { w = first ? OPENER : w.opener; } catch (x) { break; }
      first = false;
      if (!w || typeof w.postMessage !== 'function') break;
      let same = false; try { same = w.location.origin === location.origin; } catch (x) {}
      if (!same && a.indexOf(w) < 0) a.push(w);
    }
    return a;
  };
  let asks = 0;
  const ask = setInterval(() => {
    if (c || ++asks > 900) return clearInterval(ask);
    ups().forEach(t => {
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = ev => { take(ev.data); try { ch.port1.close(); } catch (x) {} };
        t.postMessage({ kkf: 'need-lgu-cust' }, '*', [ch.port2]);
      } catch (e) {}
    });
    if (bc) try { bc.postMessage({ kkf: 'need' }); } catch (e) {}
    if (asks === 15) draw();
  }, 1000);
  setInterval(() => { mount(); try { tick(); } catch (e) { say('err', '⚠ 오류: ' + e.message); } }, 700);
})();

// ── 우리웹 → KT 간편 신청서(online.kt.com, 상부점 우리정보) + 본인인증(NICE PASS) 입력 도우미 ──
// 「본인인증」「상담신청」「다음」 버튼, 보안문자·인증번호는 직원이 직접
(function () {
  'use strict';
  const W = window;
  const isForm = location.hostname === 'online.kt.com' && /\/itg\/simple\/simpleCustomerInfoPop\.do/.test(location.pathname);
  const isAuth = location.hostname === 'online.kt.com' && /\/api-client-info\/auth-edge\//.test(location.pathname);
  const isNice = location.hostname === 'nice.checkplus.co.kr' && /^\/cert\//.test(location.pathname);
  if (!isForm && !isAuth && !isNice) return;
  const RELAY_OK = /^https:\/\/(online\.kt\.com|nice\.checkplus\.co\.kr)$/;
  if (!isForm) {
    // 인증 창들: 창을 연 쪽(신청서 → 인증 창 → PASS 창)에 고객정보를 물어보고, 받으면 다음 창에도 전달
    const ups = [W.opener, W.parent !== W ? W.parent : null].filter(Boolean);
    if (!ups.length) return;
    let c = null, asks = 0;
    W.addEventListener('message', e => {
      if (!e.data) return;
      if (e.data.kkf === 'kt-cust' && e.data.cust && RELAY_OK.test(e.origin) && !c) { c = e.data.cust; if (isNice) startNice(c); else startAuth(c); }
      if (e.data.kkf === 'need-kt-cust' && c && RELAY_OK.test(e.origin)) e.source.postMessage({ kkf: 'kt-cust', cust: c }, e.origin);
    });
    const ask = setInterval(() => { if (c || ++asks > 20) return clearInterval(ask); ups.forEach(u => { try { u.postMessage({ kkf: 'need-kt-cust' }, '*'); } catch (e) {} }); }, 700);
    return;
  }
  try { if (/kkf_kt=1/.test(location.hash)) sessionStorage.setItem('kkfKt', '1'); } catch (e) {}
  let on = false; try { on = sessionStorage.getItem('kkfKt') === '1'; } catch (e) {}
  if (!on || !W.opener) return;

  // ── KT 본인인증 창: 핸드폰 탭이면 「본인인증」 자동 클릭 ──
  function startAuth(c) {
    const vis = el => !!(el && el.offsetParent !== null);
    let n = 0, clicked = false;
    const t = setInterval(() => {
      if (++n > 40) return clearInterval(t);
      // PASS 인증서 탭이 보이는 경우: 통신사·휴대폰번호 입력
      const ctn = document.getElementById('PASScertCtn'), tl = document.getElementById('PASScertTlcmType');
      if (vis(ctn) && !ctn.value && c.phone) {
        const code = /^SK/.test(c.com || '') ? 'S' : /^KT/.test(c.com || '') ? 'K' : /^LG/.test(c.com || '') ? 'L' : '';
        if (tl && code) { tl.value = code; tl.dispatchEvent(new Event('change', { bubbles: true })); }
        ctn.value = c.phone; ['input', 'keyup', 'change'].forEach(ev => ctn.dispatchEvent(new Event(ev, { bubbles: true })));
      }
      const phoneTab = document.getElementById('userIdCheck3'), btn = document.getElementById('certBtn');
      if (!clicked && phoneTab && phoneTab.classList.contains('on') && vis(btn) && !btn.disabled) { clicked = true; clearInterval(t); btn.click(); }
    }, 500);
  }

  // ── PASS(NICE) 창: 통신사 → 문자(SMS) 인증 → 이름·생년월일·성별·휴대폰 ──
  function startNice(c) {
    const TEL = { 'SK': 'telcomSK', 'KT': 'telcomKT', 'LG': 'telcomLG', 'SK알뜰폰': 'telcomSM', 'KT알뜰폰': 'telcomKM', 'LG알뜰폰': 'telcomLM' };
    const bar = document.createElement('div');
    bar.id = 'kkf-nice';
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#fffbe6;border-top:2px solid #ff3a4a;padding:6px 10px;font:12px/1.5 "Malgun Gothic",sans-serif;color:#222';
    const note = m => { bar.textContent = '우리웹 자동입력 — ' + m; if (document.body && !bar.parentNode) document.body.appendChild(bar); };
    const done = new Set();
    const tries = {};
    const digits = s => String(s || '').replace(/\D/g, '');
    // 단계가 나타난 칸에 값을 넣음. 사이트가 칸을 비우면 몇 번 더 다시 넣음. 직원이 다른 값을 넣었으면 건드리지 않음
    const put = (el, v) => {
      if (!el || !v) return false;
      const li = el.closest('.step_item'); if (li && !li.classList.contains('on')) return false;   // 아직 안 나온 단계
      if (el.value) { if (el.value !== v && digits(el.value) !== digits(v)) tries[el.id] = 99; return false; }
      if ((tries[el.id] = (tries[el.id] || 0) + 1) > 12) return false;
      try { el.focus(); el.click(); } catch (e) {}
      const d = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value');
      try { d.set.call(el, v); } catch (e) { el.value = v; }
      ['keydown', 'keypress', 'input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
      return true;
    };
    // 중간 단계의 「다음」 자동 클릭 (보안문자 단계의 마지막 「다음」은 직접)
    const nextOnce = () => {
      const b = document.getElementById('btnSubmit'), cap = document.querySelector('.step_captcha');
      if (!b || b.classList.contains('btnSubmit') || (cap && cap.classList.contains('on'))) return;
      const key = 'next:' + b.className;
      if (done.has(key)) return; done.add(key);
      setTimeout(() => {
        if (b.classList.contains('btnSubmit')) return;
        // 지금 보이는 칸이 하나라도 비어 있으면 누르지 않고 다음 번에 다시 시도
        const empty = Array.from(document.querySelectorAll('.step_item.on input[type="text"]')).some(i => i.id !== 'captchaAnswer' && !i.value);
        if (empty) { done.delete(key); return; }
        b.click();
      }, 400);
    };
    const tick = () => {
      const $ = id => document.getElementById(id);
      if (/\/cert\/main\/menu/.test(location.pathname)) {
        const id = TEL[String(c.com || '').replace(/\s/g, '')], b = id && $(id);
        if (b && !done.has('tel')) { done.add('tel'); b.click(); note('통신사 선택: ' + c.com + ' — 다르면 직접 골라주세요'); }
        else if (!b && !done.has('telx') && $('telcomSK')) { done.add('telx'); note('통신사를 알 수 없어요 — 직접 골라주세요'); }
      } else if (/\/mobileCert\/method/.test(location.pathname)) {
        const b = document.querySelector('button.mobileCertMethodCheck[value="SMS"]');
        if (b && !done.has('sms')) {
          done.add('sms'); b.click();
          setTimeout(() => {   // 본인확인 이용 동의 자동 체크
            const ag = $('mobileCertAgree');
            if (ag && !ag.checked) ag.click();
            const nx = $('btnMobileCertStart');
            if (ag && ag.checked && nx) { note('문자(SMS) 인증 선택, 본인확인 이용 동의 체크 — 다음으로 넘어가요'); setTimeout(() => nx.click(), 400); }
            else note('문자(SMS) 인증을 골랐어요 — 본인확인 이용 동의는 직접 체크 후 「다음」');
          }, 300);
        }
      } else if ($('userName')) {
        let n = 0;
        n += put($('userName'), c.name) ? 1 : 0;
        n += put($('myNum1'), c.j1) ? 1 : 0;
        n += put($('myNum2'), c.g) ? 1 : 0;
        n += put($('mobileNo'), c.phone) ? 1 : 0;
        nextOnce();
        if (n || !done.has('hello')) { done.add('hello'); note('우리웹 고객정보로 채워요 (' + c.name + ') — 칸이 비면 직접 입력, 보안문자 입력 후 마지막 「다음」은 직접'); }
        const mo = $('mobileNo'), mli = mo && mo.closest('.step_item');
        if (mo && mli && mli.classList.contains('on') && !mo.value && (tries.mobileNo || 0) > 12 && !done.has('nophone')) { done.add('nophone'); note(c.phone ? '휴대폰번호 칸은 자동입력이 막혀 있어요 — 직접 입력해 주세요' : '우리웹에 휴대폰번호가 없어요 — 직접 입력해 주세요'); }
      }
    };
    setInterval(() => { try { tick(); } catch (e) { note('오류: ' + e.message); } }, 500);
  }

  let c = null, step = 0;
  const log = [];
  const $ = id => document.getElementById(id);
  const say = m => { log.push(m); draw(); };
  const fire = (el, evs) => evs.forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  const setInput = (el, v) => { if (!el || !v) return false; el.value = v; fire(el, ['input', 'keyup', 'change', 'blur']); return true; };
  const setSel = (el, v) => { if (!el || !Array.from(el.options).some(o => o.value === v)) return false; el.value = v; fire(el, ['change']); return true; };
  const check = (el, want) => { if (el && !el.disabled && el.checked !== want) el.click(); return !!el && el.checked === want; };

  function hopeTime() {   // 지금 이후 가장 빠른 상담 시간
    const day = $('custHopeDtDay'), time = $('custHopeDtTime'); if (!day || !time) return false;
    const now = new Date(), p = n => String(n).padStart(2, '0');
    const today = '' + now.getFullYear() + p(now.getMonth() + 1) + p(now.getDate()), cur = now.getHours() * 60 + now.getMinutes();
    const mins = v => { const h = Number(v.slice(0, 2)); let m = Number(v.slice(2)); if (m >= 60) m = 30; return h * 60 + m; };   // "0970"은 09:30으로 봄
    const days = Array.from(day.options).map(o => o.value).filter(Boolean).sort();
    const slot = Array.from(time.options).find(o => o.value && mins(o.value) > cur);
    let d = days.find(v => v >= today), t = slot && slot.value;
    if (d === today && !t) d = days.find(v => v > today);
    if (d !== today) t = (time.options[0] || {}).value;
    if (!d || !t) return false;
    setSel(day, d); setSel(time, t);
    const txt = time.options[time.selectedIndex].text;
    say('상담 희망시간: ' + d.slice(4, 6) + '/' + d.slice(6) + ' ' + txt);
    return true;
  }

  function tick() {
    if (!c || step > 2) return;
    if (step === 0) {
      if (!$('diCustNm')) return;
      step = 1;
      check($('customerInfo_01'), true);
      say(setInput($('diCustNm'), c.name) ? '이름: ' + c.name : '⚠ 이름을 못 넣었어요 — 직접 입력');
      const okY = setSel($('custYear'), c.y), okM = setSel($('custMonth'), c.m);
      if (!okY || !okM) { say('⚠ 생년월일을 못 넣었어요 — 직접 선택'); step = 2; }
      return;
    }
    if (step === 1) {   // 월을 고른 뒤 일 목록이 채워지면 선택
      const d = $('custDay');
      if (setSel(d, c.d) || setSel(d, String(Number(c.d)))) { say('생년월일: ' + c.y + '-' + c.m + '-' + c.d); step = 2; }
      else if ((tick.wait = (tick.wait || 0) + 1) > 12) { say('⚠ 생년월일의 "일"을 못 골랐어요 — 직접 선택'); step = 2; }
      return;
    }
    step = 3;
    if (!hopeTime()) say('⚠ 상담 희망시간을 못 골랐어요 — 직접 선택');
    // 관심 상품: 이름표 글자로 찾음
    const want = { '인터넷': c.svc.internet, 'TV': c.svc.tv, '일반전화': c.svc.pstn, '인터넷전화': c.svc.voip, '결합': c.svc.internet && c.svc.tv };
    const done = [];
    document.querySelectorAll('input[name="prodCheckBox"]').forEach(cb => {
      const lab = document.querySelector('label[for="' + cb.id + '"]'), nm = lab ? lab.textContent.replace(/\s/g, '') : '';
      if (nm in want) { check(cb, !!want[nm]); if (want[nm]) done.push(nm); }
    });
    say('관심 상품: ' + (done.join(', ') || '없음') + ' — 확인 필요');
    if (c.svc.phoneUnknown) say('⚠ 전화 상품이 일반전화인지 인터넷전화인지 알 수 없어요 — 직접 체크');
    // 휴대폰
    const ph = c.phone || '';
    if (ph.length >= 10 && setSel($('cardCustTelNoInd'), ph.slice(0, 3))) { setInput($('cardCustTelNoFst'), ph.slice(3, -4)); setInput($('cardCustTelNoScd'), ph.slice(-4)); say('휴대폰 번호 입력'); }
    else say('⚠ 휴대폰 번호를 못 넣었어요 — 직접 입력');
    say(check($('rdIpt1'), true) ? '본인 인증: 통합인증 — 「본인인증」 버튼은 직접' : '⚠ 통합인증을 못 골랐어요 — 직접 선택');
    check($('agreeAll'), true);
    const all = ['agreeCheck7', 'advmReag', 'indvInfoColec'].every(id => !$(id) || $(id).checked);
    say(all ? '동의: 모두 동의' : '⚠ 동의 체크가 다 안 됐어요 — 직접 확인');
    // 「본인인증」 버튼이 눌릴 수 있게 되면 자동 클릭 (최대 10초 기다림)
    let w = 0;
    const cb = setInterval(() => {
      const b = $('certBtn');
      if (b && b.offsetParent !== null && !b.disabled) { clearInterval(cb); b.click(); say('「본인인증」을 눌렀어요 — 인증 창이 안 뜨면 주소창 오른쪽의 팝업 차단을 "항상 허용"으로 바꿔주세요'); }
      else if (++w > 20) { clearInterval(cb); say('「본인인증」 버튼은 직접 눌러주세요'); }
    }, 500);
  }

  const box = document.createElement('div');
  box.id = 'kkf-kt';
  box.style.cssText = 'position:fixed;right:12px;top:12px;z-index:2147483000;width:290px;max-height:70vh;overflow:auto;background:#fff;border:2px solid #d71826;border-radius:12px;padding:10px 12px;font:12px/1.5 "Malgun Gothic",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);color:#222';
  function draw() {
    const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
    box.innerHTML = '<b>우리웹 자동입력 (우리정보)</b><br>' + (c ? log.map(x => '· ' + esc(x)).join('<br>') : '우리웹 고객정보를 받는 중… (우리웹 고객 화면 탭을 닫지 마세요)') +
      '<br><span style="color:#777;font-size:11px">인증이 끝나면 내용 확인 후 「상담신청」은 직접 눌러주세요.</span>';
  }
  W.addEventListener('message', e => {
    if (!/^https?:\/\/(www\.)?dadream\.net$/.test(e.origin) || !e.data || e.data.kkf !== 'kt-cust' || !e.data.cust) return;
    if (!c) { c = e.data.cust; draw(); }
  });
  W.addEventListener('message', e => { if (e.data && e.data.kkf === 'need-kt-cust' && c && RELAY_OK.test(e.origin)) e.source.postMessage({ kkf: 'kt-cust', cust: c }, e.origin); });
  let asks = 0;
  const ask = setInterval(() => { if (c || ++asks > 60) return clearInterval(ask); try { W.opener.postMessage({ kkf: 'need-kt-cust' }, '*'); } catch (e) {} }, 1000);
  setInterval(() => { if (document.body && !$('kkf-kt')) { document.body.appendChild(box); draw(); } try { tick(); } catch (e) { say('⚠ 오류: ' + e.message); step = 9; } }, 500);
})();

// ── 우리웹 → 우리정보 고객관리시스템(workline.kr) 접수등록 자동입력 (KT, 「상부점 전송」) ──
// 로그인, 이미징처리, 전화 상품, 첨부 파일, 「저장하기」는 직원이 직접
(function () {
  'use strict';
  const W = window;
  if (location.hostname !== 'workline.kr') return;
  // 우리웹의 「상부점 전송」으로 연 창에서만 동작 (창 이름으로 구분 — 주소에는 아무것도 싣지 않음)
  try { if (W.name === 'kkf_wl') sessionStorage.setItem('kkfWl', '1'); } catch (e) {}
  let on = W.name === 'kkf_wl'; try { on = on || sessionStorage.getItem('kkfWl') === '1'; } catch (e) {}
  if (!on || !W.opener) return;
  const FROM = /^https?:\/\/(www\.)?dadream\.net$/;
  const REG = 'customer-individual?view=register';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const nz = s => String(s || '').replace(/\s/g, '');
  const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

  // 안내 상자
  const box = document.createElement('div');
  box.id = 'kkf-wl';
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;width:330px;max-height:70vh;overflow:auto;background:#fff;border:2px solid #2f6fed;border-radius:12px;padding:10px 12px;font:13px/1.55 "Malgun Gothic",sans-serif;color:#222;box-shadow:0 4px 14px rgba(0,0,0,.25)';
  let head = '우리웹 고객정보 받는 중…'; const okL = [], todo = [];
  const draw = () => {
    box.innerHTML = '<b>우리웹 자동입력 (상부점 전송)</b><br>' + head
      + (okL.length ? '<div style="color:#1a7f37;margin-top:4px">채움: ' + okL.map(esc).join(', ') + '</div>' : '')
      + (todo.length ? '<div style="color:#c00;margin-top:4px"><b>직접 확인</b><br>· ' + todo.map(esc).join('<br>· ') + '</div>' : '')
      + '<div style="color:#777;font-size:11px;margin-top:4px">이미징처리, 첨부 파일, 「저장하기」는 직접 해주세요.</div>';
    if (document.body && !box.parentNode) document.body.appendChild(box);
  };
  draw();

  // React 화면이라 값을 넣은 뒤 화면이 알아차리도록 알려줘야 함
  const q = n => document.querySelector('form [name="' + n + '"]');
  const setIn = (el, v) => {
    if (!el || v === undefined || v === null || v === '') return false;
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const put = (n, v) => setIn(q(n), v);
  const setSel = (el, pred) => {
    if (!el) return false;
    const o = Array.from(el.options).find(o => o.value !== '' && pred(o.text.trim(), o.value));
    if (!o) return false;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, o.value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  const star = t => /★/.test(t);
  const check = n => { const el = q(n); if (el && !el.checked) el.click(); return !!(el && el.checked); };
  const radio = (n, v) => { const el = document.querySelector('form [name="' + n + '"][value="' + v + '"]'); if (el && !el.checked) el.click(); return !!el; };
  const waitFor = async (fn, ms) => { const end = Date.now() + (ms || 6000); for (;;) { const r = fn(); if (r) return r; if (Date.now() > end) return null; await sleep(200); } };
  const hasOpts = el => el && Array.from(el.options).some(o => o.value !== '');
  const tel = d => { d = String(d || '').replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3') : d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3') : d; };

  // 은행·카드사 이름 맞추기 (이름이 조금 달라도 하나로 좁혀질 때만 고름)
  const ALIAS = [[/국민|kb/i, 'kb국민'], [/비씨|bc/i, '비씨'], [/하나|keb|외환/i, '하나'], [/대구|im뱅크|아이엠/i, '대구'], [/nh|농협/i, '농협']];
  const core = s => nz(s).toLowerCase().replace(/은행|카드|\(.*?\)/g, '');
  function pickName(el, name, kind) {
    if (!el || !name) return false;
    const n = nz(name).toLowerCase(), c = core(name);
    if (setSel(el, t => nz(t).toLowerCase() === n)) return true;
    const opts = Array.from(el.options).filter(o => o.value !== '');
    const al = ALIAS.find(([re]) => re.test(name));
    let hit = opts.filter(o => { const t = nz(o.text).toLowerCase(); return (c && (core(o.text) === c || t.includes(c))) || (al && al[0].test(o.text)); });
    if (hit.length > 1) { const k = hit.filter(o => o.text.includes(kind)); if (k.length) hit = k; }
    if (hit.length > 1) { const k = hit.filter(o => core(o.text) === c); if (k.length) hit = k; }
    if (hit.length !== 1) return false;
    return setSel(el, (t, v) => v === hit[0].value);
  }

  // ── 상품 맞추기 ──
  const speedOf = s => { const m = nz(s).match(/(\d+(?:\.\d+)?)(M|G)/i); return m ? m[1] + m[2].toUpperCase() : ''; };
  const gradeOf = s => nz(s).replace(/↑/g, '').replace(/^\((추단|추셋|단독)\)/, '').replace(/^TV/i, '').replace(/\(\+.*$/, '');
  const SETTOP = [[/지니A2.*케어/i, '지니A2_케어형'], [/지니A2.*단독/i, '지니A2_단독형'], [/지니4.*화이트/i, '지니4_릴리화이트'], [/지니2A/i, '지니2A'], [/사운드바.*화이트/i, '사운드바_화이트']];
  function plan(c) {
    const rows = (c.rows || []).filter(r => r.prod);
    const net = rows.filter(r => /인터넷/.test(r.prod) && !/전화/.test(r.prod));
    const tv = rows.filter(r => /^tv$/i.test(nz(r.prod)));
    const add = rows.filter(r => /다셋탑|추가셋탑/.test(r.prod) || /^\((추셋|추단)\)/.test(nz(r.opt)));
    const ph = rows.filter(r => /전화/.test(r.prod));
    const lines = [];
    if (net[0]) lines.push({ kind: 'net', r: net[0] });
    tv.filter(r => !add.includes(r)).forEach((r, i) => lines.push({ kind: i === 0 ? 'tv' : 'add', r }));
    add.forEach(r => lines.push({ kind: 'add', r }));
    ph.forEach(r => lines.push({ kind: 'phone', r }));
    const hasNet = !!net[0], hasTv = lines.some(x => x.kind === 'tv');
    const extra = Math.max(0, lines.length - (hasNet && hasTv ? 2 : 1));
    return { lines, speed: hasNet ? speedOf(net[0].opt) : '', setText: (hasNet && hasTv ? 'DPS' : '단독') + (extra ? '+' + Math.min(extra, 3) : ''), over: extra > 3 };
  }
  const rowSel = (i, what) => document.querySelector('form select[aria-label="상품' + i + ' ' + what + '"]');
  async function fillRow(i, ln, p) {
    const r = ln.r, tag = '상품' + i + '(' + (ln.kind === 'net' ? '인터넷' : ln.kind === 'phone' ? '전화' : ln.kind === 'add' ? '추가 TV' : 'TV') + ')';
    const s1 = await waitFor(() => { const s = rowSel(i, '선택'); return hasOpts(s) ? s : null; }, 6000);
    if (!s1) { todo.push(tag + ': 상품 줄이 없어요 — 직접 선택'); return; }
    if (ln.kind === 'phone') { todo.push(tag + ' ' + r.opt + ': 전화는 직접 선택'); return; }
    if (!setSel(s1, t => nz(t) === (ln.kind === 'net' ? '인터넷' : 'TV'))) { todo.push(tag + ': 상품 종류 직접 선택'); return; }
    const so = await waitFor(() => { const s = rowSel(i, '옵션'); return hasOpts(s) ? s : null; }, 6000);
    let okOpt = false;
    if (so && ln.kind === 'net') {
      const sp = speedOf(r.opt), fam = /패밀리/.test(r.opt + r.settop), tta = /따살결|따가결/.test(r.opt + r.settop);
      okOpt = !!sp && setSel(so, t => { const n = nz(t); return speedOf(n) === sp && /^패밀리/.test(n) === fam && /따가결|따살결/.test(n) === tta; });
    } else if (so) {
      const g = gradeOf(r.opt);
      okOpt = !!g && setSel(so, t => {
        const n = nz(t).replace(/↑/g, ''); if (/ONLY/i.test(n) || gradeOf(n) !== g) return false;
        if (ln.kind === 'add') return /^\(추단\)/.test(n);
        if (p.speed) return /\(\+/.test(n) && speedOf(n.replace(/^.*\(\+/, '')) === p.speed;
        return /^\(단독\)/.test(n);
      });
    }
    if (!okOpt) { todo.push(tag + ' ' + r.opt + ': 옵션 직접 선택'); return; }
    okL.push(tag);
    const sy = await waitFor(() => { const s = rowSel(i, '약정'); return hasOpts(s) ? s : null; }, 5000);
    if (!sy || !setSel(sy, t => /3년/.test(t))) todo.push(tag + ': 약정 직접 선택');
    const sd = await waitFor(() => { const s = rowSel(i, '할인탭'); return hasOpts(s) ? s : null; }, 5000);
    if (ln.kind === 'net') {
      const sv = r.service;
      const want = sv === null || sv === undefined || sv === '' ? null : /7D/i.test(sv) ? /^7D/i : /wifi|와이파이/i.test(sv) ? /^WIFI/i : /^없음$/.test(nz(sv)) ? /^미신청$/ : null;
      if (!sd || !want || !setSel(sd, t => want.test(nz(t)))) todo.push(tag + ': 할인탭(와이파이) 직접 선택' + (sv ? ' — 우리웹 부가서비스: ' + sv : ''));
    } else {
      const m = SETTOP.find(([re]) => re.test(nz(r.settop)));
      if (!sd || !m || !setSel(sd, t => nz(t) === m[1])) todo.push(tag + ': 할인탭(셋탑박스) 직접 선택' + (r.settop ? ' — 우리웹: ' + r.settop : ''));
      const sb = await waitFor(() => { const s = rowSel(i, '부가서비스'); return hasOpts(s) ? s : null; }, 3000);
      if (!sb || !setSel(sb, t => nz(t) === '부가서비스')) todo.push(tag + ': 부가서비스 직접 선택');
    }
  }
  async function fillProducts(c) {
    const p = plan(c);
    if (!setSel(q('telecom'), t => /^KT$/i.test(nz(t)))) { todo.push('상품 정보: 회사(KT)를 고르지 못했어요 — 직접 선택'); return; }
    await sleep(300);
    if (!p.lines.length) { todo.push('상품 정보: 우리웹에서 상품을 못 읽었어요 — 직접 선택'); return; }
    if (!setSel(q('set'), t => nz(t) === p.setText)) todo.push('결합 형태(' + p.setText + ') 직접 선택');
    else okL.push('결합 ' + p.setText);
    if (p.over) todo.push('상품이 많아요 — 결합 형태와 상품 줄을 확인해 주세요');
    const rg = await waitFor(() => hasOpts(q('policyRegion')) ? q('policyRegion') : null, 6000);
    if (!rg || !setSel(rg, t => nz(t) === '전국')) todo.push('지역(전국) 직접 선택'); else okL.push('지역 전국');
    for (let i = 0; i < p.lines.length; i++) { await fillRow(i + 1, p.lines[i], p); draw(); }
  }

  // ── 전체 채우기 ──
  async function fill(c) {
    head = '<b style="color:#1a7f37">' + esc(c.name || '이름 없음') + '</b> 고객 입력 중…'; draw();
    if (put('customerName', c.name)) okL.push('고객명'); else todo.push('고객명');
    if (!c.personal) todo.push('고객 종류: 우리웹이 개인이 아니에요 — 직접 선택');
    if (put('ssn1', c.j1) && put('ssn2', c.j2)) okL.push('주민번호'); else todo.push('주민번호');
    put('zipcode', c.zip); if (put('address', c.addr)) okL.push('주소'); else todo.push('주소');
    const t = tel(c.phone);
    if (put('installTel', t) && put('holderTel', t)) okL.push('연락처'); else todo.push('연락처(우리웹 휴대폰번호 없음)');
    const em = String(c.email || '').trim().split('@');
    if (em.length === 2 && em[0] && em[1]) {
      put('emailId', em[0]);
      if (!setSel(q('emailSelect'), t => t.toLowerCase() === em[1].toLowerCase())) setSel(q('emailSelect'), (t, v) => v === 'etc');
      await sleep(150); put('emailDomain', em[1]); okL.push('이메일');
    } else todo.push('이메일(우리웹에 없음)');
    const JD = { 'SK': 'SKT', 'KT': 'KT', 'LG': 'LG', 'SK알뜰폰': '알뜰폰-SKT', 'KT알뜰폰': '알뜰폰-KT', 'LG알뜰폰': '알뜰폰-LG' };
    const fixed = [['authType', '고객인증'], ['receiptRoute', '접수경로'], ['logistics', '물류관리'], ['addressProof', '주소증빙']];
    fixed.forEach(([n, lab]) => { if (!setSel(q(n), star)) todo.push(lab + ' 직접 선택'); });
    okL.push('고객인증·접수경로·물류·주소증빙');
    const jd = JD[nz(c.com)];
    if (!jd || !setSel(q('juminDate'), t => t === jd)) todo.push('고객인증 옆 통신사 직접 선택');
    // 개통기한 = 우리웹 접수일 (달력 칸)
    const od = q('openDeadline'), dm = String(c.date || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
    if (od && dm) {
      const iso = dm[1] + '-' + dm[2].padStart(2, '0') + '-' + dm[3].padStart(2, '0');
      const dp = od.parentNode && od.parentNode.querySelector('input[type="date"]');
      if (dp) setIn(dp, iso);
      await sleep(250);
      if (!od.value) todo.push('개통기한: 달력에서 ' + iso + ' 직접 선택'); else okL.push('개통기한');
    } else todo.push('개통기한 직접 선택');
    todo.push('이미징처리 직접 선택');
    // 납부
    const PM = { A: '계좌이체', B: '카드납부', C: '지로납부', D: '합산청구' }[c.pay];
    if (PM) radio('payMethod', PM); else todo.push('납부 방법(우리웹에 없음)');
    radio('relation', '본인');
    if (c.pay === 'A') {
      const b = pickName(q('payBank'), c.bank, '은행'), a = put('payAccount', c.bankNo);
      if (!b) todo.push('납부 은행 직접 선택' + (c.bank ? ' — 우리웹: ' + c.bank : ''));
      if (!a) todo.push('납부 계좌번호(우리웹에 없음)');
      check('payHolderSame');
      if (b && a) {
        okL.push('납부 계좌');
        await sleep(300);
        const pb = q('payBank'), row = pb && pb.closest('tr');
        const btn = row && Array.from(row.querySelectorAll('button')).find(x => /예금주\s*조회/.test(x.textContent));
        if (btn) { btn.click(); okL.push('예금주 조회 누름'); } else todo.push('「예금주 조회」 직접 누르기');
      }
    } else if (c.pay === 'B') {
      const k = pickName(q('cardCompany'), c.card, '카드'), n = put('cardNo', c.cardNo);
      if (!k) todo.push('카드사 직접 선택' + (c.card ? ' — 우리웹: ' + c.card : ''));
      if (!n) todo.push('카드번호(우리웹에 없음)');
      if (/^\d{4}$/.test(c.cardMMYY || '')) { put('cardExpYear', '20' + c.cardMMYY.slice(2)); put('cardExpMonth', c.cardMMYY.slice(0, 2)); } else todo.push('카드 유효기간 직접 입력');
      put('cardHolder', c.cardName || c.name); check('cardHolderSame');
      if (k && n) okL.push('납부 카드');
    } else if (PM) todo.push('납부 정보(' + PM + ') 확인');
    // 사은품: 유치자 지급 고정, 사은품 명·금액은 비움
    if (setSel(q('payTo'), t => nz(t) === '유치자지급')) okL.push('사은품 지급처'); else todo.push('사은품 지급처 직접 선택');
    if (c.gNo) {
      const gb = pickName(q('giftBank'), c.gBank, '은행'); put('giftAccount', c.gNo); put('giftHolder', c.gName);
      if (!gb) todo.push('사은품 은행 직접 선택' + (c.gBank ? ' — 우리웹: ' + c.gBank : '')); else okL.push('사은품 계좌');
      if (gb && nz(c.gNo).replace(/\D/g, '') !== nz(c.bankNo).replace(/\D/g, '')) {
        await sleep(300);
        const gh = q('giftHolder'), cellEl = gh && gh.closest('td');
        const gbtn = cellEl && Array.from(cellEl.querySelectorAll('button')).find(x => /예금주\s*조회/.test(x.textContent));
        if (gbtn) gbtn.click();
      }
    }
    if (put('finalConsult', c.memo)) okL.push('기타 내용');
    draw();
    await fillProducts(c);
    if (check('agree1') && check('agree2')) okL.push('동의 2개'); else todo.push('개인정보 동의 직접 체크');
    head = '<b style="color:#1a7f37">' + esc(c.name || '이름 없음') + '</b> 고객 입력 끝 — 확인 후 「저장하기」'; draw();
  }

  // ── 진행: 고객정보 받기 → (로그인 기다림) → 접수등록 화면이 뜨면 한 번만 채움 ──
  let cust = null, started = false, moved = false;
  W.addEventListener('message', e => {
    if (!e.data || !FROM.test(e.origin)) return;
    if (e.data.kkf === 'wl-new') { ask(); return; }
    if (e.data.kkf !== 'wl-cust' || !e.data.cust) return;
    if (cust && started && e.data.cust.key !== cust.key) { location.reload(); return; }   // 다른 고객으로 다시 보냄 → 새 화면에서 다시
    if (!cust || !started) { cust = e.data.cust; head = '<b style="color:#1a7f37">' + esc(cust.name || '이름 없음') + '</b> 고객 준비됨 — 접수등록 화면을 기다려요 (로그인은 직접)'; draw(); }
  });
  function ask() { try { W.opener.postMessage({ kkf: 'need-wl-cust' }, '*'); } catch (e) {} }
  let asks = 0;
  const askT = setInterval(() => { if (cust || ++asks > 25) { clearInterval(askT); if (!cust) { head = '<b style="color:#c00">우리웹에서 고객정보를 못 받았어요</b> — 우리웹 고객 화면(KT, 상부점 우리정보)에서 「상부점 전송」을 다시 눌러주세요'; draw(); } return; } ask(); }, 800);
  ask();
  W.addEventListener('focus', () => { if (cust) ask(); });
  setInterval(() => {
    if (!box.parentNode && document.body) document.body.appendChild(box);
    if (!cust || started) return;
    const nameEl = q('customerName');
    if (nameEl && location.hash.indexOf('view=register') > -1) {
      started = true;
      if (nameEl.value) { head = '<b style="color:#c00">이미 입력된 내용이 있어서 건드리지 않았어요</b> — 새 접수등록 화면에서 다시 눌러주세요'; draw(); return; }
      fill(cust).catch(err => { todo.push('자동입력 중 오류 — 나머지는 직접 입력해 주세요'); draw(); });
    } else if (!moved && !nameEl && document.querySelector('button[aria-label="로그아웃"]') && location.hash.indexOf(REG) < 0) {
      moved = true; location.hash = '#' + REG;   // 로그인 후 다른 화면으로 가면 접수등록 화면으로
    }
  }, 700);
})();

// ── 우리웹 → 힘콤 접수 등록(ontongworks.kr, LG 인터넷 도매) 자동입력 (「상부점 전송」) + 주소찾기 창 자동 검색·선택 ──
// 로그인, 상품 상세, 첨부 파일, 「저장」은 직원이 직접
(function () {
  'use strict';
  const W = window;
  const nz = s => String(s || '').replace(/\s/g, '');
  const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const POST = /^https:\/\/postcode\.map\.(daum\.net|kakao\.com)$/;

  // ── A) 주소찾기 창(카카오 우편번호): 힘콤 접수 화면에서 열렸을 때만 검색어 입력 → 검색 → 같은 주소 하나면 선택 ──
  if (/^postcode\.map\.(daum\.net|kakao\.com)$/.test(location.hostname)) {
    if ((location.search + ' ' + document.referrer).indexOf('ontongworks.kr') < 0) return;
    let got = false, n = 0, picked = false;
    const ups = () => { const a = []; try { a.push(W.opener); } catch (e) {} try { if (W.parent !== W) a.push(W.parent); } catch (e) {} try { if (W.top !== W) { a.push(W.top); a.push(W.top.opener); } } catch (e) {} return a.filter(Boolean); };
    const run = (kw, hint) => {
      const inp = document.querySelector('#region_name, input[name="region_name"], input[type="text"]');
      if (!inp) return;
      let cur = ''; try { cur = new URLSearchParams(location.search).get('region_name') || ''; } catch (e) {}
      if (nz(cur) !== nz(kw) && nz(inp.value) !== nz(kw)) {   // 아직 검색 전 → 검색어 넣고 검색
        inp.value = kw; inp.dispatchEvent(new Event('input', { bubbles: true }));
        const btn = Array.from(document.querySelectorAll('button')).find(b => nz(b.textContent) === '검색');
        if (btn) btn.click(); else if (inp.form) inp.form.submit();
      }
      // 결과: 검색한 주소와 같은 것이 하나뿐이면 선택
      const re = new RegExp(nz(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\d-])');
      const toks = String(hint || '').split(/\s+/).slice(1).filter(t => t.length > 1);
      let tries = 0;
      const t = setInterval(() => {
        if (picked || ++tries > 25) return clearInterval(t);
        const items = Array.from(document.querySelectorAll('li')).map(li => ({ li, btns: Array.from(li.querySelectorAll('dd button, dd a')).filter(b => !/영문|지도/.test(b.textContent)) })).filter(x => x.btns.length);
        if (!items.length) return;
        let hit = items.filter(x => x.btns.some(b => re.test(nz(b.textContent.replace(/\([^)]*\)/g, '')))));
        if (hit.length > 1 && toks.length) { const h2 = hit.filter(x => toks.every(tk => x.li.textContent.indexOf(tk) > -1)); if (h2.length) hit = h2; }
        if (hit.length !== 1) { if (tries > 6) clearInterval(t); return; }
        picked = true; clearInterval(t);
        const b = hit[0].btns.find(b => re.test(nz(b.textContent.replace(/\([^)]*\)/g, '')))) || hit[0].btns[0];
        b.click();
      }, 400);
    };
    W.addEventListener('message', e => {
      if (got || e.origin !== 'https://ontongworks.kr' || !e.data || e.data.kkf !== 'hc-addr' || !e.data.kw) return;
      got = true; run(e.data.kw, e.data.hint);
    });
    const ask = setInterval(() => { if (got || ++n > 12) return clearInterval(ask); ups().forEach(u => { try { u.postMessage({ kkf: 'need-hc-addr' }, 'https://ontongworks.kr'); } catch (e) {} }); }, 500);
    return;
  }

  // ── B) 힘콤 접수 등록 화면 ──
  if (location.hostname !== 'ontongworks.kr') return;
  try { if (W.name === 'kkf_hc') sessionStorage.setItem('kkfHc', '1'); } catch (e) {}
  let on = W.name === 'kkf_hc'; try { on = on || sessionStorage.getItem('kkfHc') === '1'; } catch (e) {}
  if (!on || !W.opener) return;
  const FROM = /^https?:\/\/(www\.)?dadream\.net$/;

  const box = document.createElement('div');
  box.id = 'kkf-hc';
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;width:330px;max-height:70vh;overflow:auto;background:#fff;border:2px solid #2f6fed;border-radius:12px;padding:10px 12px;font:13px/1.55 "Malgun Gothic",sans-serif;color:#222;box-shadow:0 4px 14px rgba(0,0,0,.25)';
  let head = '우리웹 고객정보 받는 중…'; const okL = [], todo = [];
  const draw = () => {
    box.innerHTML = '<b>우리웹 자동입력 (힘콤 상부점 전송)</b><br>' + head
      + (okL.length ? '<div style="color:#1a7f37;margin-top:4px">채움: ' + okL.map(esc).join(', ') + '</div>' : '')
      + (todo.length ? '<div style="color:#c00;margin-top:4px"><b>직접 확인</b><br>· ' + todo.map(esc).join('<br>· ') + '</div>' : '')
      + '<div style="color:#777;font-size:11px;margin-top:4px">상품 상세, 첨부 파일, 「저장」은 직접 해주세요.</div>';
    if (document.body && !box.parentNode) document.body.appendChild(box);
  };
  draw();

  const F = () => document.getElementById('registration_form');
  const q = sel => { const f = F(); return f ? f.querySelector(sel) : null; };
  const byName = n => q('[name="' + n + '"]');
  const fire = el => ['input', 'keyup', 'change', 'blur'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true })));
  const put = (n, v) => { const el = typeof n === 'string' ? byName(n) : n; if (!el || v === undefined || v === null || v === '') return false; el.value = String(v); fire(el); return true; };
  const setSel = (el, pred) => { if (!el) return false; const o = Array.from(el.options).find(o => o.value !== '' && pred(o.text.trim(), o.value)); if (!o) return false; el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); return true; };
  const tick = el => { if (el && !el.checked) el.click(); return !!(el && el.checked); };
  const radio = (n, v) => tick(q('[name="' + n + '"][value="' + v + '"]'));
  const ALIAS = [[/국민|kb/i], [/비씨|bc/i], [/농협|nh/i], [/기업|ibk/i], [/산업|kdb/i], [/제일|sc/i], [/씨티/], [/대구|아이엠|im뱅크/i]];
  const core = s => nz(s).toLowerCase().replace(/은행|카드|\(.*?\)/g, '');
  function pickName(el, name) {
    if (!el || !name) return false;
    const c = core(name), al = ALIAS.find(([re]) => re.test(name));
    if (setSel(el, t => core(t) === c)) return true;
    const hit = Array.from(el.options).filter(o => o.value !== '' && !/^__/.test(o.value) && ((c && (core(o.text).includes(c) || c.includes(core(o.text)))) || (al && al[0].test(o.text))));
    return hit.length === 1 && setSel(el, (t, v) => v === hit[0].value);
  }
  function keyword(addr) {
    const t = String(addr || '').replace(/\([^)]*\)/g, ' ');
    let m = t.match(/([가-힣0-9]+(?:로|길)(?:\s*\d+번?길)?)\s*(\d+(?:-\d+)?)/);
    if (m) return { kw: m[1].replace(/\s+/g, '') + ' ' + m[2], hint: t.slice(0, m.index).trim() };
    m = t.match(/([가-힣0-9]+(?:동|리|가))\s+(산\s*)?(\d+(?:-\d+)?)/);
    return m ? { kw: m[1] + ' ' + (m[2] ? '산 ' : '') + m[3], hint: t.slice(0, m.index).trim() } : { kw: '', hint: '' };
  }

  let cust = null, started = false, addrOpen = false;
  // 주소찾기 창이 물어보면 검색어(도로명+번호)와 시·구 이름만 알려줌
  W.addEventListener('message', e => {
    if (!e.data) return;
    if (POST.test(e.origin) && e.data.kkf === 'need-hc-addr') {
      const a1 = document.getElementById('rcp_addr1');
      if (!cust || !started || !a1 || a1.value) return;
      const k = keyword(cust.addr); if (!k.kw) return;
      try { e.source.postMessage({ kkf: 'hc-addr', kw: k.kw, hint: k.hint }, e.origin); } catch (x) {}
      return;
    }
    if (!FROM.test(e.origin)) return;
    if (e.data.kkf === 'hc-new') { ask(); return; }
    if (e.data.kkf !== 'hc-cust' || !e.data.cust) return;
    if (cust && started && e.data.cust.key !== cust.key) { location.reload(); return; }
    if (!cust || !started) { cust = e.data.cust; head = '<b style="color:#1a7f37">' + esc(cust.name || '이름 없음') + '</b> 고객 준비됨 — 접수 등록 화면을 기다려요 (로그인은 직접)'; draw(); }
  });
  function ask() { try { W.opener.postMessage({ kkf: 'need-hc-cust' }, '*'); } catch (e) {} }

  async function fill(c) {
    head = '<b style="color:#1a7f37">' + esc(c.name || '이름 없음') + '</b> 고객 입력 중…'; draw();
    // 접수 종류: LG 인터넷 도매, 가입구분: 개인
    const cat = Array.from(document.querySelectorAll('[name="cat_radio"]')).find(r => nz(r.closest('label') ? r.closest('label').textContent : '') === 'LG인터넷도매');
    if (cat && !cat.checked) { (cat.closest('label') || cat).click(); await sleep(400); }
    if (!cat) todo.push('접수 종류(LG 인터넷 도매) 직접 선택');
    radio('rit_subscribe_type', 'personal');
    if (put('rit_customer_name', c.name)) okL.push('이름'); else todo.push('이름');
    if ((c.j1 + c.j2).length === 13 && put('rcp_rrn', c.j1 + c.j2)) okL.push('주민등록번호'); else todo.push('주민등록번호');
    const TEL = { 'SK': 'SKT', 'KT': 'KT', 'LG': 'LGU', 'SK알뜰폰': 'SKT알뜰폰', 'KT알뜰폰': 'KT알뜰폰', 'LG알뜰폰': 'LG알뜰폰' }[nz(c.com)];
    if (!TEL || !setSel(byName('rcp_phone_telco'), (t, v) => v === TEL)) todo.push('휴대폰 통신사 직접 선택');
    if (put('rcp_phone', c.phone)) { okL.push('휴대폰'); await sleep(150); tick(document.getElementById('rit_wait_no_same')); } else todo.push('휴대폰 번호(우리웹에 없음)');
    // 인증: 인증 + 홈청약
    radio('rit_auth_yn', 'Y'); await sleep(150);
    if (radio('rit_auth_type', 'home')) okL.push('인증(홈청약)'); else todo.push('인증종류(홈청약) 직접 선택');
    // 이메일
    const em = String(c.email || '').trim().split('@');
    if (em.length === 2 && em[0] && em[1]) {
      put('rcp_email_id', em[0]);
      if (!setSel(byName('rcp_email_domain'), (t, v) => v.toLowerCase() === '@' + em[1].toLowerCase())) { setSel(byName('rcp_email_domain'), (t, v) => v === '__custom__'); await sleep(150); put('rcp_email_domain_custom', '@' + em[1]); }
      okL.push('이메일');
    } else todo.push('이메일(우리웹에 없음)');
    // 결제
    if (c.pay === 'A') {
      radio('pay_method', 'bank'); await sleep(250);
      const b = pickName(byName('bank_name'), c.bank), a = put('bank_account', c.bankNo);
      put('bank_owner', c.bankName || c.name);
      if (!b) todo.push('자동이체 은행 직접 선택' + (c.bank ? ' — 우리웹: ' + c.bank : ''));
      if (!a) todo.push('자동이체 계좌번호(우리웹에 없음)');
      if (b && a) okL.push('자동이체 계좌');
    } else if (c.pay === 'B') {
      radio('pay_method', 'card'); await sleep(250);
      const k = pickName(byName('rpt_card_company'), c.card), n = put('card_no1', c.cardNo);
      if (!k) todo.push('카드사 직접 선택' + (c.card ? ' — 우리웹: ' + c.card : ''));
      if (!n) todo.push('카드번호(우리웹에 없음)');
      if (/^\d{4}$/.test(c.cardMMYY || '')) put('card_no2', c.cardMMYY.slice(0, 2) + '/' + c.cardMMYY.slice(2)); else todo.push('카드 유효기간 직접 입력');
      put('pay_owner_name', c.cardName || c.name);
      if (k && n) okL.push('카드');
    } else todo.push('결제방식: 우리웹이 계좌이체·카드가 아니에요 — 직접 선택');
    tick(document.getElementById('pay_owner_same')); tick(document.getElementById('bill_phone_same'));
    await sleep(150);
    if (!(byName('pay_birth') || {}).value) put('pay_birth', c.j1);
    if (!(byName('bill_phone') || {}).value) { setSel(byName('bill_phone_telco'), (t, v) => v === TEL); put('bill_phone', c.phone); }
    if (tick(q('[name="bill_send[]"][value="sms"]'))) okL.push('청구서 MMS'); else todo.push('청구서 발송(MMS) 직접 체크');
    // 사은품 입금계좌
    if (c.gNo) {
      const gb = pickName(byName('gift_bank'), c.gBank); put('gift_bank_owner', c.gName || c.name); put('gift_bank_account', c.gNo); put('gift_bank_birth', c.birth8);
      if (gb) okL.push('사은품 계좌'); else todo.push('사은품 은행 직접 선택' + (c.gBank ? ' — 우리웹: ' + c.gBank : ''));
    } else todo.push('사은품 입금계좌(우리웹에 없음)');
    // 상품: 설치 희망일, 상품 종류 체크 (상세 선택은 직접)
    const hm = String(c.hope || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
    if (hm && put('rit_install_hope_date', hm[1] + '-' + hm[2].padStart(2, '0') + '-' + hm[3].padStart(2, '0'))) okL.push('설치 희망일');
    const rows = (c.rows || []).filter(r => r.prod), kinds = [];
    const isAdd = r => /다셋탑|추가|부tv|세컨/i.test(nz(r.prod + r.opt));
    if (rows.some(r => /인터넷/.test(r.prod) && !/전화/.test(r.prod))) kinds.push(['15', '인터넷']);
    const tvs = rows.filter(r => /tv|셋탑/i.test(r.prod) && !/전화/.test(r.prod)), main = tvs.filter(r => !isAdd(r)), sub = tvs.length - (main.length ? 1 : 0);
    if (tvs.length) kinds.push(['16', 'TV (주)']);
    if (sub >= 1) kinds.push(['17', 'TV (부1)']);
    if (sub >= 2) kinds.push(['18', 'TV (부2)']);
    if (rows.some(r => /전화/.test(r.prod))) kinds.push(['19', '전화']);
    const done = [];
    for (const [key, lab] of kinds) { if (tick(q('.js-item-type[data-item-key="' + key + '"]'))) done.push(lab); await sleep(200); }
    if (done.length) okL.push('상품 종류(' + done.join(', ') + ')'); else todo.push('상품 종류 직접 체크');
    // 상품 상세: 체크하면 생기는 「상품 선택」 칸을 우리웹 옵션 이름으로 맞춤 (장비·이벤트·상품권은 직접)
    if (done.length) {
      await sleep(600);
      const wrap = document.getElementById('item_sections_wrap') || F();
      const sels = Array.from(wrap.querySelectorAll('select')).filter(x => x.options.length > 1 && nz(x.options[0].text) === '상품선택');
      const kindOf = x => { const t = Array.from(x.options).map(o => o.text).join('|'); return /광랜|기가|안심/.test(t) ? 'net' : /실속형|기본형/.test(t) ? 'tv' : ''; };
      const spd = t => { const m = nz(t).replace(/\([^)]*\)/g, '').replace(/wifi\d*/ig, '').match(/(\d+(?:\.\d+)?)(M|G)?/i); return m ? m[1] + (m[2] || 'M').toUpperCase() : ''; };
      const fam = t => /안심보상/.test(nz(t)) ? 'B' : /안심/.test(nz(t)) ? 'A' : 'W';
      const netRow = rows.find(r => /인터넷/.test(r.prod) && !/전화/.test(r.prod));
      const netSel = sels.find(x => kindOf(x) === 'net');
      if (netRow) {
        const sp = (nz(netRow.opt).match(/\((\d+(?:\.\d+)?[MG])\)/i) || [])[1] || spd(netRow.opt);
        if (netSel && sp && setSel(netSel, t => spd(t) === sp.toUpperCase() && fam(t) === fam(netRow.opt))) okL.push('인터넷 상품'); else todo.push('인터넷 상품 직접 선택 — 우리웹: ' + netRow.opt);
      }
      const tvSels = sels.filter(x => kindOf(x) === 'tv');
      const used = new Set();
      const tvRows = main.slice(0, 1).concat(tvs.filter(r => r !== main[0]));
      tvRows.forEach((r, i) => {
        const lab = i === 0 ? 'TV (주)' : 'TV (부' + i + ')', want = nz(r.opt).replace(/^\((추셋|추단)\)/, '');
        const x = tvSels[i]; let ok = false;
        if (x && want) {
          ok = setSel(x, t => nz(t) === want);
          if (!ok) { const h = Array.from(x.options).filter(o => o.value !== '' && nz(o.text).indexOf(want) === 0); ok = h.length === 1 && setSel(x, (t, v) => v === h[0].value); }
        }
        if (ok) okL.push(lab + ' 상품'); else todo.push(lab + ' 상품 직접 선택 — 우리웹: ' + r.opt);
        // TV 장비(셋탑)는 일단 고급형으로 통일 — 확인 알림
        const sec = x && (x.closest('[id^="sec"], .bb_gray, section') || x.parentNode.parentNode);
        const eq = (sec ? Array.from(sec.querySelectorAll('select')) : []).concat(Array.from(wrap.querySelectorAll('select'))).filter(e => e.options.length > 1 && nz(e.options[0].text) === '장비선택' && Array.from(e.options).some(o => nz(o.text) === '고급형'));
        const eqSel = eq.find(e => sec && sec.contains(e) && !used.has(e)) || eq.find(e => !used.has(e));
        if (eqSel && setSel(eqSel, t => nz(t) === '고급형')) { used.add(eqSel); todo.push(lab + ' 장비: 고급형으로 넣었어요 — 맞는지 확인'); } else todo.push(lab + ' 장비 직접 선택');
      });
      todo.push('인터넷 장비·이벤트·상품권' + (rows.some(r => /전화/.test(r.prod)) ? '·전화 상품' : '') + '은 직접 선택');
    }
    const mm = document.getElementById('memo_textarea');
    if (mm && c.memo && put(mm, c.memo)) okL.push('메모');
    draw();
    // 주소: 주소찾기 창을 열면 그 창에서 자동 검색·선택 → 주소가 들어오면 상세 주소 입력
    const a1 = document.getElementById('rcp_addr1'), k = keyword(c.addr);
    if (a1 && !a1.value && k.kw) {
      const b = document.getElementById('btn_addr_search');
      if (b) { addrOpen = true; b.click(); }
      head = '<b style="color:#1a7f37">' + esc(c.name || '이름 없음') + '</b> 주소 찾는 중… (주소찾기 창이 안 뜨면 「주소찾기」를 직접 눌러주세요)'; draw();
      let n = 0;
      while (!a1.value && ++n < 150) await sleep(400);   // 직원이 직접 고르는 경우까지 1분 기다림
    } else if (a1 && !a1.value) todo.push('설치 주소: 우리웹 주소로 검색어를 못 만들었어요 — 직접 찾기');
    if (a1 && a1.value) { okL.push('설치 주소'); if (c.detail) { put('rcp_addr2', c.detail); okL.push('상세 주소'); } }
    else if (k.kw) todo.push('설치 주소: 「주소찾기」에서 직접 선택 (검색어: ' + k.kw + ')' + (c.detail ? ', 상세 주소도 직접' : ''));
    if (c.oss) await fillOss(c, k);
    head = '<b style="color:#1a7f37">' + esc(c.name || '이름 없음') + '</b> 고객 입력 끝 — 확인 후 「저장」'; draw();
  }

  // 원스탑(OSS 전환) 정보: 우리웹 기타내용의 양식(신청인~해지희망일)을 읽어 채움
  async function fillOss(c, kMain) {
    const o = c.oss, miss = [];
    if (!o.owner && !o.telco && !o.addr) { todo.push('원스탑 정보: 우리웹 기타내용에서 OSS 양식을 못 찾았어요 — 직접 입력'); draw(); return; }
    const sec = document.getElementById('section_onestop_oss') || F();
    // 해지신청 상품 → 상품 종류 체크
    const pr = nz(o.prod), want = [];
    if (/인터넷/.test(pr.replace(/인터넷전화/g, ''))) want.push('15');
    if (/tv|티비|iptv/i.test(pr)) want.push('16');
    if (/전화/.test(pr)) want.push('19');
    want.forEach(v => tick(sec.querySelector('[name="ros_product_types[]"][value="' + v + '"]')));
    if (!want.length) miss.push('상품 종류');
    // 전 통신사
    const tl = nz(o.telco).toUpperCase();
    const TMAP = [[/스카이|SKYLIFE/, 'KT Skylife'], [/^KT/, 'KT'], [/SKB|브로드|^SK$/, 'SKB'], [/SKT/, 'SKT'], [/헬로/, 'LG헬로비전'], [/티브로드/, '티브로드'], [/딜라이브/, '딜라이브'], [/CMB/, 'CMB'], [/HCN|현대/, '현대HCN']];
    const tm = TMAP.find(([re]) => re.test(tl));
    if (!tm || !setSel(document.getElementById('ros_prev_telco'), (t, v) => v === tm[1])) miss.push('전 통신사' + (o.telco ? '(' + o.telco + ')' : ''));
    // 명의자·주소·휴대폰은 항상 「고객정보와 동일」 체크. 체크해도 비어 있으면 양식 값으로 채움
    ['ros_owner_same', 'ros_addr_same', 'ros_phone_same'].forEach(id => tick(document.getElementById(id)));
    await sleep(300);
    const on = byName('ros_prev_owner_name');
    if (on && !on.value && !put(on, o.owner || c.name)) miss.push('전 통신사 명의자');
    const b = o.birth.length === 8 ? o.birth : o.birth.length === 6 ? (o.birth === c.j1 && c.birth8 ? c.birth8 : (Number(o.birth.slice(0, 2)) <= 7 ? '20' : '19') + o.birth) : c.birth8;
    if (!put('ros_birth', b)) miss.push('생년월일');
    const rp = document.getElementById('ros_phone');
    if (rp && !rp.value && !put(rp, c.phone || o.phone)) miss.push('휴대폰 번호');
    const rt = document.getElementById('ros_phone_telco');
    if (rt && !rt.value) { const T2 = { 'SK': 'SKT', 'KT': 'KT', 'LG': 'LG', 'SK알뜰폰': 'SKT알뜰폰', 'KT알뜰폰': 'KT알뜰폰', 'LG알뜰폰': 'LG알뜰폰' }[nz(c.com)]; if (!(T2 && setSel(rt, (t, v) => v === T2))) miss.push('휴대폰 통신사'); }
    // 희망일 (월/일만 적힌 경우 가장 가까운 앞날로)
    const day = s => {
      let m = String(s || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
      m = String(s || '').match(/(\d{1,2})\s*[\/.\-월]\s*(\d{1,2})/); if (!m) return '';
      const now = new Date(); let y = now.getFullYear(); const d = new Date(y, Number(m[1]) - 1, Number(m[2]));
      if (d.getTime() < now.getTime() - 30 * 86400000) y++;
      return y + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0');
    };
    if (!put(document.getElementById('ros_hope_open_date'), day(o.open))) miss.push('개통희망일');
    if (!put(document.getElementById('ros_hope_cancel_date'), day(o.cancel))) miss.push('해지희망일');
    // 주소: 「고객정보와 동일」로 들어옴. 양식의 해지 주소가 설치 주소와 다르면 알림
    const ra = document.getElementById('ros_addr1'), ko = keyword(o.addr);
    if (ra && !ra.value) miss.push('설치 주소(고객정보와 동일이 안 들어왔어요)');
    if (ko.kw && kMain.kw && ko.kw !== kMain.kw) todo.push('원스탑 주소: 기타내용의 해지 주소(' + ko.kw + ')가 설치 주소와 달라요 — 확인');
    okL.push('원스탑 정보');
    todo.push('원스탑 정보: OSS 상태는 직접 선택' + (miss.length ? ', 못 채운 칸 — ' + miss.join(', ') : ''));
    draw();
  }

  let asks = 0;
  const askT = setInterval(() => { if (cust || ++asks > 25) { clearInterval(askT); if (!cust) { head = '<b style="color:#c00">우리웹에서 고객정보를 못 받았어요</b> — 우리웹 고객 화면(LG U+, 상부점 힘콤)에서 「상부점 전송」을 다시 눌러주세요'; draw(); } return; } ask(); }, 800);
  ask();
  W.addEventListener('focus', () => { if (cust && !addrOpen) ask(); });
  setInterval(() => {
    if (!box.parentNode && document.body) document.body.appendChild(box);
    if (!cust || started) return;
    const nameEl = byName('rit_customer_name');
    if (!nameEl || !/p=registration_inquiry_add/.test(location.search)) return;
    started = true;
    if (nameEl.value) { head = '<b style="color:#c00">이미 입력된 내용이 있어서 건드리지 않았어요</b> — 새 접수 등록 화면에서 다시 눌러주세요'; draw(); return; }
    fill(cust).catch(() => { todo.push('자동입력 중 오류 — 나머지는 직접 입력해 주세요'); draw(); });
  }, 700);
})();

  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(__kkfRun, 50); }); else __kkfRun();
})();
