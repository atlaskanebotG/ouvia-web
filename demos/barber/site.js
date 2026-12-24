(function () {
  "use strict";
  var DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function safeHref(url) {
    if (!url) return "#";
    var s = String(url).trim();
    if (/^(https?:|mailto:|tel:|\.|\/|#)/i.test(s)) return s;
    return "#";
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function to12(hhmm) {
    var p = hhmm.split(":"); var h = +p[0], m = p[1];
    var ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
    return h + ":" + m + " " + ap;
  }
  function nowInTz(tz) {
    try {
      var parts = new Intl.DateTimeFormat("en-US", { timeZone: tz || "America/Chicago", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      var o = {}; parts.forEach(function (x) { o[x.type] = x.value; });
      var wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday);
      var h = +o.hour % 24;
      return { day: wd, mins: h * 60 + (+o.minute) };
    } catch (e) {
      var d = new Date(); return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function mins(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function openState(cfg) {
    if (!cfg.hours) return null;
    var n = nowInTz(cfg.timezone);
    var today = cfg.hours[DAYS[n.day]] || [];
    for (var i = 0; i < today.length; i++) {
      var o = mins(today[i][0]), c = mins(today[i][1]);
      if (n.mins >= o && n.mins < c) return { open: true, text: "Open now until " + to12(today[i][1]) };
      if (n.mins < o) return { open: false, text: "Closed now, opens today at " + to12(today[i][0]) };
    }
    var y = cfg.hours[DAYS[(n.day + 6) % 7]] || [];
    for (var j = 0; j < y.length; j++) {
      var yc = mins(y[j][1]);
      if (yc < mins(y[j][0]) && n.mins < yc) return { open: true, text: "Open now until " + to12(y[j][1]) };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (n.day + k) % 7, r = cfg.hours[DAYS[d]] || [];
      if (r.length) return { open: false, text: "Closed now, opens " + (k === 1 ? "tomorrow" : DAY_NAMES[d]) + " at " + to12(r[0][0]) };
    }
    return { open: false, text: "Closed" };
  }
  // Weekly hours table is derived from cfg.hours, so editing hours in the Owner Editor updates the table too.
  function derivedHoursDisplay(cfg) {
    if (!cfg.hours) return cfg.hoursDisplay || [];
    var order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    var names = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
    var fmt = function (r) { return r && r.length ? r.map(function (p) { return to12(p[0]) + " – " + to12(p[1]); }).join(", ") : "Closed"; };
    var rows = [], i = 0;
    while (i < 7) {
      var key = JSON.stringify(cfg.hours[order[i]] || null), j = i;
      while (j + 1 < 7 && JSON.stringify(cfg.hours[order[j + 1]] || null) === key) j++;
      var label = i === j ? names[order[i]] : names[order[i]] + " – " + names[order[j]];
      rows.push([label, fmt(cfg.hours[order[i]])]);
      i = j + 1;
    }
    return rows;
  }
  function hoursLines(cfg) {
    return derivedHoursDisplay(cfg).map(function (r) { return r[0] + ": " + r[1]; });
  }
  function allItems(cfg) {
    var out = [];
    (cfg.menu || []).forEach(function (s) { (s.items || []).forEach(function (it) { out.push({ section: s.section, item: it }); }); });
    return out;
  }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9$\s'-]/g, " ").replace(/\s+/g, " ").trim();
  }

  /* ---------- page binding ---------- */
  function bind(cfg) {
    document.querySelectorAll("[data-cfg]").forEach(function (n) {
      var v = cfg[n.getAttribute("data-cfg")];
      if (v != null && typeof v !== "object") n.textContent = String(v);
    });
    document.querySelectorAll("[data-cfg-call]").forEach(function (n) {
      if (cfg.phoneE164) n.setAttribute("href", safeHref("tel:" + cfg.phoneE164));
    });
    document.querySelectorAll("[data-cfg-book]").forEach(function (n) {
      if (cfg.bookingUrl) n.setAttribute("href", safeHref(cfg.bookingUrl));
    });
    document.querySelectorAll("[data-cfg-directions]").forEach(function (n) {
      if (cfg.directionsUrl) n.setAttribute("href", safeHref(cfg.directionsUrl));
    });
    var st = openState(cfg);
    document.querySelectorAll("[data-open-status]").forEach(function (n) {
      if (!st) return;
      n.textContent = st.text;
      n.classList.toggle("is-open", st.open);
      n.classList.toggle("is-closed", !st.open);
    });
    document.querySelectorAll("[data-hours-body]").forEach(function (hb) {
      var rows = derivedHoursDisplay(cfg);
      if (!rows.length) return;
      hb.textContent = "";
      rows.forEach(function (r) {
        var tr = el("tr"); tr.appendChild(el("td", null, r[0])); tr.appendChild(el("td", null, r[1])); hb.appendChild(tr);
      });
    });
    var ann = document.querySelector("[data-announcement]");
    if (ann) {
      if (cfg.announcement) { ann.textContent = cfg.announcement; ann.hidden = false; } else { ann.hidden = true; }
    }
    // Menu / services: always rendered from site-config.json (the HTML holds a build-time copy from the same file).
    document.querySelectorAll("[data-menu]").forEach(function (menu) {
      if (!cfg.menu || !cfg.menu.length) return;
      menu.textContent = "";
      cfg.menu.forEach(function (s) {
        var g = el("div", "menu-group");
        g.appendChild(el("h3", null, s.section));
        var ul = el("ul", "menu-list");
        (s.items || []).forEach(function (it) {
          var li = el("li", "menu-item");
          var top = el("div", "menu-item-top");
          top.appendChild(el("span", "menu-item-name", it.name));
          top.appendChild(el("span", "menu-item-price", it.price));
          li.appendChild(top);
          if (it.duration) li.appendChild(el("p", "menu-item-dur", it.duration));
          if (it.desc) li.appendChild(el("p", "menu-item-desc", it.desc));
          if (it.tags && it.tags.length) {
            var t = el("p", "menu-item-tags");
            it.tags.forEach(function (tg) { t.appendChild(el("span", "tag", tg)); });
            li.appendChild(t);
          }
          ul.appendChild(li);
        });
        g.appendChild(ul);
        menu.appendChild(g);
      });
    });
  }

  /* ---------- guest helper v1: answers from site-config only ---------- */
  var STOP = ["the", "a", "an", "do", "you", "have", "is", "are", "what", "how", "much", "does", "cost", "price", "of", "for", "your", "i", "can", "get", "me", "please", "whats", "what's", "any", "there", "and", "with", "in", "on", "to", "it"];
  function tokens(s) { return norm(s).split(" ").filter(function (t) { return t && STOP.indexOf(t) < 0; }); }

  function findItems(cfg, q) {
    var nq = norm(q), qt = tokens(q), hits = [];
    allItems(cfg).forEach(function (x) {
      var name = norm(x.item.name), nt = tokens(x.item.name);
      var score = 0;
      if (nq.indexOf(name) >= 0) score = 10;
      else {
        var m = nt.filter(function (t) { return qt.indexOf(t) >= 0; }).length;
        if (m && (m >= 2 || nt.length === 1 || qt.some(function (t) { return t.length >= 5 && nt.indexOf(t) >= 0; }))) score = m;
      }
      if (score) hits.push({ x: x, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.map(function (h) { return h.x; });
  }
  var DEFAULT_ALIAS = { pasta: "pasta", primi: "pasta", appetizer: "antipasti", starters: "antipasti", antipasti: "antipasti", dessert: "dolci", desserts: "dolci", dolci: "dolci", mains: "secondi", entree: "secondi", entrees: "secondi", secondi: "secondi", pizza: "wood-fired" };
  function findSection(cfg, q) {
    var nq = norm(q);
    var alias = (cfg.helper && cfg.helper.sectionAliases) || DEFAULT_ALIAS;
    var keys = Object.keys(alias);
    for (var i = 0; i < keys.length; i++) {
      if (new RegExp("\\b" + keys[i] + "\\b").test(nq)) {
        var s = (cfg.menu || []).filter(function (sec) { return norm(sec.section).indexOf(norm(alias[keys[i]])) >= 0; });
        if (s.length) return s[0];
      }
    }
    return null;
  }
  function itemLine(it) {
    var s = it.name + ", " + it.price + (it.duration ? ", " + it.duration : "");
    if (it.tags && it.tags.length) s += " (" + it.tags.join(", ") + ")";
    return s;
  }
  function H(cfg) { return cfg.helper || {}; }

  function answer(cfg, raw) {
    var q = norm(raw);
    var h = H(cfg);
    var st = openState(cfg);
    var phone = cfg.phoneDisplay || "";
    var staff = h.staff || "the kitchen";
    var listNoun = h.listNoun || "menu";
    if (!q) return { text: h.emptyPrompt || "Ask about hours, the menu, prices, directions, parking or reservations." };

    // 1. allergens / medical: never guess
    var medicalAsk = /\b(allerg\w*|nuts?|peanut\w*|dairy|lactose|gluten|celiac|coeliac|shellfish|sesame|soy|egg allergy|cross[- ]contamin\w*|safe for|rash\w*|irritat\w*|eczema|psoriasis|infect\w*|medical|pregnan\w*|medication|medicine|scalp condition|ringworm|lice|burns?)\b/.test(q);
    var dietAsk = /\b(vegan|vegetarian|veggie|plant[- ]based|gluten[- ]free|dairy[- ]free)\b/.test(q);
    if (medicalAsk && !/\b(options|dishes|menu|what)\b.*\bgluten[- ]free\b|\bgluten[- ]free\b.*\b(options|dishes|menu)\b/.test(q)) {
      return { text: h.medicalRefusal || ("I can't confirm allergens or ingredients beyond what's listed on the menu. Please call and ask the kitchen directly" + (phone ? " at " + phone : "") + "."), call: true, refused: true };
    }
    if (dietAsk) {
      var tag = /\bvegan|plant/.test(q) ? "vegan" : /\bgluten/.test(q) ? "gluten-free" : /\bdairy[- ]free/.test(q) ? "dairy-free" : "vegetarian";
      var tagged = allItems(cfg).filter(function (x) { return (x.item.tags || []).map(norm).indexOf(tag) >= 0; });
      if (!tagged.length) return { text: "The " + listNoun + " doesn't list any " + (h.itemNounPlural || "dishes") + " tagged " + tag + ", so I can't confirm " + tag + " options. Please call " + staff + (phone ? " at " + phone : "") + ".", call: true, refused: true };
      return { text: (h.itemNounPluralCap || "Dishes") + " tagged " + tag + " on the " + listNoun + ":\n" + tagged.map(function (x) { return "- " + itemLine(x.item); }).join("\n") + "\nFor allergies, please call " + staff + " to confirm.", list: true };
    }

    // 2. open now
    if (/\b(open|closed|close)\b.*\b(now|right now|today|tonight|currently)\b|\b(are you|r u|you) (open|closed)\b|^open\??$|\bopen now\b/.test(q) && !/\bhours\b/.test(q)) {
      if (!st) return unknown(cfg);
      return { text: st.text + ".", status: true };
    }
    // 3. hours
    if (/\b(hours|opening|closing|open|close|closes|opens|time|when)\b/.test(q) && !/\breserv|book|appoint/.test(q)) {
      var hl = hoursLines(cfg);
      if (!hl.length) return unknown(cfg);
      var dayHit = DAY_NAMES.filter(function (d) { return q.indexOf(d.toLowerCase()) >= 0; })[0];
      if (dayHit && cfg.hours) {
        var r = cfg.hours[dayHit.slice(0, 3).toLowerCase()];
        return { text: dayHit + ": " + (r && r.length ? r.map(function (p) { return to12(p[0]) + " – " + to12(p[1]); }).join(", ") : "Closed") + (st ? "\n" + st.text + "." : "") };
      }
      return { text: "Hours:\n" + hl.map(function (x) { return "- " + x; }).join("\n") + (st ? "\n" + st.text + "." : ""), list: true };
    }
    // 3b. business-specific topics from config (checked before generic list words)
    var topics = h.topics || [];
    for (var ti = 0; ti < topics.length; ti++) {
      var tp = topics[ti];
      if (new RegExp("\\b(" + tp.match + ")\\b").test(q)) {
        var val = tp.text || (tp.field ? cfg[tp.field] : "");
        if (!val) return unknown(cfg);
        return { text: val, call: !!tp.call, book: !!tp.book && !!cfg.bookingUrl };
      }
    }
    // 4. specific item / price
    var items = findItems(cfg, q);
    if (items.length) {
      var it = items[0].item;
      var t = it.name + " is " + it.price + (it.duration ? " and takes about " + it.duration : "") + ".";
      if (it.desc) t += " " + it.desc;
      if (it.tags && it.tags.length) t += " Tagged: " + it.tags.join(", ") + ".";
      if (items.length > 1) t += "\nAlso on the " + listNoun + ": " + items.slice(1, 3).map(function (x) { return x.item.name + " (" + x.item.price + ")"; }).join(", ") + ".";
      return { text: t, book: !!h.bookOnItems };
    }
    if (/\b(price|prices|cost|how much|expensive|cheap)\b/.test(q)) {
      var sec = findSection(cfg, q);
      if (sec) return { text: sec.section + ":\n" + sec.items.map(function (i) { return "- " + itemLine(i); }).join("\n"), list: true };
      return { text: (h.priceListTitle || "Menu prices") + ":\n" + allItems(cfg).map(function (x) { return "- " + itemLine(x.item); }).join("\n"), list: true };
    }
    // 5. menu / sections
    var section = findSection(cfg, q);
    if (section) return { text: section.section + ":\n" + section.items.map(function (i) { return "- " + itemLine(i); }).join("\n"), list: true };
    var listRe = h.listWords ? new RegExp("\\b(" + h.listWords + ")\\b") : /\b(menu|dish|dishes|food|serve|eat|specials?|dinner)\b/;
    if (listRe.test(q)) {
      if (!(cfg.menu || []).length) return unknown(cfg);
      return { text: (h.listTitle || "Tonight's menu") + ":\n" + (cfg.menu || []).map(function (s) { return s.section + ": " + s.items.map(function (i) { return i.name + " " + i.price; }).join(", "); }).join("\n") + "\n" + (h.listFollowUp || "Ask about any dish for details."), list: true, menuLink: true };
    }
    // 6. reservations / booking
    if (/\b(reserv\w*|book\w*|appointments?|table|party|walk[- ]?ins?)\b/.test(q)) {
      if (!cfg.reservations) return unknown(cfg);
      return { text: cfg.reservations, call: true, book: !!cfg.bookingUrl };
    }
    // 7. parking
    if (/\b(park|parking|garage|lot|valet)\b/.test(q)) {
      if (!cfg.parking) return unknown(cfg);
      return { text: cfg.parking };
    }
    // 8. directions / location
    if (/\b(where|address|located|location|directions?|find you|map|drive|get there)\b/.test(q)) {
      if (!cfg.address) return unknown(cfg);
      return { text: "We're at " + cfg.address + ".", directions: !!cfg.directionsUrl };
    }
    // 9. phone
    if (/\b(phone|call|number|contact|reach)\b/.test(q)) {
      if (!phone) return unknown(cfg);
      return { text: "You can call us at " + phone + ".", call: true };
    }
    // 10. takeout / private dining / extra topics from config
    if (/\b(takeout|take[- ]out|to[- ]go|pickup|pick up|delivery|deliver)\b/.test(q)) {
      if (/\bdeliver/.test(q) && !cfg.delivery) return { text: "I don't have delivery information. Please call to ask" + (phone ? " at " + phone : "") + ".", call: true, refused: true };
      if (!cfg.takeout) return unknown(cfg);
      return { text: cfg.takeout, call: true };
    }
    if (/\b(private|event|events|group|catering|party room|rehearsal)\b/.test(q)) {
      if (!cfg.privateDining) return unknown(cfg);
      return { text: cfg.privateDining, call: true };
    }
    if (/\b(hi|hello|hey|good evening|good morning)\b/.test(q)) {
      return { text: (h.greeting || "Hi! I can answer questions about hours, the menu, prices, directions, parking and reservations.") + (st ? " " + st.text + "." : "") };
    }
    return unknown(cfg);
  }
  function unknown(cfg) {
    return { text: "I don't have that information here. Please call us" + (cfg.phoneDisplay ? " at " + cfg.phoneDisplay : "") + " and we'll help.", call: true, refused: true };
  }

  /* ---------- widget UI ---------- */
  function buildWidget(cfg, rootPrefix) {
    if (document.querySelector(".gh-launch")) return;
    var h = H(cfg);
    var launch = el("button", "gh-launch");
    launch.type = "button";
    launch.setAttribute("aria-expanded", "false");
    launch.setAttribute("aria-controls", "gh-panel");
    launch.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 4.5A1.5 1.5 0 014.5 3h11A1.5 1.5 0 0117 4.5v8a1.5 1.5 0 01-1.5 1.5H8l-4 3.5V14h-.5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Ask us</span>';
    var panel = el("section", "gh-panel");
    panel.id = "gh-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Ask " + (cfg.name || "us"));
    var head = el("header", "gh-head");
    var ht = el("div");
    ht.appendChild(el("strong", null, cfg.name || "Ask us"));
    ht.appendChild(el("span", "gh-sub", h.subtitle || "Hours, menu, directions"));
    var close = el("button", "gh-close", "×");
    close.type = "button"; close.setAttribute("aria-label", "Close chat");
    head.appendChild(ht); head.appendChild(close);
    var log = el("div", "gh-log");
    log.setAttribute("aria-live", "polite");
    var chips = el("div", "gh-chips");
    var form = el("form", "gh-form");
    var input = el("input", "gh-input");
    input.type = "text"; input.placeholder = h.placeholder || "Ask about hours, menu, parking…"; input.autocomplete = "off";
    input.setAttribute("aria-label", "Your question");
    var send = el("button", "gh-send", "Send"); send.type = "submit";
    form.appendChild(input); form.appendChild(send);
    var foot = el("p", "gh-foot", h.footnote || "Answers come from this restaurant's own info. For anything else, call.");
    panel.appendChild(head); panel.appendChild(log); panel.appendChild(chips); panel.appendChild(form); panel.appendChild(foot);
    document.body.appendChild(panel); document.body.appendChild(launch);

    function addMsg(text, who, res) {
      var m = el("div", "gh-msg gh-" + who);
      if (res && res.list) {
        text.split("\n").forEach(function (line) {
          if (/^- /.test(line)) { var li = el("div", "gh-li", line.slice(2)); m.appendChild(li); }
          else m.appendChild(el("div", null, line));
        });
      } else m.textContent = text;
      if (res && (res.call || res.directions || res.menuLink || res.book)) {
        var acts = el("div", "gh-acts");
        if (res.call && cfg.phoneE164) { var a = el("a", "gh-act", "Call " + cfg.phoneDisplay); a.href = safeHref("tel:" + cfg.phoneE164); acts.appendChild(a); }
        if (res.book && cfg.bookingUrl) { var b = el("a", "gh-act", cfg.bookingLabel || "Book online"); b.href = safeHref(cfg.bookingUrl); if (/^https?:/i.test(cfg.bookingUrl)) { b.target = "_blank"; b.rel = "noopener noreferrer"; } acts.appendChild(b); }
        if (res.directions) { var d = el("a", "gh-act", "Get directions"); d.href = safeHref(cfg.directionsUrl); d.target = "_blank"; d.rel = "noopener noreferrer"; acts.appendChild(d); }
        if (res.menuLink) { var ml = el("a", "gh-act", h.listLinkLabel || "See the menu"); ml.href = (rootPrefix || "") + "index.html#" + (h.listAnchor || "menu"); acts.appendChild(ml); }
        if (acts.childNodes.length) m.appendChild(acts);
      }
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }
    function ask(q) {
      addMsg(q, "user");
      var local = answer(cfg, q);
      var endpoint = cfg.helper && cfg.helper.aiEndpoint;
      if (endpoint && local.refused && !/allerg|nut|dairy|gluten|safe|rash|medical/i.test(q)) {
        var pending = addMsg("Checking…", "bot");
        fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: String(q).slice(0, 300) }) })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            pending.remove();
            if (j && typeof j.answer === "string" && j.answer) addMsg(j.answer, "bot", local); else addMsg(local.text, "bot", local);
          })
          .catch(function () { pending.remove(); addMsg(local.text, "bot", local); });
        return;
      }
      addMsg(local.text, "bot", local);
    }
    (h.chips || ["Open now?", "Hours", "Menu", "Vegetarian options", "Directions", "Parking", "Reservations"]).forEach(function (c) {
      var b = el("button", "gh-chip", c); b.type = "button";
      b.addEventListener("click", function () { ask(c); });
      chips.appendChild(b);
    });
    function open() {
      panel.hidden = false; launch.setAttribute("aria-expanded", "true");
      document.body.classList.add("gh-open");
      if (!log.childNodes.length) {
        var st = openState(cfg);
        addMsg((h.intro || "Hi! Ask me about hours, the menu, prices, directions, parking or reservations.") + (st ? " " + st.text + "." : ""), "bot");
      }
      setTimeout(function () { input.focus(); }, 50);
    }
    function shut() { panel.hidden = true; launch.setAttribute("aria-expanded", "false"); document.body.classList.remove("gh-open"); launch.focus(); }
    launch.addEventListener("click", function () { panel.hidden ? open() : shut(); });
    close.addEventListener("click", shut);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) shut(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim(); if (!q) return;
      input.value = ""; ask(q);
    });
    window.OUVIAGuestHelper = { open: open, ask: ask, answer: function (q) { return answer(cfg, q); } };
  }

  var depth = (document.body.getAttribute("data-depth") || "");
  fetch(depth + "site-config.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) {
      if (!cfg) return;
      bind(cfg);
      if (document.body.hasAttribute("data-helper")) buildWidget(cfg, depth);
    })
    .catch(function () {});
})();
