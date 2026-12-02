const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/../public_html/assets/app-loader.js', 'utf8');
function harness(fetch) {
  const timers = new Map();
  let id = 0;
  const element = () => ({setAttribute() {}, appendChild() {}, addEventListener() {}, insertBefore() {}});
  const document = {addEventListener() {}, querySelectorAll: () => [], getElementById: () => null,
    createElement: element, querySelector: element, body: element()};
  const window = {fetch, addEventListener() {}, AbortController,
    setTimeout(callback) { timers.set(++id, callback); return id; }, clearTimeout(id) { timers.delete(id); }};
  vm.runInNewContext(source, {window, document, Promise, Error});
  return {window, timers};
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const ok = value => ({ok: true, status: 200, json: async () => ({ok: true, value})});
(async function () {
  let release;
  const calls = [];
  let h = harness(url => { calls.push(url); return url === 'first' ? new Promise(resolve => { release = resolve; }) : Promise.resolve(ok(2)); });
  const first = h.window.garbaliaActionRequest('first', {method: 'POST'});
  const second = h.window.garbaliaActionRequest('second', {method: 'POST'});
  await flush();
  assert.deepEqual(calls, ['first']);
  release(ok(1));
  assert.equal((await first).value, 1);
  assert.equal((await second).value, 2);
  assert.deepEqual(calls, ['first', 'second']);
  assert.equal(h.timers.size, 0);

  // Headers arrived, but the JSON body stalled: the deadline must still fire.
  let count = 0;
  h = harness(async () => { count++; return {ok: true, status: 200, json: () => new Promise(() => {})}; });
  const stalled = h.window.garbaliaActionRequest('slow', {method: 'POST'});
  const rejected = assert.rejects(stalled, error => error.outcomeUnknown === true);
  await flush();
  assert.equal(h.timers.size, 1);
  Array.from(h.timers.values())[0]();
  await rejected;
  assert.equal(h.window.garbaliaOutcomeUnknown, true);
  await assert.rejects(h.window.garbaliaActionRequest('repeat', {method: 'POST'}));
  assert.equal(count, 1, 'uncertain writes are never automatically retried');

  // A known 409 rejection leaves the next intentional action available.
  h = harness(async () => ({ok: false, status: 409, json: async () => ({ok: false, message: 'Changed order'})}));
  await assert.rejects(h.window.garbaliaActionRequest('stale'), /Changed order/);
  assert.equal(h.window.garbaliaOutcomeUnknown, undefined);
  h.window.fetch = async () => ok(3);
  assert.equal((await h.window.garbaliaActionRequest('corrected')).value, 3);

  h = harness(async () => { throw new TypeError('Network failed'); });
  await assert.rejects(h.window.garbaliaActionRequest('disconnected'), error => error.outcomeUnknown === true);
  assert.equal(h.window.garbaliaOutcomeUnknown, true);
  console.log('Action ordering, body timeout and uncertain-write checks passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });

(async function () {
  const direct = fs.readFileSync(__dirname + '/../public_html/assets/direct-print.js', 'utf8');
  for (const type of ['close_order', 'close_day']) {
    for (const scenario of ['queued', 'unknown', 'browser', 'rejected']) {
      const requests = [], prints = [], alerts = [], popups = [];
      const button = {disabled:false, textContent:'Close'};
      const listeners = [];
      const redirect = type === 'close_day' ? '/history' : '/tables';
      const payload = {final_print_batch:(type === 'close_day' ? '8' : '9') + '0'.repeat(18) + '1-1',
        receipt_number:1, redirect, final:{text:'ქვითარი', font_size:13}};
      class Form {
        constructor() { this.dataset = {}; }
        querySelector(selector) { return selector.includes('action') ? {value:type} : button; }
        submit() { this.nativeCalls = (this.nativeCalls || 0) + 1; }
      }
      const document = {readyState:'complete', addEventListener(name, cb) { if (name === 'submit') listeners.push(cb); },
        querySelector(selector) { return selector === '.garbalia-close-modal' ? {querySelector: () => button} : null; }};
      const window = {HTMLFormElement:Form, location:{href:''},
        open() { popups.push(true); }, setTimeout(callback) { callback(); },
        garbaliaActionRequest:async (url, init) => {
          requests.push([url, init.body.form]);
          if (scenario === 'rejected') throw new Error('validation');
          return payload;
        }};
      if (scenario !== 'browser') window.garbaliaPrintBridge = {printBatch:async job => {
        prints.push(job);
        return {bar: scenario};
      }};
      vm.runInNewContext(direct, {window, document, alert: value => alerts.push(value),
        FormData:class {constructor(form) {this.form = form;}}});
      const form = new Form();
      const event = {target:form, defaultPrevented:false,
        preventDefault() {this.defaultPrevented = true;}, stopImmediatePropagation() {}};
      listeners.forEach(listener => listener(event));
      assert.equal(requests.length, 0, 'direct printing does not bypass the confirmation handler');
      form.dataset[type === 'close_day' ? 'garbaliaConfirmedDayClose' : 'garbaliaConfirmedClose'] = '1';
      form.submit(); form.submit();
      assert.equal(form.nativeCalls, undefined, 'confirmed closure must use the JSON endpoint');
      await flush();
      assert.equal(requests.length, 1, type + ': no duplicate POST');
      assert.deepEqual(requests[0], ['/close_order_print.php', form]);
      assert.equal(popups.length, 0, 'never fall back to the default printer');
      if (scenario === 'browser' || scenario === 'rejected') assert.equal(prints.length, 0);
      else {
        assert.equal(prints.length, 1);
        assert.deepEqual(Object.keys(prints[0]).sort(), ['bar','batchId','receiptNumber']);
        assert.equal(prints[0].bar, payload.final);
      }
      assert.equal(window.location.href, scenario === 'rejected' ? '' : redirect);
      assert.equal(alerts.length, scenario === 'queued' ? 0 : 1);
      if (scenario === 'rejected') assert.equal(button.disabled, false);
    }
  }
  console.log('Both closure actions use only the bar queue; no browser print fallback.');
})().catch(error => { console.error(error); process.exitCode = 1; });
