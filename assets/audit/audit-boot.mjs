import {mountAudit} from './audit-form.mjs?v=20261230b';
import {createAuditApi} from './audit-api.mjs?v=20261230b';

const root = document.getElementById('quick-audit');
if (root) {
  const api = createAuditApi();
  const video = document.getElementById('fin-avatar');
  mountAudit(root, api, video);
}
