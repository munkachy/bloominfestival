/* Sweepstakes ticket order form (ticket-tshirts/).
   The card is taken by Blackbaud's own secure pop-up; this page never sees card numbers.
   The order (sheets, gift, name, email, address) goes over HTTPS to the development office's
   betterBB server on the office Mac, which works out the amount, completes the payment with
   Blackbaud, and records it in Raiser's Edge on the 43rd Bloomin' Festival event.
   Nothing is stored in this site, the mailbox, or the browser. */
(function () {
  var API = 'https://br.taile138aa.ts.net';
  var PAYMENT_CONFIG = 'b133c14b-575e-4808-8098-d5e77cf9b67d';   // Blackbaud: St. Bernard Preparatory School
  var PRICE = 25, PER_SHEET = 6, MAX = 100;
  var PHONE = '256-739-6682';

  var f = document.getElementById('tk-form');
  if (!f) return;
  var msg = document.getElementById('tk-msg'), btn = document.getElementById('tk-pay');
  var done = document.getElementById('tk-done'), ref = null, checkout = null;

  function say(t) { msg.textContent = t || ''; msg.hidden = !t; if (t) msg.scrollIntoView({ block: 'center' }); }
  function sheets() { var n = parseInt(f.sheets.value, 10); return isNaN(n) ? 0 : Math.max(0, Math.min(MAX, n)); }
  function gift() { var g = parseFloat((f.gift.value || '').replace(/[$,\s]/g, '')); return isNaN(g) || g < 0 ? 0 : g; }
  function money(n) { return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function update() {
    var s = sheets();
    document.getElementById('tk-count').textContent = s ? (s * PER_SHEET) + ' tickets' : 'No tickets';
    document.getElementById('tk-total').textContent = money(s * PRICE + gift());
  }
  document.getElementById('tk-minus').addEventListener('click', function () { f.sheets.value = Math.max(0, sheets() - 1); update(); });
  document.getElementById('tk-plus').addEventListener('click', function () { f.sheets.value = Math.min(MAX, sheets() + 1); update(); });
  f.addEventListener('input', update);
  // Tickets in someone else's name: the two name boxes show (and are sent and required) only when ticked.
  var other = document.getElementById('tk-for-other'), otherBox = document.getElementById('tk-other');
  function otherUpdate() {
    var on = other.checked && sheets() > 0;
    otherBox.hidden = !on;
    Array.prototype.forEach.call(otherBox.querySelectorAll('input'), function (i) { i.disabled = !on; });
    document.getElementById('tk-other-wrap').hidden = sheets() === 0;
  }
  other.addEventListener('change', function () { otherUpdate(); if (other.checked) document.getElementById('tk-tfirst').focus(); });
  f.addEventListener('input', otherUpdate);
  document.getElementById('tk-minus').addEventListener('click', otherUpdate);
  document.getElementById('tk-plus').addEventListener('click', otherUpdate);
  update(); otherUpdate();

  function post(step, data) {
    return fetch(API + '/give/web/' + step, { method: 'POST', body: new URLSearchParams(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; return j; }); });
  }
  function offline() {
    say("We can't take orders online right now. Please try again later, or call " + PHONE + '.');
    btn.disabled = false;
  }

  // The receipt, shown on the page instead of an emailed one (nothing personal goes through email).
  function receipt(j) {
    var $ = function (id) { return document.getElementById(id); };
    $('tk-r-name').textContent = (j.name || '').split(' ')[0] || 'friend';
    $('tk-paid').textContent = money(parseFloat(j.total));
    var lines = [['Order date', fmtDate(j.date)], ['Name', j.name], ['Email', j.email]];
    if (j.ticket_name) lines.push(['Name on the tickets', j.ticket_name]);
    if (j.sheets) lines.push([j.sheets + ' sweepstakes sheet' + (j.sheets === 1 ? '' : 's') + ' (' + j.tickets_count + ' tickets)', money(parseFloat(j.sheets_total))]);
    if (parseFloat(j.gift) > 0) lines.push(['Gift to St. Bernard Prep', money(parseFloat(j.gift))]);
    lines.push(['Total paid by card', money(parseFloat(j.total))]);
    lines.push(['Order code', (j.ref || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase()]);
    var dl = $('tk-r-lines'); dl.textContent = '';
    lines.forEach(function (l, i) {
      var row = document.createElement('div'); if (i === lines.length - 2) row.className = 'tk-rc-total';
      var dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = l[0]; dd.textContent = l[1] || ''; row.appendChild(dt); row.appendChild(dd); dl.appendChild(row);
    });
    if (j.tickets && j.tickets.length) {
      $('tk-r-nums').textContent = j.ticket_ranges.replace(/-/g, '\u2011');   // non-breaking hyphen: a number never splits
      $('tk-r-tickets').hidden = false;
      $('tk-r-pdf').onclick = function () { download(j.ref); };
    } else if (parseFloat(j.gift) > 0 && !j.sheets) {
      $('tk-r-keep').innerHTML = 'Thank you for your gift. <strong>Please save or print this page for your records</strong>; we don\'t send an email receipt.';
    }
    $('tk-r-print').onclick = function () { window.print(); };
    done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function fmtDate(iso) {
    var d = iso ? new Date(iso + 'T12:00:00') : new Date();
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function download(code) {
    var b = document.getElementById('tk-r-pdf'), m = document.getElementById('tk-r-pdfmsg');
    b.disabled = true; m.hidden = false; m.textContent = 'Making your tickets… this takes a few seconds.';
    fetch(API + '/give/web/tickets', { method: 'POST', body: new URLSearchParams({ ref: code }) }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(function (blob) {
      var a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = 'Bloomin-Festival-tickets.pdf'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1000);
      m.textContent = 'Downloaded. Your ticket numbers are also on this receipt.';
      b.disabled = false;
    }, function () {
      m.textContent = "We couldn't make the PDF just now. Your tickets are still in the drawing; save this page, or call " + PHONE + ' for a copy.';
      b.disabled = false;
    });
  }

  function setup() {
    if (checkout || typeof window.BlackbaudCheckout !== 'function') return checkout;
    checkout = window.BlackbaudCheckout({
      paymentConfigurationId: PAYMENT_CONFIG, workflowMode: 'modal', transactionMode: 'payment',
      feeOffsetType: 0, primaryColor: '#2c736d'
    });
    checkout.checkoutComplete.subscribe(function (e) {
      var id = e && e.transaction && e.transaction.id;
      if ((e && e.success === false) || !id) {
        say('The payment did not go through, and your card was not charged. You can try again.');
        btn.disabled = false; return;
      }
      say('Finishing your order… please keep this page open.');
      post('complete', { ref: ref, transaction_id: id }).then(function (j) {
        if (!j._ok) { say(j.error || ('Please call ' + PHONE + '.')); btn.disabled = false; return; }
        f.hidden = true; say('');
        receipt(j);
      }, function () { say('We lost the connection while finishing. Please call ' + PHONE + ' so we can confirm your order. Do not pay again.'); });
    });
    if (checkout.canceled) checkout.canceled.subscribe(function () { btn.disabled = false; say(''); });
    return checkout;
  }

  btn.addEventListener('click', function () {
    say('');
    if (!f.reportValidity()) return;
    if (sheets() * PRICE + gift() < 1) { say('Please choose at least one sheet or add a gift.'); return; }
    if (!setup()) { offline(); return; }
    btn.disabled = true;
    post('start', new FormData(f)).then(function (j) {
      if (!j._ok) { say(j.error || ('Please call ' + PHONE + '.')); btn.disabled = false; return; }
      ref = j.ref;
      checkout.checkoutModal.openPaymentForm({ baseAmount: j.baseAmount, transactionCategory: 'donation' });
    }, offline);
  });
})();
