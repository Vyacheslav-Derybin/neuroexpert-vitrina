import {mountAudit} from './audit-form.mjs';
import {createAuditApi} from './audit-api.mjs';

const root = document.getElementById('quick-audit');
if (root) {
  const api = createAuditApi();
  const video = document.getElementById('fin-avatar');
  mountAudit(root, api, video);
}
