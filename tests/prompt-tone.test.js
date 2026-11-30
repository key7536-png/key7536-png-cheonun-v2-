// 2026-12: 상담앱 말투를 선진님 구어체(해요체)로 바꾸고, 처음 나오는 기본 사주 풀이를
// 길고 정확하게 만들면서 답변이 길어진 만큼 잘리지 않는지 확인하는 테스트.
// 1) 말투 규칙이 모든 상담 프롬프트에 들어갔는지
// 2) 질문바로(스레드 붙여넣기) 답변이 사주 → 자미두수 → 타로 → 종합 순서인지
// 3) 심층 풀이·리포트에 옛 "~습니다 중심" 지침이 남아 있지 않은지
// 4) 출력이 MAX_TOKENS로 잘리면 이어받아 문장이 끊기지 않는지
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const index = read('public/index.html');
const quick = read('public/quick.js');
const deep = read('public/deep-saju.js');
const report = read('public/report.js');

// ── 1. 말투 규칙 ──
assert(/const SPEAK_TONE_RULES = `/.test(index), '해요체 말투 규칙이 정의돼 있어야 함');
assert.strictEqual(
  (index.match(/\$\{HONEST_STYLE_RULES\}\$\{SPEAK_TONE_RULES\}/g) || []).length,
  6,
  '상담·타로·통합·채팅·전화·왜요? 프롬프트 6곳 모두에 말투 규칙이 들어가야 함'
);
assert(index.includes('~보시면 좋아요'), '해요체 종결 예시가 있어야 함');
assert(index.includes('"~다", "~한다", "~이다", "~입니다", "~합니다"로 끝내지 말 것'), '"~다" 종결 금지를 명시해야 함');

// ── 2. 기본 사주 풀이를 첫 두 말풍선으로 ──
assert(index.includes('기본 사주 풀이 - 일간과 일주'), '일간·일주 풀이 말풍선이 있어야 함');
assert(index.includes('기본 사주 풀이 - 오행 균형과 타고난 기질'), '오행 균형·기질 풀이 말풍선이 있어야 함');
assert(index.includes("_sZiweiPrompt ? '정확히 7개' : '정확히 6개'"), '사주 풀이가 늘어난 만큼 말풍선 수 지침도 늘어야 함');
assert(index.includes('function sajuFactText('), '사주 확정 자료(오행 개수·강약)를 프롬프트에 넣어야 함');

// ── 3. 질문바로 답변 순서: 기본 사주 → 자미두수 → 타로 → 종합 ──
const planStart = quick.indexOf('const sections =');
const planEnd = quick.indexOf('return `당신은', planStart);
assert(planStart > 0 && planEnd > planStart, '질문바로 답변 구성 지침이 있어야 함');
const plan = quick.slice(planStart, planEnd);
const sections = ['기본 사주 풀이', '자미두수', '타로 3장', '종합 결론'].map(s => plan.indexOf(s));
sections.forEach((pos, i) => assert(pos > 0, '답변 구성에 "' + ['기본 사주', '자미두수', '타로', '종합'][i] + '" 항목이 있어야 함'));
for (let i = 1; i < sections.length; i++) {
  assert(sections[i - 1] < sections[i], '답변 구성은 기본 사주 → 자미두수 → 타로 → 종합 순서여야 함');
}
assert(quick.includes('스레드 댓글 500자 제한'), '스레드 댓글 500자 제한을 지켜야 함');
assert(quick.includes('문단별 글자 수를 이렇게 맞출 것'), '스레드 형식은 문단별 글자 예산으로 500자 안에 맞춰야 함');
assert(quick.includes('_threadFitPrompt'), '500자를 넘긴 답변은 480자 안으로 한 번 더 줄여야 함');
assert(quick.includes('600~800자'), 'DM 형식에서는 사주 풀이를 600~800자로 써야 함');
assert(quick.includes('_sajuFacts'), '질문바로도 사주 확정 자료를 근거로 써야 함');
assert(quick.includes('중간에 끊긴 문장으로 답변을 마치면 실패'), '답변을 문장 중간에 끊지 않도록 지시해야 함');

// ── 4. 심층 풀이·리포트 말투 ──
['~습니다, ~입니다 중심', '~습니다 중심에'].forEach(t => {
  assert(!index.includes(t), 'index.html에 옛 말투 지침이 남아 있으면 안 됨: ' + t);
  assert(!deep.includes(t), '심층 풀이에 옛 말투 지침이 남아 있으면 안 됨: ' + t);
  assert(!report.includes(t), '리포트에 옛 말투 지침이 남아 있으면 안 됨: ' + t);
});
assert(deep.includes('해요체'), '심층 풀이도 해요체로 쓰라고 알려 줘야 함');
assert(deep.includes('기본 사주를 바로 세우는 데'), '심층 풀이 맨 앞에서 기본 사주를 제대로 세워야 함');
assert(report.includes('"~다/~한다/~입니다/~합니다"로 끝내지 말 것'), '리포트 장(章)도 해요체로 써야 함');

console.log('prompt tone tests passed');

// ── 5. 잘린 답 이어붙이기 (출력 한도 MAX_TOKENS) ──
process.env.GEMINI_KEY_1 = 'tone-test-key';
let calls = 0;
const replies = [
  { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '무토 일간이라 속이 넓고, 요즘은 마음이' }] } }] },
  { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '무토 일간이라 속이 넓고, 요즘은 마음이 많이 흔들리세요.' }] } }] },
];
global.fetch = async () => ({ json: async () => replies[Math.min(calls++, replies.length - 1)] });

const handler = require('../api/ai.js');
const res = {
  headers: {}, setHeader(k, v) { this.headers[k] = v; },
  status(c) { this.code = c; return this; },
  json(o) { this.body = o; }, end() {},
};

(async () => {
  await handler({ method: 'POST', body: { prompt: '상담 프롬프트', maxTokens: 16384 } }, res);
  assert.strictEqual(res.code, 200);
  assert.strictEqual(
    res.body.text,
    '무토 일간이라 속이 넓고, 요즘은 마음이 많이 흔들리세요.',
    '끊긴 문장은 다시 쓰지 않고 이어붙여야 함'
  );
  assert.strictEqual(calls, 2, '잘린 답은 한 번 이어받아야 함');
  console.log('truncation continuation tests passed');
})().catch(e => { console.error(e); process.exit(1); });
