'use strict';
// Чистые правила для desktop, не хранилище и не замена проверке лицензии.
// Состояние и время предоставляет доверенная часть приложения, не интерфейс.
const DAY = 86400000;
const TRIAL = DAY * 7;
function policy({paid,startedAt,now}) {
  if (paid === true) return {mode:'paid',canEdit:true};
  if (!Number.isSafeInteger(now) || now < 0) return {mode:'check',canEdit:false};
  if (startedAt === null) return {mode:'offer',canEdit:false};
  if (!Number.isSafeInteger(startedAt) || startedAt < 0 || startedAt > now || !Number.isSafeInteger(startedAt + TRIAL)) return {mode:'check',canEdit:false};
  const expiresAt=startedAt+TRIAL;
  const daysLeft=Math.max(0, Math.ceil((expiresAt-now)/DAY));
  return {mode:daysLeft?'trial':'expired',daysLeft,expiresAt,canEdit:daysLeft>0};
}
// Только по явному согласию. Для одновременных запусков startOnce должен атомарно
// записать время первого старта или вернуть уже записанное (UTC миллисекунды).
async function begin({readState,startOnce}) {
  const state=await readState();
  const before=policy(state);
  if (before.mode!=='offer') return before;
  await startOnce();
  const after=policy(await readState());
  if(after.mode==='offer') throw Error('Не удалось сохранить начало пробного периода');
  return after;
}
module.exports={begin,policy};
if (require.main===module) {
 const eq=require('node:assert/strict'),test=require('node:test');
 const start=Date.UTC(2026,11,13,17,0);
 const state=(delta=0)=>({paid:false,startedAt:start,now:start+delta});
 test('до согласия отсчёт не идёт',()=>eq.equal(policy({...state(),startedAt:null}).mode,'offer'));
 test('ровно 168 часов',()=>{eq.equal(policy(state()).daysLeft,7);eq.equal(policy(state(7*DAY-1)).daysLeft,1);eq.equal(policy(state(7*DAY)).canEdit,false)});
 test('после истечения редактирование отключено',()=>eq.equal(policy(state(9*DAY)).mode,'expired'));
 test('покупка имеет приоритет',()=>eq.equal(policy({...state(8*DAY),paid:true}).mode,'paid'));
 test('неверные значения не сбрасывают срок',()=>{for(const startedAt of [undefined,NaN,-1,start+1,'0'])eq.equal(policy({...state(),startedAt}).mode,'check')});
 test('повторный запуск не продлевает срок',async()=>{let data={...state(),startedAt:null},calls=0;const api={readState:async()=>data,startOnce:async()=>{calls++;data.startedAt=start}};const a=await begin(api);data.now+=DAY;const b=await begin(api);eq.equal(a.expiresAt,b.expiresAt);eq.equal(calls,1);eq.equal(b.daysLeft,6)});
 test('ошибка записи не имитирует успешную активацию',()=>eq.rejects(begin({readState:async()=>({...state(),startedAt:null}),startOnce:async()=>{}})));
}
