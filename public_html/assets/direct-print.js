(function () {
  function addReceiptSettingsNav() {
    const nav = document.querySelector('.nav');
    if (!nav || !nav.querySelector('a[href*="products"]') || nav.querySelector('a[href*="receipts"]')) return;
    const link = document.createElement('a');
    link.href = '/receipts';
    link.textContent = 'ქვითრები';
    const statistics = nav.querySelector('a[href*="statistics"]');
    const history = nav.querySelector('a[href*="history"]');
    if (statistics) nav.insertBefore(link, statistics);
    else if (history) nav.insertBefore(link, history);
    else nav.appendChild(link);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char];
    });
  }

  function unsentItems() {
    return Array.from(document.querySelectorAll('.current-order-card .order-item:not(.cancelled)')).filter(function (item) {
      return !item.querySelector('.sent') && !item.classList.contains('sent-item');
    });
  }

  function orderInfoRows() {
    const rows = [];
    const table = document.querySelector('.page-head h1');
    const items = unsentItems();
    rows.push({label: 'მაგიდა', value: table ? table.textContent.trim() : '—'});
    rows.push({label: 'გასაგზავნი', value: items.length + ' პროდუქტი'});
    items.slice(0, 8).forEach(function (item, index) {
      const name = item.querySelector('strong');
      rows.push({label: 'პროდუქტი ' + (index + 1), value: name ? name.textContent.trim() : 'პროდუქტი', className: 'order-line'});
    });
    if (items.length > 8) rows.push({label: 'დამატებით', value: '+' + (items.length - 8) + ' პროდუქტი'});
    return rows;
  }

  function loadingWindow(win, title, message) {
    win.document.open();
    win.document.write('<!doctype html><html lang="ka"><head><meta charset="utf-8"><title>ბეჭდვა</title><style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f6efe4;color:#2b1b10;font-family:Arial,sans-serif;text-align:center}div{padding:24px}strong{display:block;font-size:20px;margin-bottom:8px}span{color:#7a6657}</style></head><body><div><strong>' + escapeHtml(title || 'ქვითრები მზადდება…') + '</strong><span>' + escapeHtml(message || 'ბეჭდვის ფანჯარა რამდენიმე წამში გაიხსნება.') + '</span></div></body></html>');
    win.document.close();
  }

  function printDocument(data) {
    const barText = escapeHtml(data.bar && data.bar.text ? data.bar.text : '');
    const kitchenText = escapeHtml(data.kitchen && data.kitchen.text ? data.kitchen.text : '');
    const barSize = Math.max(10, Math.min(18, Number(data.bar && data.bar.font_size) || 13));
    const kitchenSize = Math.max(10, Math.min(18, Number(data.kitchen && data.kitchen.font_size) || 14));

    return '<!doctype html><html lang="ka"><head><meta charset="utf-8"><title>ქვითარი #' + escapeHtml(data.receipt_number || '') + '</title><style>' +
      '@page{size:80mm auto;margin:3mm}' +
      'html,body{margin:0;padding:0;background:#fff;color:#000}' +
      'body{width:74mm;font-family:Arial,"Noto Sans Georgian",sans-serif}' +
      '.receipt{box-sizing:border-box;width:100%;padding:0 0 3mm;break-after:page;page-break-after:always}' +
      '.receipt:last-child{break-after:auto;page-break-after:auto}' +
      'pre{margin:0;white-space:pre-wrap;word-break:break-word;font-family:Arial,"Noto Sans Georgian",sans-serif;line-height:1.35}' +
      '</style></head><body>' +
      '<section class="receipt"><pre style="font-size:' + barSize + 'px">' + barText + '</pre></section>' +
      '<section class="receipt"><pre style="font-size:' + kitchenSize + 'px">' + kitchenText + '</pre></section>' +
      '<script>window.onload=function(){setTimeout(function(){window.print();},80)};window.onafterprint=function(){window.close()};<\/script>' +
      '</body></html>';
  }

  function singleReceiptDocument(text, fontSize, title) {
    return '<!doctype html><html lang="ka"><head><meta charset="utf-8"><title>' + escapeHtml(title || 'ქვითარი') + '</title><style>' +
      '@page{size:80mm auto;margin:3mm}html,body{margin:0;padding:0;background:#fff;color:#000}' +
      'body{width:74mm;font-family:Arial,"Noto Sans Georgian",sans-serif}' +
      'pre{margin:0;white-space:pre-wrap;word-break:break-word;font-family:Arial,"Noto Sans Georgian",sans-serif;font-size:' + fontSize + 'px;line-height:1.35}' +
      '</style></head><body><pre>' + escapeHtml(text) + '</pre><script>window.onload=function(){setTimeout(function(){window.print();},80)};window.onafterprint=function(){window.close()};<\/script></body></html>';
  }

  function unlockAndReload() {
    try { garbaliaAllowNavigation = true; } catch (error) {}
    window.setTimeout(function () { window.location.reload(); }, 450);
  }

  function goToTables(url) {
    try { garbaliaAllowNavigation = true; } catch (error) {}
    window.setTimeout(function () { window.location.href = url || '/tables'; }, 500);
  }

  function autoStationPrint(form) {
    const bridge = window.garbaliaPrintBridge;
    const button = form.querySelector('button[type="submit"],button:not([type])');
    const original = button ? button.textContent : '';
    form.dataset.directPrinting = '1';
    if (button) { button.disabled = true; button.textContent = 'იგზავნება…'; }

    const body = new FormData(form);
    const grouped = bridge.printMode === 'two-station-v2';
    const mode = grouped ? 'two-station-v2' : 'two-station-v1';
    body.set('print_mode', mode);
    let saved = false;
    Promise.resolve().then(function () {
      return bridge.ready();
    }).then(function (ready) {
      if (!ready) throw new Error('სამზარეულოს ან ბარის პრინტერი Windows-ში ვერ მოიძებნა. შეკვეთა არ გაგზავნილა.');
      return window.fetch('/send_order_print.php?print_mode=' + mode, {
        credentials: 'same-origin', cache: 'no-store', headers: {'Accept':'application/json'}
      }).then(function (response) {
        if (!response.ok) throw new Error('ავტომატური ბეჭდვა საიტზე არ არის ჩართული. შეკვეთა არ გაგზავნილა.');
        return response.json();
      });
    }).then(function (status) {
      if (!status || status.print_mode !== mode) throw new Error('ავტომატური ბეჭდვა საიტზე არ არის ჩართული. შეკვეთა არ გაგზავნილა.');
      return window.garbaliaActionRequest('/send_order_print.php', {
        method: 'POST', body: body, credentials: 'same-origin', headers: {'Accept':'application/json'}
      });
    }).then(function (data) {
      saved = true;
      if (data.print_mode !== mode) throw new Error('სერვერი ჯერ არ არის მომზადებული ავტომატური ბეჭდვისთვის. გადაამოწმე შეკვეთის სტატუსი.');
      if (grouped && (!data.kitchen_tickets || typeof data.kitchen_tickets !== 'object' || Array.isArray(data.kitchen_tickets))) {
        throw new Error('შეკვეთა შენახულია, მაგრამ ჯგუფების ბილეთები ვერ მომზადდა. შეკვეთა მეორედ არ გააგზავნო.');
      }
      const tickets = grouped ? data.kitchen_tickets : { kitchen: data.kitchen };
      return bridge.printBatch(Object.assign({}, tickets, {
        batchId: data.print_batch,
        receiptNumber: data.receipt_number,
        bar: data.bar
      }));
    }).then(function (result) {
      const names = { kitchen: 'სამზარეულო', kitchen1: 'Print 1 (მწვადი)', kitchen2: 'Print 2 (ცომეული)', kitchen3: 'Print 3 (ხინკალი)', bar: 'ბარი' };
      const errors = Object.keys(result).filter(function (station) { return result[station] !== 'queued'; });
      if (errors.length) {
        throw new Error('შეკვეთა შენახულია, მაგრამ ბეჭდვა ვერ დადასტურდა: ' +
          errors.map(function (key) { return names[key]; }).join(', ') +
          '. ჯერ შეამოწმე ფურცელი და Windows-ის რიგი. შეკვეთა მეორედ არ გააგზავნო.');
      }
      unlockAndReload();
    }).catch(function (error) {
      if (button) { button.disabled = saved || !!window.garbaliaOutcomeUnknown; button.textContent = original; }
      if (!saved) form.dataset.directPrinting = '0';
      alert(error && error.message ? error.message : 'ბეჭდვა ვერ დადასტურდა.');
    });
  }

  function sendAndPrint(form) {
    if (window.garbaliaPrintBridge) return autoStationPrint(form);
    const button = form.querySelector('button[type="submit"],button:not([type])');
    const originalText = button ? button.textContent : '';
    const printWindow = window.open('', '_blank', 'width=460,height=760');
    if (!printWindow) {
      alert('ბრაუზერმა ბეჭდვის ფანჯარა დაბლოკა. დაუშვი Pop-ups pos.cours.ge-სთვის.');
      return;
    }

    loadingWindow(printWindow, 'ქვითრები მზადდება…', 'ბარისა და სამზარეულოს ქვითრები რამდენიმე წამში გაიხსნება.');
    form.dataset.directPrinting = '1';
    if (button) {
      button.disabled = true;
      button.textContent = 'იგზავნება…';
    }

    window.garbaliaActionRequest('/send_order_print.php', {
      method: 'POST',
      body: new FormData(form),
      credentials: 'same-origin',
      headers: {'Accept':'application/json'}
    }).then(function (data) {
      printWindow.document.open();
      printWindow.document.write(printDocument(data));
      printWindow.document.close();
      unlockAndReload();
    }).catch(function (error) {
      try { printWindow.close(); } catch (closeError) {}
      form.dataset.directPrinting = '0';
      if (button) {
        button.disabled = !!window.garbaliaOutcomeUnknown;
        button.textContent = originalText;
      }
      alert(error && error.message ? error.message : 'შეკვეთის გაგზავნა ვერ მოხერხდა.');
    });
  }

  function closeAndPrint(form, isDay) {
    if (form.dataset.directClosePrinting === '1' || window.garbaliaOutcomeUnknown) return;
    const modal = isDay ? null : document.querySelector('.garbalia-close-modal');
    const button = isDay ? form.querySelector('button[type="submit"],button:not([type])') :
      modal && modal.querySelector('[data-confirm-close]');
    const originalText = button ? button.textContent : '';
    const bridge = window.garbaliaPrintBridge;
    const body = new FormData(form);
    const closed = isDay ? 'დღე დაიხურა' : 'მაგიდა დაიხურა';
    let saved = false;
    form.dataset.directClosePrinting = '1';
    if (button) { button.disabled = true; button.textContent = 'იხურება…'; }

    window.garbaliaActionRequest('/close_order_print.php', {
      method: 'POST', body: body, credentials: 'same-origin', headers: {'Accept':'application/json'}
    }).then(async function (data) {
      saved = true;
      if (!bridge || typeof bridge.printBatch !== 'function') {
        alert(closed + '. ავტომატური ბეჭდვა მხოლოდ „19 ნაოჭის“ Windows აპიდან მუშაობს.');
      } else {
        try {
          if (typeof data.final_print_batch !== 'string' || !data.final) throw new Error('Missing final print data');
          const result = await bridge.printBatch({
            batchId: data.final_print_batch, receiptNumber: data.receipt_number, bar: data.final
          });
          if (!result || result.bar !== 'queued') throw new Error('Print status unknown');
        } catch (error) {
          alert(closed + ', მაგრამ ბარში ბეჭდვა ვერ დადასტურდა. შეამოწმე ბარის პრინტერი და Windows-ის რიგი. დახურვა აღარ გაიმეორო.');
        }
      }
      goToTables(data.redirect || (isDay ? '/history' : '/tables'));
    }).catch(function (error) {
      if (!saved && !window.garbaliaOutcomeUnknown) {
        form.dataset.directClosePrinting = '0';
        form.dataset.garbaliaConfirmedClose = '0';
      }
      if (button) {
        button.disabled = saved || !!window.garbaliaOutcomeUnknown;
        button.textContent = originalText;
      }
      alert(error && error.message ? error.message : 'დახურვა ვერ დადასტურდა.');
    });
  }

  function initDayClosePrint() {
    document.addEventListener('submit', function (event) {
      const form = event.target;
      const action = form && form.querySelector ? form.querySelector('input[name="action"]') : null;
      if (!action || action.value !== 'close_day' || event.defaultPrevented) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      closeAndPrint(form, true);
    }, true);
  }

  function installClosePrintSubmitBridge() {
    const proto = window.HTMLFormElement && window.HTMLFormElement.prototype;
    if (!proto || proto.__garbaliaClosePrintBridge) return;
    const nativeSubmit = proto.submit;
    Object.defineProperty(proto, '__garbaliaClosePrintBridge', {value: true, configurable: false});
    proto.submit = function () {
      const action = this.querySelector && this.querySelector('input[name="action"]');
      if (action && action.value === 'close_order' && this.dataset.garbaliaConfirmedClose === '1') {
        // A second confirmation while printing must not fall through to a native POST.
        if (this.dataset.directClosePrinting !== '1') closeAndPrint(this);
        return;
      }
      return nativeSubmit.call(this);
    };
  }

  function initDirectPrint() {
    document.addEventListener('submit', function (event) {
      const form = event.target;
      const action = form && form.querySelector ? form.querySelector('input[name="action"]') : null;
      if (!action || action.value !== 'send_order') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (form.dataset.directPrinting === '1') return;

      const rows = orderInfoRows();
      if (typeof showGarbaliaConfirm === 'function') {
        showGarbaliaConfirm({
          id: 'garbalia-send-order-modal',
          title: 'შეკვეთის გაგზავნა',
          message: window.garbaliaPrintBridge
            ? 'ბილეთები ავტომატურად გადაეგზავნება შესაბამის პრინტერებს.'
            : 'გაგზავნის შემდეგ ბარისა და სამზარეულოს ქვითრები პირდაპირ გაიხსნება ბეჭდვაზე.',
          info: rows,
          confirmText: 'დიახ, გაგზავნა',
          cancelText: 'არა',
          confirmClass: 'primary',
          onConfirm: function () { sendAndPrint(form); }
        });
      } else {
        sendAndPrint(form);
      }
    }, true);
  }

  function initConfiguredSinglePrint() {
    document.addEventListener('click', function (event) {
      const button = event.target.closest && event.target.closest('[data-print]');
      if (!button) return;
      const target = document.getElementById(button.getAttribute('data-print'));
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const win = window.open('', '_blank', 'width=440,height=720');
      if (!win) {
        alert('ბრაუზერმა ბეჭდვის ფანჯარა დაბლოკა. დაუშვი Pop-ups pos.cours.ge-სთვის.');
        return;
      }
      const computed = window.getComputedStyle(target);
      const size = Math.max(10, Math.min(18, parseFloat(computed.fontSize) || 13));
      win.document.open();
      win.document.write(singleReceiptDocument(target.innerText, size, 'ქვითარი'));
      win.document.close();
    }, true);
  }

  function start() {
    addReceiptSettingsNav();
    installClosePrintSubmitBridge();
    initDirectPrint();
    initDayClosePrint();
    initConfiguredSinglePrint();
    window.setTimeout(addReceiptSettingsNav, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
