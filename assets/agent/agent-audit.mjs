/* Мост помощника к подтверждённому состоянию аудита (контракт S04). Только чтение. */
import { createAuditApi } from "../audit/audit-api.mjs";

const api = createAuditApi();

function sync() {
  try {
    api.restore();
  } catch (e) {
    /* нет сохранённого состояния */
  }
}

window.DyAuditBridge = {
  exhausted() {
    sync();
    return Boolean(api.exhausted);
  },
  limitText() {
    sync();
    return String(api.limitText || "");
  },
  lastResult() {
    try {
      const saved = api.lastResult();
      if (!saved || !saved.report) return null;
      return { id: saved.id || "", report: saved.report };
    } catch (e) {
      return null;
    }
  },
};
