import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeDecodeURIComponent, timingSafeEqual, validateOutboundUrl } from '../worker/security';

test('worker security helpers: timingSafeEqual, validateOutboundUrl, and safeDecodeURIComponent', () => {
  assert.equal(timingSafeEqual('secret-abc', 'secret-abc'), true);
  assert.equal(timingSafeEqual('secret-abc', 'secret-abd'), false);
  assert.equal(timingSafeEqual('short', 'longer-string'), false);

  assert.equal(validateOutboundUrl('https://n8n.example.com/webhook/abc').ok, true);
  assert.equal(validateOutboundUrl('http://n8n.example.com/webhook').ok, false);
  assert.equal(validateOutboundUrl('https://localhost/hook').ok, false);
  assert.equal(validateOutboundUrl('https://127.0.0.1/hook').ok, false);
  assert.equal(validateOutboundUrl('https://10.0.0.1/hook').ok, false);
  assert.equal(validateOutboundUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateOutboundUrl('https://[::1]/hook').ok, false);
  assert.equal(validateOutboundUrl('https://user:pass@example.com/hook').ok, false);

  assert.equal(safeDecodeURIComponent('hello%20world'), 'hello world');
  assert.equal(safeDecodeURIComponent('%E0%A4%A'), null);
});
