/* =========================================================
   SSTC ADMIN: FREE ACCESS BUTTON
   Subjects seedha student-page.js (SSTC_EBOOKS) se aate hain
   admin-page.html me </body> se pehle include karo
========================================================= */
(function () {
  "use strict";

  /* 👇 Apna Apps Script /exec URL */
  var API_URL = "https://script.google.com/macros/s/AKfycbzSPSlkswNdmRtJkZ0Uq3Et5hAPIBorvbgVoQvZD4e0Ed36TwPzk7bh-xSAWmdFpmqynw/exec";

  /* 👇 student-page.js ka path (admin-page.html ke saath same folder me hai to yahi rehne do) */
  var STUDENT_JS_URL = "student-page.js";

  var TOKEN_KEY = "sstcAdminToken";

  /* Ye classes hamesha dikhengi (jis class ke subjects student-page.js me nahi, wahan "abhi subjects nahi" likha aayega) */
  var CLASSES = ["6", "7", "8", "9", "10", "11", "12"];

  var DURATIONS = [
    { label: "1 Week", days: 7 },
    { label: "1 Month", days: 30 },
    { label: "3 Months", days: 90 },
    { label: "6 Months", days: 180 },
    { label: "12 Months", days: 365 }
  ];

  /* { "10": ["Science","Mathematics",...], "11": [...] } */
  var subjectMap = null;

  function findToken() {
    var stores = [sessionStorage, localStorage];
    for (var s = 0; s < stores.length; s++) {
      try {
        if (TOKEN_KEY) {
          var direct = stores[s].getItem(TOKEN_KEY);
          if (direct) return direct.replace(/^"|"$/g, "");
        }
        for (var i = 0; i < stores[s].length; i++) {
          var k = stores[s].key(i);
          var v = stores[s].getItem(k) || "";
          if (/token/i.test(k)) {
            v = v.replace(/^"|"$/g, "");
            if (v.length >= 32 && v.length < 200) return v;
          }
          if (v.charAt(0) === "{") {
            try {
              var o = JSON.parse(v);
              if (o && typeof o.token === "string" && o.token.length >= 32) return o.token;
            } catch (e) {}
          }
        }
      } catch (e) {}
    }
    return "";
  }

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function api(params) {
    var token = findToken();
    if (!token) {
      return Promise.reject(new Error("Admin token nahi mila. Logout karke dobara admin login karein."));
    }
    if (!API_URL || API_URL.indexOf("script.google.com") === -1) {
      return Promise.reject(new Error("API_URL set nahi hai."));
    }
    var q = new URLSearchParams(params);
    q.set("adminToken", token);
    return fetch(API_URL + "?" + q.toString())
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        var d;
        try { d = JSON.parse(txt); }
        catch (e) { throw new Error("Server ne JSON nahi diya. Apps Script deployment/URL check karein."); }
        if (d && d.type === "unauthorized") throw new Error("Admin login expire ho gaya. Logout karke dobara login karein.");
        if (d && d.success === false) throw new Error(d.message || "Error");
        return d;
      });
  }

  function idsFromChecked() {
    var out = [];
    document.querySelectorAll('input[type="checkbox"]:checked').forEach(function (cb) {
      if (cb.classList.contains("sfaSubj") || cb.id === "sfaAllSubj") return;
      var el = cb.parentElement;
      for (var i = 0; i < 6 && el; i++) {
        var m = (el.textContent || "").match(/SSTC\d{10}/g);
        if (m) {
          if (m.length === 1 && out.indexOf(m[0]) === -1) out.push(m[0]);
          break;
        }
        el = el.parentElement;
      }
    });
    return out;
  }

  /* ---------- styles ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#sfaBtn{position:fixed;right:18px;bottom:18px;z-index:99990;border:0;border-radius:999px;padding:12px 18px;" +
    "font:800 14px 'Nunito',sans-serif;color:#fff;cursor:pointer;background:linear-gradient(120deg,#16a34a,#0ea5e9,#7c3aed);" +
    "box-shadow:0 12px 26px rgba(14,165,233,.4);transition:transform .2s}" +
    "#sfaBtn:hover{transform:translateY(-3px)}" +
    "#sfaOverlay{position:fixed;inset:0;z-index:99995;background:rgba(9,36,75,.6);display:none;align-items:center;justify-content:center;padding:14px}" +
    "#sfaOverlay.open{display:flex}" +
    "#sfaBox{background:#fff;width:100%;max-width:620px;max-height:92vh;overflow:auto;border-radius:20px;padding:22px;" +
    "font-family:'Nunito',sans-serif;box-shadow:0 30px 70px rgba(0,0,0,.35)}" +
    "#sfaBox h3{margin:0 0 4px;font-weight:800;color:#09244b}" +
    "#sfaBox p.sub{margin:0 0 14px;color:#64748b;font-size:.85rem}" +
    "#sfaBox textarea{width:100%;min-height:90px;border:2px solid #e3e8f4;border-radius:12px;padding:10px;font-weight:700;font-size:.9rem}" +
    "#sfaBox select,#sfaBox input[type=text]{border:2px solid #e3e8f4;border-radius:10px;padding:8px;font-weight:700}" +
    ".sfaRow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}" +
    ".sfaB{border:0;border-radius:10px;padding:9px 14px;font-weight:800;cursor:pointer;font-size:.85rem}" +
    ".sfaGreen{background:#16a34a;color:#fff}.sfaGrey{background:#eef2ff;color:#4338ca}.sfaRed{background:#fee2e2;color:#b91c1c}" +
    "#sfaMsg{margin:10px 0;font-weight:700;font-size:.85rem;white-space:pre-line}" +
    ".sfaOk{color:#15803d}.sfaErr{color:#b91c1c}" +
    ".sfaLabel{font-weight:800;font-size:.85rem;color:#09244b;margin:12px 0 6px;display:block}" +
    "#sfaSubjBox{border:2px solid #e3e8f4;border-radius:12px;padding:10px}" +
    "#sfaSubjGrid{margin-top:8px}" +
    ".sfaGroupTitle{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:800;font-size:.8rem;color:#4338ca;margin:12px 0 6px;padding-bottom:4px;border-bottom:1px dashed #c7d2fe}" +
    ".sfaMini{border:0;border-radius:8px;padding:4px 9px;font-weight:800;font-size:.72rem;cursor:pointer;background:#eef2ff;color:#4338ca}" +
    ".sfaGroupGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}" +
    ".sfaEmpty{font-size:.78rem;color:#94a3b8;font-weight:700}" +
    "#sfaSubjGrid label,#sfaBox .sfaAllLbl{display:flex;align-items:center;gap:6px;font-weight:700;font-size:.82rem;" +
    "background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;padding:6px 8px;cursor:pointer}" +
    "#sfaBox .sfaAllLbl{background:#ecfdf5;border-color:#86efac;width:fit-content}" +
    "#sfaDur{display:flex;gap:6px;flex-wrap:wrap}" +
    "#sfaDur label{cursor:pointer}" +
    "#sfaDur input{display:none}" +
    "#sfaDur span{display:inline-block;padding:8px 12px;border-radius:999px;border:2px solid #e3e8f4;font-weight:800;font-size:.82rem;color:#475569}" +
    "#sfaDur input:checked+span{background:#16a34a;border-color:#16a34a;color:#fff}" +
    "#sfaList .item{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:10px;margin-top:6px;font-size:.82rem}" +
    "#sfaList small{color:#64748b}";
  document.head.appendChild(css);

  /* ---------- HTML ---------- */
  var btn = document.createElement("button");
  btn.id = "sfaBtn";
  btn.type = "button";
  btn.textContent = "🎁 Free Access";
  document.body.appendChild(btn);

  var durHtml = DURATIONS.map(function (d) {
    return '<label><input type="radio" name="sfaDurRadio" value="' + d.days + '"' +
      (d.days === 365 ? " checked" : "") + "><span>" + d.label + "</span></label>";
  }).join("");

  var overlay = document.createElement("div");
  overlay.id = "sfaOverlay";
  overlay.innerHTML =
    '<div id="sfaBox">' +
      "<h3>🎁 Special Free Access</h3>" +
      '<p class="sub">Jin bachchon ko free access dena hai unki Student ID daalein, phir subjects aur samay chunein.</p>' +
      '<textarea id="sfaIds" placeholder="SSTC2026404198, SSTC2026988944 ..."></textarea>' +
      '<div class="sfaRow">' +
        '<button type="button" class="sfaB sfaGrey" id="sfaPick">☑ Selected students lo</button>' +
      "</div>" +

      '<span class="sfaLabel">📚 Kaun se subjects free dene hain?</span>' +
      '<div id="sfaSubjBox">' +
        '<label class="sfaAllLbl"><input type="checkbox" id="sfaAllSubj" checked> Sab subjects (har student ki class ke saare Notes + Question Bank)</label>' +
        '<div id="sfaSubjGrid" style="display:none"></div>' +
      "</div>" +

      '<span class="sfaLabel">⏳ Kitne samay ke liye?</span>' +
      '<div id="sfaDur">' + durHtml + "</div>" +

      '<div class="sfaRow" style="margin-top:14px">' +
        '<button type="button" class="sfaB sfaGreen" id="sfaGrant">🎁 Free Access Do</button>' +
        '<button type="button" class="sfaB sfaRed" id="sfaRevoke">↩ Free Access Hatao</button>' +
        '<button type="button" class="sfaB sfaGrey" id="sfaClose">Band karo</button>' +
      "</div>" +
      '<div id="sfaMsg"></div>' +
      '<h4 style="margin:14px 0 0;font-size:.95rem;color:#09244b">Abhi free access wale students</h4>' +
      '<div id="sfaList"></div>' +
    "</div>";
  document.body.appendChild(overlay);

  var $ = function (id) { return document.getElementById(id); };

  function msg(text, ok) {
    var m = $("sfaMsg");
    m.className = ok ? "sfaOk" : "sfaErr";
    m.textContent = text;
  }

  function selectedDays() {
    var r = document.querySelector('input[name="sfaDurRadio"]:checked');
    return r ? Number(r.value) : 365;
  }

  function durationLabel(days) {
    for (var i = 0; i < DURATIONS.length; i++) if (DURATIONS[i].days === days) return DURATIONS[i].label;
    return days + " din";
  }

  /* ---------- subjects: student-page.js se ---------- */

  function extractEbooks(jsText) {
    var start = jsText.indexOf("const SSTC_EBOOKS");
    if (start === -1) throw new Error("student-page.js me SSTC_EBOOKS nahi mila.");

    var open = jsText.indexOf("{", start);
    var endMark = jsText.indexOf("DOM READY", start);
    var slice = endMark > -1 ? jsText.slice(open, endMark) : jsText.slice(open);
    var last = slice.lastIndexOf("};");
    if (last === -1) throw new Error("SSTC_EBOOKS ka end nahi mila.");

    var objText = slice.slice(0, last + 1);
    return (new Function("return (" + objText + ");"))();
  }

  function loadSubjects() {
    if (subjectMap) return Promise.resolve(subjectMap);

    $("sfaSubjGrid").innerHTML = "<small>Subjects student-page.js se load ho rahe hain...</small>";

    return fetch(STUDENT_JS_URL + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("student-page.js nahi mili (HTTP " + r.status + ")");
        return r.text();
      })
      .then(function (txt) {
        var ebooks = extractEbooks(txt);
        var map = {};

        CLASSES.forEach(function (c) { map[c] = []; });

        Object.keys(ebooks).forEach(function (c) {
          map[c] = Object.keys(ebooks[c] || {});
        });

        subjectMap = map;
        renderSubjectGrid();
        return map;
      })
      .catch(function (e) {
        subjectMap = null;
        $("sfaSubjGrid").innerHTML =
          '<small class="sfaErr">Subjects load nahi hue: ' + esc(e.message) +
          "<br>STUDENT_JS_URL check karein. Tab tak sirf \"Sab subjects\" use karein.</small>";
        return null;
      });
  }

  function classOrder(a, b) { return Number(a) - Number(b); }

  function renderSubjectGrid() {
    var classes = Object.keys(subjectMap).sort(classOrder);

    $("sfaSubjGrid").innerHTML = classes.map(function (c) {
      var subs = subjectMap[c];
      var title = '<div class="sfaGroupTitle"><span>Class ' + esc(c) + " (" + subs.length + ' subjects)</span>' +
        (subs.length ? '<button type="button" class="sfaMini" data-allcls="' + esc(c) + '">Sab chuno / hatao</button>' : "") +
        "</div>";

      if (!subs.length) {
        return title + '<div class="sfaEmpty">Is class ke subjects abhi student-page.js me nahi hain.</div>';
      }

      return title + '<div class="sfaGroupGrid">' + subs.map(function (s) {
        return '<label><input type="checkbox" class="sfaSubj" data-cls="' + esc(c) + '" value="' + esc(s) + '"> ' + esc(s) + "</label>";
      }).join("") + "</div>";
    }).join("");
  }

  /* Backend ko bhejne ke liye: {"10":["Science",...],"11":[...]} ; kuch nahi chuna to "" */
  function getSubjectsByClassParam() {
    if ($("sfaAllSubj").checked) {
      if (!subjectMap) return "";      /* load fail: backend purani default list lega */
      return JSON.stringify(subjectMap);
    }

    var out = {};
    var any = false;

    document.querySelectorAll(".sfaSubj:checked").forEach(function (c) {
      var cls = c.getAttribute("data-cls");
      (out[cls] = out[cls] || []).push(c.value);
      any = true;
    });

    return any ? JSON.stringify(out) : "";
  }

  function countPicked(json) {
    if (!json) return 0;
    var n = 0, m = JSON.parse(json);
    Object.keys(m).forEach(function (k) { n += m[k].length; });
    return n;
  }

  $("sfaAllSubj").onchange = function () {
    var show = !this.checked;
    $("sfaSubjGrid").style.display = show ? "block" : "none";
    if (show) loadSubjects();
  };

  $("sfaSubjGrid").addEventListener("click", function (e) {
    var cls = e.target && e.target.getAttribute && e.target.getAttribute("data-allcls");
    if (!cls) return;

    var boxes = document.querySelectorAll('.sfaSubj[data-cls="' + cls + '"]');
    var allOn = true;
    boxes.forEach(function (b) { if (!b.checked) allOn = false; });
    boxes.forEach(function (b) { b.checked = !allOn; });
  });

  function refreshMainPage() {
    var buttons = document.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      if (/refresh/i.test(buttons[i].textContent) && buttons[i].id !== "sfaBtn") {
        buttons[i].click();
        break;
      }
    }
  }

  function loadList() {
    $("sfaList").innerHTML = "<small>Load ho raha hai...</small>";
    api({ action: "listfreeaccess" }).then(function (d) {
      if (!d.list || !d.list.length) {
        $("sfaList").innerHTML = "<small>Abhi koi nahi.</small>";
        return;
      }
      $("sfaList").innerHTML = d.list.map(function (s) {
        var exp = s.expiryDate ? new Date(s.expiryDate).toLocaleDateString("en-IN") : "-";
        return '<div class="item"><div><b>' + esc(s.studentId) + "</b> · " + esc(s.fullName) +
          "<br><small>Class " + esc(s.className) + " · " + s.subjects + " subjects · Expiry: " + exp +
          (s.expired ? " (Expired)" : "") + '</small></div><button type="button" class="sfaB sfaRed" data-id="' +
          esc(s.studentId) + '">Hatao</button></div>';
      }).join("");
    }).catch(function (e) {
      $("sfaList").innerHTML = '<small class="sfaErr">' + esc(e.message) + "</small>";
    });
  }

  btn.onclick = function () {
    var picked = idsFromChecked();
    if (picked.length) $("sfaIds").value = picked.join(", ");
    $("sfaMsg").textContent = "";
    overlay.classList.add("open");
    loadSubjects();
    loadList();
  };

  $("sfaClose").onclick = function () { overlay.classList.remove("open"); };
  overlay.addEventListener("click", function (e) { if (e.target === overlay) overlay.classList.remove("open"); });

  $("sfaPick").onclick = function () {
    var picked = idsFromChecked();
    if (!picked.length) { msg("Pehle list me se students select (tick) karein.", false); return; }
    $("sfaIds").value = picked.join(", ");
    msg(picked.length + " student(s) le liye.", true);
  };

  $("sfaGrant").onclick = function () {
    var ids = $("sfaIds").value.trim();
    if (!ids) { msg("Student ID daalein.", false); return; }

    var byClass = getSubjectsByClassParam();

    if (!$("sfaAllSubj").checked && !byClass) {
      msg("Kam se kam ek subject select karein.", false);
      return;
    }

    var days = selectedDays();
    var subjText = $("sfaAllSubj").checked
      ? "SAARE subjects"
      : countPicked(byClass) + " chune hue subject(s)";

    if (!confirm("In students ko " + subjText + " " + durationLabel(days) + " ke liye FREE de dein?")) return;

    msg("Please wait...", true);

    api({
      action: "grantfreeaccess",
      studentIds: ids,
      days: days,
      months: Math.max(1, Math.round(days / 30)),
      subjectsByClass: byClass
    }).then(function (d) {
      var t = "✅ " + d.message;
      if (d.notFound && d.notFound.length) t += "\n⚠️ Ye ID nahi mili: " + d.notFound.join(", ");
      msg(t, true);
      loadList();
      refreshMainPage();
    }).catch(function (e) { msg("❌ " + e.message, false); });
  };

  $("sfaRevoke").onclick = function () {
    var ids = $("sfaIds").value.trim();
    if (!ids) { msg("Student ID daalein.", false); return; }
    if (!confirm("In students ka free access hata dein?")) return;

    msg("Please wait...", true);
    api({ action: "revokefreeaccess", studentIds: ids }).then(function (d) {
      msg("✅ " + d.message, true);
      loadList();
      refreshMainPage();
    }).catch(function (e) { msg("❌ " + e.message, false); });
  };

  $("sfaList").addEventListener("click", function (e) {
    var id = e.target && e.target.getAttribute("data-id");
    if (!id) return;
    if (!confirm(id + " ka free access hata dein?")) return;
    api({ action: "revokefreeaccess", studentIds: id }).then(function (d) {
      msg("✅ " + d.message, true);
      loadList();
      refreshMainPage();
    }).catch(function (err) { msg("❌ " + err.message, false); });
  });
})();
