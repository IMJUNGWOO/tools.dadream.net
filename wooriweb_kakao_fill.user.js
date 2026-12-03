// ==UserScript==
// @name         우리웹 카톡접수 자동채우기
// @namespace    dadream-tools
// @version      0.1.1
// @description  카톡 접수 메시지를 붙여넣으면 우리웹 고객등록 화면을 자동으로 채워요. 저장은 직접 누르세요.
// @match        http://dadream.net/customer_i/*regist*
// @match        https://dadream.net/customer_i/*regist*
// @match        http://www.dadream.net/customer_i/*regist*
// @match        https://www.dadream.net/customer_i/*regist*
// @updateURL    https://tools.dadream.net/wooriweb_kakao_fill.user.js
// @downloadURL  https://tools.dadream.net/wooriweb_kakao_fill.user.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==
// 카톡 접수 메시지 파서 (브라우저/Node 공용)
(function (root) {
  'use strict';

  // ── 항목 이름 사전: 위에서부터 먼저 맞는 것을 사용 ──
  const LABELS = [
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
    ['mobile',      /휴대폰|핸드폰|^연락처/],
    ['pay',         /자동\s*이체|납부/],
    ['email',       /이메일|메일/],
    ['combo',       /결합/],
    ['product',     /인터넷\s*상품|^상품명?$/],
    ['wifi',        /와이파이|wifi/i],
    ['tv1',         /셋탑\s*①|셋탑\s*1|TV.*①/i],
    ['tv2',         /셋탑\s*②|셋탑\s*2|TV.*②/i],
    ['tel',         /시내\s*전화/],
    ['voip',        /인터넷\s*전화/],
    ['fee',         /월\s*요금/],
    ['installFee',  /설치비/],
    ['memo',        /요청\s*사항|^기타$|비고|메모/],
  ];

  const BANKS = [
    ['KB국민은행',   /국민|kb/i],
    ['신한은행',     /신한/],
    ['우리은행',     /우리은행|^우리$/],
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
    const m = s.match(/^(\d+(?:\.\d+)?)만(?:(\d+)천)?/);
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
      if (!/만/.test(p) && v > 0 && v < 1000) { v = Math.round(v * 10000); assumed = true; }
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
    if (!hits.includes('KT Skylife') && /kt/i.test(s)) hits.push('KT');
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
    r.account = account(s);
    r.holder = holderOf(s, r.bank);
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
      if (rest) r.parts.push(rest);
      else if (!used && !/인터넷/.test(p)) r.parts.push(p);
    }
    if (!r.speed && /기가(?!\s*와이파이)/.test(raw)) r.speed = '1G';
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
      const ci = t.search(/[:：]/);
      let key = null, label = '', value = '';
      if (ci > -1) {
        label = cleanLabel(t.slice(0, ci));
        key = labelKey(label);
        value = t.slice(ci + 1).trim();
      }
      if (key) {
        if (fields[key] && key !== 'memo') key = key === 'tv1' ? 'tv2' : key;
        fields[key] = value; raw[key] = t; pendingKey = value ? (key === 'memo' || key === 'pay' || key === 'addr' ? key : null) : key;
        if (!value) pendingKey = key;
        continue;
      }
      const br = t.match(/^\[([^\]]+)\]$/);
      if (br && !header) { header = br[1].trim(); continue; }
      if (ci === -1 && /양식|전환해지요청|접수양식/.test(t)) continue;
      if (pendingKey) {
        fields[pendingKey] = fields[pendingKey] ? fields[pendingKey] + ' ' + t : t;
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
    add('name', '고객명', (f.name || '').replace(/\s/g, ''), { raw: raw.name, warn: f.name ? '' : '고객명 없음' });
    const rr = rrn(f.rrn);
    add('rrn', '주민번호', rr.value, { raw: raw.rrn, warn: rr.value ? rr.warn : '주민번호 없음', sensitive: true });
    add('birth', '생년월일', rr.birth || '');
    const ad = address(f.addr);
    add('addr', '설치주소', ad.value, { raw: raw.addr, warn: ad.value ? ad.warn : '주소 없음' });
    add('addrDetail', '상세주소/메모', ad.detail);

    // 휴대폰
    const mob = f.mobile || '';
    const mobCar = mobileCarrier(mob);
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
    add('payHolder', '예금주/납부자', pay.holder, { warn: f.pay && !pay.holder ? '예금주 없음 — 고객 본인인지 확인' : '' });

    // 사은품
    const gm = money(f.giftAmt);
    const giftTo = (f.giftTo || '').trim();
    add('giftAmt', '사은품 금액', fmtMoney(gm.value), { raw: raw.giftAmt, note: gm.note, warn: gm.warn || (!gm.value && giftTo ? '지급처는 있는데 금액 없음' : '') });
    add('giftTo', '사은품 지급처', /본사|센터/.test(giftTo) ? '본사' : /유치/.test(giftTo) ? '유치자' : giftTo, { raw: raw.giftTo });
    let gaRaw = (f.giftAcct || '').trim();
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
    const tv = [f.tv1, f.tv2].filter(x => x && x.trim()).join(' / ');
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
    return out;
  }

  const api = { parse, money, phone, rrn, address, product, payment, carrierOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KakaoParser = api;
})(typeof window !== "undefined" ? window : this);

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
  const filled = [], warns = [];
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
      alert('[자동채우기] 유치자 담당자를 찾지 못했어요.\n담당자: ' + who + '\n직접 선택해 주세요.');
    }
  }

  // ── 상품 채우기 ──
  const SPEED_RE = sp => {
    if (!sp) return null;
    if (/G$/.test(sp)) { const n = sp.replace('G', ''); return new RegExp('(^|[^\\d.])' + n.replace('.', '\\.') + '\\s*(g|기가)|' + (n === '1' ? '1000m' : '^$'), 'i'); }
    const n = sp.replace('M', ''); return new RegExp('(^|[^\\d])' + n + '\\s*(m|메가)', 'i');
  };
  async function fillProductRow(i, kind, d) {
    const p2 = 'g_article2_idx' + i, p3 = 'g_article3_idx' + i;
    await waitOptions(p2, 5000);
    let ok = false;
    if (kind === 'internet') {
      ok = setSelectBy(p2, textHas(/인터넷|internet|광랜|기가/i), '상품' + i);
      if (!ok) { needCheck(p2, '상품' + i, '인터넷 상품을 못 찾음'); return; }
      await waitOptions(p3, 4000);
      const re = SPEED_RE(d.speed);
      if (re && !setSelectBy(p3, op => re.test(op.text.replace(/\s/g, '')), '상품' + i + ' 옵션')) needCheck(p3, '상품' + i + ' 옵션', (d.speed || '속도') + ' 옵션을 못 찾음');
      if (!re) needCheck(p3, '상품' + i + ' 옵션', '속도 정보 없음');
      // 부가서비스(와이파이)
      const sv = 'g_code_service' + i;
      if (d.wifi && d.wifi !== '없음') {
        await waitOptions(sv, 3000);
        const giga = d.wifi === '기가와이파이';
        if (!(giga && setSelectBy(sv, textHas(/기가.*(wifi|와이파이)|(wifi|와이파이).*기가|wifi7|윙즈/i), '부가서비스' + i)) &&
            !setSelectBy(sv, textHas(/wifi|와이파이/i), '부가서비스' + i)) needCheck(sv, '부가서비스' + i, '와이파이 항목을 못 찾음');
      }
    } else if (kind === 'tv') {
      ok = setSelectBy(p2, textHas(/tv|티비|btv|iptv|tvg|지니/i), '상품' + i);
      if (!ok) { needCheck(p2, '상품' + i, 'TV 상품을 못 찾음'); return; }
      await waitOptions(p3, 4000);
      const words = (d.tvParts || []).map(norm).filter(Boolean);
      if (!words.length || !setSelectBy(p3, op => words.some(w => norm(op.text).includes(w)), '상품' + i + ' 옵션')) needCheck(p3, '상품' + i + ' 옵션', 'TV 요금제 확인 (' + (d.tvParts || []).join(', ') + ')');
      const sb = 'g_code_sale' + i;
      await waitOptions(sb, 3000);
      if (!words.length || !setSelectBy(sb, op => words.some(w => norm(op.text).includes(w)), '셋탑' + i)) needCheck(sb, '셋탑' + i, '셋탑 확인');
    } else if (kind === 'phone') {
      ok = setSelectBy(p2, textHas(/전화|voip|phone/i), '상품' + i);
      if (!ok) { needCheck(p2, '상품' + i, '전화 상품을 못 찾음'); return; }
    } else if (kind === 'cctv') {
      ok = setSelectBy(p2, textHas(/cctv|씨씨티비|캠/i), '상품' + i);
      if (!ok) { needCheck(p2, '상품' + i, 'CCTV 상품을 못 찾음'); return; }
      setText('g_article_cnt' + i, d.cctvCount, '상품' + i + ' 회선수');
    }
    // 약정 3년
    const pr = 'g_code_promise' + i;
    await waitOptions(pr, 3000);
    if (!setSelectBy(pr, textHas(/3년|36/), '약정' + i)) needCheck(pr, '약정' + i, '3년 약정을 못 찾음');
  }

  // ── 기타 내용 ──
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
  async function fillAll(rows, text, dealerValue) {
    filled.length = 0; warns.length = 0;
    const v = {}; rows.forEach(r => { v[r.key] = r.value; });
    const rowWarn = {}; rows.forEach(r => { if (r.warn) rowWarn[r.key] = r.warn; });
    const productRaw = (text.match(/(?:인터넷\s*상품|^\s*\*?\s*상품)[^:\n]*[:：]\s*(.*)/m) || [])[1] || '';

    // 고객
    setText('c_name', v.name, '고객명');
    if (v.rrn) {
      const [a, b] = v.rrn.split('-');
      setText('c_jumin1', a, '주민번호 앞');
      setText('c_jumin2', b, '주민번호 뒤', /\*/.test(b || '') ? '뒷자리 불완전' : '');
    }
    if (v.addr) { setText('c_address', v.addr, '주소', rowWarn.addr); needCheck('c_zipcode1', '우편번호', '「검색」으로 주소 선택 필요'); }
    setText('c_address_etc', v.addrDetail, '상세주소');
    if (v.mobileCarrier && MOBILE[v.mobileCarrier]) setSelectBy('c_tel2_com', byValue(MOBILE[v.mobileCarrier]), '핸드폰 통신사');
    else if (v.mobile) needCheck('c_tel2_com', '핸드폰 통신사', '통신사 확인');
    setText('c_tel2', v.mobile, '핸드폰');
    setText('c_email', v.email, '이메일');

    // 납부
    const jumin = (v.rrn || '').split('-');
    if (v.payMethod === '카드') {
      clickRadio('g_give_type', 'B');
      setText('g_card_no', v.payCard, '카드번호', /\*/.test(v.payCard || '') ? '카드번호 불완전' : '');
      if (v.payExpiry) { const [mm, yy] = v.payExpiry.split('/'); setText('g_card_gigan', '20' + yy + '년 ' + mm + '월', '카드 유효기간'); }
      needCheck('g_card_idx', '카드사', '카드사 직접 선택');
      const holder = v.payHolder || v.name;
      setText('g_card_name', holder, '카드주명', v.payHolder ? '' : '카드주가 없어 고객 본인으로 채움');
      if (holder === v.name && jumin[0]) { setText('g_card_jumin1', jumin[0], '카드주 주민번호'); setText('g_card_jumin2', jumin[1], '카드주 주민번호 뒤'); }
    } else if (v.payMethod === '계좌') {
      clickRadio('g_give_type', 'A');
      await sleep(100);
      const bn = BANK[v.payBank];
      if (!(bn && setSelectBy('g_bank_idx', byText(bn), '납부 은행'))) needCheck('g_bank_idx', '납부 은행', '은행 확인 (' + (v.payBank || '미기재') + ')');
      setText('g_bank_no', v.payAccount, '납부 계좌');
      const holder = v.payHolder || v.name;
      setText('g_bank_name', holder, '예금주', v.payHolder ? '' : '예금주가 없어 고객 본인으로 채움');
      if (holder === v.name) { setText('g_bank_relation', '본인', '고객과 관계'); setCheck('g_info_chk', true); }
    } else {
      needCheck('g_bank_no', '납부 정보', '납부 정보 없음');
    }

    // 사은품
    if (v.giftAmt) setText('g_sp_price', v.giftAmt.replace(/\D/g, ''), '사은품 금액', rowWarn.giftAmt);
    if (v.giftTo === '유치자') setSelectBy('g_sp_give_type', byValue('A'), '사은품 지급처');
    else if (v.giftTo === '본사') setSelectBy('g_sp_give_type', byValue('B'), '사은품 지급처');
    else if (v.giftAmt) needCheck('g_sp_give_type', '사은품 지급처', '지급처 확인');
    if (!v.giftAmt && v.giftTo) needCheck('g_sp_price', '사은품 금액', '지급처는 있는데 금액 없음');
    if (/상동|동일|납부계좌와 같은/.test(rows.find(r => r.key === 'giftBank')?.warn || '') && v.payMethod === '계좌') {
      setCheck('g_sp_bank_chk', true); filled.push('사은품계좌(위 은행과 동일)');
    } else if (v.giftAccount) {
      const gb = BANK[v.giftBank];
      if (!(gb && setSelectBy('g_sp_bank_idx', byText(gb), '사은품 은행'))) needCheck('g_sp_bank_idx', '사은품 은행', '은행 확인 (' + (v.giftBank || '미기재') + ')');
      setText('g_sp_bank_no', v.giftAccount, '사은품 계좌');
      if (!setText('g_sp_bank_name', v.giftHolder, '사은품 예금주')) needCheck('g_sp_bank_name', '사은품 예금주', '예금주 없음');
    }

    // 기타 내용(상품 채우기 전에 먼저)
    buildBigo(v, { productRaw });

    // 거래처
    if (dealerValue) await chooseDealer(dealerValue, v.managerName, v.managerPhone);
    else needCheck('dealer_code', '유치자(회사)', '거래처를 못 찾음 — 직접 선택');

    // 상품
    const comp = COMPANY[v.carrier];
    if (!comp) { needCheck('g_article1_idx', '회사 선택', '통신사 확인 (' + (v.carrier || '미기재') + ')'); return; }
    setSelectBy('g_article1_idx', byValue(comp), '회사 선택');
    const kinds = [];
    if (v.speed) kinds.push('internet');
    const tvParts = (v.tv || '').split(/\s*[+/]\s*/).filter(Boolean);
    const isTv = tvParts.some(t => /스탠다드|베이직|이코노미|프라임|라이트|에센스|tv|티비|셋탑|스마트|uhd|지니|모바일/i.test(t)) && v.carrier !== 'LG SOHO';
    if (isTv) kinds.push('tv');
    if (v.tel || v.voip) kinds.push('phone');
    const cctv = (v.extras || '').match(/CCTV ×(\d+)/);
    if (cctv) kinds.push('cctv');
    const set = kinds.length >= 3 ? 'C' : kinds.length === 2 ? 'B' : 'A';
    setSelectBy('g_article_set', byValue(set), '결합 구성');
    await sleep(300);
    const d = { speed: v.speed, wifi: v.wifi, tvParts, cctvCount: cctv ? cctv[1] : '' };
    if (!kinds.length) needCheck('g_article2_idx1', '상품1', '상품 정보 없음');
    for (let i = 0; i < kinds.length && i < 5; i++) await fillProductRow(i + 1, kinds[i], d);
    if (tvParts.length && !isTv) warns.push('기타 구성 확인: ' + v.tv);
    const area = $n('g_code_area');
    if (area && area.options.length > 1 && area.value === '0') needCheck('g_code_area', '지역 선택', '지역 확인');
  }

  W.WooriwebFiller = { fillAll, dealerCandidates, filled, warns };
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
    let h = `<div class="box ok">채운 항목 ${F.filled.length}개</div>`;
    if (F.warns.length) h += `<div class="box w"><b>확인 필요 ${F.warns.length}개</b><ul>${F.warns.map(w => '<li>' + esc(w) + '</li>').join('')}</ul></div>`;
    out.innerHTML = h;
  }
  async function run(rows, text, dealerValue) {
    out.innerHTML = '<div class="box ok">채우는 중… (상품 목록을 불러오는 동안 잠시 기다려 주세요)</div>';
    try { await F.fillAll(rows, text, dealerValue); }
    catch (e) { F.warns.push('오류: ' + e.message); }
    showResult();
  }
  function start() {
    const text = ta.value.trim();
    if (!text) { out.innerHTML = '<div class="box w">메시지를 먼저 붙여넣어 주세요.</div>'; return; }
    const rows = P.parse(text);
    const v = {}; rows.forEach(r => v[r.key] = r.value);
    const header = (text.match(/^\s*\[([^\]]+)\]/) || [])[1] || '';
    const cands = F.dealerCandidates([v.agency, header]);
    const best = cands[0], second = cands[1];
    if (best && best.s >= 0.8 && (!second || best.s - second.s >= 0.08)) return run(rows, text, best.value);
    // 애매하면 후보를 보여주고 고르게 하기
    const top = cands.filter(c => c.s >= 0.4).slice(0, 6);
    let h = `<div class="box w"><b>거래처를 골라주세요</b><br>메시지의 접수처: ${esc(v.agency || header || '(없음)')}</div><div class="cand">`;
    h += top.map(c => `<button class="b" data-v="${esc(c.value)}">${esc(c.text)}</button>`).join('');
    h += `<button class="b" data-v="">목록에 없음 — 나중에 직접 선택</button></div>`;
    out.innerHTML = h;
    out.querySelectorAll('[data-v]').forEach(b => b.onclick = () => run(rows, text, b.dataset.v));
  }
})();
