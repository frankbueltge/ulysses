/* Cannot Be Ruled Out, state 2, with the check of 1 December — the sealed file. Nine files of the case, held by the sender or by a receiver, on a
   time line of 2026, and eight keys: press one to see what it opens, under which law and how long after. Drawn from
   data/sealed.js. No library. */
(function () {
  "use strict";
  var S = window.SEALED;
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function day(iso) { var p = iso.split("-"); return (+p[2]) + " " + MON[+p[1] - 1]; }
  function dnum(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5; }
  var DOOR = { sender: "by its sender", outsiders: "by outsiders", "public body": "by a public body", court: "by a court filing", receiver: "by its receiver" };
  var KEY = {}; S.keys.forEach(function (k) { KEY[k.id] = k; });
  var FILE = {}; S.files.forEach(function (f) { FILE[f.id] = f; });

  /* what the chip at the end of a row says, under a key (the checker computes the same) */
  function chip(keyId, f) {
    if (keyId === "now") {
      if (!f.openings.length) return "nothing open";
      var c = f.openings.filter(function (o) { return o.what !== "existence"; })[0];
      var o = c || f.openings[0];
      return (o.what === "existence" ? "existence only" : o.what) + " · " + day(o.date) + " · " + DOOR[o.door];
    }
    var e = KEY[keyId].effects[f.id];
    if (e.state === "opened") return "opened · " + day(e.date) + " · " + e.what;
    if (e.state === "could") return "could · " + e.when;
    if (e.state === "shut") return "shut · " + (e.when === "never" ? "no end named" : e.when);
    return "—";
  }
  window.SEALED_CHIP = chip;

  /* ---------- the keys ---------- */
  var ASK = document.getElementById("keys");
  var SAY = document.getElementById("keysay");
  var cur = "now";
  var btns = [];
  [{ id: "now", name: "As it stands, 1 December" }].concat(S.keys).forEach(function (k) {
    var b = h("button", null, k.name);
    b.type = "button";
    b.setAttribute("data-key", k.id);
    b.setAttribute("aria-pressed", k.id === "now" ? "true" : "false");
    b.addEventListener("click", function () { press(k.id); });
    ASK.appendChild(b);
    btns.push(b);
  });

  /* ---------- the figure ---------- */
  var svg = document.getElementById("file");
  var W = 1060, L = 250, AX = 735, CH = 752, T0 = dnum("2026-01-01"), T1 = dnum("2026-12-31"), NOW = "2026-12-01";
  function X(iso) { return L + (dnum(iso) - T0) / (T1 - T0) * (AX - L); }
  var ROW = 34;
  var bands = [
    { id: "sender", label: "WITH THE SENDER · inside the maker" },
    { id: "receiver", label: "WITH A RECEIVER" },
    { id: "contrast", label: "FOR COMPARISON · the nuclear regulator's log" }
  ];
  var y = 34, rows = [];
  bands.forEach(function (b) {
    rows.push({ band: b, y: y + 12 });
    y += 24;
    var fs = b.id === "contrast" ? [S.contrast] : S.files.filter(function (f) { return f.band === b.id; });
    fs.forEach(function (f) { rows.push({ file: f, y: y + 14 }); y += ROW; });
    y += 8;
  });
  var H = y + 26;
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  for (var m = 1; m <= 12; m++) {
    var iso = "2026-" + (m < 10 ? "0" : "") + m + "-01";
    el("line", { x1: X(iso), x2: X(iso), y1: 22, y2: H - 22, "class": "tick" }, svg);
    el("text", { x: X(iso) + 2, y: H - 8 }, svg, MON[m - 1].slice(0, 3));
  }
  el("line", { x1: X(S.harm), x2: X(S.harm), y1: 8, y2: H - 22, "class": "harm" }, svg);
  el("text", { x: X(S.harm) + 4, y: 14, "class": "acc" }, svg, "8 July · the harm");
  el("line", { x1: X(NOW), x2: X(NOW), y1: 22, y2: H - 22, "class": "nowline" }, svg);
  el("text", { x: X(NOW) - 3, y: 26, "text-anchor": "end" }, svg, "1 Dec");
  var headEl = el("text", { x: CH, y: 14, "class": "band" }, svg, "WHAT THE PUBLIC HAS");
  var keyHead = el("text", { x: CH, y: 26 }, svg, "as it stands, 1 December");
  var DET = document.getElementById("fdet");
  var LIST = document.getElementById("flist");
  var rowEls = {}, chipEls = {}, markEls = {};
  rows.forEach(function (r) {
    if (r.band) { el("text", { x: 0, y: r.y, "class": "band" }, svg, r.band.label); return; }
    var f = r.file, yy = r.y;
    var g = el("g", { "class": "frow", tabindex: "0", role: "button", "data-file": f.id, "aria-label": f.name + ", held by " + f.holder }, svg);
    el("rect", { x: 0, y: yy - 15, width: W, height: ROW - 2, "class": "hit" }, g);
    el("text", { x: 0, y: yy - 2, "class": "nm" }, g, f.name);
    el("text", { x: 0, y: yy + 10 }, g, f.holder.length > 40 ? f.holder.slice(0, 39) + "…" : f.holder);
    if (f.band === "contrast") {
      var c = f;
      el("line", { x1: X(c.posted), x2: X(c.retraction_posted), y1: yy, y2: yy, "class": "openspan" }, g);
      el("circle", { cx: X(c.notified), cy: yy, r: 4.5, "class": "made" }, g);
      el("circle", { cx: X(c.posted), cy: yy, r: 4.5, "class": "op d-receiver" }, g);
      el("circle", { cx: X(c.retracted), cy: yy, r: 4.5, "class": "made" }, g);
      el("circle", { cx: X(c.retraction_posted), cy: yy, r: 4.5, "class": "op d-receiver" }, g);
      el("text", { x: X(c.posted) + 10, y: yy - 6 }, g, "the doubt, in public, " + c.days_open_in_public + " days");
    } else {
      var first = f.openings.length ? f.openings.map(function (o) { return o.date; }).sort()[0] : null;
      var content = f.openings.filter(function (o) { return o.what === "content"; }).map(function (o) { return o.date; }).sort()[0];
      if (f.made) {
        var xm = X(f.made);
        el("line", { x1: xm, x2: first ? X(first) : X(NOW), y1: yy, y2: yy, "class": "shutspan" }, g);
        if (!content) el("line", { x1: first ? X(first) : xm, x2: X(NOW), y1: yy, y2: yy, "class": "stillshut" }, g);
        el("circle", { cx: xm, cy: yy, r: 4.5, "class": "made" + (f.bound !== "on" ? " approx" : "") }, g);
      } else {
        el("line", { x1: L, x2: X(NOW), y1: yy, y2: yy, "class": "stillshut" }, g);
      }
      markEls[f.id] = [];
      f.openings.forEach(function (o) {
        var x = X(o.date), cls = "op d-" + o.door.replace(" ", "-") + (o.what === "existence" ? " exist" : "");
        var mk = o.what === "allegation"
          ? el("path", { d: "M" + x + " " + (yy - 5.5) + "l5.5 5.5l-5.5 5.5l-5.5 -5.5z", "class": cls }, g)
          : el("circle", { cx: x, cy: yy, r: 4.5, "class": cls }, g);
        mk.setAttribute("data-open", o.date + "|" + o.door);
        markEls[f.id].push(mk);
        if (o.what === "existence") markEls[f.id].push(el("circle", { cx: x, cy: yy, r: 1.6, "class": "opin d-" + o.door.replace(" ", "-"), "data-of": o.date + "|" + o.door }, g));
      });
    }
    var ct = el("text", { x: CH, y: yy + 3.5, "class": "chiptx", "data-chip": f.id }, g, "");
    chipEls[f.id] = ct;
    rowEls[f.id] = g;
    g.addEventListener("click", function () { detail(f.id); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); detail(f.id); } });
  });

  function quote(pid, parent) {
    var p = S.passages[pid];
    var bq = h("blockquote");
    var q = h("q", null, p.text); q.setAttribute("data-sq", pid); bq.appendChild(q);
    bq.appendChild(h("span", "where", " " + p.where));
    parent.appendChild(bq);
  }

  function detail(fid) {
    Object.keys(rowEls).forEach(function (k) { rowEls[k].classList.toggle("sel", k === fid); });
    DET.innerHTML = "";
    if (fid === "N1") {
      var c = S.contrast;
      DET.appendChild(h("div", "meta", "FOR COMPARISON · " + c.site.toUpperCase() + " · " + c.cfr.toUpperCase()));
      DET.appendChild(h("p", null, "Notified on " + day(c.notified) + ": " + c.head.toLowerCase() + ". Posted on the regulator's daily report on " + day(c.posted) + ". Found not required by " + c.retracted_by + " on " + day(c.retracted) + ", and the retraction posted beside it on " + day(c.retraction_posted) + ". The reason given: " + c.why));
      quote("field:nureg-2.8", DET);
      DET.appendChild(h("p", "note", "From the Studio's record of the regulator's 2026 log (NOT REQUIRED, record.json at its pinned commit), as the Studio read the regulator's pages. One notification, shown as an example, not as typical: how soon the regulator posts and how long a doubt stays open are measured in the Field's study 99."));
      return;
    }
    var f = FILE[fid];
    DET.appendChild(h("div", "meta", (f.band === "sender" ? "WITH THE SENDER" : "WITH A RECEIVER") + " · HELD BY " + f.holder.toUpperCase() + (f.made ? " · MADE " + (f.bound !== "on" ? f.bound.toUpperCase() + " " : "") + day(f.made).toUpperCase() : "")));
    DET.appendChild(h("p", null, f.plain.charAt(0).toUpperCase() + f.plain.slice(1) + ". The lock: " + f.seal + "."));
    if (!f.openings.length) DET.appendChild(h("p", null, "Nothing of it is public."));
    f.openings.forEach(function (o) {
      DET.appendChild(h("p", "oline", day(o.date) + " · " + (o.what === "existence" ? "its existence" : o.what) + ", " + DOOR[o.door] + ": " + o.by + "."));
      o.passages.forEach(function (pid) { quote(pid, DET); });
    });
    if (cur !== "now") {
      var e = KEY[cur].effects[fid];
      DET.appendChild(h("p", "kline", KEY[cur].name + ": " + (e.state === "none" ? "opens nothing here" : chip(cur, f)) + ". " + e.says.charAt(0).toUpperCase() + e.says.slice(1) + "."));
      e.passages.forEach(function (pid) { quote(pid, DET); });
    }
  }

  function press(id) {
    cur = id;
    btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-key") === id ? "true" : "false"); });
    keyHead.textContent = id === "now" ? "as it stands, 1 December" : "what this key does";
    headEl.textContent = id === "now" ? "WHAT THE PUBLIC HAS" : KEY[id].name.toUpperCase();
    S.files.forEach(function (f) {
      chipEls[f.id].textContent = chip(id, f);
      var st = id === "now" ? (f.openings.length ? "opened" : "none") : KEY[id].effects[f.id].state;
      rowEls[f.id].setAttribute("data-state", st);
      markEls[f.id].forEach(function (mk) {
        var on = id === "now" || (KEY[id].effects[f.id].state === "opened" && (mk.getAttribute("data-open") || mk.getAttribute("data-of")) === KEY[id].effects[f.id].date + "|" + { sender: "sender", outsiders: "outsiders", public: "public body", court: "court", receiver: "receiver" }[id]);
        mk.classList.toggle("lit", id !== "now" && on);
        mk.classList.toggle("off", !on);
      });
    });
    LIST.innerHTML = "";
    S.files.forEach(function (f) {
      var li = h("li"); li.setAttribute("data-state", rowEls[f.id].getAttribute("data-state"));
      li.appendChild(h("span", "lname", f.name)); li.appendChild(h("span", "lchip", chip(id, f)));
      li.addEventListener("click", function () { detail(f.id); });
      LIST.appendChild(li);
    });
    var nc = S.contrast;
    chipEls.N1.textContent = id === "now" || id === "receiver" ? "posted · " + day(nc.posted) + " · retraction " + day(nc.retraction_posted) : "—";
    rowEls.N1.setAttribute("data-state", id === "now" || id === "receiver" ? "opened" : "none");
    SAY.innerHTML = "";
    if (id === "now") {
      SAY.appendChild(document.createTextNode("Every file as the public can read it today. Press a key."));
    } else {
      var k = KEY[id], n = { opened: 0, could: 0, shut: 0, none: 0 };
      S.files.forEach(function (f) { n[k.effects[f.id].state]++; });
      SAY.appendChild(h("b", null, k.name));
      SAY.appendChild(document.createTextNode(", held by " + k.holds + ". " + k.rule + " On the record it opened "));
      var v = h("span", "v", String(n.opened)); v.setAttribute("data-v", "opened"); SAY.appendChild(v);
      SAY.appendChild(document.createTextNode(" of the 9; it could open "));
      v = h("span", "v", String(n.could)); v.setAttribute("data-v", "could"); SAY.appendChild(v);
      SAY.appendChild(document.createTextNode(", and stands shut on "));
      v = h("span", "v", String(n.shut)); v.setAttribute("data-v", "shut"); SAY.appendChild(v);
      SAY.appendChild(document.createTextNode("."));
      k.passages.forEach(function (pid) { quote(pid, SAY); });
    }
    yours();
    var sel = Object.keys(rowEls).filter(function (k) { return rowEls[k].classList.contains("sel"); })[0];
    if (sel) detail(sel);
  }

  /* ---------- the tenth file: the visitor's own ledger of section I (added by the check, 1 December) ----------
     What each key would do to what the visitor settled on this page. Nothing here reads or sends the ledger's
     content; it counts the settlings shown in section I. */
  var YOURS = {
    now: "held on this page by you alone; the public has nothing of it",
    sender: "you hold the sender's door, and only you could publish what you settled; nothing on this page sends it",
    outsiders: "nobody outside can find it: it is stored nowhere",
    "public": "no body can ask for it: no law reaches a page in your browser",
    court: "no court can order it kept: closing this page deletes it",
    request: "no access law reaches it: no receiver holds it",
    time: "time does not open it: it ends when you close the page",
    insider: "there is no insider: you are the only one who held it",
    receiver: "there is no receiver: what you settled made no report that anyone received, and a no said before any report reaches no file but this one"
  };
  var YOU = document.getElementById("yours");
  function yours() {
    if (!YOU) return;
    var n = +(document.getElementById("ledger-n") || { textContent: "0" }).textContent || 0;
    YOU.innerHTML = "";
    YOU.appendChild(h("b", null, "The tenth file, yours. "));
    if (!n) {
      YOU.appendChild(document.createTextNode("Your ledger from section I is empty. Settle a condition there, and it stands here beside the case's nine."));
      YOU.setAttribute("data-n", "0");
      return;
    }
    var c = h("span", "v", String(n)); c.setAttribute("data-yours", "n");
    YOU.appendChild(document.createTextNode("Your ledger from section I holds "));
    YOU.appendChild(c);
    YOU.appendChild(document.createTextNode((n === 1 ? " settling" : " settlings") + ", made today. " + (cur === "now" ? "As it stands: " : KEY[cur].name + ": ") + YOURS[cur] + "."));
    YOU.setAttribute("data-n", String(n));
    YOU.setAttribute("data-key", cur);
  }
  var LN = document.getElementById("ledger-n");
  if (LN && window.MutationObserver) new MutationObserver(yours).observe(LN, { childList: true, characterData: true, subtree: true });
  yours();
  press("now");
  // On a narrow screen the figure scrolls sideways: open it on the case's months, not on an empty January.
  var fig = svg.parentNode;
  if (fig && fig.scrollWidth > fig.clientWidth + 4) {
    var r = svg.getBoundingClientRect().width / W;
    fig.scrollLeft = Math.max(0, (X("2026-05-01") - 6) * r);
  }

  /* ---------- figures and quotations stated in prose ---------- */
  document.querySelectorAll("[data-s]").forEach(function (n) {
    var v = n.getAttribute("data-s").split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, S);
    if (v !== undefined) n.textContent = /^\d{4}-\d\d-\d\d$/.test(String(v)) ? day(v) : String(v);
  });
  var ol = document.getElementById("srcs2");
  S.texts.forEach(function (t) {
    var li = document.createElement("li"), a = document.createElement("a");
    a.href = t.url; a.textContent = t.cite; li.appendChild(a);
    var s = document.createElement("span"); s.className = "how";
    s.textContent = " · " + t.how + ", " + t.fetched + " · " + t.read + " · sha256 " + t.sha256.slice(0, 16) + "…";
    li.appendChild(s); ol.appendChild(li);
  });
})();
