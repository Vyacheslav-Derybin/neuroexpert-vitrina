// Server adapter supplies absolute timestamps in milliseconds. One clock per audit.
const live = new Set(['queued','running']);
const terminal = new Set(['done','failed','expired','limited','cancelled','invalid','offline','timeout']);
export function auditClock(now = () => performance.now()) {
  let latest, received, lastSequence = -1, localStart = null;
  function accept(event) {
    if (!event?.id || !Number.isFinite(event.serverMs) || !Number.isSafeInteger(event.sequence) ||
        !(live.has(event.state) || terminal.has(event.state))) {
      throw new TypeError('Неполный статус аудита');
    }
    if (latest && (event.id !== latest.id || terminal.has(latest.state) ||
        event.sequence <= lastSequence || event.serverMs < latest.serverMs)) return false;
    // Keep an existing deadline for partial status updates. An explicit null clears it.
    latest = {...latest,...event};
    lastSequence = event.sequence;
    received = now();
    localStart = null;
    return true;
  }
  // The link audit is synchronous: the server confirms nothing until the report is ready.
  // Until then only elapsed time is shown — no countdown and no invented stage.
  function begin(startedAt = now()) {
    if (latest || localStart !== null) return false;
    localStart = startedAt;
    return true;
  }
  function view() {
    if (!latest) {
      if (localStart === null) return {state:'starting',text:'Запускаю проверку…'};
      const elapsed = Math.max(0, Math.floor((now() - localStart) / 1000));
      return {state:'running',seconds:elapsed,text:'Идёт проверка · прошло '+elapsed+' с'};
    }
    const {state,serverMs,etaMs,planMs,startedMs} = latest;
    if (terminal.has(state)) return {state,text:({
      done:'Проверка завершена',failed:'Проверку завершить не удалось',
      expired:'Срок проверки истёк',limited:'Достигнут лимит проверок',cancelled:'Проверка отменена',
      invalid:'Ссылка не принята сервисом',offline:'Нет связи с сервисом проверки',timeout:'Сервис не ответил вовремя'
    })[state]};
    const current = serverMs + Math.max(0, now()-received);
    const estimated = Number.isFinite(etaMs);
    const end = estimated ? etaMs : planMs;
    if (!Number.isFinite(end)) return {state,text:Number.isFinite(startedMs)
      ? 'Идёт проверка · прошло '+Math.max(0,Math.floor((current-startedMs)/1000))+' с'
      : 'Идёт проверка…'};
    const seconds = Math.max(0,Math.ceil((end-current)/1000));
    const text = seconds ? (estimated ? 'Осталось примерно ' : 'До планового завершения ')+seconds+' с'
      : 'Проверка занимает больше времени. Жду результат…';
    return {state,seconds,text};
  }
  return {accept,view,begin};
}
