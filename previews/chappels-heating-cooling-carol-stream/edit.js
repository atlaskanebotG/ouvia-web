(function () {
  "use strict";
  var cfg = null;
  var DAYS = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]];
  var fields = (document.body.getAttribute("data-fields") || "name,announcement,headline,tagline,phoneDisplay,phoneE164,address,reservations,parking,takeout,privateDining").split(",");
  function renderPreview() {
    var out = document.getElementById("json-preview");
    if (out && cfg) out.textContent = JSON.stringify(cfg, null, 2);
  }
  function field(labelText, value, onInput, type) {
    var row = document.createElement("div"); row.className = "field" + (type === "inline" ? " field-inline" : "");
    var lab = document.createElement("label"); lab.textContent = labelText;
    var inp = document.createElement("input"); inp.type = "text"; inp.value = value || "";
    inp.addEventListener("input", function () { onInput(inp.value); renderPreview(); });
    row.appendChild(lab); row.appendChild(inp);
    return row;
  }
  function heading(text) { var h = document.createElement("h2"); h.textContent = text; return h; }
  function note(text) { var p = document.createElement("p"); p.className = "editor-note"; p.textContent = text; return p; }

  fetch("./site-config.json", { cache: "no-cache" })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      cfg = data;
      fields.forEach(function (k) {
        var inp = document.getElementById("f-" + k);
        if (inp) {
          inp.value = cfg[k] || "";
          inp.addEventListener("input", function () { cfg[k] = inp.value; renderPreview(); });
        }
      });

      // Hours: one open/close pair per day. Blank both = closed that day.
      var hoursBox = document.getElementById("hours-fields");
      if (hoursBox) {
        cfg.hours = cfg.hours || {};
        var grid = document.createElement("div"); grid.className = "hours-edit";
        DAYS.forEach(function (d) {
          var row = document.createElement("div"); row.className = "hours-edit-row";
          var lab = document.createElement("span"); lab.className = "hours-edit-day"; lab.textContent = d[1];
          var open = document.createElement("input"); open.type = "time"; open.setAttribute("aria-label", d[1] + " opens");
          var close = document.createElement("input"); close.type = "time"; close.setAttribute("aria-label", d[1] + " closes");
          var cur = cfg.hours[d[0]];
          if (cur && cur.length) { open.value = cur[0][0]; close.value = cur[0][1]; }
          function upd() {
            if (open.value && close.value) cfg.hours[d[0]] = [[open.value, close.value]];
            else cfg.hours[d[0]] = null;
            cfg.hoursDisplay = null;
            delete cfg.hoursDisplay;
            renderPreview();
          }
          open.addEventListener("input", upd); close.addEventListener("input", upd);
          var dash = document.createElement("span"); dash.textContent = "to"; dash.className = "hours-edit-to";
          row.appendChild(lab); row.appendChild(open); row.appendChild(dash); row.appendChild(close);
          grid.appendChild(row);
        });
        hoursBox.appendChild(grid);
        hoursBox.appendChild(note("Leave both times blank for a closed day. The hours table, the open/closed line and the Ask us helper all read these times."));
      }

      // Menu / services: name, price, description, dietary tags (and duration when used).
      var menuBox = document.getElementById("menu-fields");
      var useDuration = document.body.hasAttribute("data-durations");
      var tagLabel = document.body.getAttribute("data-tag-label") || "Dietary tags";
      (cfg.menu || []).forEach(function (sec, si) {
        var h = document.createElement("h3"); h.className = "editor-sec"; h.textContent = sec.section; menuBox.appendChild(h);
        (sec.items || []).forEach(function (it, ii) {
          var box = document.createElement("fieldset"); box.className = "editor-item";
          var lg = document.createElement("legend"); lg.textContent = it.name; box.appendChild(lg);
          var g = document.createElement("div"); g.className = "editor-item-grid";
          g.appendChild(field("Name", it.name, function (v) { cfg.menu[si].items[ii].name = v; lg.textContent = v; }));
          g.appendChild(field("Price", it.price, function (v) { cfg.menu[si].items[ii].price = v; }));
          if (useDuration) g.appendChild(field("Duration", it.duration, function (v) { cfg.menu[si].items[ii].duration = v; }));
          box.appendChild(g);
          box.appendChild(field("Description", it.desc, function (v) { cfg.menu[si].items[ii].desc = v; }));
          box.appendChild(field(tagLabel + " (comma separated)", (it.tags || []).join(", "), function (v) {
            cfg.menu[si].items[ii].tags = v.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
          }));
          menuBox.appendChild(box);
        });
      });
      renderPreview();
    });
  var dl = document.getElementById("btn-download");
  if (dl) dl.addEventListener("click", function () {
    if (!cfg) return;
    var blob = new Blob([JSON.stringify(cfg, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "site-config.json"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
})();
