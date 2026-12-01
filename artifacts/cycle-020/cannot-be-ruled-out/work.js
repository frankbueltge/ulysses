/* Cannot Be Ruled Out — the grid of the maker's door, the ledger of settlings, the time line and the rules
   of ICH E2A, drawn from data/doubt.js. No library: the work is a form one fills, and its record. */
(function () {
  "use strict";
  var D = window.DOUBT;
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
  var TERM = {}; D.terms.forEach(function (t) { TERM[t.id] = t; });
  var COND = {}; D.conditions.forEach(function (c) { COND[c.id] = c; });
  var SET = {}; D.settlings.forEach(function (s) { SET[s.id] = s; });
  var RULE = {}; D.e2a.forEach(function (r) { RULE[r.id] = r; });
  var WORDS = ["W1", "W2", "W3"], DUTIES = ["EU4", "COP3", "CA4", "CA5"];
  var DUTYLABEL = { EU4: "AI Act · serious incident", COP3: "EU Code · serious breach", CA4: "SB 53 · critical incident", CA5: "SB 53 · imminent danger" };
  var VAL = {}; D.conditions.forEach(function (c) { VAL[c.id] = "doubt"; });
  var SOURCE = {}; /* how each condition got its value: "you", a settling id, or a rule id */
  var mode = "doubt";
  var ledger = [];

  function codeOf(cell) {
    if (cell.code !== "in doubt") return cell.code;
    var vs = cell.conditions.map(function (id) { return VAL[id]; });
    if (vs.indexOf("no") >= 0) return "not met";
    if (vs.every(function (v) { return v === "yes"; })) return "met";
    return "in doubt";
  }
  function outcome() {
    var res = {}, met = [], doubt = 0, notmet = 0;
    D.cells.forEach(function (c) {
      var k = codeOf(c); res[c.id] = k;
      if (k === "met") met.push(c); else if (k === "in doubt") doubt++; else notmet++;
    });
    var due = met.map(function (c) { return c.due; }).sort();
    return { cells: res, met: met.length, in_doubt: doubt, not_met: notmet,
      due_before_harm: due.filter(function (d) { return d < D.harm; }).length, first_due: due[0] || null, due: due };
  }

  /* ---------- I. the grid ---------- */
  var grid = document.getElementById("grid");
  var cellEls = {}, chipEls = {};
  WORDS.forEach(function (w) {
    var row = h("div", "wrow");
    var wd = D.words[w];
    var head = h("div", "whead");
    head.appendChild(h("div", "wdate", (wd.bound === "around" ? "around " : "") + day(wd.date)));
    head.appendChild(h("div", "wwhat", wd.what));
    var q = h("q", "wq", wd.quote); q.setAttribute("data-wq", w); head.appendChild(q);
    row.appendChild(head);
    var cells = h("div", "cells");
    DUTIES.forEach(function (du) {
      var c = D.cells.filter(function (x) { return x.word === w && x.duty === du; })[0];
      var box = h("div", "cell" + (c.code === "in doubt" ? " open" : " shut"));
      box.setAttribute("data-cell", c.id);
      var top = h("div", "ctop");
      top.appendChild(h("span", "cduty", DUTYLABEL[du]));
      var st = h("span", "cstat"); st.setAttribute("data-stat", c.id); top.appendChild(st);
      box.appendChild(top);
      if (c.code === "in doubt") {
        var chips = h("div", "chips");
        c.conditions.forEach(function (id) {
          var cd = COND[id];
          var b = h("button", "chip v-doubt");
          b.type = "button";
          b.setAttribute("data-cond", id);
          b.appendChild(h("span", "cterm", TERM[cd.term].name));
          b.appendChild(h("span", "cwho", cd.who === "not said" ? "no one named" : "the maker alone"));
          var how = h("span", "chow"); b.appendChild(how);
          b.title = cd.what;
          b.addEventListener("click", function () { cycle(id); });
          chipEls[id] = b; chips.appendChild(b);
        });
        box.appendChild(chips);
        var due = h("div", "cdue"); due.setAttribute("data-due", c.id); box.appendChild(due);
      } else {
        box.appendChild(h("div", "creason", c.reason));
      }
      cellEls[c.id] = box;
      cells.appendChild(box);
    });
    row.appendChild(cells);
    grid.appendChild(row);
  });

  function cycle(id) {
    var next = { doubt: "yes", yes: "no", no: "doubt" }[VAL[id]];
    VAL[id] = next; SOURCE[id] = next === "doubt" ? null : "you";
    mode = "own"; pressed(null);
    var cd = COND[id];
    ledger.unshift({ t: new Date(), id: id, v: next });
    draw();
  }

  var SAY = document.getElementById("say");
  function draw() {
    var o = outcome();
    D.conditions.forEach(function (c) {
      var b = chipEls[c.id]; if (!b) return;
      b.className = "chip v-" + VAL[c.id] + (SOURCE[c.id] && SOURCE[c.id] !== "you" ? " by-" + (RULE[SOURCE[c.id]] ? "rule" : "record") : "");
      var how = b.querySelector(".chow");
      var s = SOURCE[c.id];
      if (VAL[c.id] === "doubt") how.textContent = "in doubt";
      else if (s === "you") how.textContent = (VAL[c.id] === "yes" ? "yes" : "no") + " · settled by you";
      else if (SET[s]) how.textContent = (VAL[c.id] === "yes" ? "yes" : "no") + " · " + SET[s].short + ", public " + day(SET[s].public) + (SET[s].strength === "nearest" ? " (nearest)" : "");
      else if (RULE[s]) how.textContent = "counts · E2A " + s;
      b.setAttribute("aria-label", TERM[c.term].name + ": " + how.textContent);
    });
    D.cells.forEach(function (c) {
      var k = o.cells[c.id];
      var st = document.querySelector('[data-stat="' + c.id + '"]');
      st.textContent = k === "met" ? "set off" : k === "in doubt" ? "in doubt" : "not set off";
      st.className = "cstat k-" + k.replace(" ", "-");
      cellEls[c.id].classList.toggle("is-met", k === "met"); cellEls[c.id].classList.toggle("is-closed", c.code === "in doubt" && k === "not met");
      var due = document.querySelector('[data-due="' + c.id + '"]');
      if (due) {
        if (k === "met") {
          var n = dnum(D.harm) - dnum(c.due);
          due.textContent = "report due by " + day(c.due) + (n > 0 ? ", " + n + " days before the harm" : n === 0 ? ", the day of the harm" : ", " + (-n) + " days after the harm");
        } else if (k === "not met") due.textContent = "closed: a condition fails";
        else due.textContent = "";
      }
    });
    var settled = D.conditions.filter(function (c) { return VAL[c.id] !== "doubt"; }).length;
    SAY.innerHTML = "";
    function v(key, val) { var s = h("b", null, String(val)); s.setAttribute("data-v", key); return s; }
    function t(x) { SAY.appendChild(document.createTextNode(x)); }
    if (mode === "doubt") {
      t("All "); SAY.appendChild(v("conditions", D.conditions.length)); t(" conditions stand open, as the texts leave them. ");
      SAY.appendChild(v("in_doubt", o.in_doubt)); t(" duties are in doubt, "); SAY.appendChild(v("met", o.met));
      t(" set off. Settle a condition by pressing it.");
    } else if (mode === "record") {
      t("As the record settled them: "); SAY.appendChild(v("settled", settled)); t(" of " + D.conditions.length + " conditions closed, ");
      SAY.appendChild(v("not_met_open", o.not_met - D.counts.cells_not_met)); t(" duties closed, ");
      SAY.appendChild(v("in_doubt", o.in_doubt)); t(" still in doubt. Every closing reached the public after the harm, the first on ");
      SAY.appendChild(v("first_closing", day(D.counts.record_first_closing_public))); t(".");
    } else if (mode === "e2a") {
      t("As medicines rule a doubt: every open condition counts until someone rules it out, so ");
      SAY.appendChild(v("met", o.met)); t(" duties are set off and "); SAY.appendChild(v("due_before_harm", o.due_before_harm));
      t(" reports fall due before the harm, the first by "); SAY.appendChild(v("first_due", day(o.first_due)));
      t(", " + (dnum(D.harm) - dnum(o.first_due)) + " days before it.");
    } else {
      t("Settled by you: "); SAY.appendChild(v("settled", settled)); t(" of " + D.conditions.length + " conditions. ");
      SAY.appendChild(v("met", o.met)); t(" duties set off" + (o.met ? ", " : ". ")); if (o.met) { SAY.appendChild(v("due_before_harm", o.due_before_harm)); t(" of them due before the harm. "); }
      SAY.appendChild(v("in_doubt", o.in_doubt)); t(" still in doubt. No text gave you this say.");
    }
    drawLedger();
    drawDue(o);
    /* state 4: section VI reads which duties stand set off, and redraws when they change */
    window.DOUBT_NOW = { mode: mode, met: D.cells.filter(function (c) { return o.cells[c.id] === "met"; }).map(function (c) { return { id: c.id, due: c.due }; }) };
    document.dispatchEvent(new CustomEvent("doubt:change"));
  }

  /* ---------- the ledger: every settling made on this page is written down, with its hour ---------- */
  var LED = document.getElementById("ledger");
  function drawLedger() {
    LED.innerHTML = "";
    var mine = ledger.slice(0, 12);
    var head = document.getElementById("ledger-n");
    head.textContent = String(ledger.length);
    if (!mine.length) { LED.appendChild(h("li", "empty", "Nothing settled here yet. The record of the case keeps no line like these: it shows no one settling any of the seventeen before the harm, in public.")); return; }
    mine.forEach(function (e) {
      var cd = COND[e.id];
      var li = h("li");
      var hh = String(e.t.getHours()).padStart(2, "0") + ":" + String(e.t.getMinutes()).padStart(2, "0") + ":" + String(e.t.getSeconds()).padStart(2, "0");
      li.appendChild(h("span", "lt", hh));
      li.appendChild(h("span", "lw", " " + (e.v === "doubt" ? "reopened" : "settled " + (e.v === "yes" ? "yes" : "no")) + " — "));
      li.appendChild(h("span", "lterm", TERM[cd.term].name));
      li.appendChild(h("span", "lw", ", for " + day(D.words[cd.word].date) + " under " + DUTYLABEL[cd.duty].split(" · ")[0] + ". "));
      li.appendChild(h("span", "lwho", cd.who === "not said" ? "No text names anyone to settle it." : "The text leaves it to the maker alone."));
      LED.appendChild(li);
    });
    if (ledger.length > 12) LED.appendChild(h("li", "more", "and " + (ledger.length - 12) + " earlier"));
  }

  /* ---------- the three ways of settling, as buttons ---------- */
  var BTN = document.querySelectorAll(".ask button[data-mode]");
  function pressed(m) { BTN.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false"); }); }
  function apply(m) {
    mode = m; pressed(m);
    D.conditions.forEach(function (c) { VAL[c.id] = "doubt"; SOURCE[c.id] = null; });
    if (m === "record") {
      D.conditions.forEach(function (c) {
        D.settlings.forEach(function (s) {
          if (VAL[c.id] === "doubt" && s.terms.indexOf(c.term) >= 0 && s.words.indexOf(c.word) >= 0) { VAL[c.id] = s.value; SOURCE[c.id] = s.id; }
        });
      });
    } else if (m === "e2a") {
      D.conditions.forEach(function (c) {
        VAL[c.id] = "yes";
        var r = D.e2a.filter(function (r) { return r.id !== "R5" && r.terms.indexOf(c.term) >= 0; })[0];
        SOURCE[c.id] = r ? r.id : "R5";
      });
    }
    draw();
    hl(m === "record" ? "record" : m === "e2a" ? "e2a" : null);
  }
  BTN.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-mode")); }); });

  /* the Field's two readers */
  var RB = document.getElementById("readers");
  RB.addEventListener("click", function () {
    var on = RB.getAttribute("aria-pressed") !== "true";
    RB.setAttribute("aria-pressed", on ? "true" : "false");
    grid.classList.toggle("readers", on);
    D.cells.forEach(function (c) { cellEls[c.id].classList.toggle("parted", on && D.readers.differed.indexOf(c.id) >= 0); });
    document.getElementById("readers-say").hidden = !on;
  });

  /* ---------- II. the time line ---------- */
  var svg = document.getElementById("time");
  var W = 1000, L = 250, R = 16, T0 = dnum("2026-05-20"), T1 = dnum("2026-11-24");
  function X(iso) { return L + (dnum(iso) - T0) / (T1 - T0) * (W - L - R); }
  var ROW = 32, TOP = 150;
  var H = TOP + D.settlings.length * ROW + 34;
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  var gAxis = el("g", {}, svg);
  ["2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"].forEach(function (m) {
    el("line", { x1: X(m), x2: X(m), y1: 30, y2: H - 22, "class": "tick" }, gAxis);
    el("text", { x: X(m) + 3, y: H - 8 }, gAxis, MON[+m.slice(5, 7) - 1].slice(0, 3));
  });
  el("line", { x1: X(D.harm), x2: X(D.harm), y1: 14, y2: H - 22, "class": "harm" }, svg);
  el("text", { x: X(D.harm) + 5, y: 18, "class": "acc" }, svg, "8 July · the harm");
  el("text", { x: 0, y: 52, "class": "band" }, svg, "THE WORD REACHES THE MAKER");
  WORDS.forEach(function (w, i) {
    var x = X(D.words[w].date);
    el("circle", { cx: x, cy: 48, r: 4.5, "class": "wdot" }, svg);
    el("text", { x: x, y: i === 2 ? 38 : 66, "text-anchor": i === 2 ? "start" : "middle" }, svg, day(D.words[w].date).replace(" ", "\u00a0"));
  });
  el("text", { x: 0, y: 98, "class": "band" }, svg, "REPORTS DUE, AS SETTLED ABOVE");
  el("text", { x: 0, y: 111 }, svg, "tall: EU Code · short: SB 53");
  var gDue = el("g", {}, svg);
  function drawDue(o) {
    gDue.innerHTML = "";
    var n = 0;
    D.cells.forEach(function (c) {
      if (o.cells[c.id] !== "met") return;
      var x = X(c.due), tall = c.duty === "COP3";
      el("line", { x1: x, x2: x, y1: tall ? 82 : 92, y2: 112, "class": "due" }, gDue);
      n++;
    });
    if (!n) el("text", { x: L, y: 104, "class": "mute" }, gDue, "none: settle a condition above, or press a rule");
  }
  el("text", { x: 0, y: TOP - 4, "class": "band" }, svg, "SETTLED ON THE RECORD");
  var gRows = el("g", {}, svg);
  var DET = document.getElementById("det");
  var rowEls = {};
  D.settlings.forEach(function (s, i) {
    var y = TOP + 14 + i * ROW;
    var g = el("g", { "class": "srow k-" + s.kind, tabindex: "0", role: "button", "aria-label": s.who + ", " + s.kind + ", public " + day(s.public), "data-set": s.id }, gRows);
    el("rect", { x: 0, y: y - 14, width: W, height: ROW - 2, "class": "hit" }, g);
    el("text", { x: 0, y: y - 2, "class": "nm" }, g, s.short);
    el("text", { x: 0, y: y + 10 }, g, s.kind + (s.terms.length ? " · " + s.terms.map(function (t) { return TERM[t].name; }).join(", ").replace("materially increased ", "") : " · names no term"));
    var xp = X(s.public);
    if (s.made) {
      var xm = X(s.made);
      el("line", { x1: xm, x2: xp, y1: y, y2: y, "class": "lag" }, g);
      el("circle", { cx: xm, cy: y, r: 4.5, "class": "made" }, g);
    }
    el("circle", { cx: xp, cy: y, r: 4.5, "class": "pub " + (s.by === "maker" ? "by-maker" : "by-public") }, g);
    el("text", { x: xp + (xp > W - 90 ? -8 : 8), y: y + 3.5, "text-anchor": xp > W - 90 ? "end" : "start" }, g, day(s.public));
    // the check of 1 December recoded who drew two settlings out; the rebuilt section V data carries it
    function asked(x) {
      var r = window.SEALED && window.SEALED.settlings_asked.filter(function (y) { return y.id === x.id; })[0];
      return r ? r.asked : x.asked;
    }
    function open() {
      Object.keys(rowEls).forEach(function (k) { rowEls[k].classList.toggle("sel", k === s.id); });
      var q = D.passages[s.passage];
      DET.innerHTML = "";
      DET.appendChild(h("div", "meta", s.kind.toUpperCase() + " · " + (s.by === "maker" ? "THE MAKER" : "A PUBLIC BODY") + " · ASKED BY " + asked(s).toUpperCase() + " · PUBLIC " + day(s.public).toUpperCase() + (s.made ? " · MADE " + day(s.made).toUpperCase() : "")));
      var qq = h("q", null, q.text); qq.setAttribute("data-q", q.id); DET.appendChild(qq);
      DET.appendChild(h("p", "who", "Who: " + s.who + ". Where: " + s.where_public + "."));
      DET.appendChild(h("p", null, s.note));
    }
    g.addEventListener("click", open);
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    rowEls[s.id] = g;
  });
  function hl(m) {
    var used = {};
    if (m === "record") D.settlings.forEach(function (s) { D.conditions.forEach(function (c) { if (s.terms.indexOf(c.term) >= 0 && s.words.indexOf(c.word) >= 0) used[s.id] = 1; }); });
    Object.keys(rowEls).forEach(function (k) { rowEls[k].classList.toggle("dim", m === "record" && !used[k]); });
  }

  /* ---------- III. the rules of E2A ---------- */
  var RL = document.getElementById("rules");
  D.e2a.forEach(function (r) {
    var li = h("li", "rule");
    li.setAttribute("data-rule", r.id);
    var top = h("div", "rtop");
    top.appendChild(h("span", "rid", r.id));
    top.appendChild(h("span", "rname", r.name));
    top.appendChild(h("span", "rwhen", r.when + " · " + r.holder));
    li.appendChild(top);
    r.passages.forEach(function (pid) {
      var p = D.passages[pid];
      var qq = h("q", null, p.text); qq.setAttribute("data-q", pid);
      var bq = h("blockquote"); bq.appendChild(qq); bq.appendChild(h("span", "where", " E2A, " + p.where)); li.appendChild(bq);
    });
    var tr = h("p", "transfer"); tr.appendChild(h("span", "tl", "Carried over (this work's reading): ")); tr.appendChild(document.createTextNode(r.transfer)); li.appendChild(tr);
    var tt = h("div", "rterms");
    r.terms.forEach(function (t) { tt.appendChild(h("span", "tchip", TERM[t].name)); });
    li.appendChild(tt);
    RL.appendChild(li);
  });

  /* ---------- the concordance of the seven terms ---------- */
  var TB = document.getElementById("conc");
  D.terms.forEach(function (t) {
    var tr = h("tr");
    var c0 = h("th"); c0.appendChild(h("span", "tname", t.name)); c0.appendChild(h("span", "tplain", t.plain)); tr.appendChild(c0);
    var cs = D.conditions.filter(function (c) { return c.term === t.id; });
    var ns = cs.filter(function (c) { return c.who === "not said"; }).length;
    var c1 = h("td", null, (ns ? ns + " × no one named" : "") + (ns && ns < cs.length ? ", " : "") + (cs.length - ns ? (cs.length - ns) + " × the maker alone" : ""));
    c1.setAttribute("data-tn", t.id); tr.appendChild(c1);
    var c2 = h("td");
    if (!t.settled_by.length) c2.appendChild(h("span", "never", "never, in the sources read"));
    t.settled_by.forEach(function (sid) {
      var s = SET[sid];
      c2.appendChild(h("div", "sline", s.who.split(",")[0] + ", " + day(s.public) + (s.strength === "nearest" ? " (nearest)" : s.strength === "of the incident after the harm" ? " (of the harm, not the warnings)" : "")));
    });
    tr.appendChild(c2);
    var c3 = h("td", null, t.e2a.filter(function (x) { return x !== "R5"; }).map(function (x) { return x + " " + RULE[x].name.toLowerCase(); }).join("; "));
    tr.appendChild(c3);
    TB.appendChild(tr);
  });

  /* ---------- numbers stated in prose ---------- */
  document.querySelectorAll("[data-k]").forEach(function (n) {
    var v = n.getAttribute("data-k").split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, D);
    if (v !== undefined) n.textContent = /^\d{4}-\d\d-\d\d$/.test(v) ? day(v) : String(v);
  });

  apply("doubt");
})();
