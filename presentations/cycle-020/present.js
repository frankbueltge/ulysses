/* Cannot Be Ruled Out, state 4 (the presentation, 1 December 2026): section VI, a doubt with a day. The nuclear
   regulator's open evaluations of 2026, posted with the day their answer will come, and three doors laid over this
   case: as the AI texts keep a report, as the log posts one, and on Part 21's own clock. Drawn from data/present.js;
   the reports owed come from section I as the visitor leaves it (window.DOUBT_NOW). No library.
   State 5 (2 December): every daily report that carried a row, from data/after.js; the fourth row's two amendments
   after its close; and each row readable as each day posted it, with the words already posted that were taken out. */
(function () {
  "use strict";
  var P = window.PRESENT, S = window.SEALED, D = window.DOUBT, A = window.AFTER;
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
  function dayY(iso) { return day(iso) + " " + iso.slice(0, 4); }
  function dnum(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5; }
  function plus(iso, n) { var d = new Date((dnum(iso) + n) * 864e5); return d.toISOString().slice(0, 10); }
  var WORDNAME = { W1: "the first word", W2: "the second word", W3: "the third word" };
  var DUTY = { COP3: "EU Code", CA4: "SB 53" };

  /* ---------- the figure ---------- */
  var svg = document.getElementById("pub");
  var W = 1000, L = 250, R = 128, X0 = "2026-04-01", X1 = "2026-11-30", narrow = false;
  function X(iso) { var t = (dnum(iso) - dnum(X0)) / (dnum(X1) - dnum(X0)); return L + Math.max(0, Math.min(1, t)) * (W - L - R); }
  var RH = 26, TOP = 30;
  /* on a narrow screen the labels stand above their rows and the figure keeps its type at reading size */
  function layout() {
    narrow = (svg.parentNode.clientWidth || 1000) < 620;
    W = narrow ? 640 : 1000; L = narrow ? 6 : 250; R = narrow ? 118 : 128; RH = narrow ? 34 : 26;
  }
  var door = "ai";
  var sel = null;

  function quote(pid, store, attr) {
    var p = store[pid]; var bq = h("blockquote");
    var q = h("q", null, p.text); q.setAttribute(attr, pid); bq.appendChild(q);
    bq.appendChild(h("div", "where", p.where));
    return bq;
  }
  var DET = document.getElementById("pdet");
  function showLog(r, edge) {
    DET.innerHTML = "";
    var m = h("div", "meta", "EN " + r.n + " · " + r.who.toUpperCase() + (edge ? " · AT THE EDGE" : ""));
    DET.appendChild(m);
    DET.appendChild(h("p", null, r.what + "."));
    if (edge) {
      DET.appendChild(h("p", null, "Notified " + dayY(r.notified) + "; still carried on the log's reports of 2026, the last on " + day(r.last_2026) + ". No day named."));
      DET.appendChild(quote(r.passages.open, P.passages, "data-pq"));
      DET.appendChild(h("p", "note", "Read by " + r.reader + "."));
    } else {
      DET.appendChild(h("p", null, "Made " + day(r.notified) + ", posted for the public " + day(r.posted) + " (" + r.lag + (r.lag === 1 ? " day" : " days") + " later), under " + r.cites + "."));
      DET.appendChild(quote(r.passages.open, P.passages, "data-pq"));
      if (r.named) {
        DET.appendChild(h("p", null, "The day it named for its answer: " + day(r.named) + "."));
        if (r.passages.named !== r.passages.open) DET.appendChild(quote(r.passages.named, P.passages, "data-pq"));
      } else {
        DET.appendChild(h("p", null, "It named no day for its answer, only for a status report."));
        DET.appendChild(quote(r.passages.status, P.passages, "data-pq"));
      }
      if (r.end === "answered") {
        var late = r.late === 0 ? "on the day named" : r.late < 0 ? (-r.late) + " days before the day named" : r.late + " days after the day named";
        DET.appendChild(h("p", null, "Answered by the reporter itself on " + day(r.end_update) + ", " + late + "; posted " + day(r.end_posted) + ", " + r.open_in_public + " days after the doubt was first posted."));
      } else {
        DET.appendChild(h("p", null, "Closed by the reporter on " + day(r.end_update) + ", posted " + day(r.end_posted) + ", without saying whether the condition is a defect."));
      }
      DET.appendChild(quote(r.passages.end, P.passages, "data-pq"));
    }
    showAfter(r, edge);
    var a = h("p", "note");
    a.appendChild(document.createTextNode("The regulator's daily reports state 4 read, fetched directly on 1 December: "));
    r.pages.forEach(function (d8, i) {
      var s = P.sources["nrc-" + d8];
      var x = h("a", null, day(d8.slice(0, 4) + "-" + d8.slice(4, 6) + "-" + d8.slice(6))); x.href = s.url;
      if (i) a.appendChild(document.createTextNode(", "));
      a.appendChild(x);
    });
    a.appendChild(document.createTextNode("."));
    DET.appendChild(a);
  }
  /* state 5: the row after its end, and the entry as each day posted it */
  function showAfter(r, edge) {
    var ar = A && A.rows[String(r.n)];
    if (!ar) return;
    var after = edge ? [] : ar.postings.filter(function (p) { return p.day > r.end_posted; });
    if (after.length) {
      DET.appendChild(h("p", "afterhead", "AFTER THE CLOSE · READ 2 DECEMBER, ON THE STUDIO'S CASE"));
      DET.appendChild(h("p", null, "State 4 drew this row as ending on " + day(r.end_posted) + ". The log posted it " +
        (after.length === 2 ? "twice" : after.length + " times") + " more, on " + after.map(function (p) { return day(p.day); }).join(" and ") +
        ", " + A.counts.abb_days_after_final_1 + " and " + A.counts.abb_days_after_final_2 + " days after the final report. Neither says what the evaluation found."));
      ["a-when", "a-endUsers", "a-amended", "a-palo", "a-unknown"].forEach(function (pid) { DET.appendChild(quote(pid, A.passages, "data-aq")); });
    }
    var wrap = h("div", "reader"); wrap.setAttribute("data-reader", String(r.n));
    wrap.appendChild(h("p", "afterhead", "AS EACH DAY'S REPORT POSTED IT · " + ar.postings.length + " POSTINGS"));
    var bar = h("div", "ask days"); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "The day's report");
    var said = h("p", "note daysay"); said.setAttribute("aria-live", "polite");
    var box = h("div", "entry"); box.setAttribute("tabindex", "0");
    var bs = [];
    function showDay(i) {
      var p = ar.postings[i], prev = i ? ar.postings[i - 1] : null;
      bs.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      said.textContent = "";
      var t = "Posted " + day(p.day) + (p.last_update ? ", last updated " + day(p.last_update) : "") + ". ";
      if (!prev) t += "The first posting in the reports read here.";
      else if (p.same_as_prev) t += "The same words as on " + day(prev.day) + ".";
      else {
        t += "Against " + day(prev.day) + ": " + p.added + " words added";
        if (p.removed) t += "; " + p.removed + " words already posted taken out" + (p.changed ? ", " + p.changed + " put in their place" : "") + ", with no mark in the entry";
        t += ".";
      }
      said.textContent = t; said.setAttribute("data-day", p.day);
      box.innerHTML = "";
      box.appendChild(h("span", "ehead", p.head.join("\n") + "\nEvent Text\n"));
      var tail = "\n";
      p.segs.forEach(function (sg) {
        var k = sg[0], tx = sg[1];
        if (!tx) return;
        if (!/[\n ]$/.test(tail) && !/^\n/.test(tx)) box.appendChild(document.createTextNode(" "));
        box.appendChild(k === "same" ? document.createTextNode(tx) : h(k === "removed" ? "del" : k === "changed" ? "ins" : "span", "w-" + k, tx));
        tail = tx;
      });
      var first = box.querySelector("del, ins") || box.querySelector(".w-added");
      box.scrollTop = first ? Math.max(0, first.offsetTop - 60) : 0;
    }
    ar.postings.forEach(function (p, i) {
      var b = h("button", null, day(p.day)); b.type = "button"; b.setAttribute("data-day", p.day);
      if (p.removed) b.className = "moved";
      b.addEventListener("click", function () { showDay(i); });
      bar.appendChild(b); bs.push(b);
    });
    wrap.appendChild(bar); wrap.appendChild(said); wrap.appendChild(box);
    wrap.appendChild(h("p", "note", "Underlined in blue: words added since the posting before. Struck: words already posted that were taken out. Bold: what took their place. A day marked with a dot changed words already posted. The entry's own dates of update are set aside."));
    DET.appendChild(wrap);
    showDay(ar.postings.length - 1);
  }

  function showCase(x) {
    DET.innerHTML = "";
    if (door === "p21") {
      var wd = D.words[x.word];
      DET.appendChild(h("div", "meta", WORDNAME[x.word].toUpperCase() + " · ON PART 21'S CLOCK"));
      var bq = h("blockquote"); var q = h("q", null, wd.quote); q.setAttribute("data-wq6", x.word); bq.appendChild(q); DET.appendChild(bq);
      DET.appendChild(h("p", null, (x.bound === "around" ? "Around " : "On ") + day(x.date) + ", read as its discovery. Still open at day 60, the doubt itself is owed: by " + day(x.due) + ", posted from " + day(x.posted) + ", " + x.after_harm + " days after the harm."));
      DET.appendChild(quote("rule-interim", P.passages, "data-pq"));
      DET.appendChild(quote("rule-state", P.passages, "data-pq"));
      DET.appendChild(h("p", "note", P.doors.p21.note));
      return;
    }
    DET.appendChild(h("div", "meta", (WORDNAME[x.word] + " · " + DUTY[x.duty] + " · TO " + x.receiver).toUpperCase()));
    DET.appendChild(h("p", null, "Set off by the settling of section I, due by " + day(x.due) + " under " + x.law + ", to " + x.receiver + "."));
    if (door === "ai") {
      DET.appendChild(h("p", null, "What its receiver's law does with it:"));
      P.doors.ai.locks[x.duty].forEach(function (pid) { DET.appendChild(quote(pid, S.passages, "data-sq")); });
    } else {
      DET.appendChild(h("p", null, "Posted from " + day(x.posted) + ". Open in public, and still the maker's to settle, on a day it names."));
      DET.appendChild(h("p", "note", P.doors.log.note));
    }
  }

  function owed() {
    var now = window.DOUBT_NOW || { met: [] };
    var ids = now.met.map(function (m) { return m.id; });
    return P.case.filter(function (c) { return ids.indexOf(c.cell) >= 0; }).sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
  }

  function draw() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    layout();
    var rows = door === "p21" ? P.p21 : owed();
    var nLog = P.log.length + 1, nCase = Math.max(rows.length, 1);
    var yCaseHead = TOP + nLog * RH + 22;
    var H = yCaseHead + 16 + nCase * RH + 34;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    // months
    for (var m = 3; m <= 10; m++) {
      var iso = "2026-" + (m + 1 < 10 ? "0" : "") + (m + 1) + "-01";
      el("line", { x1: X(iso), x2: X(iso), y1: 14, y2: H - 22, "class": "tick" }, svg);
      el("text", { x: X(iso) + 3, y: H - 8 }, svg, MON[m].slice(0, 3));
    }
    el("text", { x: 0, y: 16, "class": "band" }, svg, "THE LOG, 2026 · OPEN EVALUATIONS");
    // the log
    P.log.concat([P.edge]).forEach(function (r, i) {
      var edge = r === P.edge;
      var y = TOP + i * RH + RH / 2;
      var g = el("g", { "class": "lrow" + (edge ? " edge" : ""), "data-log": String(r.n), tabindex: "0", role: "button" }, svg);
      el("rect", { x: 0, y: y - RH / 2, width: W, height: RH, "class": "hit" }, g);
      var since = "open since " + day(r.notified) + " 2024 · one reader of two";
      el("text", { x: narrow ? L : 0, y: narrow ? y - 8 : y + 3.5, "class": "nm" }, g, "EN " + r.n + " · " + r.who + (edge && narrow ? " · " + since : ""));
      if (edge) {
        el("line", { x1: L, x2: X(r.last_2026), y1: y, y2: y, "class": "openspan edgespan" }, g);
        if (!narrow) el("text", { x: L + 4, y: y - 6 }, g, "← " + since);
        el("circle", { cx: X(r.last_2026), cy: y, r: 3.2, "class": "made" }, g);
        el("text", { x: W - R + 6, y: y + 3.5, "class": "chiptx", "data-lend": String(r.n) }, g, "no day named");
      } else {
        var end = r.end_posted;
        el("line", { x1: X(r.posted), x2: X(end), y1: y, y2: y, "class": "openspan" }, g);
        el("circle", { cx: X(r.posted), cy: y, r: 4, "class": "popen", "data-mark": "posted|" + r.posted }, g);
        if (r.named) el("line", { x1: X(r.named), x2: X(r.named), y1: y - 8, y2: y + 8, "class": "named", "data-mark": "named|" + r.named }, g);
        if (r.end === "answered") el("circle", { cx: X(end), cy: y, r: 4, "class": "pans", "data-mark": "answered|" + end }, g);
        else el("rect", { x: X(end) - 4, y: y - 4, width: 8, height: 8, "class": "pclosed", "data-mark": "closed|" + end }, g);
        el("text", { x: W - R + 6, y: y + 3.5, "class": "chiptx", "data-lend": String(r.n) }, g,
          r.end === "answered" ? "answered · " + r.open_in_public + " d" : "closed, no result");
      }
      var ar = A && A.rows[String(r.n)];
      if (ar) {
        ar.postings.forEach(function (p) {
          el("line", { x1: X(p.day), x2: X(p.day), y1: y + 6, y2: y + 11, "class": "ptick", "data-post": p.day }, g);
        });
        var after = edge ? [] : ar.postings.filter(function (p) { return p.day > r.end_posted; });
        if (after.length) {
          var last = after[after.length - 1].day;
          el("line", { x1: X(r.end_posted) + 5, x2: X(last), y1: y, y2: y, "class": "afterspan" }, g);
          after.forEach(function (p) {
            var cx = X(p.day), s5 = 4.6;
            el("path", { d: "M" + cx + " " + (y - s5) + "L" + (cx + s5) + " " + y + "L" + cx + " " + (y + s5) + "L" + (cx - s5) + " " + y + "Z", "class": "pamend", "data-amend": p.day }, g);
          });
          if (!narrow) el("text", { x: X(r.end_posted) + 9, y: y - 6, "class": "amtx", "data-amtx": String(r.n) }, g,
            "amended " + (after.length === 2 ? "twice" : after.length + " times") + " after, no result added");
        }
      }
      g.addEventListener("click", function () { pick(g); showLog(r, edge); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(g); showLog(r, edge); } });
    });
    // this case
    el("line", { x1: 0, x2: W, y1: yCaseHead - 12, y2: yCaseHead - 12, "class": "tick" }, svg);
    el("text", { x: 0, y: yCaseHead, "class": "band" }, svg,
      door === "p21" ? "THIS CASE · THE THREE WORDS, ON PART 21'S CLOCK" : "THIS CASE · THE REPORTS YOUR SETTLING OWES");
    if (!rows.length) {
      el("text", { x: narrow ? L : 0, y: yCaseHead + 16 + RH / 2 + 3.5, "class": "nm", "data-none": "1" }, svg, narrow ? "No report is owed under your settling in section I." : "No report is owed under your settling in section I: there is nothing for a door to open.");
    }
    rows.forEach(function (x, i) {
      var y = yCaseHead + 16 + i * RH + RH / 2;
      var g = el("g", { "class": "crow", "data-case": door === "p21" ? x.word : x.cell, tabindex: "0", role: "button" }, svg);
      el("rect", { x: 0, y: y - RH / 2, width: W, height: RH, "class": "hit" }, g);
      if (door === "p21") {
        el("text", { x: narrow ? L : 0, y: narrow ? y - 8 : y + 3.5, "class": "nm" }, g, WORDNAME[x.word] + ", " + (x.bound === "around" ? "~" : "") + day(x.date));
        el("circle", { cx: X(x.date), cy: y, r: 3.6, "class": "made" + (x.bound === "around" ? " approx" : "") }, g);
        el("line", { x1: X(x.date), x2: X(x.due), y1: y, y2: y, "class": "lag" }, g);
        el("line", { x1: X(x.due), x2: X(x.due), y1: y - 8, y2: y + 8, "class": "due", "data-mark": "due|" + x.due }, g);
        el("line", { x1: X(x.posted), x2: W - R, y1: y, y2: y, "class": "openspan" }, g);
        el("circle", { cx: X(x.posted), cy: y, r: 4, "class": "popen", "data-mark": "posted|" + x.posted }, g);
        el("text", { x: W - R + 6, y: y + 3.5, "class": "chiptx", "data-cend": x.word }, g, "posted " + day(x.posted));
      } else {
        el("text", { x: narrow ? L : 0, y: narrow ? y - 8 : y + 3.5, "class": "nm" }, g, WORDNAME[x.word] + " · " + DUTY[x.duty]);
        el("line", { x1: X(x.due), x2: X(x.due), y1: y - 8, y2: y + 8, "class": "due", "data-mark": "due|" + x.due }, g);
        if (door === "ai") {
          el("line", { x1: X(x.due), x2: W - R, y1: y, y2: y, "class": "shutspan" }, g);
          el("text", { x: W - R + 6, y: y + 3.5, "class": "chiptx shut", "data-cend": x.cell }, g, "shut · no end named");
        } else {
          el("line", { x1: X(x.posted), x2: W - R, y1: y, y2: y, "class": "openspan" }, g);
          el("circle", { cx: X(x.posted), cy: y, r: 4, "class": "popen", "data-mark": "posted|" + x.posted }, g);
          el("text", { x: W - R + 6, y: y + 3.5, "class": "chiptx", "data-cend": x.cell }, g, "posted " + day(x.posted));
        }
      }
      g.addEventListener("click", function () { pick(g); showCase(x); });
      g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(g); showCase(x); } });
    });
    // the harm
    el("line", { x1: X(P.harm), x2: X(P.harm), y1: 20, y2: H - 22, "class": "harm" }, svg);
    el("text", { x: X(P.harm) + 4, y: H - 24, "class": "acc" }, svg, "8 July, the harm");
    say(rows);
  }
  function pick(g) {
    svg.querySelectorAll(".sel").forEach(function (n) { n.classList.remove("sel"); });
    g.classList.add("sel");
  }

  /* ---------- what the door says ---------- */
  var SAY = document.getElementById("doorsay");
  function say(rows) {
    SAY.innerHTML = "";
    function v(key, val) { var s = h("b", null, String(val)); s.setAttribute("data-v", key); return s; }
    function t(x) { SAY.appendChild(document.createTextNode(x)); }
    var harm = P.harm;
    if (door === "p21") {
      var before = rows.filter(function (x) { return x.posted < harm; }).length;
      t("Part 21 does not wait for the term to be settled: a doubt still open 60 days after its discovery is itself owed, with the day its answer will come. On the maker's three words it would have been posted from ");
      SAY.appendChild(v("first_public", day(rows[0].posted))); t(", ");
      SAY.appendChild(v("after_harm", String(rows[0].after_harm))); t(" days after the harm; ");
      SAY.appendChild(v("before_harm", String(before))); t(" of 3 before it. Only a clock of at most ");
      SAY.appendChild(v("longest", String(P.counts.p21_longest_clock))); t(" days from the first word would have shown the doubt before the harm.");
      return;
    }
    var n = rows.length;
    if (!n) {
      t("Your settling in section I sets off no duty, so "); SAY.appendChild(v("n", "0"));
      t(" reports are owed and no door has anything to open. Settle a condition there, or press “As medicines rule a doubt”; or press Part 21's clock, which does not wait for anyone to settle.");
      return;
    }
    var before2 = rows.filter(function (x) { return (door === "ai" ? x.due : x.posted) < harm; }).length;
    if (door === "ai") {
      t("Your settling owes "); SAY.appendChild(v("n", String(n))); t(n === 1 ? " report" : " reports");
      t(", the first due by "); SAY.appendChild(v("first_due", day(rows[0].due))); t(". The public reads ");
      SAY.appendChild(v("public", "0")); t(" of them: each lies with the Commission's AI Office or California's office, shut, with no end named; from 2027 California publishes a yearly aggregate, never the single report. That a doubt was asked would not appear.");
    } else {
      t("Posted as the log posted its open evaluations, your settling's "); SAY.appendChild(v("n", String(n)));
      t(n === 1 ? " report" : " reports"); t(" would have stood in public from "); SAY.appendChild(v("first_public", day(rows[0].posted)));
      var d = dnum(harm) - dnum(rows[0].posted);
      t(d > 0 ? ", " + d + " days before the harm; " : d === 0 ? ", the day of the harm; " : ", " + (-d) + " days after the harm; ");
      SAY.appendChild(v("before_harm", String(before2))); t(" of " + n + " before it. Who settles would not change: each would stay the maker's to answer, on a day it names. No AI text does this; it is this work's composition.");
    }
  }

  /* ---------- the doors ---------- */
  var DB = document.querySelectorAll("#doors button");
  function press(d) {
    door = d;
    DB.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-door") === d ? "true" : "false"); });
    draw();
    DET.innerHTML = ""; DET.appendChild(h("p", "note", "Press a row of the figure."));
  }
  DB.forEach(function (b) { b.addEventListener("click", function () { press(b.getAttribute("data-door")); }); });
  document.addEventListener("doubt:change", function () { if (door !== "p21") draw(); });
  press("ai");
  var wasNarrow = narrow;
  window.addEventListener("resize", function () { var n = (svg.parentNode.clientWidth || 1000) < 620; if (n !== wasNarrow) { wasNarrow = n; draw(); } });

  /* ---------- figures and quotations stated in prose ---------- */
  document.querySelectorAll("[data-p]").forEach(function (n) {
    var v = n.getAttribute("data-p").split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, P);
    if (v !== undefined) n.textContent = /^\d{4}-\d\d-\d\d$/.test(String(v)) ? day(v) : String(v);
  });
  if (A) {
    document.querySelectorAll("[data-a]").forEach(function (n) {
      var v = n.getAttribute("data-a").split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, A);
      if (v !== undefined) n.textContent = /^\d{4}-\d\d-\d\d$/.test(String(v)) ? day(v) : String(v);
    });
    var ol5 = document.getElementById("srcs5");
    if (ol5) {
      Object.keys(A.sources).sort().forEach(function (k) {
        var s = A.sources[k]; var li = h("li");
        var x = h("a", null, s.cite); x.href = s.url; li.appendChild(x);
        li.appendChild(h("span", "how", " · fetched " + s.fetched + ", " + s.how + " · sha256 " + s.sha256.slice(0, 16) + "…"));
        ol5.appendChild(li);
      });
      var li3 = h("li");
      li3.appendChild(document.createTextNode("The regulator's " + (A.scan.length - Object.keys(A.sources).length) + " other daily reports from " + day(A.counts.scan_from) + " to " + day(A.counts.scan_to) + ", fetched directly, which carry none of the five rows"));
      li3.appendChild(h("span", "how", " · their SHA-256 in data/after.json"));
      ol5.appendChild(li3);
      var li4 = h("li");
      var a4 = h("a", null, "The Studio, NOT REQUIRED, data.js, at studio " + A.studio.commit.slice(0, 7));
      a4.href = "https://github.com/frankbueltge/studio/blob/" + A.studio.commit + "/" + A.studio.file;
      li4.appendChild(a4);
      li4.appendChild(h("span", "how", " · sha256 " + A.studio.sha256.slice(0, 16) + "… · its two days and two quotations agree"));
      ol5.appendChild(li4);
    }
  }
  var ol = document.getElementById("srcs4");
  if (ol) {
    Object.keys(P.sources).forEach(function (k) {
      var s = P.sources[k]; var li = h("li");
      var a = h("a", null, s.cite); a.href = s.url; li.appendChild(a);
      li.appendChild(h("span", "how", " · fetched " + s.fetched + ", " + s.how + " · sha256 " + s.sha256.slice(0, 16) + "…"));
      ol.appendChild(li);
    });
    var li2 = h("li");
    var a2 = h("a", null, "The Field, reading 101 (results101.json, reading101.json), at field-research " + P.field.commit.slice(0, 7));
    a2.href = "https://github.com/frankbueltge/field-research/tree/" + P.field.commit + "/artifacts/cycle-020/who-holds-the-doubt";
    li2.appendChild(a2);
    li2.appendChild(h("span", "how", " · hash checked · its 22 Part 21 events, coded twice; its model of the first word"));
    ol.appendChild(li2);
  }
})();
