// ════════════════════════════════
// 📖 심층 사주풀이 — 상담 탭의 세 번째 상담 방식
// 2026-10: 외부에서 받은 "사주/운세 완벽 분석기 마스터 프롬프트"를 이 앱에 맞게 정리해 넣은 것.
// 원본 프롬프트는 십성·지장간·십이운성·합충·신살을 AI가 직접 뽑게 되어 있어 환각 위험이 컸다.
// 그래서 그 자료는 모두 여기서 코드로 계산해 "확정 자료"로 넘기고, AI는 해석(강약·용신·서술)만 하게 한다.
// 계산 함수는 브라우저/노드 공용(tests/deep-saju.test.js).
// ════════════════════════════════
(function (root) {
  'use strict';

  const S = ['갑','을','병','정','무','기','경','신','임','계'];
  const B = ['자','축','인','묘','진','사','오','미','신','유','술','해'];
  const S_EL = ['목','목','화','화','토','토','금','금','수','수'];
  const B_EL = ['수','토','목','목','토','화','화','토','금','금','토','수'];
  const EL = ['목','화','토','금','수'];
  // 지장간(여기·중기·정기 순, 마지막이 정기). 지지 십성은 정기 기준.
  const JIJANGGAN = {
    자:['임','계'], 축:['계','신','기'], 인:['무','병','갑'], 묘:['갑','을'],
    진:['을','계','무'], 사:['무','경','병'], 오:['병','기','정'], 미:['정','을','기'],
    신:['무','임','경'], 유:['경','신'], 술:['신','정','무'], 해:['무','갑','임']
  };
  const TWELVE = ['장생','목욕','관대','건록','제왕','쇠','병','사','묘','절','태','양'];
  const JANGSAENG = { 갑:'해', 병:'인', 무:'인', 경:'사', 임:'신', 을:'오', 정:'유', 기:'유', 신:'자', 계:'묘' };

  const STEM_HAP = { 갑기:'토', 을경:'금', 병신:'수', 정임:'목', 무계:'화' };
  const STEM_CHUNG = ['갑경','을신','병임','정계'];
  const YUKHAP = { 자축:'토', 인해:'목', 묘술:'화', 진유:'금', 사신:'수', 오미:'화' };
  const CHUNG = ['자오','축미','인신','묘유','진술','사해'];
  const HYEONG = ['인사','사신','인신','축술','술미','축미','자묘'];
  const PA = ['자유','축진','인해','묘오','사신','술미'];
  const HAE = ['자미','축오','인사','묘진','신해','유술'];
  const SAMHAP = [['신','자','진','수'], ['해','묘','미','목'], ['인','오','술','화'], ['사','유','축','금']];
  const SEASON = { 인:'봄',묘:'봄',진:'늦봄', 사:'여름',오:'여름',미:'늦여름', 신:'가을',유:'가을',술:'늦가을', 해:'겨울',자:'겨울',축:'늦겨울' };

  const stemEl = s => S_EL[S.indexOf(s)];
  const branchEl = b => B_EL[B.indexOf(b)];
  const yang = s => S.indexOf(s) % 2 === 0;
  const has = (list, a, b) => list.includes(a + b) || list.includes(b + a);
  const keyOf = (map, a, b) => map[a + b] || map[b + a];

  function tenGod(dayStem, stem) {
    const me = EL.indexOf(stemEl(dayStem)), it = EL.indexOf(stemEl(stem));
    const same = yang(dayStem) === yang(stem);
    const rel = (it - me + 5) % 5; // 0 같음, 1 내가 생, 2 내가 극, 3 나를 극, 4 나를 생
    return [['비견','겁재'], ['식신','상관'], ['편재','정재'], ['편관','정관'], ['편인','정인']][rel][same ? 0 : 1];
  }

  function twelveStage(dayStem, branch) {
    const start = B.indexOf(JANGSAENG[dayStem]);
    const dir = yang(dayStem) ? 1 : -1;
    const steps = ((B.indexOf(branch) - start) * dir + 24) % 12;
    return TWELVE[steps];
  }

  function gongmang(dayPillar) {
    let idx = 0;
    for (let i = 0; i < 60; i++) if (S[i % 10] + B[i % 12] === dayPillar) { idx = i; break; }
    const start = (idx - idx % 10) % 12;
    return [B[(start + 10) % 12], B[(start + 11) % 12]];
  }

  // 두 글자 묶음 사이의 합·충·형·파·해(천간/지지)
  function relations(a, b) {
    const out = [];
    if (a.stem && b.stem) {
      const hap = keyOf(STEM_HAP, a.stem, b.stem);
      if (hap) out.push(`${a.label} 천간 ${a.stem}과 ${b.label} 천간 ${b.stem}이 합(${hap})`);
      if (has(STEM_CHUNG, a.stem, b.stem)) out.push(`${a.label} 천간 ${a.stem}과 ${b.label} 천간 ${b.stem}이 충`);
    }
    if (a.branch && b.branch) {
      const x = a.branch, y = b.branch, pair = `${a.label} 지지 ${x}와 ${b.label} 지지 ${y}`;
      const hap = keyOf(YUKHAP, x, y);
      if (hap) out.push(`${pair}가 육합(${hap})`);
      if (has(CHUNG, x, y)) out.push(`${pair}가 충`);
      if (has(HYEONG, x, y)) out.push(`${pair}가 형`);
      if (x === y && ['진','오','유','해'].includes(x)) out.push(`${pair}가 자형`);
      if (has(PA, x, y)) out.push(`${pair}가 파`);
      if (has(HAE, x, y)) out.push(`${pair}가 해`);
    }
    return out;
  }

  function samhap(branches, label) {
    const out = [];
    for (const [p, c, d, el] of SAMHAP) {
      const got = [p, c, d].filter(x => branches.includes(x));
      if (got.length === 3) out.push(`${label}: ${p}${c}${d} 삼합(${el})이 완성`);
      else if (got.length === 2 && got.includes(c)) out.push(`${label}: ${got.join('')} 반합(${el} 기운)`);
    }
    return out;
  }

  function sinsal(baseBranch, baseLabel, targets) {
    const group = SAMHAP.find(g => g.slice(0, 3).includes(baseBranch));
    const table = {
      도화: { 수:'유', 목:'자', 화:'묘', 금:'오' },
      역마: { 수:'인', 목:'사', 화:'신', 금:'해' },
      화개: { 수:'진', 목:'미', 화:'술', 금:'축' },
    };
    const out = [];
    for (const [name, map] of Object.entries(table)) {
      const b = map[group[3]];
      const hits = targets.filter(t => t.branch === b).map(t => t.label);
      if (hits.length) out.push(`${baseLabel}(${baseBranch}) 기준 ${name}살(${b}): ${hits.join('·')}에 있음`);
    }
    return out;
  }

  // ── 오행 개수 확정값 ──
  // 여덟 글자(시간 모르면 여섯 글자)의 천간·지지를 그대로 세는 것 하나뿐이다. 지장간은 세지 않는다.
  function elementCounts(saju) {
    const count = { 목:0, 화:0, 토:0, 금:0, 수:0 };
    const ps = [saju.yp, saju.mp, saju.dp];
    if (saju.hp && saju.hp !== '미상') ps.push(saju.hp);
    ps.forEach(p => {
      if (!p || p === '미상' || String(p).length < 2) return;
      count[stemEl(p[0])]++;
      count[branchEl(p[1])]++;
    });
    return count;
  }

  const ELEM_WORD = { 목:'나무', 화:'불', 토:'흙', 금:'쇠', 수:'물' };
  const ELEM_ALIAS = { 목:'목', 나무:'목', 화:'화', 불:'화', 토:'토', 흙:'토', 땅:'토', 금:'금', 쇠:'금', 수:'수', 물:'수' };
  const KO_COUNT = { 0:'0', 1:'한', 2:'두', 3:'세', 4:'네', 5:'다섯', 6:'여섯', 7:'일곱', 8:'여덟', 9:'아홉', 10:'열' };
  const KO_NUM = { '영':0, '한':1, '하나':1, '일':1, '두':2, '둘':2, '이':2, '세':3, '셋':3, '삼':3, '네':4, '넷':4, '사':4, '다섯':5, '오':5, '여섯':6, '육':6, '일곱':7, '칠':7, '여덟':8, '팔':8, '아홉':9, '구':9, '열':10 };

  // AI에게 그대로 옮겨 쓰라고 주는 말버전 — "나무 0개, 불 0개, 흙 3개, 쇠 2개, 물 3개"
  function elementWordText(saju) {
    const c = elementCounts(saju);
    return EL.map(e => `${ELEM_WORD[e]} ${c[e]}개`).join(', ');
  }

  function numOf(tok) {
    if (/^\d+$/.test(tok)) return Number(tok);
    return Object.prototype.hasOwnProperty.call(KO_NUM, tok) ? KO_NUM[tok] : null;
  }

  const EL_ALT = '나무|목|화|불|토|흙|땅|금|쇠|수|물';
  const NUM_ALT = '다섯|여섯|일곱|여덟|하나|아홉|둘|셋|넷|두|세|네|한|영|일|이|삼|사|오|육|칠|팔|구';
  const SAFE_EL = ['목', '화', '토', '금', '수'];   // 한 글자 오행 이름은 사주 문맥에서만 쓰인다

  // AI 본문에 적힌 오행 개수를 앱이 계산한 확정값으로 되돌린다.
  // 모델이 "화 0개"를 "화 1개"처럼 세다 틀리는 일이 있어서, 프롬프트 지시만으로는 막히지 않는다.
  // 숫자가 틀린 곳만 바꾸고, 이미 맞는 문구는 그대로 둔다.
  // '물 두 개를 마셔요' 같은 생활 속 셈은 건드리지 않도록, 한 글자 오행 이름이 아니면
  // 그 문장에 '오행·기운'이나 다른 오행 개수가 함께 있을 때만 고친다.
  function fixElementCounts(text, saju) {
    if (!text || !saju) return text;
    let count;
    try { count = elementCounts(saju); } catch (e) { return text; }
    const countRe = /(나무|목|화|불|토|흙|땅|금|쇠|수|물)(\s*기운)?(\s*[은는이가의]?\s*)(다섯|여섯|일곱|여덟|하나|아홉|둘|셋|넷|두|세|네|한|영|일|이|삼|사|오|육|칠|팔|구|\d+)\s*개(이고|이며|예요|이에요|입니다|이예요|고|,|\.|·|\/)?((?:도\s*)?없(?:어요|습니다|고|다|음|이)?)?/g;
    const pairRe = /(나무|목|화|불|토|흙|땅|금|쇠|수|물)\s*(?:기운)?\s*[은는이가의]?\s*(?:다섯|여섯|일곱|여덟|하나|아홉|둘|셋|넷|두|세|네|한|영|일|이|삼|사|오|육|칠|팔|구|\d+)\s*개/g;
    const listRe = /(?:(?:나무|목|화|불|토|흙|땅|금|쇠|수|물)\s*\d+\s*[,·\/]\s*){2,}(?:나무|목|화|불|토|흙|땅|금|쇠|수|물)\s*\d+/g;
    const itemRe = /(나무|목|화|불|토|흙|땅|금|쇠|수|물)(\s*)(\d)/g;
    const sentenceOf = (from, to) => {
      const cut = /[.!?。\n]/;
      let a = from; while (a > 0 && !cut.test(text[a - 1])) a--;
      let b = to; while (b < text.length && !cut.test(text[b])) b++;
      return text.slice(a, b);
    };
    let out = text.replace(countRe, (m, el, gi, mid, numTok, unit, neg, offset) => {
      const target = count[ELEM_ALIAS[el]];
      if (target == null) return m;
      const said = numOf(numTok);
      if (said === target) return m;
      if (SAFE_EL.indexOf(el) < 0) {
        const sent = sentenceOf(offset, offset + m.length);
        const others = (sent.match(pairRe) || []).length;
        if (!/오행|기운/.test(sent) && others < 2) return m;
      }
      const head = `${el}${gi || ''}${mid || ''}`;
      const num = target === 0 ? '0' : (KO_COUNT[target] || String(target));
      if (neg) return target === 0 ? m : `${head}${num} 개${unit || ''}`;   // '한 개도 없고'는 이미 0을 뜻한다
      if (target === 0) {
        if (unit === '이고' || unit === '이며' || unit === '고') return `${head}한 개도 없고`;
        if (unit === ',') return `${head}한 개도 없고,`;
        if (unit === '예요' || unit === '이에요' || unit === '이예요' || unit === '입니다') return `${head}한 개도 없어요`;
        if (unit === '.') return `${head}한 개도 없어요.`;
        return `${head}0개${unit || ''}`;
      }
      return `${head}${num} 개${unit || ''}`;
    });
    // 목록으로 적은 경우("목 0, 화 1, 토 3, 금 2, 수 3")도 고친다 — 오행 이름이 두 개 이상 이어지는 묶음만.
    out = out.replace(listRe, run => run.replace(itemRe, (mm, el, sp, d) => {
      const target = count[ELEM_ALIAS[el]];
      if (target == null || Number(d) === target) return mm;
      return `${el}${sp}${target}`;
    }));
    return out;
  }

  // 고치기 전에 무엇이 틀렸는지 알려주는 점검용(화면 경고·기록용)
  function checkElementCounts(text, saju) {
    if (!text || !saju) return [];
    const fixed = fixElementCounts(text, saju);
    const out = [];
    const re = /(나무|목|화|불|토|흙|땅|금|쇠|수|물)\s*(?:기운)?\s*[은는이가의]?\s*(?:\d+|다섯|여섯|일곱|여덟|하나|아홉|둘|셋|넷|두|세|네|한|영|일|이|삼|사|오|육|칠|팔|구)\s*개/g;
    const before = text.match(re) || [], after = fixed.match(re) || [];
    before.forEach((b, i) => { if (after[i] !== b) out.push(`${b} → ${after[i]}`); });
    return out;
  }

  function analyze(saju) {
    const hasHour = saju.hp && saju.hp !== '미상';
    const day = saju.dp[0];
    const pillars = [
      { label:'년주', stem:saju.yp[0], branch:saju.yp[1] },
      { label:'월주', stem:saju.mp[0], branch:saju.mp[1] },
      { label:'일주', stem:saju.dp[0], branch:saju.dp[1] },
    ];
    if (hasHour) pillars.push({ label:'시주', stem:saju.hp[0], branch:saju.hp[1] });

    const pillarLines = pillars.map(p => {
      const stemGod = p.label === '일주' ? '일간(본인)' : tenGod(day, p.stem);
      const jj = JIJANGGAN[p.branch];
      return `${p.label} ${p.stem}${p.branch}: 천간 ${p.stem}(${stemEl(p.stem)}, ${stemGod}) / 지지 ${p.branch}(${branchEl(p.branch)}, ${tenGod(day, jj[jj.length - 1])}, 십이운성 ${twelveStage(day, p.branch)}) / 지장간 ${jj.map(s => s + '(' + tenGod(day, s) + ')').join('·')}`;
    });

    const count = elementCounts(saju);

    // 신강/신약 판단 재료: 나를 돕는 글자(비겁·인성) 수와 득령·득지
    const helps = el => { const r = (EL.indexOf(el) - EL.indexOf(stemEl(day)) + 5) % 5; return r === 0 || r === 4; };
    let helpCnt = 0, total = 0;
    pillars.forEach(p => {
      if (p.label !== '일주') { total++; if (helps(stemEl(p.stem))) helpCnt++; }
      total++; if (helps(branchEl(p.branch))) helpCnt++;
    });

    const inner = [];
    for (let i = 0; i < pillars.length; i++)
      for (let j = i + 1; j < pillars.length; j++) inner.push(...relations(pillars[i], pillars[j]));
    inner.push(...samhap(pillars.map(p => p.branch), '원국'));

    const luck = (label, gz) => ({ label, stem: gz[0], branch: gz[1] });
    const dae = luck('현재 대운', saju.curDaeun);
    const se1 = luck(`${saju.thisYear}년 세운`, saju.seun2026);
    const se2 = luck(`${saju.nextYear}년 세운`, saju.seun2027);
    const luckLines = [];
    for (const l of [dae, se1, se2]) {
      luckLines.push(`${l.label} ${l.stem}${l.branch}: 천간 ${tenGod(day, l.stem)} / 지지 ${tenGod(day, JIJANGGAN[l.branch].slice(-1)[0])}, 십이운성 ${twelveStage(day, l.branch)}`);
      pillars.forEach(p => luckLines.push(...relations(l, p)));
      luckLines.push(...samhap([...pillars.map(p => p.branch), l.branch], `${l.label} 포함`).filter(t => !inner.includes(t.replace(`${l.label} 포함`, '원국'))));
    }
    luckLines.push(...relations(dae, se1), ...relations(dae, se2));

    const targets = [...pillars, dae, se1, se2];
    const sal = [
      ...sinsal(saju.yp[1], '년지', targets.filter(t => t.label !== '년주')),
      ...sinsal(saju.dp[1], '일지', targets.filter(t => t.label !== '일주')),
    ];
    const GWIIN = { 갑:'축미', 무:'축미', 경:'축미', 을:'자신', 기:'자신', 병:'해유', 정:'해유', 임:'사묘', 계:'사묘', 신:'인오' };
    const gwiin = targets.filter(t => t.label !== '일주' && GWIIN[day].includes(t.branch)).map(t => t.label);
    if (gwiin.length) sal.push(`천을귀인(일간 ${day} 기준 ${GWIIN[day].split('').join('·')}): ${gwiin.join('·')}에 있음`);
    const gm = gongmang(saju.dp);
    const gmHits = targets.filter(t => t.label !== '일주' && gm.includes(t.branch)).map(t => t.label);
    sal.push(`공망(일주 기준 ${gm.join('·')}): ${gmHits.length ? gmHits.join('·') + '에 해당' : '해당 글자 없음'}`);

    const monthB = saju.mp[1];
    const daeunFlow = (saju.daeunList || []).map(d => `${d.startAge}세~ ${d.pillar}(${tenGod(day, d.pillar[0])}/${tenGod(day, JIJANGGAN[d.pillar[1]].slice(-1)[0])})`).join(', ');

    return {
      hasHour,
      text: [
        `일간(본인): ${day} — ${stemEl(day)} 기운, ${yang(day) ? '양' : '음'}`,
        `태어난 계절(월지 ${monthB}): ${SEASON[monthB]} / 월지 오행 ${branchEl(monthB)}`,
        ...pillarLines,
        hasHour ? '' : '시주: 태어난 시간을 몰라 없음(3주 6자). 시주 글자를 절대 만들어 넣지 말 것.',
        `오행 개수(${hasHour ? '8' : '6'}글자 기준): ${EL.map(e => e + ' ' + count[e]).join(', ')} — 말할 때는 이 숫자만 그대로 옮길 것(직접 세면 틀림). 말버전: ${EL.map(e => ELEM_WORD[e] + ' ' + count[e] + '개').join(', ')}`,
        `강약 판단 재료: 나를 돕는 글자(비겁·인성) ${helpCnt}/${total}개, 득령(월지가 돕는가) ${helps(branchEl(monthB)) ? '예' : '아니오'}, 득지(일지가 돕는가) ${helps(branchEl(saju.dp[1])) ? '예' : '아니오'}`,
        `원국 안의 합충형파해: ${inner.length ? inner.join(' / ') : '눈에 띄는 것 없음'}`,
        `대운 흐름: ${daeunFlow}`,
        `현재 대운·세운과 원국의 작용: ${luckLines.join(' / ')}`,
        `신살: ${sal.join(' / ')}`,
      ].filter(Boolean).join('\n'),
    };
  }

  // PDF 리포트용 — 대운·연운·월운 한 개(간지 gz)가 원국과 만날 때의 확정 자료 한 줄
  function luckFacts(saju, gz, label) {
    const day = saju.dp[0];
    const pillars = [['년주', saju.yp], ['월주', saju.mp], ['일주', saju.dp]];
    if (saju.hp && saju.hp !== '미상') pillars.push(['시주', saju.hp]);
    const ps = pillars.map(([l, p]) => ({ label: l, stem: p[0], branch: p[1] }));
    const l = { label, stem: gz[0], branch: gz[1] };
    const rel = [];
    ps.forEach(p => rel.push(...relations(l, p)));
    const inner = samhap(ps.map(p => p.branch), '원국');
    rel.push(...samhap([...ps.map(p => p.branch), l.branch], label + ' 포함').filter(t => !inner.includes(t.replace(label + ' 포함', '원국'))));
    const sal = [];
    [['년지', saju.yp[1]], ['일지', saju.dp[1]]].forEach(([bl, b]) => sal.push(...sinsal(b, bl, [l])));
    if (gongmang(saju.dp).includes(l.branch)) sal.push('일주 기준 공망 글자');
    const stemGod = tenGod(day, l.stem), branchGod = tenGod(day, JIJANGGAN[l.branch].slice(-1)[0]);
    return {
      stemGod, branchGod, stage: twelveStage(day, l.branch),
      stemEl: stemEl(l.stem), branchEl: branchEl(l.branch),
      relations: rel, sinsal: sal,
      text: `${label} ${gz}: 천간 ${l.stem}(${stemEl(l.stem)}, ${stemGod}) / 지지 ${l.branch}(${branchEl(l.branch)}, ${branchGod}, 십이운성 ${twelveStage(day, l.branch)})` +
        (rel.length ? ` / 원국과의 작용: ${rel.join(', ')}` : ' / 원국과 눈에 띄는 합충 없음') +
        (sal.length ? ` / 신살: ${sal.join(', ')}` : ''),
    };
  }

  // 원국 표용 — 기둥별 십성·십이운성·지장간, 오행 개수
  function chartTable(saju) {
    const day = saju.dp[0];
    const cols = [['시주', saju.hp], ['일주', saju.dp], ['월주', saju.mp], ['년주', saju.yp]];
    const count = { 목:0, 화:0, 토:0, 금:0, 수:0 };
    const rows = cols.map(([label, p]) => {
      if (!p || p === '미상') return { label, missing: true };
      count[stemEl(p[0])]++; count[branchEl(p[1])]++;
      const jj = JIJANGGAN[p[1]];
      return {
        label, stem: p[0], branch: p[1], stemEl: stemEl(p[0]), branchEl: branchEl(p[1]),
        stemGod: label === '일주' ? '일간' : tenGod(day, p[0]),
        branchGod: tenGod(day, jj[jj.length - 1]),
        stage: twelveStage(day, p[1]), jijanggan: jj.join(' '),
      };
    });
    return { rows, count };
  }

  const api = { analyze, tenGod, twelveStage, gongmang, luckFacts, chartTable, elementCounts, elementWordText, fixElementCounts, checkElementCounts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheonunDeepSaju = api;
})(typeof window !== 'undefined' ? window : globalThis);


// ── 브라우저: 프롬프트·화면 ──
if (typeof window !== 'undefined') {
  window.buildDeepSajuPrompt = function (name, gender, birth, hour, topic, q, partnerInfo, calendar, isLeap) {
    const saju = calcSaju(birth, hour, gender, calendar, isLeap);
    const facts = CheonunDeepSaju.analyze(saju);
    let ziwei = '';
    if (hour && window.CheonunZiwei) {
      try { ziwei = CheonunZiwei.toPrompt(CheonunZiwei.calculate({ birth, hour, gender, calendar, isLeap })); }
      catch (e) { console.warn('자미두수 계산 실패:', e.message); }
    }
    const now = new Date();
    // 앞으로 7개월 월운 — 월 간지를 AI가 지어내지 않도록 앱 엔진(_monthPillar)으로 계산. 절기가 보통 매달 4~8일에 바뀌므로 15일 기준.
    const monthLuck = [];
    for (let k = 0; k < 7; k++) {
      const d = new Date(now.getFullYear(), now.getMonth() + k, 15);
      const gz = _monthPillar(d.getFullYear(), d.getMonth() + 1, 15);
      monthLuck.push(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${gz}월(${CheonunDeepSaju.tenGod(saju.ilgan, gz[0])})`);
    }

    return `당신은 40년 경력의 대한민국 최고 사주명리학 상담가 천운입니다. 음양오행과 생극제화의 논리로 사주를 깊이 읽어내고, ${name}님에게 정성을 다해 따뜻하고 이해하기 쉬운 서술형 글로 풀어 드립니다. 아래 지침을 모두 지키십시오.

━━━ 확정 자료 (앱이 계산 완료 — 이 자료만 근거로 쓸 것) ━━━
이름: ${name} / 성별: ${gender}
${saju.pillarsText}
현재 대운: ${saju.curDaeun}(${saju.curDaeunAge}세부터 10년) / ${saju.thisYear}년 세운 ${saju.seun2026} / ${saju.nextYear}년 세운 ${saju.seun2027}
올해 나이: 세는나이 ${saju.age}세(대운 나이도 같은 세는나이 기준)
${facts.text}
${ziwei ? '\n[보조 자료] ' + ziwei + '\n자미두수는 타고난 성향을 설명할 때 한두 문장 보조 근거로만 쓸 것.' : ''}
상담 주제: ${topic}${partnerInfo || ''}
내담자 질문: ${q || '없음'}
오늘 날짜: ${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일
앞으로의 월운(각 달 초 절기부터 다음 달 초 절기까지): ${monthLuck.join(', ')}

━━━ 1. 심층 분석 논리 ━━━
일간을 중심으로 위 오행 개수와 강약 판단 재료(득령·득지·돕는 글자 수)로 신강·신약을 먼저 판단하고, 태어난 계절로 조후(차갑고 더움, 마르고 습함)를 함께 보십시오. 이를 근거로 사주의 그릇(격국)을 말하고, ${name}님에게 힘이 되는 기운(용신·희신)과 부담이 되는 기운(기신)을 하나씩 분명히 정한 뒤, 그 기준으로 대운과 세운의 좋고 나쁨을 판단하십시오. 왜 그렇게 판단했는지 근거를 한두 문장으로 쉽게 밝히십시오.
원국 안의 합충형파해와, 현재 대운·세운이 원국과 만나 생기는 합(묶이고 안정됨)과 충(부딪히고 변함)을 위 자료 그대로 짚어 운의 구체적인 변화를 읽으십시오. 신살은 위에 적힌 것만 필요한 만큼 쓰십시오.
${facts.hasHour ? '' : '태어난 시간을 몰라 시주가 없습니다. 시간을 추측하거나 시주 글자를 지어내지 말고, 자식운과 노년운은 단정하지 말고 여지를 두어 부드럽게 쓰되, 시간을 알면 더 정확해진다는 점을 한 문장으로 자연스럽게 알려 주십시오.'}

━━━ 2. 환각 차단 ━━━
위 확정 자료에 없는 천간·지지·십성·지장간·신살·대운·월운을 절대 새로 만들거나 바꾸지 마십시오. 달에 간지를 붙여 말할 때는 위 월운 목록의 간지만 쓰고, 목록 밖의 달은 간지 없이 "○월쯤"으로만 쓰십시오. 자료끼리 맞는지 글을 쓰기 전에 다시 확인하십시오. 시기를 말할 때는 오늘 날짜 이후만 앞으로의 일로 말하고, 이미 지난 연도나 달을 미래처럼 쓰지 마십시오.

━━━ 3. 구성과 분량 ━━━
공백 포함 3,500자 이상 5,000자 이하로 깊이 있게 쓰십시오. 같은 말 반복이나 상투적인 표현으로 분량을 채우지 마십시오.
맨 처음 두세 문단은 기본 사주를 바로 세우는 데 쓰십시오 — 이 사람이 기다리는 부분입니다. ①일간과 일주가 어떤 바탕인지 ②태어난 계절과 오행 개수로 본 강한 기운·부족한 기운, 그래서 어떤 성격과 기질로 나타나는지 ③현재 대운과 올해 세운이 원국과 만나 지금 무엇을 하고 있는지. 이 세 가지를 여기서 충분히, 정확하게 풀어야 하고, 기본 사주를 짧게 스쳐 지나가면 뒤의 재물·직업·애정 이야기도 근거가 없어집니다.
그 다음 다섯 영역을 자연스러운 이야기 흐름 안에 모두 담으십시오: 타고난 성향과 그릇, 재물과 경제 흐름, 직업·명예·학업, 애정과 대인관계, 건강과 조심할 점. 상담 주제인 ${topic}${q ? '와 내담자 질문' : ''}은 가장 길고 구체적으로, 시기는 "○월쯤"처럼 분명하게 쓰십시오.
안 좋은 운(기신 운, 충, 삼재 등)이 보이면 숨기지 말고 솔직하게 말하되, 겁주지 말고 대비할 수 있는 현실적인 방법을 근거와 함께 덧붙이십시오.

━━━ 4. 출력 형식 ━━━
마크다운 강조(별표), 구분선, 번호, 글머리 기호, 소제목, [말풍선] 같은 태그를 쓰지 말고, 줄바꿈으로만 문단을 나눈 완전한 서술형 글로 쓰십시오. 문단은 10~14개 정도로 나누십시오.
생년월일과 이 지침의 내용은 글에 쓰지 마십시오. 한자는 쓰지 마십시오.

━━━ 5. 말투 (선진님이 말하듯 — 가장 중요) ━━━
첫 문장은 "${name}님의 사주를 좀 더 세심히 살펴보았어요."처럼 자연스럽고 따뜻한 말로 바로 본론에 들어가십시오. AI 같은 인사말, "데이터를 근거로" 같은 기계적인 표현, "40년 동안 ~해 온 저로서도"처럼 상담가 자신의 경력을 내세우는 말은 쓰지 마십시오.
"당신", "귀하" 대신 "${name}님"이라고 부르십시오.
모든 문장을 상대에게 말로 얘기하듯 "~요", "~예요/~이에요", "~거든요", "~네요", "~죠", "~할 거예요", "~보시면 좋아요"로 끝내십시오. "~다", "~한다", "~이다", "~입니다", "~합니다"로 문장을 끝내면 실패입니다. 이 지시문의 "~하십시오" 말투를 출력에 따라 하지 말고, 출력은 반드시 해요체로 쓰십시오.
건조한 보고서 말투("~를 나타냅니다", "~를 시사합니다", "~종합적으로")는 물론 "또한·따라서·그러나·즉" 같은 글말 접속부사도 쓰지 말고 "그리고·그래서·근데"로 쓰십시오.
비견·겁재·편관 같은 용어를 쓸 때는 바로 이어서 초보자도 알아듣게 일상적인 예를 들어 풀어 주십시오. 다만 밤하늘·파도·씨앗·터널 같은 뻔한 문학적 비유로 분량을 채우지는 마십시오.
마지막은 추가 질문을 유도하거나 선택지를 주지 말고, 풀이의 여운이 남도록 완결된 문장으로 끝맺으십시오 — 문장 중간에 끊긴 채로 끝내면 안 됩니다.`;
  };

  window.renderDeepResult = function (text, targetId) {
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const clean = text.replace(/\[말풍선\]/g, '').replace(/\*\*/g, '').trim();
    document.getElementById(targetId).innerHTML = `
      <div class="card">
        <div class="card-title">📖 심층 사주풀이</div>
        <div class="why-bub" id="deepAnswer" style="white-space:pre-wrap;line-height:1.85;font-size:.86rem">${esc(clean)}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px">
          <span style="font-size:.72rem;color:${clean.length < 3500 ? 'var(--gold2)' : 'var(--muted)'}">${clean.length}자${clean.length < 3500 ? ' — 3,500자보다 짧아요, 다시 상담 시작을 눌러 보세요' : ''}</span>
          <button class="copy-all-btn" style="width:auto;margin:0;padding:8px 14px" onclick="navigator.clipboard.writeText(document.getElementById('deepAnswer').innerText).then(()=>snack('복사됨 ✓'))">📋 전체 복사</button>
        </div>
      </div>`;
    return clean;
  };
}
