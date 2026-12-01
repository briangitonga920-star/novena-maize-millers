// Novena Maize Millers - prices from the Google Sheet "Novena Price List".
// 1. Paste the published CSV link of your sheet between the quotes below (see the setup steps).
// 2. Leave it empty to show the prices already typed on the page.
var PRICE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSAKWTZZ6y0Eq2N-pHg5HW_0vICdajJDBD8LCAxWbbu6afjGQxRfXVMOXQ0TIatUQ/pub?gid=1086805484&single=true&output=csv";

(function(){
  var PRICES = null; // product key -> price, built from the sheet

  // Matches names as written on the site and in the sheet:
  // "KIENYEJI - 70KGS", "Kienyeji Mash 70kg" and "KIENYEJI MASH 70KGS" all give "kienyeji70kg"
  function norm(s){
    return String(s).toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .replace(/kgs/g, 'kg')
      .replace(/mash/g, '');
  }

  function parseCSV(text){
    var rows = [], row = [], cell = '', quoted = false;
    for (var i = 0; i < text.length; i++){
      var ch = text[i];
      if (quoted){
        if (ch === '"'){ if (text[i + 1] === '"'){ cell += '"'; i++; } else { quoted = false; } }
        else { cell += ch; }
      } else if (ch === '"'){ quoted = true; }
      else if (ch === ','){ row.push(cell); cell = ''; }
      else if (ch === '\n'){ row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch !== '\r'){ cell += ch; }
    }
    if (cell !== '' || row.length){ row.push(cell); rows.push(row); }
    return rows;
  }

  function price(name){ return PRICES ? PRICES[norm(name)] : undefined; }
  function kes(n){ return 'KES ' + n.toLocaleString('en-US'); }

  function loadPrices(){
    if (!PRICE_CSV_URL) return;
    fetch(PRICE_CSV_URL, {cache: 'no-store'})
      .then(function(r){ if (!r.ok) throw new Error('sheet not reachable'); return r.text(); })
      .then(function(text){
        var rows = parseCSV(text);
        var head = rows[0].map(function(h){ return h.trim().toLowerCase(); });
        var iName = head.indexOf('product'), iPrice = head.indexOf('price (kes)');
        if (iName < 0 || iPrice < 0) return;
        var map = {};
        rows.slice(1).forEach(function(r){
          var n = (r[iName] || '').trim();
          var p = parseInt(String(r[iPrice] || '').replace(/[^0-9]/g, ''), 10);
          if (n && !isNaN(p)) map[norm(n)] = p;
        });
        PRICES = map;
        applyPrices();
      })
      .catch(function(){ /* keep the prices already on the page */ });
  }

  // Quantity controls (+ / -) with the total, rebuilt so they use the new price
  function addQty(btn, unit){
    var qty = 1;
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;align-items:center;gap:8px;justify-content:center;margin:8px 0;flex-wrap:wrap;';
    var sty = 'width:45px!important;height:45px!important;min-width:45px!important;background:var(--accent)!important;color:#fff!important;font-size:26px!important;font-weight:bold!important;border-radius:8px!important;';
    wrap.innerHTML = '<button type="button" style="' + sty + '">-</button>' +
      '<span style="font-weight:bold;min-width:25px;text-align:center;font-size:20px;">1</span>' +
      '<button type="button" style="' + sty + '">+</button>' +
      '<span style="font-size:13px;color:#666;">Total: KES ' + unit.toLocaleString('en-US') + '</span>';
    btn.parentNode.insertBefore(wrap, btn);
    var minus = wrap.children[0], qn = wrap.children[1], plus = wrap.children[2], tot = wrap.children[3];
    function update(){
      qn.textContent = qty;
      tot.textContent = 'Total: KES ' + (unit * qty).toLocaleString('en-US');
      btn.dataset.qty = qty;
    }
    minus.onclick = function(e){ e.preventDefault(); if (qty > 1) qty--; update(); };
    plus.onclick = function(e){ e.preventDefault(); qty++; update(); };
    update();
  }

  function refreshQty(){
    document.querySelectorAll('a, button').forEach(function(btn){
      if (!btn.textContent.includes('Order on WhatsApp')) return;
      var prev = btn.previousElementSibling;
      if (prev && prev.textContent.indexOf('Total: KES') !== -1) prev.remove();
      delete btn.dataset.qtyDone;
      var card = btn.closest('.product, .feed');
      var v = card ? price(card.querySelector('b').textContent) : undefined;
      addQty(btn, v || 0);
    });
  }

  function applyPrices(){
    // Rosa list
    document.querySelectorAll('.product').forEach(function(card){
      var v = price(card.querySelector('b').textContent);
      if (v) card.querySelector('p').textContent = kes(v);
    });
    // Animal feed cards, and their order buttons
    document.querySelectorAll('.feed').forEach(function(card){
      var name = card.querySelector('b').textContent.trim();
      var v = price(name);
      if (!v) return;
      card.querySelector('.fp').textContent = kes(v);
      var btn = card.querySelector('button');
      if (btn) btn.onclick = function(){ orderNow(name, v); };
    });
    // Animal feed size tables
    document.querySelectorAll('h3.feed-title').forEach(function(h){
      var table = h.nextElementSibling;
      if (!table || table.tagName !== 'TABLE') return;
      table.querySelectorAll('tr').forEach(function(tr){
        var cells = tr.querySelectorAll('td');
        if (cells.length < 2) return;
        var v = price(h.textContent + ' ' + cells[0].textContent);
        if (v) cells[1].textContent = v.toLocaleString('en-US');
      });
    });
    // Home "Our Essentials"
    document.querySelectorAll('.item').forEach(function(card){
      var v = price(card.querySelector('b').textContent);
      if (v) card.querySelector('span').textContent = kes(v);
    });
    // Order form product list
    document.querySelectorAll('#o-product option').forEach(function(opt){
      if (!opt.value) return;
      var v = price(opt.value);
      if (!v) return;
      opt.dataset.price = v;
      opt.textContent = opt.value + ' - ' + kes(v);
    });
    refreshQty();
  }

  loadPrices();
})();
