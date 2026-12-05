// 오행 개수 — 계산·프롬프트 전달·본문 보정 테스트
// 2026-12-06: 「질문바로」에서 양력 1992-12-09 미시 남성을 넣으면 명식은 임신·임자·기미·신미로 맞는데
// 본문에는 "화가 1개, 수가 2개"처럼 개수를 세다 틀린 문장이 나왔다. 그 재발을 막는 테스트.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const iztro = require('iztro');
const KoreanLunar = require('../public/korean-lunar.js');
const { analyze, elementCounts, elementWordText, fixElementCounts, checkElementCounts } = require('../public/deep-saju.js');

// ── 1. 앱 엔진이 뽑은 명식과 오행 개수 ──
const html = fs.readFileSync('public/index.html', 'utf8');
const start = html.indexOf('const _S =');
const end = html.indexOf('// ════════════════════════════════\n// 상담 태도 공통 규칙');
const ctx = { Date, iztro, KoreanLunar };
vm.createContext(ctx);
vm.runInContext(html.slice(start, end) + '\nthis.calcSaju=calcSaju;', ctx);

const bug = ctx.calcSaju('1992-12-09', '미시', '남성', '양력', false);
assert.equal(bug.pillarsText, '년주 임신 / 월주 임자 / 일주 기미 / 시주 신미');
assert.deepEqual(elementCounts(bug), { 목:0, 화:0, 토:3, 금:2, 수:3 });
assert.equal(elementWordText(bug), '나무 0개, 불 0개, 흙 3개, 쇠 2개, 물 3개');

// 프롬프트에 넘기는 확정 자료 한 줄에 확정 숫자와 말버전이 함께 있어야 한다
const factLine = analyze(bug).text.split('\n').find(l => l.startsWith('오행 개수'));
assert(factLine.includes('오행 개수(8글자 기준): 목 0, 화 0, 토 3, 금 2, 수 3'), factLine);
assert(factLine.includes('말버전: 나무 0개, 불 0개, 흙 3개, 쇠 2개, 물 3개'), factLine);

// 시간을 모르면 여섯 글자 기준
const noHour = Object.assign({}, bug, { hp: '미상' });
// 임신(수·금) 임자(수·수) 기미(토·토) → 수 3, 금 1, 토 2
assert.deepEqual(elementCounts(noHour), { 목:0, 화:0, 토:2, 금:1, 수:3 });
assert(analyze(noHour).text.includes('오행 개수(6글자 기준)'));

// ── 2. 본문 보정 ──
// 실제로 나왔던 틀린 문장
assert.equal(
  fixElementCounts('화가 1개, 수가 2개로 보여요. 토는 3개, 금은 2개예요.', bug),
  '화가 한 개도 없고, 수가 세 개로 보여요. 토는 3개, 금은 2개예요.'
);
// 이미 맞는 문장은 그대로 둔다
const right = '나무 0개, 불 0개, 흙 3개, 쇠 2개, 물 3개예요.';
assert.equal(fixElementCounts(right, bug), right);
// 0을 "한 개도 없다"고 쓴 표현도 그대로
const zeroPhrase = '불 기운이 한 개도 없고 물 기운이 세 개예요.';
assert.equal(fixElementCounts(zeroPhrase, bug), zeroPhrase);
// 틀린 개수를 0으로 되돌릴 때는 '한 개도 없'으로 자연스럽게
assert.equal(fixElementCounts('목이 2개, 화가 1개예요.', bug), '목이 한 개도 없고, 화가 한 개도 없어요.');
assert.equal(fixElementCounts('화 기운 1개이고 수 2개입니다.', bug), '화 기운 한 개도 없고 수 세 개입니다.');
// 목록으로 적은 경우
assert.equal(fixElementCounts('목 0, 화 1, 토 3, 금 3, 수 2', bug), '목 0, 화 0, 토 3, 금 2, 수 3');
// 생활 속 셈(물 두 개)은 사주 문맥이 아니면 건드리지 않는다
assert.equal(fixElementCounts('화개살이 있어요. 물 2개를 마셔요. 3개월 뒤', bug), '화개살이 있어요. 물 2개를 마셔요. 3개월 뒤');
// 다른 사주 값으로도 맞게 바뀐다
const base = { yp:'기유', mp:'계유', dp:'갑오', hp:'정묘' }; // 목2 화2 토1 금2 수1
assert.deepEqual(elementCounts(base), { 목:2, 화:2, 토:1, 금:2, 수:1 });
assert.equal(fixElementCounts('목이 1개 화가 3개예요.', base), '목이 두 개 화가 두 개예요.');

// 점검 함수는 고친 곳을 알려준다
const diffs = checkElementCounts('화가 1개, 수가 2개예요.', bug);
assert.equal(diffs.length, 2);
assert(diffs[0].startsWith('화가 1개'));

// saju가 없으면 원문 그대로(타로 모드 등)
assert.equal(fixElementCounts('화가 1개예요.', null), '화가 1개예요.');

// ── 3. quick.js UI 블록은 IIFE 밖이라 root를 쓸 수 없다 ──
// root.CheonunDeepSaju로 쓰면 ReferenceError가 try/catch에 삼켜져 확정 자료가 조용히 빠진다(2026-12-06 원인).
const quickSrc = fs.readFileSync('public/quick.js', 'utf8');
const uiBlock = quickSrc.slice(quickSrc.indexOf('// ── 이하 브라우저 UI 전용 ──'));
assert(!/\broot\./.test(uiBlock), 'quick.js UI 블록에서 root 참조 금지(window 사용)');
assert(uiBlock.includes('window.CheonunDeepSaju'), 'quick.js UI 블록은 window.CheonunDeepSaju를 봐야 한다');

console.log('ohaeng count tests passed');
