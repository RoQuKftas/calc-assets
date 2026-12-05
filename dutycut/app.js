/* DutyCut — the calculator. Runs entirely in the browser: no network calls, no
   storage, no third parties. The rules are embedded at build time from rules.py, so
   the page and the script cannot drift apart.

   Everything is bound through data attributes; there is no inline handler in any
   page, which is what lets the same markup be pasted into Blogger's HTML view
   without its editor breaking the script. A page may carry more than one
   calculator; each binds itself and marks itself bound.

   The state of the calculator lives in the URL fragment (#dest=us&val=45&...),
   which is never sent to a server and so cannot affect the canonical URL or an
   index entry. The panel carries a copy button for that link and a second one for
   a plain-text calculation summary; the landed-cost bar is drawn at build time and
   redrawn here whenever a value changes. */

(function () {
  "use strict";

  var DUTYCUT = /*__DATA__*/null;

  /* ------------------------------------------------------------------ maths */
  function num(v, fallback) {
    var n = parseFloat(v);
    return isFinite(n) ? n : fallback;
  }

  function destination(id) {
    var list = (DUTYCUT && DUTYCUT.destinations) || [], i;
    for (i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return list[0] || null;
  }

  function tiersFor(dest, origin) {
    if (origin && dest.origin_tiers && dest.origin_tiers[origin]) {
      return dest.origin_tiers[origin];
    }
    return dest.tiers;
  }

  function tierFor(tiers, value) {
    var i;
    for (i = 0; i < tiers.length; i++) {
      if (tiers[i].max === null || tiers[i].max === undefined || value <= tiers[i].max + 1e-9) {
        return tiers[i];
      }
    }
    return tiers[tiers.length - 1];
  }

  function defaultRate(dest, origin, field) {
    var i;
    if (field === "extra") {
      for (i = 0; i < (dest.origins || []).length; i++) {
        if (dest.origins[i].id === origin) { return dest.origins[i].rate; }
      }
      return 0;
    }
    return (dest.defaults && dest.defaults[field] !== undefined) ? dest.defaults[field] : 0;
  }

  function compute(dest, value, freight, items, origin, product, extra) {
    var tiers, tier, factor, declared, dutiable, thrval, thrbasis, duty = 0, tax = 0, base, rate, spec, tspec;
    var rate2;
    origin = origin || dest.default_origin;
    if (product === null || product === undefined) { product = defaultRate(dest, origin, "product"); }
    if (extra === null || extra === undefined) { extra = defaultRate(dest, origin, "extra"); }

    tiers = tiersFor(dest, origin);
    factor = dest.value_factor || 1;
    declared = value * factor;
    dutiable = declared + (dest.basis === "cif" ? freight : 0);
    thrbasis = dest.threshold_basis || dest.basis;
    thrval = declared + (thrbasis === "cif" ? freight : 0);
    tier = tierFor(tiers, thrval);

    spec = tier.duty;
    if (spec.kind === "none") {
      duty = 0;
    } else if (spec.kind === "per_item") {
      duty = spec.amount * items;
    } else if (spec.kind === "rate") {
      rate2 = (spec.field === "product") ? product : (spec.rate || 0);
      duty = dutiable * rate2 / 100;
    } else if (spec.kind === "sum_rates") {
      duty = dutiable * (product + extra) / 100;
    } else if (spec.kind === "progressive") {
      duty = Math.max(dutiable * spec.rate / 100 - (spec.deduction || 0), 0);
    } else if (spec.kind === "global") {
      duty = dutiable * spec.rate / 100;
    }

    tspec = tier.tax;
    if (tspec.kind === "rate") {
      base = dutiable + (tspec.include_duty ? duty : 0);
      if (dest.tax_includes_freight && dest.basis !== "cif") { base += freight; }
      rate = (tspec.rate === null || tspec.rate === undefined) ? (dest.tax_rate || 0) : tspec.rate;
      tax = base * rate / 100 * (tspec.base_factor === undefined ? 1 : tspec.base_factor);
    } else if (tspec.kind === "icms") {
      base = dutiable + duty;
      rate = tspec.rate / 100;
      tax = base / (1 - rate) * rate;
    }

    return {
      dest: dest, value: value, freight: freight, items: items, origin: origin,
      product: product, extra: extra, declared: declared, dutiable: dutiable,
      threshold_value: thrval, tier: tier, duty: duty, tax: tax,
      gov: dest.gov ? dest.gov.amount : 0,
      carrier: dest.carrier ? Math.max(dest.carrier.min,
                                       (duty + tax) * dest.carrier.pct / 100) : null
    };
  }

  function money(n, symbol, dec) {
    if (!isFinite(n)) { return "-"; }
    var negative = n < 0, parts, whole, out = "", count = 0, i;
    dec = (dec === undefined || dec === null) ? 2 : dec;
    n = Math.abs(n);
    parts = n.toFixed(dec).split(".");
    whole = parts[0];
    for (i = whole.length - 1; i >= 0; i--) {
      out = whole.charAt(i) + out;
      count += 1;
      if (count % 3 === 0 && i > 0) { out = "," + out; }
    }
    return (negative ? "-" : "") + (symbol || "$") + out +
           (parts.length > 1 ? "." + parts[1] : "");
  }

  function pct(n) {
    if (!isFinite(n)) { return "-"; }
    var text = n.toFixed(2);
    if (text.indexOf(".") !== -1) { text = text.replace(/0+$/, "").replace(/\.$/, ""); }
    return text + "%";
  }

  var API = {compute: compute, money: money, pct: pct, destination: destination,
             data: function () { return DUTYCUT; }};
  if (typeof window !== "undefined") { window.DutyCutMath = API; }

  /* ------------------------------------------------------------ url state */
  /* The fragment, not the query string: a fragment never reaches the server,
     so it cannot leak into a canonical URL, a redirect or Blogger's ?m=1. */
  function readState() {
    var hash = "", parts, i, kv, out = {};
    if (typeof window !== "undefined" && window.location &&
        typeof window.location.hash === "string") {
      hash = window.location.hash.replace(/^#/, "");
    }
    if (!hash) { return out; }
    parts = hash.split("&");
    for (i = 0; i < parts.length; i++) {
      kv = parts[i].split("=");
      if (kv.length === 2 && kv[0]) {
        try { out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1]); }
        catch (e) { out[kv[0]] = kv[1]; }
      }
    }
    return out;
  }

  function stateQuery(sel) {
    var q = ["dest=" + encodeURIComponent(sel.dest),
             "val=" + encodeURIComponent((Math.round(sel.value * 100) / 100).toFixed(2)),
             "fr=" + encodeURIComponent((Math.round(sel.freight * 100) / 100).toFixed(2)),
             "items=" + encodeURIComponent(String(sel.items)),
             "ch=" + encodeURIComponent(sel.channel)];
    if (sel.origin) { q.push("origin=" + encodeURIComponent(sel.origin)); }
    if (sel.product !== null && sel.product !== undefined) {
      q.push("prod=" + encodeURIComponent(String(sel.product)));
    }
    if (sel.extra !== null && sel.extra !== undefined) {
      q.push("extra=" + encodeURIComponent(String(sel.extra)));
    }
    return q.join("&");
  }

  function pageHref() {
    if (typeof window !== "undefined" && window.location &&
        typeof window.location.href === "string") {
      return window.location.href.split("#")[0];
    }
    return "";
  }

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

  function span(text, cls) {
    var node = el("span", cls ? {"class": cls} : null);
    node.textContent = text;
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

  function byId(list, id) {
    var i;
    for (i = 0; i < (list || []).length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  function clear(node) {
    while (node && node.firstChild) { node.removeChild(node.firstChild); }
  }

  /* ------------------------------------------------------------- clipboard */
  function copyFallback(text, done) {
    if (typeof document === "undefined" || !document.body || !document.createElement) {
      if (done) { done(false); }
      return;
    }
    var area = document.createElement("textarea"), ok = false;
    area.value = text;
    area.setAttribute("readonly", "readonly");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    if (area.select) { area.select(); }
    try {
      ok = !!(document.execCommand && document.execCommand("copy"));
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    if (done) { done(ok); }
  }

  function copyText(text, done) {
    if (typeof navigator !== "undefined" && navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function") {
      try {
        var promise = navigator.clipboard.writeText(text);
        if (promise && typeof promise.then === "function") {
          promise.then(function () { if (done) { done(true); } },
                       function () { copyFallback(text, done); });
        } else {
          if (done) { done(true); }
        }
        return;
      } catch (e) { /* fall through to the textarea route */ }
    }
    copyFallback(text, done);
  }

  /* A button that reports what it did, then goes back to what it said. */
  function flash(button, label) {
    var original = button.getAttribute("data-label") || button.textContent;
    button.setAttribute("data-label", original);
    return function (ok) {
      button.textContent = ok ? label : "Copy failed";
      if (typeof setTimeout === "function") {
        setTimeout(function () { button.textContent = original; }, 1600);
      }
    };
  }

  /* ------------------------------------------------------------ cite block */
  /* The citation is in the HTML already; this only adds the button, so a reader
     without JavaScript still sees the text to copy by hand. */
  function bindCite(block) {
    if (!block || block.getAttribute("data-cite-bound") === "1") { return; }
    if (typeof block.querySelector !== "function") { return; }
    var pre = block.querySelector("[data-cite-text]");
    var box = block.querySelector("[data-cite-actions]");
    if (!pre || !box) { return; }
    block.setAttribute("data-cite-bound", "1");
    box.removeAttribute("hidden");
    var btn = el("button", { type: "button", "class": "copy-btn" });
    btn.textContent = "Copy citation";
    btn.addEventListener("click", function () {
      copyText(pre.textContent || "", flash(btn, "Copied"));
    });
    box.appendChild(btn);
  }

  /* -------------------------------------------------------------------- bind */
  function bind(root) {
    if (!DUTYCUT || !root) { return; }
    if (root.getAttribute("data-bound") === "1") { return; }
    root.setAttribute("data-bound", "1");

    var fields = find(root, "data-fields", "form");
    if (!fields) { return; }

    var start = destination(root.getAttribute("data-dest")) || DUTYCUT.destinations[0];
    var state = {
      dest: start.id,
      value: num(root.getAttribute("data-value"), 100),
      freight: num(root.getAttribute("data-freight"), 0),
      items: Math.max(num(root.getAttribute("data-items"), 1), 1),
      origin: root.getAttribute("data-origin") || start.default_origin || "",
      channel: root.getAttribute("data-channel") || "express",
      product: null,
      extra: null,
      preset: null
    };
    var touched = false;
    var lastHash = "";

    function dest() { return destination(state.dest); }

    function originValid(d, id) {
      var i;
      for (i = 0; i < (d.origins || []).length; i++) {
        if (d.origins[i].id === id) { return true; }
      }
      return false;
    }

    function originLabel(d) {
      var i;
      for (i = 0; i < (d.origins || []).length; i++) {
        if (d.origins[i].id === state.origin) { return d.origins[i].label; }
      }
      return "";
    }

    /* Read a shared link. Every value is checked against the embedded rules: a
       hand-edited fragment can set a state the form can show, never one it cannot. */
    function resume() {
      var q = readState(), d, n, i, ok = false;
      if (q.dest && byId(DUTYCUT.destinations, q.dest)) {
        state.dest = q.dest;
        ok = true;
      }
      d = dest();
      if (Object.prototype.hasOwnProperty.call(q, "val")) {
        n = parseFloat(q.val);
        if (isFinite(n) && n >= 0) { state.value = n; ok = true; }
      }
      if (Object.prototype.hasOwnProperty.call(q, "fr")) {
        n = parseFloat(q.fr);
        if (isFinite(n) && n >= 0) { state.freight = n; ok = true; }
      }
      if (Object.prototype.hasOwnProperty.call(q, "items")) {
        n = parseInt(q.items, 10);
        if (isFinite(n) && n >= 1) { state.items = n; ok = true; }
      }
      if (q.origin && (d.origins || []).length) {
        for (i = 0; i < d.origins.length; i++) {
          if (d.origins[i].id === q.origin) { state.origin = q.origin; ok = true; }
        }
      }
      if (!(d.origins || []).length) {
        state.origin = "";
      } else if (!originValid(d, state.origin)) {
        state.origin = d.default_origin || (d.origins[0] ? d.origins[0].id : "");
      }
      if (q.ch === "postal" || q.ch === "express") {
        state.channel = q.ch;
        ok = true;
      }
      if (Object.prototype.hasOwnProperty.call(q, "prod")) {
        n = parseFloat(q.prod);
        if (isFinite(n) && n >= 0) { state.product = n; ok = true; }
      }
      if (Object.prototype.hasOwnProperty.call(q, "extra")) {
        n = parseFloat(q.extra);
        if (isFinite(n) && n >= 0) { state.extra = n; ok = true; }
      }
      return ok;
    }

    function writeHash() {
      var q = "#" + stateQuery(state);
      if (q === lastHash) { return q; }
      lastHash = q;
      if (typeof window !== "undefined") {
        window.DutyCutHash = q;
        if (window.history && typeof window.history.replaceState === "function" &&
            window.location) {
          try { window.history.replaceState(null, "", q); } catch (e) { /* ignore */ }
        }
      }
      return q;
    }

    function shareHref() {
      return pageHref() + "#" + stateQuery(state);
    }

    function field(labelText, control, full) {
      var box = el("div", { "class": "field" + (full ? " full" : "") });
      var label = el("label");
      label.textContent = labelText;
      box.appendChild(label);
      box.appendChild(control);
      return box;
    }

    function select(options, value, label) {
      var s = el("select", { "aria-label": label }), i, opt, chosen = value;
      for (i = 0; i < options.length; i++) {
        opt = document.createElement("option");
        opt.value = options[i].id;
        opt.textContent = options[i].label;
        s.appendChild(opt);
      }
      s.value = chosen;
      if (s.value !== chosen) { s.value = options.length ? options[0].id : ""; }
      return s;
    }

    /* ---- build the form for the current destination ---- */
    var els = {};

    function buildForm() {
      var d = dest(), grid, list, i;
      clear(fields);
      grid = el("div", { "class": "field-grid" });

      list = [];
      for (i = 0; i < DUTYCUT.destinations.length; i++) {
        list.push({ id: DUTYCUT.destinations[i].id, label: DUTYCUT.destinations[i].name });
      }
      els.dest = select(list, state.dest, "Destination");
      grid.appendChild(field("Destination", els.dest));

      if (d.origins && d.origins.length) {
        els.origin = select(d.origins.map(function (o) { return { id: o.id, label: o.label }; }),
                            state.origin, "Origin");
        grid.appendChild(field("Where the goods were made", els.origin));
      } else {
        els.origin = null;
      }

      els.value = el("input", { type: "number", step: "1", min: "0", inputmode: "decimal",
                                "aria-label": "Goods value" });
      els.value.value = String(state.value);
      grid.appendChild(field("Goods value (" + d.currency + ")", els.value));

      if (d.fields.indexOf("freight") !== -1) {
        els.freight = el("input", { type: "number", step: "1", min: "0", inputmode: "decimal",
                                    "aria-label": "Freight and insurance" });
        els.freight.value = String(state.freight);
        grid.appendChild(field("Freight and insurance (" + d.currency + ")", els.freight));
      } else {
        els.freight = null;
      }

      if (d.fields.indexOf("items") !== -1) {
        els.items = el("input", { type: "number", step: "1", min: "1", inputmode: "numeric",
                                  "aria-label": "Distinct items" });
        els.items.value = String(state.items);
        grid.appendChild(field("Distinct items in the parcel", els.items));
      } else {
        els.items = null;
      }

      if (d.fields.indexOf("product") !== -1) {
        els.product = el("input", { type: "number", step: "0.1", min: "0", inputmode: "decimal",
                                    "aria-label": "Tariff rate" });
        els.product.value = String(state.product === null ? defaultRate(d, state.origin, "product")
                                                          : state.product);
        grid.appendChild(field("Tariff rate on the goods (%)", els.product, true));
      } else {
        els.product = null;
      }

      if (d.fields.indexOf("extra") !== -1) {
        els.extra = el("input", { type: "number", step: "0.1", min: "0", inputmode: "decimal",
                                  "aria-label": "Additional tariff" });
        els.extra.value = String(state.extra === null ? defaultRate(d, state.origin, "extra")
                                                      : state.extra);
        grid.appendChild(field("Additional tariff (%) — Section 301 by origin", els.extra, true));
      } else {
        els.extra = null;
      }

      if (d.carrier) {
        els.channel = select([{ id: "express", label: "Courier (carrier advances the duty)" },
                              { id: "postal", label: "Postal (no carrier advance fee)" }],
                             state.channel, "Clearance");
        grid.appendChild(field("Clearance route", els.channel, true));
      } else {
        els.channel = null;
      }

      fields.appendChild(grid);

      var hint = el("p", { "class": "hint" });
      hint.textContent = d.carrier
        ? "The carrier fee is on the published US schedule: " + d.carrier.pct +
          "% of duty and tax, minimum " + money(d.carrier.min, d.symbol, d.dec) + "."
        : "No carrier advance fee is included: no published schedule was read for this " +
          "destination.";
      fields.appendChild(hint);

      bindEvents();
    }

    function readInto() {
      if (els.value) { state.value = num(els.value.value, 0); }
      if (els.freight) { state.freight = num(els.freight.value, 0); }
      if (els.items) { state.items = Math.max(num(els.items.value, 1), 1); }
      if (els.product) {
        state.product = els.product.value === "" ? null : num(els.product.value, 0);
      }
      if (els.extra) {
        state.extra = els.extra.value === "" ? null : num(els.extra.value, 0);
      }
    }

    /* ---- the landed-cost bar: goods, duty, tax, fees ---- */
    function landedParts(d, res, fee) {
      var parts = [{ key: "goods", label: "Goods", amount: state.value },
                   { key: "duty", label: "Duty", amount: res.duty }];
      if (res.tax > 0.0001) {
        parts.push({ key: "tax", label: d.tax_name, amount: res.tax });
      }
      if (res.gov) {
        parts.push({ key: "gov", label: d.gov ? d.gov.label : "Government fee",
                     amount: res.gov });
      }
      if (fee) { parts.push({ key: "carrier", label: "Carrier fee", amount: fee }); }
      return parts.filter(function (part) { return part.amount > 0.0001; });
    }

    function shares(parts) {
      var total = 0, i, out = [], sum = 0, big = 0, raw = [];
      for (i = 0; i < parts.length; i++) { total += parts[i].amount; }
      if (!(total > 0)) { return null; }
      for (i = 0; i < parts.length; i++) {
        raw.push(parts[i].amount / total * 100);
        out.push(Math.round((raw[i] + 1e-9) * 100) / 100);
        sum += out[i];
      }
      for (i = 1; i < raw.length; i++) { if (raw[i] > raw[big]) { big = i; } }
      out[big] = Math.round((out[big] + (100 - sum)) * 100) / 100;
      return out;
    }

    function drawSplit(d, res, fee) {
      var box = find(root, "data-out", "split");
      var legend = find(root, "data-out", "legend");
      if (!box) { return; }
      var parts = landedParts(d, res, fee), widths = shares(parts), i, seg, aria = [];
      clear(box);
      if (!widths) {
        seg = el("span", { "class": "seg goods" });
        seg.style.width = "100.00%";
        box.appendChild(seg);
        if (legend) {
          clear(legend);
          var empty = el("li");
          empty.appendChild(span("Nothing to break down yet"));
          legend.appendChild(empty);
        }
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", "Nothing to break down yet");
        return;
      }
      for (i = 0; i < parts.length; i++) {
        seg = el("span", { "class": "seg " + parts[i].key });
        seg.style.width = widths[i].toFixed(2) + "%";
        if (widths[i] >= 12) {
          var bold = el("b");
          bold.textContent = money(parts[i].amount, d.symbol, d.dec);
          seg.appendChild(bold);
        }
        box.appendChild(seg);
        aria.push(parts[i].label + " " + pct(widths[i]));
      }
      var landed = 0;
      for (i = 0; i < parts.length; i++) { landed += parts[i].amount; }
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", "Landed cost of " + money(landed, d.symbol, d.dec) +
                       ": " + aria.join(", "));
      if (legend) {
        clear(legend);
        for (i = 0; i < parts.length; i++) {
          var li = el("li"), swatch = el("i", { "class": "sw sw-" + parts[i].key,
                                                "aria-hidden": "true" });
          li.appendChild(swatch);
          li.appendChild(span(parts[i].label + " " + pct(widths[i])));
          legend.appendChild(li);
        }
      }
    }

    function render() {
      var d = dest();
      var res = compute(d, state.value, state.freight, state.items, state.origin,
                        state.product, state.extra);
      var fee = (d.carrier && state.channel === "express") ? res.carrier : null;
      var total = res.duty + res.tax + res.gov + (fee || 0);
      var share = state.value ? total / state.value * 100 : 0;
      var sym = d.symbol, dec = d.dec;

      setOut(root, "total", money(total, sym, dec));
      setOut(root, "duty", money(res.duty, sym, dec));
      setOut(root, "tax", (d.tax_rate === null || d.tax_rate === undefined)
        ? (res.tax ? money(res.tax, sym, dec) : "none") : money(res.tax, sym, dec));
      setOut(root, "effective", pct(share));
      setOut(root, "band", res.tier.label);
      setOut(root, "sub", money(state.value, sym, dec) + " of goods" +
             (state.freight ? ", " + money(state.freight, sym, dec) + " of freight" : "") +
             " on " + d.name);

      drawSplit(d, res, fee);
      markPresets();

      var list = find(root, "data-out", "lines");
      if (list) {
        clear(list);
        var rows = [["Customs value used", money(res.dutiable, sym, dec)],
                    ["Duty", money(res.duty, sym, dec)]];
        if (d.tax_rate !== null && d.tax_rate !== undefined) {
          rows.push([d.tax_name, money(res.tax, sym, dec)]);
        }
        if (res.gov) { rows.push([d.gov.label, money(res.gov, sym, dec)]); }
        if (fee !== null) { rows.push(["Carrier advance fee", money(fee, sym, dec)]); }
        rows.push(["Charges beyond the goods", money(total, sym, dec)]);
        var i, li, name, val;
        for (i = 0; i < rows.length; i++) {
          li = el("li");
          name = el("span");
          name.textContent = rows[i][0];
          val = el("strong");
          val.textContent = rows[i][1];
          li.appendChild(name);
          li.appendChild(val);
          list.appendChild(li);
        }
      }

      var verdict = find(root, "data-out", "verdict");
      if (verdict) {
        if (d.state === "in force") {
          verdict.className = "verdict info";
          verdict.textContent = d.threshold + " is in force in " + d.name + ".";
        } else {
          verdict.className = "verdict warn";
          verdict.textContent = d.threshold.replace(" \u2014 abolished", "")
            .replace(" \u2014 suspended", "") + " is " +
            (d.state === "suspended" ? "suspended" : "abolished") + " in " + d.name +
            ". There is no value below which duty disappears.";
        }
      }

      if (touched) { writeHash(); }
    }

    /* ---- the plain-text summary the copy button puts on the clipboard ---- */
    function summary() {
      var d = dest();
      var res = compute(d, state.value, state.freight, state.items, state.origin,
                        state.product, state.extra);
      var fee = (d.carrier && state.channel === "express") ? res.carrier : null;
      var total = res.duty + res.tax + res.gov + (fee || 0);
      var share = state.value ? total / state.value * 100 : 0;
      var sym = d.symbol, dec = d.dec, label = originLabel(d), lines = [];
      lines.push("DutyCut \u2014 " + d.name + (label ? " (goods from " + label + ")" : ""));
      lines.push(money(state.value, sym, dec) + " of goods" +
                 (state.freight ? " plus " + money(state.freight, sym, dec) + " of freight" : "") +
                 " \u2192 " + money(total, sym, dec) + " paid beyond the goods (" + pct(share) +
                 " of the goods value)");
      lines.push("  Duty: " + money(res.duty, sym, dec));
      if (d.tax_rate !== null && d.tax_rate !== undefined) {
        lines.push("  " + d.tax_name + ": " + money(res.tax, sym, dec));
      }
      if (res.gov) {
        lines.push("  " + (d.gov ? d.gov.label : "Government fee") + ": " +
                   money(res.gov, sym, dec));
      }
      if (fee !== null) { lines.push("  Carrier advance fee: " + money(fee, sym, dec)); }
      lines.push("Rates read " + DUTYCUT.checked +
                 (d.carrier && state.channel === "postal"
                   ? " \u00b7 postal clearance, no carrier advance fee" : ""));
      lines.push(shareHref());
      return lines.join("\n");
    }

    function buildActions() {
      var box = find(root, "data-out", "actions");
      if (!box || box.getAttribute("data-built") === "1") { return; }
      box.setAttribute("data-built", "1");
      var share = el("button", { type: "button", "class": "copy-btn" });
      share.textContent = "Copy share link";
      share.addEventListener("click", function () {
        touched = true;
        writeHash();
        copyText(shareHref(), flash(share, "Link copied"));
      });
      var calc = el("button", { type: "button", "class": "copy-btn" });
      calc.textContent = "Copy calculation";
      calc.addEventListener("click", function () {
        copyText(summary(), flash(calc, "Copied"));
      });
      box.appendChild(share);
      box.appendChild(calc);
    }

    /* ---- scenario presets ---- */
    function markPresets() {
      var box = find(root, "data-out", "presets"), nodes = [], i;
      if (!box) { return; }
      walk(box, function (n) {
        if (n.getAttribute && n.getAttribute("data-preset")) { nodes.push(n); }
      });
      for (i = 0; i < nodes.length; i++) {
        nodes[i].setAttribute("aria-pressed",
          nodes[i].getAttribute("data-preset") === state.preset ? "true" : "false");
      }
    }

    function applyPreset(id) {
      var list = DUTYCUT.presets || [], p = null, i, d;
      for (i = 0; i < list.length; i++) { if (list[i].id === id) { p = list[i]; } }
      if (!p || !byId(DUTYCUT.destinations, p.dest)) { return; }
      state.dest = p.dest;
      state.value = p.value;
      state.freight = p.freight;
      state.items = p.items;
      state.channel = p.channel === "postal" ? "postal" : "express";
      state.product = null;
      state.extra = null;
      d = dest();
      if ((d.origins || []).length) {
        state.origin = originValid(d, p.origin) ? p.origin
                                                : (d.default_origin || d.origins[0].id);
      } else {
        state.origin = "";
      }
      state.preset = id;
      touched = true;
      buildForm();
      render();
    }

    function bindPresets() {
      var box = find(root, "data-out", "presets"), nodes = [], i;
      if (!box) { return; }
      box.removeAttribute("hidden");
      walk(box, function (n) {
        if (n.getAttribute && n.getAttribute("data-preset") &&
            n.getAttribute("data-bound") !== "1") {
          nodes.push(n);
        }
      });
      for (i = 0; i < nodes.length; i++) {
        (function (button) {
          button.setAttribute("data-bound", "1");
          button.addEventListener("click", function () {
            applyPreset(button.getAttribute("data-preset"));
          });
        })(nodes[i]);
      }
    }

    function bindEvents() {
      if (els.dest) {
        els.dest.addEventListener("change", function () {
          touched = true;
          state.preset = null;
          state.dest = els.dest.value;
          var d = dest();
          state.origin = d.default_origin || "";
          state.product = null;
          state.extra = null;
          state.channel = "express";
          buildForm();
          render();
        });
      }
      if (els.origin) {
        els.origin.addEventListener("change", function () {
          touched = true;
          state.preset = null;
          state.origin = els.origin.value;
          state.product = null;
          state.extra = null;
          if (els.product) { els.product.value = String(defaultRate(dest(), state.origin, "product")); }
          if (els.extra) { els.extra.value = String(defaultRate(dest(), state.origin, "extra")); }
          render();
        });
      }
      if (els.value) {
        els.value.addEventListener("input", function () {
          touched = true; state.preset = null; readInto(); render();
        });
      }
      if (els.freight) {
        els.freight.addEventListener("input", function () {
          touched = true; state.preset = null; readInto(); render();
        });
      }
      if (els.items) {
        els.items.addEventListener("input", function () {
          touched = true; state.preset = null; readInto(); render();
        });
      }
      if (els.product) {
        els.product.addEventListener("input", function () {
          touched = true; state.preset = null; readInto(); render();
        });
      }
      if (els.extra) {
        els.extra.addEventListener("input", function () {
          touched = true; state.preset = null; readInto(); render();
        });
      }
      if (els.channel) {
        els.channel.addEventListener("change", function () {
          touched = true;
          state.preset = null;
          state.channel = els.channel.value;
          render();
        });
      }
    }

    touched = resume();
    buildForm();
    bindPresets();
    buildActions();
    render();
  }

  function init() {
    if (!DUTYCUT || typeof document === "undefined") { return; }
    var roots = document.querySelectorAll ? document.querySelectorAll("[data-calc]") : [];
    var i;
    for (i = 0; i < roots.length; i++) { bind(roots[i]); }
    var cites = document.querySelectorAll ? document.querySelectorAll("[data-cite]") : [];
    for (i = 0; i < cites.length; i++) { bindCite(cites[i]); }
  }

  if (typeof document !== "undefined" && document.getElementById) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
  if (typeof window !== "undefined") { window.DutyCutInit = init; }
})();
