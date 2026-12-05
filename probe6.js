const fs=require('fs'), vm=require('vm');
const iztro=require('iztro'), KoreanLunar=require('./public/korean-lunar.js');
const html=fs.readFileSync('public/index.html','utf8');
const ctx={Date,iztro,KoreanLunar}; vm.createContext(ctx);
vm.runInContext(html.slice(html.indexOf('const _S ='), html.indexOf('// ════════════════════════════════\n// 상담 태도 공통 규칙'))+'\nthis.calcSaju=calcSaju;',ctx);
const D=require('./public/deep-saju.js');
const s=ctx.calcSaju('1992-12-09','미시','남성','양력',false);
const t='오행의 균형을 살펴보면 목 0개, 화 0개, 토 2개, 금 2개, 수 4개로 이뤄져 있어요.';
console.log(D.fixElementCounts(t,s));
