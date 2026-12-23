/* PlateCut — the calculator. Runs entirely in the browser: no network calls,
   no storage, no third parties. The rates it reads are embedded at build time
   from rates.py, so the page and the script cannot drift apart.

   Everything is bound through data attributes: there is no inline handler in
   any page, which is what lets the same markup be pasted into Blogger's HTML
   view without its editor breaking the script. A page may carry two
   calculators; each one binds itself and marks itself bound. */

(function () {
  "use strict";

  var PLATECUT = {"checked":"2026-12-04","platforms":[{"id":"doordash","name":"DoorDash","markets":["us","ca"]},{"id":"uber-eats","name":"Uber Eats","markets":["us","ca","uk"]},{"id":"grubhub","name":"Grubhub","markets":["us"]},{"id":"deliveroo","name":"Deliveroo","markets":["uk"]},{"id":"just-eat","name":"Just Eat","markets":["uk"]},{"id":"direct","name":"Your own ordering","markets":["us","ca"]}],"markets":[{"id":"us","name":"United States","symbol":"$","currency":"USD","default_price":30.0,"sample_prices":[15,20,25,30,40,50]},{"id":"ca","name":"Canada","symbol":"CA$","currency":"CAD","default_price":35.0,"sample_prices":[20,25,30,35,50,70]},{"id":"uk","name":"United Kingdom","symbol":"£","currency":"GBP","default_price":25.0,"sample_prices":[10,15,20,25,30,40]}],"channels":[{"id":"delivery","label":"Delivery (platform's couriers)"},{"id":"pickup","label":"Pickup / collection"},{"id":"self","label":"Own drivers (self-delivery)"},{"id":"direct","label":"Commission-free ordering"}],"plans":[{"id":"dd-us-basic","platform":"doordash","market":"us","name":"DoorDash Basic","channels":["delivery","pickup"]},{"id":"dd-us-plus","platform":"doordash","market":"us","name":"DoorDash Plus","channels":["delivery","pickup"]},{"id":"dd-us-premier","platform":"doordash","market":"us","name":"DoorDash Premier","channels":["delivery","pickup"]},{"id":"dd-us-pickup","platform":"doordash","market":"us","name":"DoorDash Pickup","channels":["pickup","delivery"]},{"id":"dd-ca-basic","platform":"doordash","market":"ca","name":"DoorDash Basic (Canada)","channels":["delivery","pickup"]},{"id":"dd-ca-plus","platform":"doordash","market":"ca","name":"DoorDash Plus (Canada)","channels":["delivery","pickup"]},{"id":"dd-ca-premier","platform":"doordash","market":"ca","name":"DoorDash Premier (Canada)","channels":["delivery","pickup"]},{"id":"ue-us-lite","platform":"uber-eats","market":"us","name":"Uber Eats Lite","channels":["delivery","pickup"]},{"id":"ue-us-plus","platform":"uber-eats","market":"us","name":"Uber Eats Plus","channels":["delivery","pickup"]},{"id":"ue-us-premium","platform":"uber-eats","market":"us","name":"Uber Eats Premium","channels":["delivery","pickup"]},{"id":"ue-us-self","platform":"uber-eats","market":"us","name":"Uber Eats Self-delivery","channels":["delivery","pickup"]},{"id":"ue-us-pickup","platform":"uber-eats","market":"us","name":"Uber Eats Pickup","channels":["pickup","delivery"]},{"id":"ue-us-plus-one","platform":"uber-eats","market":"us","name":"Uber Eats Plus (Uber One orders)","channels":["delivery","pickup"]},{"id":"ue-ca-lite","platform":"uber-eats","market":"ca","name":"Uber Eats Lite (Canada)","channels":["delivery","pickup"]},{"id":"ue-ca-plus","platform":"uber-eats","market":"ca","name":"Uber Eats Plus (Canada)","channels":["delivery","pickup"]},{"id":"ue-ca-premium","platform":"uber-eats","market":"ca","name":"Uber Eats Premium (Canada)","channels":["delivery","pickup"]},{"id":"ue-ca-self","platform":"uber-eats","market":"ca","name":"Uber Eats Self-delivery (Canada)","channels":["delivery","pickup"]},{"id":"ue-ca-webshop","platform":"uber-eats","market":"ca","name":"Uber Eats Webshop (Canada)","channels":["direct"]},{"id":"ue-uk-delivery","platform":"uber-eats","market":"uk","name":"Uber Eats UK, Uber Delivery","channels":["delivery"]},{"id":"ue-uk-one","platform":"uber-eats","market":"uk","name":"Uber Eats UK, Uber One orders","channels":["delivery"]},{"id":"ue-uk-self","platform":"uber-eats","market":"uk","name":"Uber Eats UK, self-delivery","channels":["self"]},{"id":"ue-uk-pickup","platform":"uber-eats","market":"uk","name":"Uber Eats UK, pickup","channels":["pickup"]},{"id":"gh-us-basic","platform":"grubhub","market":"us","name":"Grubhub Basic","channels":["self","pickup"]},{"id":"gh-us-basic-delivered","platform":"grubhub","market":"us","name":"Grubhub Basic + Grubhub Delivery","channels":["delivery"]},{"id":"gh-us-plus","platform":"grubhub","market":"us","name":"Grubhub Plus","channels":["self","pickup"]},{"id":"gh-us-plus-delivered","platform":"grubhub","market":"us","name":"Grubhub Plus + Grubhub Delivery","channels":["delivery"]},{"id":"gh-us-all","platform":"grubhub","market":"us","name":"Grubhub All-access","channels":["self","pickup"]},{"id":"gh-us-all-delivered","platform":"grubhub","market":"us","name":"Grubhub All-access + Grubhub Delivery","channels":["delivery"]},{"id":"dl-uk-core","platform":"deliveroo","market":"uk","name":"Deliveroo core delivery","channels":["delivery"]},{"id":"dl-uk-mplus","platform":"deliveroo","market":"uk","name":"Deliveroo Marketplace+","channels":["self"]},{"id":"dl-uk-mplus-riders","platform":"deliveroo","market":"uk","name":"Deliveroo Marketplace+ with the rider network","channels":["delivery"]},{"id":"dl-uk-pickup","platform":"deliveroo","market":"uk","name":"Deliveroo Pick-up","channels":["pickup"]},{"id":"je-uk-own","platform":"just-eat","market":"uk","name":"Just Eat, you deliver","channels":["self"]},{"id":"je-uk-delivered","platform":"just-eat","market":"uk","name":"Just Eat, delivered","channels":["delivery"]},{"id":"ue-us-lite-nyc","platform":"uber-eats","market":"us","name":"Uber Eats Lite, New York City","channels":["delivery","pickup"]},{"id":"ue-us-lite-dc","platform":"uber-eats","market":"us","name":"Uber Eats Lite, Washington DC","channels":["delivery"]},{"id":"ue-us-lite-sf","platform":"uber-eats","market":"us","name":"Uber Eats Lite, San Francisco","channels":["delivery"]},{"id":"ue-us-lite-seattle","platform":"uber-eats","market":"us","name":"Uber Eats Lite, Seattle","channels":["delivery"]},{"id":"ue-us-lite-minneapolis","platform":"uber-eats","market":"us","name":"Uber Eats Lite, Minneapolis","channels":["delivery"]},{"id":"ue-us-lite-philadelphia","platform":"uber-eats","market":"us","name":"Uber Eats Lite, Philadelphia","channels":["delivery","pickup"]},{"id":"ue-us-lite-portland","platform":"uber-eats","market":"us","name":"Uber Eats Lite, Portland","channels":["delivery","pickup"]},{"id":"own-stripe-us","platform":"direct","market":"us","name":"Own site, Stripe","channels":["direct"]},{"id":"own-dd-online-us","platform":"direct","market":"us","name":"Own site, DoorDash Online Ordering","channels":["direct"]},{"id":"own-ue-webshop-ca","platform":"direct","market":"ca","name":"Own site, Uber Eats Webshop","channels":["direct"]}],"presets":[{"id":"us-delivery-30","label":"Delivery 30% · $25","plan":"dd-us-premier","channel":"delivery","price":25},{"id":"us-pickup-6","label":"Pickup 6% · $18","plan":"dd-us-pickup","channel":"pickup","price":18},{"id":"us-own-drivers","label":"Own drivers 15% · $30","plan":"ue-us-self","channel":"delivery","price":30},{"id":"us-nyc-cap","label":"NYC cap 23% · $25","plan":"ue-us-lite-nyc","channel":"delivery","price":25},{"id":"ca-delivery-29","label":"Canada 29% · CA$35","plan":"dd-ca-premier","channel":"delivery","price":35},{"id":"uk-delivered","label":"UK delivered 30%+VAT · £25","plan":"ue-uk-delivery","channel":"delivery","price":25},{"id":"uk-own-riders","label":"UK own riders 14%+VAT · £20","plan":"je-uk-own","channel":"self","price":20},{"id":"uk-unpublished","label":"Deliveroo, unpublished · £25","plan":"dl-uk-core","channel":"delivery","price":25}],"scenarios":{"dd-us-basic|delivery":{"components":[{"name":"Delivery commission","pct":15.0}],"fixed":0.0,"currency":"USD"},"dd-us-basic|pickup":{"components":[{"name":"Pickup commission","pct":6.0}],"fixed":0.0,"currency":"USD"},"dd-us-plus|delivery":{"components":[{"name":"Delivery commission","pct":25.0}],"fixed":0.0,"currency":"USD"},"dd-us-plus|pickup":{"components":[{"name":"Pickup commission","pct":6.0}],"fixed":0.0,"currency":"USD"},"dd-us-premier|delivery":{"components":[{"name":"Delivery commission","pct":30.0}],"fixed":0.0,"currency":"USD"},"dd-us-premier|pickup":{"components":[{"name":"Pickup commission","pct":6.0}],"fixed":0.0,"currency":"USD"},"dd-us-pickup|pickup":{"components":[{"name":"Pickup commission","pct":6.0}],"fixed":0.0,"currency":"USD"},"dd-us-pickup|delivery":{"components":[{"name":"Delivery commission","pct":15.0}],"fixed":0.0,"currency":"USD"},"dd-ca-basic|delivery":{"components":[{"name":"Delivery commission","pct":20.0}],"fixed":0.0,"currency":"CAD"},"dd-ca-basic|pickup":{"components":[{"name":"Pickup commission","pct":10.0}],"fixed":0.0,"currency":"CAD"},"dd-ca-plus|delivery":{"components":[{"name":"Delivery commission","pct":25.0}],"fixed":0.0,"currency":"CAD"},"dd-ca-plus|pickup":{"components":[{"name":"Pickup commission","pct":8.0}],"fixed":0.0,"currency":"CAD"},"dd-ca-premier|delivery":{"components":[{"name":"Delivery commission","pct":29.0}],"fixed":0.0,"currency":"CAD"},"dd-ca-premier|pickup":{"components":[{"name":"Pickup commission","pct":8.0}],"fixed":0.0,"currency":"CAD"},"ue-us-lite|delivery":{"components":[{"name":"Marketplace fee","pct":20.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-us-plus|delivery":{"components":[{"name":"Marketplace fee","pct":25.0}],"fixed":0.0,"currency":"USD"},"ue-us-plus|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-us-premium|delivery":{"components":[{"name":"Marketplace fee","pct":30.0}],"fixed":0.0,"currency":"USD"},"ue-us-premium|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-us-self|delivery":{"components":[{"name":"Self-delivery fee","pct":15.0}],"fixed":0.0,"currency":"USD"},"ue-us-self|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-us-pickup|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-us-pickup|delivery":{"components":[{"name":"Marketplace fee","pct":20.0}],"fixed":0.0,"currency":"USD"},"ue-us-plus-one|delivery":{"components":[{"name":"Marketplace fee, Uber One order","pct":30.0}],"fixed":0.0,"currency":"USD"},"ue-us-plus-one|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":7.0}],"fixed":0.0,"currency":"USD"},"ue-ca-lite|delivery":{"components":[{"name":"Marketplace fee","pct":20.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-lite|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":10.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-plus|delivery":{"components":[{"name":"Marketplace fee","pct":25.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-plus|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":10.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-premium|delivery":{"components":[{"name":"Marketplace fee","pct":30.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-premium|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":10.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-self|delivery":{"components":[{"name":"Self-delivery fee","pct":15.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-self|pickup":{"components":[{"name":"Pickup fee (validated in-store pricing)","pct":10.0}],"fixed":0.0,"currency":"CAD"},"ue-ca-webshop|direct":{"components":[{"name":"Order processing","pct":2.9}],"fixed":0.0,"currency":"CAD"},"ue-uk-delivery|delivery":{"components":[{"name":"Delivery fee (excl. VAT)","pct":30.0},{"name":"VAT on the fee (20%)","pct":6.0}],"fixed":0.0,"currency":"GBP"},"ue-uk-one|delivery":{"components":[{"name":"Delivery fee, Uber One (excl. VAT)","pct":33.0},{"name":"VAT on the fee (20%)","pct":6.6}],"fixed":0.0,"currency":"GBP"},"ue-uk-self|self":{"components":[{"name":"Self-delivery fee (excl. VAT)","pct":13.0},{"name":"VAT on the fee (20%)","pct":2.6}],"fixed":0.0,"currency":"GBP"},"ue-uk-pickup|pickup":{"components":[{"name":"Pickup fee (excl. VAT)","pct":13.0},{"name":"VAT on the fee (20%)","pct":2.6}],"fixed":0.0,"currency":"GBP"},"gh-us-basic|self":{"components":[{"name":"Marketing commission","pct":5.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-basic|pickup":{"components":[{"name":"Marketing commission","pct":5.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-basic-delivered|delivery":{"components":[{"name":"Marketing commission","pct":5.0},{"name":"Grubhub delivery fee","pct":10.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-plus|self":{"components":[{"name":"Marketing commission","pct":15.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-plus|pickup":{"components":[{"name":"Marketing commission","pct":15.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-plus-delivered|delivery":{"components":[{"name":"Marketing commission","pct":15.0},{"name":"Grubhub delivery fee","pct":10.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-all|self":{"components":[{"name":"Marketing commission","pct":20.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-all|pickup":{"components":[{"name":"Marketing commission","pct":20.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"gh-us-all-delivered|delivery":{"components":[{"name":"Marketing commission","pct":20.0},{"name":"Grubhub delivery fee","pct":10.0},{"name":"Order processing","pct":3.05}],"fixed":0.3,"currency":"USD"},"dl-uk-core|delivery":{"components":[{"name":"Commission (not published)","pct":null}],"fixed":0.0,"currency":"GBP"},"dl-uk-mplus|self":{"components":[{"name":"Marketplace+ fee (not published)","pct":null}],"fixed":0.0,"currency":"GBP"},"dl-uk-mplus-riders|delivery":{"components":[{"name":"Marketplace+ fee, rider network (excl. VAT)","pct":35.0},{"name":"VAT on the fee (20%)","pct":7.0}],"fixed":0.0,"currency":"GBP"},"dl-uk-pickup|pickup":{"components":[{"name":"Pickup service fee (not published)","pct":null}],"fixed":0.0,"currency":"GBP"},"je-uk-own|self":{"components":[{"name":"Commission (excl. VAT)","pct":14.0},{"name":"VAT on the fee (20%)","pct":2.8}],"fixed":0.0,"currency":"GBP"},"je-uk-delivered|delivery":{"components":[{"name":"Commission (excl. VAT)","pct":30.0},{"name":"VAT on the fee (20%)","pct":6.0}],"fixed":0.0,"currency":"GBP"},"ue-us-lite-nyc|delivery":{"components":[{"name":"Basic service fee (5%)","pct":5.0},{"name":"Delivery fee (15%)","pct":15.0},{"name":"Transaction fee (3%)","pct":3.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-nyc|pickup":{"components":[{"name":"Basic service fee (5%)","pct":5.0},{"name":"Transaction fee (3%)","pct":3.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-dc|delivery":{"components":[{"name":"Marketplace fee","pct":15.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-sf|delivery":{"components":[{"name":"Marketplace fee","pct":15.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-seattle|delivery":{"components":[{"name":"Marketplace fee","pct":15.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-minneapolis|delivery":{"components":[{"name":"Marketplace fee","pct":15.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-philadelphia|delivery":{"components":[{"name":"Delivery fee (10%)","pct":10.0},{"name":"Other fees (5%)","pct":5.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-philadelphia|pickup":{"components":[{"name":"Marketplace fee, pickup","pct":5.0}],"fixed":0.0,"currency":"USD"},"ue-us-lite-portland|delivery":{"components":[{"name":"Delivery service fee","pct":15.0},{"name":"Payment processing (pass-through, not published)","pct":null}],"fixed":0.0,"currency":"USD"},"ue-us-lite-portland|pickup":{"components":[{"name":"Takeout service fee","pct":4.0},{"name":"Payment processing (pass-through, not published)","pct":null}],"fixed":0.0,"currency":"USD"},"own-stripe-us|direct":{"components":[{"name":"Card processing (Stripe, domestic)","pct":2.9}],"fixed":0.3,"currency":"USD"},"own-dd-online-us|direct":{"components":[{"name":"Commission","pct":0.0},{"name":"Payment processing (amount not published)","pct":null}],"fixed":0.0,"currency":"USD"},"own-ue-webshop-ca|direct":{"components":[{"name":"Order processing (Webshop)","pct":2.9}],"fixed":0.0,"currency":"CAD"}}};

  /* ------------------------------------------------------------------ maths */
  function num(value, fallback) {
    var n = parseFloat(value);
    return isFinite(n) ? n : fallback;
  }

  function isMissing(c) {
    return c.pct === null || c.pct === undefined;
  }

  function lookup(key) {
    return (PLATECUT && PLATECUT.scenarios && PLATECUT.scenarios[key]) || null;
  }

  function compute(key, price) {
    var scn = lookup(key);
    if (!scn) { return null; }
    var total = 0, unknown = [], published = false, i, c;
    for (i = 0; i < scn.components.length; i++) {
      c = scn.components[i];
      if (isMissing(c)) { unknown.push(c.name); } else { total += c.pct; published = true; }
    }
    var fixed = num(scn.fixed, 0);
    var net = price * (1 - total / 100) - fixed;
    return {
      key: key, price: price, pct: total, fixed: fixed, unknown: unknown, net: net,
      take: price ? (price - net) / price * 100 : 0,
      components: scn.components || [], currency: scn.currency,
      exact: unknown.length === 0, publishedAny: published
    };
  }

  function quote(key, target) {
    var scn = lookup(key);
    if (!scn) { return null; }
    var total = 0, published = false, i;
    for (i = 0; i < scn.components.length; i++) {
      if (isMissing(scn.components[i])) { continue; }
      total += scn.components[i].pct;
      published = true;
    }
    if (!published || total >= 100) { return null; }
    return (target + num(scn.fixed, 0)) / (1 - total / 100);
  }

  function symbolOf(currency) {
    var list = (PLATECUT && PLATECUT.markets) || [], i;
    for (i = 0; i < list.length; i++) {
      if (list[i].currency === currency) { return list[i].symbol; }
    }
    return "$";
  }

  function money(n, symbol) {
    if (!isFinite(n)) { return "-"; }
    var negative = n < 0;
    n = Math.abs(n);
    var parts = n.toFixed(2).split(".");
    var whole = parts[0], out = "", count = 0, i;
    for (i = whole.length - 1; i >= 0; i--) {
      out = whole.charAt(i) + out;
      count += 1;
      if (count % 3 === 0 && i > 0) { out = "," + out; }
    }
    return (negative ? "-" : "") + (symbol || "$") + out + "." + parts[1];
  }

  function pct(n) {
    if (!isFinite(n)) { return "-"; }
    var text = n.toFixed(2);
    if (text.indexOf(".") !== -1) {
      text = text.replace(/0+$/, "").replace(/\.$/, "");
    }
    return text + "%";
  }

  var API = {compute: compute, quote: quote, money: money, pct: pct, symbolOf: symbolOf,
             data: function () { return PLATECUT; }};
  if (typeof window !== "undefined") { window.PlateCutMath = API; }

  /* --------------------------------------------------------------- dom utils */
  function el(tag, attrs) {
    var node = document.createElement(tag), key;
    if (attrs) {
      for (key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) { node.setAttribute(key, attrs[key]); }
      }
    }
    return node;
  }

  function walk(node, fn) {
    if (!node) { return; }
    fn(node);
    var kids = node.childNodes || [], i;
    for (i = 0; i < kids.length; i++) { walk(kids[i], fn); }
  }

  function find(root, name, value) {
    var found = null;
    walk(root, function (node) {
      if (!found && node.getAttribute && node.getAttribute(name) === value) { found = node; }
    });
    return found;
  }

  function setOut(root, name, text) {
    var node = find(root, "data-out", name);
    if (node) { node.textContent = text; }
  }

  function fillSelect(select, items, preferred) {
    var i, chosen = items.length ? items[0].id : "";
    select.innerHTML = "";
    for (i = 0; i < items.length; i++) {
      var option = document.createElement("option");
      option.value = items[i].id;
      option.textContent = items[i].label;
      select.appendChild(option);
      if (items[i].id === preferred) { chosen = items[i].id; }
    }
    select.value = chosen;
    return chosen;
  }

  function byId(list, id) {
    var i;
    for (i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  /* A component with no published rate has no width to draw; it takes this
     hatched slice out of the restaurant's share instead, so the bar never says
     the fees are smaller than they are. */
  var BAR_UNKNOWN = 4;

  /* The shared state lives in the hash, never in the query: a hash is not sent
     to the server, so it cannot affect the canonical URL or the index, and it
     does not collide with Blogger's own ?m=1 or ?showComment= parameters. */
  function parseHash() {
    var raw = (window.location && window.location.hash) || "";
    raw = raw.replace(/^#/, "");
    if (raw.indexOf("order=") !== 0) { return null; }
    var parts = raw.slice(6).split("&"), out = {}, i, kv;
    for (i = 0; i < parts.length; i++) {
      kv = parts[i].split("=");
      if (kv.length === 2 && kv[0]) {
        try { out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1]); }
        catch (e) { return null; }
      }
    }
    return out;
  }

  function copyText(text, done) {
    var ok = function () { done(true); };
    var fail = function () { legacyCopy(text, done); };
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard &&
          navigator.clipboard.writeText) {
        var p = navigator.clipboard.writeText(text);
        if (p && typeof p.then === "function") { p.then(ok, fail); } else { ok(); }
        return;
      }
    } catch (e) { /* fall back below */ }
    legacyCopy(text, done);
  }

  function legacyCopy(text, done) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "readonly");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand && document.execCommand("copy");
      document.body.removeChild(area);
      done(!!ok);
    } catch (e) { done(false); }
  }

  /* -------------------------------------------------------------------- bind */
  function bind(root, opts) {
    if (!PLATECUT || !root) { return; }
    if (root.getAttribute("data-bound") === "1") { return; }
    root.setAttribute("data-bound", "1");
    opts = opts || {};

    /* The markup carries a bare `data-fields` attribute; find() compares the
       attribute value, so fall back to an attribute-presence lookup. */
    var fields = find(root, "data-fields", "form") || (root.querySelector ? root.querySelector("[data-fields]") : null);
    if (!fields) { return; }

    var mode = root.getAttribute("data-mode") || "forward";
    var starts = byId(PLATECUT.plans, root.getAttribute("data-plan")) || PLATECUT.plans[0];
    var state = {
      platform: starts.platform,
      market: starts.market,
      plan: starts.id,
      channel: root.getAttribute("data-channel") || starts.channels[0],
      price: num(root.getAttribute("data-price"), 30)
    };

    function planOf(id) { return byId(PLATECUT.plans, id); }
    function marketOf(id) { return byId(PLATECUT.markets, id); }
    function platformOf(id) { return byId(PLATECUT.platforms, id); }
    function channelOf(id) { return byId(PLATECUT.channels, id); }
    function symbol() { return marketOf(state.market).symbol; }

    function plansHere() {
      var out = [], i;
      for (i = 0; i < PLATECUT.plans.length; i++) {
        if (PLATECUT.plans[i].platform === state.platform &&
            PLATECUT.plans[i].market === state.market) { out.push(PLATECUT.plans[i]); }
      }
      return out;
    }

    function channelsHere() {
      var plan = planOf(state.plan), out = [], i;
      for (i = 0; i < plan.channels.length; i++) {
        out.push({id: plan.channels[i], label: channelOf(plan.channels[i]).label});
      }
      return out;
    }

    /* ---- a shared link reopens the same calculation ---- */
    if (opts.hash) {
      var shared = parseHash();
      if (shared && shared.plan && shared.channel && shared.price !== undefined) {
        var sharedPlan = planOf(shared.plan);
        var sharedPrice = parseFloat(shared.price);
        if (sharedPlan && sharedPlan.channels.indexOf(shared.channel) !== -1 &&
            isFinite(sharedPrice) && sharedPrice >= 0 && sharedPrice <= 1000000) {
          state.platform = sharedPlan.platform;
          state.market = sharedPlan.market;
          state.plan = sharedPlan.id;
          state.channel = shared.channel;
          state.price = sharedPrice;
        }
      }
    }

    /* ---- build the form once ---- */
    var platformSel = el("select", {"data-f": "platform", "aria-label": "Platform"});
    var marketSel = el("select", {"data-f": "market", "aria-label": "Market"});
    var planSel = el("select", {"data-f": "plan", "aria-label": "Plan"});
    var channelSel = el("select", {"data-f": "channel", "aria-label": "Channel"});
    var priceInput = el("input", {"data-f": "price", type: "number", step: "0.01", min: "0",
                                  inputmode: "decimal",
                                  "aria-label": mode === "reverse"
                                    ? "Target you keep per order" : "Order value"});
    priceInput.value = String(state.price);

    var chips = el("div", {"class": "chips", "data-f": "chips"});

    function field(labelText, control, full) {
      var box = el("div", {"class": "field" + (full ? " full" : "")});
      var label = el("label");
      label.textContent = labelText;
      box.appendChild(label);
      box.appendChild(control);
      return box;
    }

    var grid = el("div", {"class": "field-grid"});
    grid.appendChild(field("Platform", platformSel));
    grid.appendChild(field("Market", marketSel));
    grid.appendChild(field("Plan", planSel));
    grid.appendChild(field("Channel", channelSel));

    var priceBox = el("div", {"class": "field full"});
    var priceLabel = el("label");
    priceLabel.textContent = mode === "reverse"
      ? "Target you keep per order" : "Order value (what the customer pays)";
    priceBox.appendChild(priceLabel);
    priceBox.appendChild(priceInput);
    priceBox.appendChild(chips);
    grid.appendChild(priceBox);

    fields.appendChild(grid);

    /* Enter in the price field must not submit the form and reload the page */
    fields.addEventListener("submit", function (event) {
      if (event && event.preventDefault) { event.preventDefault(); }
      return false;
    });

    /* ---- scenario presets: one click fills platform, plan, channel and price ---- */
    var presetBox = find(root, "data-f", "presets");
    var presetButtons = [];
    if (presetBox) {
      var presetNodes = presetBox.childNodes || [], pn;
      for (pn = 0; pn < presetNodes.length; pn++) {
        if (presetNodes[pn].getAttribute && presetNodes[pn].getAttribute("data-preset")) {
          /* the static pills ship disabled so a browser without JS shows no dead control */
          if (presetNodes[pn].removeAttribute) { presetNodes[pn].removeAttribute("disabled"); }
          presetButtons.push(presetNodes[pn]);
        }
      }
    }

    function presetOf(id) {
      var list = (PLATECUT && PLATECUT.presets) || [], i;
      for (i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
      return null;
    }

    function syncPresets() {
      var i, node, preset, on;
      for (i = 0; i < presetButtons.length; i++) {
        node = presetButtons[i];
        preset = presetOf(node.getAttribute("data-preset"));
        on = !!preset && preset.plan === state.plan && preset.channel === state.channel &&
             Math.abs(num(preset.price, -1) - num(priceInput.value, -2)) < 0.005;
        node.className = on ? "preset on" : "preset";
        if (node.setAttribute) { node.setAttribute("aria-pressed", on ? "true" : "false"); }
      }
    }

    if (presetBox) {
      presetBox.addEventListener("click", function (event) {
        var target = event.target;
        var id = target && target.getAttribute && target.getAttribute("data-preset");
        var preset = id ? presetOf(id) : null;
        var plan = preset ? planOf(preset.plan) : null;
        if (!plan) { return; }
        state.platform = plan.platform;
        state.market = plan.market;
        state.plan = plan.id;
        state.channel = plan.channels.indexOf(preset.channel) !== -1
          ? preset.channel : plan.channels[0];
        state.price = num(preset.price, marketOf(state.market).default_price);
        priceInput.value = String(state.price);
        applyAll();
        writeHash();
      });
    }

    function chipOptions() {
      var market = marketOf(state.market), i;
      chips.innerHTML = "";
      for (i = 0; i < market.sample_prices.length; i++) {
        var b = el("button", {"type": "button", "data-price": String(market.sample_prices[i])});
        b.textContent = market.symbol + market.sample_prices[i];
        chips.appendChild(b);
      }
    }

    function syncChips() {
      var kids = chips.childNodes || [], i, node;
      for (i = 0; i < kids.length; i++) {
        node = kids[i];
        if (node.getAttribute && node.getAttribute("data-price") !== null) {
          node.className = num(node.getAttribute("data-price"), -1) === num(priceInput.value, -2)
            ? "on" : "";
        }
      }
    }

    function platformOptions() {
      var items = [], i;
      for (i = 0; i < PLATECUT.platforms.length; i++) {
        items.push({id: PLATECUT.platforms[i].id, label: PLATECUT.platforms[i].name});
      }
      state.platform = fillSelect(platformSel, items, state.platform);
    }

    function marketOptions() {
      var platform = platformOf(state.platform), items = [], i;
      for (i = 0; i < platform.markets.length; i++) {
        items.push({id: platform.markets[i], label: marketOf(platform.markets[i]).name});
      }
      state.market = fillSelect(marketSel, items, state.market);
    }

    function planOptions() {
      var items = [], list = plansHere(), i;
      for (i = 0; i < list.length; i++) { items.push({id: list[i].id, label: list[i].name}); }
      state.plan = fillSelect(planSel, items, state.plan);
    }

    function channelOptions() {
      var items = channelsHere(), i;
      state.channel = fillSelect(channelSel, items, state.channel);
    }

    /* ---- the money split, drawn as a bar (same arithmetic as build.py) ---- */
    function barParts(res) {
      var fees = [], used = 0, i, c, w;
      for (i = 0; i < res.components.length; i++) {
        c = res.components[i];
        w = isMissing(c) ? BAR_UNKNOWN : Math.round(c.pct * 100) / 100;
        fees.push({part: isMissing(c) ? "missing" : "fee", w: w, name: c.name,
                   label: isMissing(c) ? "?" : pct(c.pct)});
        used += w;
      }
      if (res.fixed && res.price > 0) {
        w = Math.round(res.fixed / res.price * 10000) / 100;
        fees.push({part: "fixed", w: w, name: "Fixed fee per order",
                   label: money(res.fixed, symbol())});
        used += w;
      }
      var keep = Math.round((100 - used) * 100) / 100;
      if (keep < 0) { keep = 0; }
      return {keep: keep, fees: fees};
    }

    function renderBar(res) {
      if (mode === "reverse") { return; }
      var bar = find(root, "data-split", "");
      if (!bar) { return; }
      /* No component has a published rate: the headline says "not published", so the
         bar must not paint a "you keep" share either. One hatched bar, said in words. */
      if (!res.publishedAny) {
        bar.innerHTML = "";
        var unk = el("span", {"class": "seg missing", "data-part": "missing", "data-w": "100.00",
                              "title": "No rate is published for this route"});
        unk.style.width = "100%";
        unk.textContent = "not published";
        bar.appendChild(unk);
        if (bar.setAttribute) {
          bar.setAttribute("aria-label", "Share of a " + money(res.price, symbol()) +
            " order: no commission is published for this route, so there is no share to show.");
        }
        setOut(root, "split-caption", "No commission is published for this route, so there is no share to show.");
        return;
      }
      var parts = barParts(res), kids = bar.childNodes || [], i, node;
      if (kids.length !== parts.fees.length + 1) {
        bar.innerHTML = "";
        bar.appendChild(el("span", {"class": "seg keep", "data-part": "keep"}));
        for (i = 0; i < parts.fees.length; i++) {
          bar.appendChild(el("span", {"class": "seg " + parts.fees[i].part,
                                      "data-part": parts.fees[i].part}));
        }
        kids = bar.childNodes || [];
      }
      for (i = 0; i < kids.length; i++) {
        node = kids[i];
        var part = i === 0 ? "keep" : parts.fees[i - 1].part;
        if (node.setAttribute) {
          node.setAttribute("class", "seg " + part);
          node.setAttribute("data-part", part);
          node.setAttribute("data-w", (i === 0 ? parts.keep : parts.fees[i - 1].w).toFixed(2));
          node.setAttribute("title", i === 0
            ? "What you keep: " + money(res.net, symbol())
            : parts.fees[i - 1].name + ": " +
              (parts.fees[i - 1].part === "missing" ? "not published" : parts.fees[i - 1].label));
        }
        if (i === 0) {
          node.style.width = parts.keep + "%";
          node.textContent = parts.keep >= 13 ? "You keep " + pct(parts.keep) : "";
        } else {
          node.style.width = parts.fees[i - 1].w + "%";
          node.textContent = parts.fees[i - 1].w >= (parts.fees[i - 1].part === "missing" ? 6 : 9)
            ? parts.fees[i - 1].label : "";
        }
      }
      var sym = symbol();
      var feeMoney = Math.max(res.price - res.net, 0);
      var label = "Share of a " + money(res.price, sym) + " order: you keep " +
        money(res.net, sym) + " (" + pct(parts.keep) + "), fees take " + money(feeMoney, sym) +
        " (" + pct(res.take) + ")." +
        (res.exact ? "" : " The restaurant's share is a maximum: one fee is not published.");
      if (bar.setAttribute) { bar.setAttribute("aria-label", label); }
      setOut(root, "split-caption", "You keep " + money(res.net, sym) + " of " +
        money(res.price, sym) + " (" + pct(parts.keep) + "); commission and fees take " +
        money(feeMoney, sym) + ".");
    }

    /* ---- the shareable state and the copyable summary ---- */
    function stateHash() {
      return "#order=price=" + encodeURIComponent(num(priceInput.value, 0).toFixed(2)) +
             "&plan=" + encodeURIComponent(state.plan) +
             "&channel=" + encodeURIComponent(state.channel);
    }

    function writeHash() {
      if (!opts.hash || !window.history || !history.replaceState) { return; }
      /* keep the path and any Blogger query (?m=1) and only replace the hash */
      var path = (window.location && window.location.pathname) || "";
      var search = (window.location && window.location.search) || "";
      try { history.replaceState(null, "", path + search + stateHash()); } catch (e) { /* ignore */ }
    }

    function shareUrl() {
      var href = (window.location && window.location.href) || "";
      return href.split("#")[0] + stateHash();
    }

    function summaryText() {
      var plan = planOf(state.plan), market = marketOf(state.market);
      var key = state.plan + "|" + state.channel;
      var price = num(priceInput.value, 0);
      var res = compute(key, price);
      var sym = symbol();
      var lines = ["PlateCut \u2014 delivery commission on one order",
                   market.name + " \u2014 " + plan.name + ", " +
                   channelOf(state.channel).label.toLowerCase()];
      if (mode === "reverse") {
        var wanted = quote(key, price);
        lines.push("Target " + money(price, sym) + " per order \u2192 charge " +
                   (wanted === null ? "not published" : money(wanted, sym)));
      } else if (res) {
        if (!res.publishedAny) {
          lines.push("Order " + money(price, sym) + " \u2192 you keep: not published (" +
                     res.unknown.join(", ") + " not published)");
        } else {
          lines.push("Order " + money(price, sym) + " \u2192 you keep " +
                     (res.exact ? "" : "at most ") + money(res.net, sym) +
                     " (effective take " + pct(res.take) + ")");
        }
      }
      if (res) {
        var i, c;
        for (i = 0; i < res.components.length; i++) {
          c = res.components[i];
          lines.push("  " + c.name + ": " + (isMissing(c) ? "not published" : pct(c.pct)));
        }
        if (res.fixed) { lines.push("  Fixed fee per order: " + money(res.fixed, sym)); }
      }
      lines.push("Rates read " + PLATECUT.checked + " \u00b7 " + shareUrl());
      return lines.join("\n");
    }

    var actions = find(root, "data-out", "actions");
    if (actions) {
      var copyBtn = el("button", {"type": "button", "class": "btn ghost sm",
                                  "data-action": "copy"});
      copyBtn.textContent = "Copy calculation";
      copyBtn.addEventListener("click", function () {
        copyText(summaryText(), function (ok) {
          setOut(root, "copy-note", ok
            ? "Copied \u2014 paste the summary anywhere, the date and link travel with it."
            : "Could not copy; select the numbers above instead.");
        });
      });
      actions.appendChild(copyBtn);
      if (opts.hash) {
        var shareBtn = el("button", {"type": "button", "class": "btn ghost sm",
                                     "data-action": "share"});
        shareBtn.textContent = "Copy share link";
        shareBtn.addEventListener("click", function () {
          copyText(shareUrl(), function (ok) {
            setOut(root, "copy-note", ok
              ? "Link copied \u2014 it reopens this exact calculation."
              : "Could not copy the link.");
          });
        });
        actions.appendChild(shareBtn);
      }
    }

    function render() {
      var price = num(priceInput.value, 0);
      var key = state.plan + "|" + state.channel;
      var res = compute(key, price);
      var plan = planOf(state.plan);
      var channel = channelOf(state.channel);
      var sym = symbol();

      if (!res) {
        setOut(root, "net", "-");
        setOut(root, "take", "-");
        setOut(root, "keep", "-");
        setOut(root, "needed", "-");
        return;
      }

      /* A negative order value is not an order. Show the prompt instead of a negative payout. */
      if (price < 0) {
        setOut(root, "channel", channel.label);
        var askMsg = "Enter " + (mode === "reverse" ? "a target" : "an order value") + " of " +
          money(0, sym) + " or more.";
        setOut(root, "net", "-");
        setOut(root, "take", "-");
        setOut(root, "keep", "-");
        setOut(root, "needed", "-");
        setOut(root, "sub", askMsg);
        setOut(root, "split-caption", "");
        var badList = find(root, "data-out", "lines");
        if (badList) { badList.innerHTML = ""; }
        var badVerdict = find(root, "data-out", "verdict");
        if (badVerdict) { badVerdict.className = "verdict warn"; badVerdict.textContent = askMsg; }
        var badBar = find(root, "data-split", "");
        if (badBar) { badBar.innerHTML = ""; badBar.setAttribute("aria-label", askMsg); }
        syncChips();
        syncPresets();
        return;
      }

      var netText = (!res.exact && !res.publishedAny) ? "not published"
        : (res.exact ? "" : "\u2264 ") + money(res.net, sym);

      if (mode === "reverse") {
        var q = quote(key, price);
        setOut(root, "net", q === null ? "not published" : money(q, sym));
        setOut(root, "sub", "to keep " + money(price, sym) + " per order on " + plan.name +
                           ", " + channel.label.toLowerCase());
        setOut(root, "take", res.publishedAny
          ? (res.exact ? "" : "\u2265 ") + pct(res.take) : "not published");
        setOut(root, "keep", q === null ? "-" : money(q - price, sym));
        setOut(root, "needed", money(price, sym));
      } else {
        var need = quote(key, price);
        setOut(root, "net", netText);
        setOut(root, "sub", "of " + money(price, sym) + " on " + plan.name + ", " +
                            channel.label.toLowerCase());
        setOut(root, "take", res.publishedAny
          ? (res.exact ? "" : "\u2265 ") + pct(res.take) : "not published");
        setOut(root, "keep", res.exact ? money(Math.max(price - res.net, 0), sym) : "-");
        setOut(root, "needed", need === null ? "-" : (res.exact ? "" : "\u2265 ") + money(need, sym));
      }
      setOut(root, "channel", channel.label);

      var list = find(root, "data-out", "lines");
      if (list) {
        list.innerHTML = "";
        var i, c;
        for (i = 0; i < res.components.length; i++) {
          c = res.components[i];
          var li = el("li");
          var name = el("span");
          name.textContent = c.name;
          var value = el("strong");
          value.textContent = isMissing(c) ? "not published" : pct(c.pct);
          if (isMissing(c)) { value.className = "unknown"; }
          li.appendChild(name);
          li.appendChild(value);
          list.appendChild(li);
        }
        if (res.fixed) {
          var fli = el("li"), fname = el("span"), fval = el("strong");
          fname.textContent = "Fixed fee per order";
          fval.textContent = money(res.fixed, sym);
          fli.appendChild(fname);
          fli.appendChild(fval);
          list.appendChild(fli);
        }
        var tli = el("li"), tname = el("span"), tval = el("strong");
        tname.textContent = mode === "reverse" ? "Target you keep" : "You keep";
        tval.textContent = mode === "reverse" ? money(price, sym) : netText;
        tli.appendChild(tname);
        tli.appendChild(tval);
        list.appendChild(tli);
      }

      var verdict = find(root, "data-out", "verdict");
      if (verdict) {
        if (res.exact) {
          verdict.className = "verdict info";
          verdict.textContent = "Every fee on this route is published, so this number is exact. "
            + "Checked " + PLATECUT.checked + ".";
        } else if (res.publishedAny) {
          verdict.className = "verdict warn";
          verdict.textContent = "One fee here is not published: " + res.unknown.join(", ")
            + ". The figure is a limit, not a promise \u2014 the real payout is lower by that fee.";
        } else {
          verdict.className = "verdict warn";
          verdict.textContent = "No percentage is published for this route, so this calculator "
            + "prints no number for it.";
        }
      }
      syncChips();
      renderBar(res);
      syncPresets();
    }

    function applyAll() {
      platformOptions();
      marketOptions();
      planOptions();
      channelOptions();
      chipOptions();
      render();
    }

    /* ---- events, all through listeners: no onclick anywhere ---- */
    platformSel.addEventListener("change", function () {
      state.platform = platformSel.value;
      var platform = platformOf(state.platform);
      state.market = platform.markets[0];
      state.plan = plansHere()[0].id;
      state.channel = planOf(state.plan).channels[0];
      state.price = marketOf(state.market).default_price;
      priceInput.value = String(state.price);
      applyAll();
      writeHash();
    });

    marketSel.addEventListener("change", function () {
      state.market = marketSel.value;
      state.plan = plansHere()[0].id;
      state.channel = planOf(state.plan).channels[0];
      state.price = marketOf(state.market).default_price;
      priceInput.value = String(state.price);
      applyAll();
      writeHash();
    });

    planSel.addEventListener("change", function () {
      state.plan = planSel.value;
      var plan = planOf(state.plan);
      var keep = state.channel;
      channelOptions();
      if (plan.channels.indexOf(keep) === -1) { state.channel = plan.channels[0]; }
      channelSel.value = state.channel;
      render();
      writeHash();
    });

    channelSel.addEventListener("change", function () {
      state.channel = channelSel.value;
      render();
      writeHash();
    });

    priceInput.addEventListener("input", function () {
      state.price = num(priceInput.value, 0);
      render();
      writeHash();
    });

    chips.addEventListener("click", function (event) {
      var target = event.target;
      if (target && target.getAttribute && target.getAttribute("data-price") !== null) {
        priceInput.value = target.getAttribute("data-price");
        state.price = num(priceInput.value, 0);
        render();
        writeHash();
      }
    });

    /* a link pasted into the address bar after the page loaded still applies */
    if (opts.hash && typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("hashchange", function () {
        var next = parseHash();
        if (!next || !next.plan || !next.channel) { return; }
        var plan = planOf(next.plan), price = parseFloat(next.price);
        if (!plan || plan.channels.indexOf(next.channel) === -1 || !isFinite(price) ||
            price < 0 || price > 1000000) { return; }
        state.platform = plan.platform;
        state.market = plan.market;
        state.plan = plan.id;
        state.channel = next.channel;
        state.price = price;
        priceInput.value = String(price);
        applyAll();
      });
    }

    /* first paint */
    applyAll();
  }

  /* ---- the citation block: a copy button, and the text already in the page ---- */
  function bindCiteBox(box) {
    var pre = find(box, "data-cite-text", ""), actions = find(box, "data-cite-actions", "");
    if (!pre || !actions) { return; }
    var button = el("button", {"type": "button", "class": "btn ghost sm", "data-action": "cite"});
    button.textContent = "Copy citation";
    button.addEventListener("click", function () {
      var text = pre.textContent || "";
      copyText(text, function (ok) {
        button.textContent = ok ? "Copied" : "Select the line above";
        if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
          window.setTimeout(function () { button.textContent = "Copy citation"; }, 2200);
        }
      });
    });
    actions.appendChild(button);
  }

  function bindCite() {
    if (typeof document === "undefined" || !document.querySelectorAll) { return; }
    var boxes = document.querySelectorAll("[data-cite]"), i;
    for (i = 0; i < boxes.length; i++) {
      if (boxes[i].getAttribute("data-cite-bound") === "1") { continue; }
      boxes[i].setAttribute("data-cite-bound", "1");
      bindCiteBox(boxes[i]);
    }
  }

  function init() {
    if (!PLATECUT || typeof document === "undefined") { return; }
    var roots = document.querySelectorAll ? document.querySelectorAll("[data-calc]") : [];
    var i;
    for (i = 0; i < roots.length; i++) {
      /* only the first calculator on a page owns the URL hash, so two panels
         on one page cannot overwrite each other's shared state */
      bind(roots[i], {hash: i === 0});
    }
    /* the citation block does not need the calculator data, so it binds even
       if the rate tables above it failed to load */
    bindCite();
  }

  if (typeof document !== "undefined" && document.getElementById) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
  if (typeof window !== "undefined") { window.PlateCutInit = init; }
})();
