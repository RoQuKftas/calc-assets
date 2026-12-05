/* StoreCut — the calculator. Runs entirely in the browser: no network calls,
   no storage, no third parties. The rates it reads are embedded at build time
   from rates.py, so the page and the script cannot drift apart.

   Everything is bound through ids and data attributes: there is no inline
   handler in any page, which is what lets the same markup be pasted into
   Blogger's HTML view without its editor breaking the script.

   The selected combination also lives in the URL fragment (#p=9.99&s=apple…),
   so a link carries the numbers it was looking at. The fragment never leaves
   the browser: it is not sent to the server and does not touch the canonical. */

(function () {
  "use strict";

  var APPFEE = /*__DATA__*/null;

  /* ------------------------------------------------------------------ maths */
  function num(value, fallback) {
    var n = parseFloat(value);
    return isFinite(n) ? n : fallback;
  }

  function isMissing(c) {
    return c.pct === null || c.pct === undefined;
  }

  function keyOf(sel) {
    return [sel.store, sel.market, sel.product, sel.route, sel.program,
            sel.install || "new", sel.store === "apple" ? "current" : (sel.state || "after")].join("|");
  }

  function lookup(key) {
    return (APPFEE && APPFEE.scenarios && APPFEE.scenarios[key]) || null;
  }

  function compute(key, price) {
    var scn = lookup(key);
    if (!scn) { return null; }
    var total = 0, unknown = [], i, c;
    for (i = 0; i < scn.components.length; i++) {
      c = scn.components[i];
      if (isMissing(c)) { unknown.push(c.name); } else { total += c.pct; }
    }
    var net = price * (1 - total / 100);
    return {
      key: key, price: price, total: total, unknown: unknown, net: net,
      components: scn.components || [], exact: unknown.length === 0, caveat: scn.caveat || ""
    };
  }

  function quote(key, target) {
    var scn = lookup(key);
    if (!scn) { return null; }
    var total = 0, i;
    for (i = 0; i < scn.components.length; i++) {
      if (!isMissing(scn.components[i])) { total += scn.components[i].pct; }
    }
    if (total >= 100) { return null; }
    return target / (1 - total / 100);
  }

  function money(n) {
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
    return (negative ? "-" : "") + "$" + out + "." + parts[1];
  }

  function pct(n) {
    if (!isFinite(n)) { return "-"; }
    var text = n.toFixed(1);
    if (text.slice(-2) === ".0") { text = text.slice(0, -2); }
    return text + "%";
  }

  /* The bar's widths add to exactly 100: one decimal each, and the first
     segment (what you keep) absorbs the rounding. build.py does the same in
     Python, so the static bar and the first paint agree. */
  function roundWidths(values) {
    var out = [], total = 0, i;
    for (i = 0; i < values.length; i++) {
      out.push(parseFloat(values[i].toFixed(1)));
      total += out[i];
    }
    if (out.length) {
      out[0] = Math.max(0, parseFloat((out[0] + (100 - total)).toFixed(1)));
    }
    return out;
  }

  var API = {compute: compute, quote: quote, keyOf: keyOf, lookup: lookup,
             money: money, pct: pct, roundWidths: roundWidths, data: function () { return APPFEE; }};
  if (typeof window !== "undefined") { window.AppFeeMath = API; }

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

  function setText(id, text) {
    var node = document.getElementById(id);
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

  function findById(list, id) {
    var i;
    for (i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  /* ------------------------------------------------------------------ state */
  /* #p=9.99&s=apple&m=japan&d=one-time&r=iap&g=standard&i=new&t=current
     Short keys keep a shared link readable; every value is checked against the
     embedded data before it is used, and a value that does not exist is
     ignored rather than trusted. */
  function readState() {
    var hash = "", out = {}, parts, i, kv;
    if (typeof window !== "undefined" && window.location && window.location.hash) {
      hash = String(window.location.hash);
    }
    hash = hash.replace(/^#/, "");
    parts = hash.split("&");
    for (i = 0; i < parts.length; i++) {
      kv = parts[i].split("=");
      if (kv.length === 2 && kv[0]) {
        try {
          out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1].replace(/\+/g, " "));
        } catch (e) { /* a broken escape sequence is not a state */ }
      }
    }
    return out;
  }

  function hasState(raw) {
    var keys = ["p", "s", "m", "d", "r", "g", "i", "t"], i;
    for (i = 0; i < keys.length; i++) {
      if (raw[keys[i]] !== undefined) { return true; }
    }
    return false;
  }

  /* ---------------------------------------------------------------- summary */
  function copyText(text, done) {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () { done(true); },
                                                 function () { done(fallbackCopy(text)); });
        return;
      } catch (e) { /* fall through to the textarea */ }
    }
    done(fallbackCopy(text));
  }

  /* Blogger-safe fallback: a hidden textarea and execCommand. Returns whether
     the copy actually happened, so the button can say so honestly. */
  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea"), host, ok;
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      area.style.left = "-9999px";
      host = document.body || document.documentElement;
      if (!host || !host.appendChild) { return false; }
      host.appendChild(area);
      if (area.focus) { area.focus(); }
      if (area.select) { area.select(); }
      ok = document.execCommand ? document.execCommand("copy") : false;
      host.removeChild(area);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  /* ------------------------------------------------------------------- init */
  function init() {
    var root = document.getElementById("calc");
    if (!root || !APPFEE) { return; }

    var fields = document.getElementById("calc-fields");
    if (!fields) { return; }

    var priceInput = document.getElementById("f-price") || document.getElementById("price");

    var sel = {
      store: root.getAttribute("data-store") || "apple",
      market: root.getAttribute("data-market") || "",
      product: root.getAttribute("data-product") || "one-time",
      route: root.getAttribute("data-route") || "",
      program: root.getAttribute("data-program") || "standard",
      install: root.getAttribute("data-install") || "new",
      state: root.getAttribute("data-state") || "current",
      price: num(root.getAttribute("data-price"), 9.99)
    };

    var wroteOnce = false;

    function storeData() { return APPFEE.stores[sel.store]; }

    function marketData() {
      var list = storeData().markets, i;
      for (i = 0; i < list.length; i++) { if (list[i].slug === sel.market) { return list[i]; } }
      return list[0];
    }

    function marketExists(slug) {
      var list = storeData().markets, i;
      for (i = 0; i < list.length; i++) { if (list[i].slug === slug) { return true; } }
      return false;
    }

    function stateKey() { return sel.store === "apple" ? "current" : sel.state; }

    function availableRoutes() {
      var m = marketData();
      return (m.routes[stateKey()] || []).map(function (id) {
        var r = findById(APPFEE.routes[sel.store], id);
        return {id: id, label: r ? r.label : id};
      });
    }

    function availableTiers() {
      var m = marketData();
      return (m.tiers[stateKey()] || []).map(function (id) {
        var t = findById(storeData().programs, id);
        return {id: id, label: t ? t.label : id};
      });
    }

    /* ---- build the form once ---- */
    var storeSel = el("select", {id: "f-store", "aria-label": "Store"});
    var marketSel = el("select", {id: "f-market", "aria-label": "Market"});
    var productSel = el("select", {id: "f-product", "aria-label": "Product"});
    var routeSel = el("select", {id: "f-route", "aria-label": "Payment route"});
    var tierSel = el("select", {id: "f-program", "aria-label": "Tier"});
    var installSel = el("select", {id: "f-install", "aria-label": "Install"});
    var stateSel = el("select", {id: "f-state", "aria-label": "Fee model"});

    if (priceInput) {
      priceInput.value = String(sel.price);
    } else {
      priceInput = el("input", {id: "f-price", type: "number", step: "0.01", min: "0",
                                inputmode: "decimal", "aria-label": "Price"});
      priceInput.value = String(sel.price);
    }

    var grid = el("div", {"class": "field-grid"});

    function field(labelText, control, extraClass, forId) {
      var box = el("div", {"class": "field" + (extraClass ? " " + extraClass : "")});
      var label = el("label", {for: forId});
      label.textContent = labelText;
      box.appendChild(label);
      box.appendChild(control);
      return box;
    }

    var chips = el("div", {"class": "chips", id: "f-chips"});
    (APPFEE.prices || []).forEach(function (p) {
      var b = el("button", {type: "button", "data-price": String(p)});
      b.textContent = "$" + p;
      chips.appendChild(b);
    });

    var priceBox = el("div", {"class": "field full"});
    var priceLabel = el("label", {for: "f-price"});
    priceLabel.textContent = "Price the customer pays (USD)";
    priceBox.appendChild(priceLabel);
    priceBox.appendChild(priceInput);
    priceBox.appendChild(chips);

    grid.appendChild(field("Store", storeSel, "", "f-store"));
    grid.appendChild(field("Market", marketSel, "", "f-market"));
    grid.appendChild(priceBox);
    grid.appendChild(field("Product", productSel, "", "f-product"));
    grid.appendChild(field("Payment route", routeSel, "", "f-route"));
    grid.appendChild(field("Tier", tierSel, "", "f-program"));
    grid.appendChild(field("Install", installSel, "", "f-install"));
    grid.appendChild(field("Fee model", stateSel, "", "f-state"));

    var installBox = installSel.parentNode;
    var stateBox = stateSel.parentNode;
    fields.appendChild(grid);

    function toggleGoogleOnly() {
      var google = sel.store === "google";
      if (installBox) { installBox.style.display = google ? "" : "none"; }
      if (stateBox) { stateBox.style.display = google ? "" : "none"; }
    }

    function storeOptions() {
      fillSelect(storeSel, [
        {id: "apple", label: APPFEE.stores.apple.name},
        {id: "google", label: APPFEE.stores.google.name}
      ], sel.store);
    }

    function marketOptions() {
      var items = storeData().markets.map(function (m) {
        return {id: m.slug, label: m.name};
      });
      sel.market = fillSelect(marketSel, items, sel.market);
    }

    function productOptions() {
      var items = storeData().products;
      sel.product = fillSelect(productSel, items, sel.product);
    }

    function tierOptions() {
      var items = availableTiers();
      sel.program = fillSelect(tierSel, items, sel.program);
    }

    function routeOptions() {
      var items = availableRoutes();
      sel.route = fillSelect(routeSel, items, sel.route);
    }

    function installOptions() {
      if (sel.store !== "google") { return; }
      var items = APPFEE.stores.google.installs;
      sel.install = fillSelect(installSel, items, sel.install);
      sel.state = fillSelect(stateSel, APPFEE.stores.google.states, sel.state);
    }

    function syncPriceChips() {
      var buttons = chips.childNodes, i, node;
      for (i = 0; i < buttons.length; i++) {
        node = buttons[i];
        if (node.getAttribute && node.getAttribute("data-price") !== null) {
          node.className = num(node.getAttribute("data-price"), -1) === num(priceInput.value, -2) ? "on" : "";
        }
      }
    }

    function setPrice(value) {
      sel.price = Math.round(num(value, sel.price) * 100) / 100;
      priceInput.value = String(sel.price);
    }

    /* ---- the URL fragment ---- */
    function stateQuery() {
      return ["p=" + encodeURIComponent(sel.price.toFixed(2)),
              "s=" + encodeURIComponent(sel.store),
              "m=" + encodeURIComponent(sel.market),
              "d=" + encodeURIComponent(sel.product),
              "r=" + encodeURIComponent(sel.route),
              "g=" + encodeURIComponent(sel.program),
              "i=" + encodeURIComponent(sel.install),
              "t=" + encodeURIComponent(sel.state)].join("&");
    }

    function currentHash() {
      if (typeof window === "undefined" || !window.location) { return ""; }
      return String(window.location.hash || "").replace(/^#/, "");
    }

    function writeState() {
      var hash = stateQuery(), current = currentHash();
      /* Leave a plain in-page anchor (#main from the skip link) alone on the
         first paint; after that the state link is the more useful fragment. */
      if (!wroteOnce && current && current.indexOf("=") === -1) { wroteOnce = true; return; }
      wroteOnce = true;
      if (current === hash) { return; }
      if (typeof window !== "undefined" && window.history && window.history.replaceState) {
        try { window.history.replaceState(null, "", "#" + hash); } catch (e) { /* not fatal */ }
      }
    }

    function shareUrl() {
      var href = "";
      if (typeof window !== "undefined" && window.location && window.location.href) {
        href = String(window.location.href);
      }
      return href.split("#")[0] + "#" + stateQuery();
    }

    function applyIncoming(raw) {
      var price = NaN;
      if (raw.p !== undefined) {
        price = parseFloat(raw.p);
        if (!isFinite(price) || price < 0 || price > 1000000) { price = NaN; }
      }
      if (raw.s === "apple" || raw.s === "google") { sel.store = raw.s; }
      if (raw.m && marketExists(raw.m)) { sel.market = raw.m; }
      if (raw.d && findById(storeData().products, raw.d)) { sel.product = raw.d; }
      if (sel.store === "google") {
        if (raw.i === "new" || raw.i === "existing") { sel.install = raw.i; }
        if (raw.t === "before" || raw.t === "after") {
          sel.state = raw.t;
        } else {
          /* No model in the link: land on the one a reader lives under today. */
          sel.state = (marketData().status === "scheduled" ? "before" : "after");
        }
      }
      if (raw.g && findById(availableTiers(), raw.g)) { sel.program = raw.g; }
      if (raw.r && findById(availableRoutes(), raw.r)) { sel.route = raw.r; }
      if (isFinite(price)) { setPrice(price); }
    }

    /* ---- the split bar: you keep, then every published fee ---- */
    function renderSplit(res, price, key) {
      var bar = document.getElementById("out-split");
      if (!bar) { return; }
      bar.innerHTML = "";
      if (!res) { bar.setAttribute("aria-label", ""); return; }
      var segs = [{role: "keep", pct: Math.max(0, 100 - res.total), label: "You keep"}];
      res.components.forEach(function (c) {
        if (!isMissing(c)) { segs.push({role: "fee", pct: c.pct, label: c.name}); }
      });
      var widths = roundWidths(segs.map(function (s) { return s.pct; }));
      var parts = [];
      segs.forEach(function (s, i) {
        var cls = "seg " + s.role + ((s.role === "keep" && !res.exact) ? " est" : "");
        var span = el("span", {"class": cls, "data-w": widths[i].toFixed(1)});
        span.style.width = widths[i].toFixed(1) + "%";
        if (widths[i] >= 12) {
          var b = el("b");
          b.textContent = (s.role === "keep") ? "You keep " + pct(widths[i]) : pct(s.pct);
          span.appendChild(b);
        }
        bar.appendChild(span);
        if (s.role === "keep") {
          parts.push("you keep " + (res.exact ? "" : "at most ") + pct(widths[i]));
        } else {
          parts.push(s.label + " " + pct(s.pct));
        }
      });
      res.components.forEach(function (c) {
        if (isMissing(c)) { parts.push(c.name + " not published"); }
      });
      bar.setAttribute("data-price", price.toFixed(2));
      if (key) { bar.setAttribute("data-scenario", key); }
      bar.setAttribute("aria-label", "Share of a " + money(price) + " sale: " +
                       parts.join("; ") + ", checked " + APPFEE.checked + ".");
    }

    /* ---- the summary a reader can paste into a chat or a forum ---- */
    function summaryText(res) {
      var m = marketData();
      var route = findById(APPFEE.routes[sel.store], sel.route);
      var program = findById(storeData().programs, sel.program);
      var install = sel.store === "google" ? findById(APPFEE.stores.google.installs, sel.install) : null;
      var lines = [];
      lines.push((APPFEE.site || "StoreCut") + " — " + storeData().name + ", " + m.name);
      lines.push(money(res.price) + " sale → " + (res.exact ? "" : "at most ") + money(res.net) +
                 " kept (total take " + pct(res.total) + ")");
      res.components.forEach(function (c) {
        lines.push("  " + c.name + ": " + (isMissing(c) ? "not published" : pct(c.pct)));
      });
      lines.push([program ? program.label : "", route ? route.label : "",
                  install ? install.label : ""].filter(function (x) { return x; }).join(" · "));
      lines.push("Rates read " + APPFEE.checked + " · " + shareUrl());
      return lines.join("\n");
    }

    function buildActions() {
      var box = document.getElementById("calc-actions");
      if (!box || box.getAttribute("data-ready") === "1") { return; }
      box.setAttribute("data-ready", "1");
      var status = el("span", {"class": "status", "aria-live": "polite"});
      var linkBtn = el("button", {type: "button"});
      linkBtn.textContent = "Copy share link";
      var sumBtn = el("button", {type: "button"});
      sumBtn.textContent = "Copy calculation";

      function done(ok, what) {
        status.textContent = ok ? (what + " copied") : "Copy blocked — select the text and copy it";
      }
      linkBtn.addEventListener("click", function () {
        copyText(shareUrl(), function (ok) { done(ok, "Link"); });
      });
      sumBtn.addEventListener("click", function () {
        var res = compute(keyOf(sel), num(priceInput.value, 0));
        if (!res) { return; }
        copyText(summaryText(res), function (ok) { done(ok, "Calculation"); });
      });
      box.appendChild(linkBtn);
      box.appendChild(sumBtn);
      box.appendChild(status);
    }

    /* ---- scenario presets: one tap sets store, market, route and price ---- */
    function presetButtons() {
      var box = document.getElementById("f-presets"), out = [], i, node;
      if (!box) { return out; }
      for (i = 0; i < box.children.length; i++) {
        node = box.children[i];
        if (node.getAttribute && node.getAttribute("data-preset")) { out.push(node); }
      }
      return out;
    }

    function findPreset(id) {
      var list = APPFEE.presets || [], i;
      for (i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
      return null;
    }

    function matchesPreset(p) {
      if (p.store !== sel.store || p.market !== sel.market || p.product !== sel.product ||
          p.route !== sel.route || p.program !== sel.program) { return false; }
      if (p.store === "google" && (p.install !== sel.install || p.state !== sel.state)) { return false; }
      return Math.abs(p.price - num(priceInput.value, -1)) < 0.005;
    }

    function syncPresets() {
      presetButtons().forEach(function (b) {
        var p = findPreset(b.getAttribute("data-preset"));
        b.setAttribute("aria-pressed", (p && matchesPreset(p)) ? "true" : "false");
      });
    }

    function applyPreset(id) {
      var p = findPreset(id);
      if (!p) { return; }
      sel.store = p.store;
      sel.market = p.market;
      sel.product = p.product;
      sel.route = p.route;
      sel.program = p.program;
      if (p.store === "google") {
        sel.install = p.install;
        sel.state = p.state;
      }
      setPrice(p.price);
      applyAll();
    }

    function bindPresets() {
      var box = document.getElementById("f-presets");
      if (!box || box.getAttribute("data-ready") === "1") { return; }
      box.setAttribute("data-ready", "1");
      presetButtons().forEach(function (b) { b.disabled = false; });
      box.addEventListener("click", function (event) {
        var node = event.target;
        while (node && node !== box &&
               !(node.getAttribute && node.getAttribute("data-preset"))) { node = node.parentNode; }
        if (!node || node === box) { return; }
        applyPreset(node.getAttribute("data-preset"));
      });
    }

    function render() {
      var price = num(priceInput.value, 0);
      var key = keyOf(sel);
      var res = compute(key, price);
      var m = marketData();
      var storeName = storeData().name;
      var route = findById(APPFEE.routes[sel.store], sel.route);

      sel.price = price;

      if (!res) {
        setText("out-net", "-");
        setText("out-take", "-");
        setText("out-store", "-");
        renderSplit(null, price, null);
        writeState();
        syncPresets();
        return;
      }

      setText("out-net", (!res.exact && res.total === 0) ? "not published"
        : (res.exact ? "" : "\u2264 ") + money(res.net));
      setText("out-sub", "of " + money(price) + " in " + m.name + ", " + storeName);
      setText("out-take", pct(res.total));
      setText("out-store", money(Math.max(price - res.net, 0)));

      renderSplit(res, price, key);

      var list = document.getElementById("out-lines");
      if (list) {
        list.innerHTML = "";
        res.components.forEach(function (c) {
          var li = el("li");
          var name = el("span");
          name.textContent = c.name;
          var value = el("strong");
          value.textContent = isMissing(c) ? "not published" : pct(c.pct);
          if (isMissing(c)) { value.className = "unknown"; }
          li.appendChild(name);
          li.appendChild(value);
          list.appendChild(li);
        });
        var totalLi = el("li");
        var totalName = el("span");
        totalName.textContent = "You keep";
        var totalValue = el("strong");
        totalValue.textContent = (!res.exact && res.total === 0) ? "not published"
          : (res.exact ? "" : "\u2264 ") + money(res.net);
        totalLi.appendChild(totalName);
        totalLi.appendChild(totalValue);
        list.appendChild(totalLi);
      }

      var verdict = document.getElementById("verdict");
      if (verdict) {
        if (res.exact) {
          verdict.className = "verdict info";
          verdict.textContent = "Every rate on this route is published, so this net is exact. "
            + "Checked " + APPFEE.checked + ".";
        } else {
          verdict.className = "verdict warn";
          verdict.textContent = "One fee on this route is not published: " + res.unknown.join(", ")
            + ". The net above is a maximum \u2014 the real payout is lower by that fee.";
        }
      }

      var caveat = document.getElementById("out-caveat");
      if (caveat) {
        caveat.textContent = res.caveat || "";
        caveat.style.display = res.caveat ? "" : "none";
      }

      if (route && routeSel.value !== sel.route) { routeSel.value = sel.route; }
      syncPriceChips();
      writeState();
      syncPresets();
    }

    function applyAll() {
      storeOptions();
      toggleGoogleOnly();
      marketOptions();
      productOptions();
      installOptions();
      tierOptions();
      routeOptions();
      render();
    }

    /* ---- events, all through listeners: no onclick anywhere ---- */
    storeSel.addEventListener("change", function () {
      sel.store = storeSel.value;
      sel.market = storeData().markets[0].slug;
      sel.product = storeData().products[0].id;
      sel.route = "";
      sel.program = "standard";
      sel.install = "new";
      sel.state = sel.store === "google"
        ? (marketData().status === "scheduled" ? "before" : "after")
        : "current";
      applyAll();
    });

    marketSel.addEventListener("change", function () {
      sel.market = marketSel.value;
      if (sel.store === "google") { sel.state = sel.state || "after"; }
      tierOptions();
      routeOptions();
      render();
    });

    productSel.addEventListener("change", function () {
      sel.product = productSel.value;
      routeOptions();
      render();
    });

    routeSel.addEventListener("change", function () {
      sel.route = routeSel.value;
      render();
    });

    tierSel.addEventListener("change", function () {
      sel.program = tierSel.value;
      render();
    });

    installSel.addEventListener("change", function () {
      sel.install = installSel.value;
      render();
    });

    stateSel.addEventListener("change", function () {
      sel.state = stateSel.value;
      tierOptions();
      routeOptions();
      render();
    });

    priceInput.addEventListener("input", function () {
      sel.price = num(priceInput.value, 0);
      render();
    });

    chips.addEventListener("click", function (event) {
      var target = event.target;
      if (target && target.getAttribute && target.getAttribute("data-price") !== null) {
        setPrice(target.getAttribute("data-price"));
        render();
      }
    });

    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("hashchange", function () {
        var raw = readState();
        if (!hasState(raw)) { return; }
        applyIncoming(raw);
        applyAll();
      });
    }

    /* first paint */
    bindPresets();
    buildActions();
    applyIncoming(readState());
    sel.market = marketData().slug;
    applyAll();
  }

  /* ------------------------------------------------------------- citation */
  /* "Cite this page" boxes are static HTML so a crawler and a reader without
     JavaScript both get the Markdown line. Only the copy button is added here,
     which is why a Blogger fragment never carries a dead control. */
  function initCite() {
    var boxes, i;
    if (!document.querySelectorAll) { return; }
    boxes = document.querySelectorAll(".cite");
    for (i = 0; i < boxes.length; i++) { buildCite(boxes[i]); }
  }

  function buildCite(box) {
    var textNode = box.querySelector ? box.querySelector(".cite-text") : null;
    var actions = box.querySelector ? box.querySelector(".cite-actions") : null;
    var btn, status;
    if (!textNode || !actions || actions.getAttribute("data-ready") === "1") { return; }
    actions.setAttribute("data-ready", "1");
    btn = el("button", {"type": "button"});
    btn.textContent = "Copy citation";
    status = el("span", {"class": "status", "aria-live": "polite"});
    btn.addEventListener("click", function () {
      var text = textNode.textContent || textNode.innerText || "";
      copyText(text.replace(/\u00a0/g, " "), function (ok) {
        status.textContent = ok ? "Citation copied"
                                : "Copy blocked \u2014 select the text and copy it";
      });
    });
    actions.appendChild(btn);
    actions.appendChild(status);
  }

  if (typeof document !== "undefined" && document.getElementById) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { init(); initCite(); });
    } else {
      init();
      initCite();
    }
  }
  if (typeof window !== "undefined") { window.AppFeeInit = init; }
})();
