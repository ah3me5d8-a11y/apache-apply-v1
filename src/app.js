/* Apache — applicant experience logic (zones, calculator, form, FAQ) */
(function () {
  "use strict";
  var D = window.RiderFlowData;
  var MISSING = D.MISSING;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) { return Number(n).toLocaleString("en-US"); }
  // Preferred default shift: 9h when offered, otherwise the zone's first shift.
  function preferredShift(zone) { return zone.shifts.indexOf(9) > -1 ? 9 : zone.shifts[0]; }

  /* ---------------- State ---------------- */
  var state = {
    zoneId: "mokattam",
    calcShift: 9,
    calcDays: 7,
    formShift: null
  };

  /* ---------------- Smooth scroll (respect sticky header) ---------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var y = el.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      history.replaceState(null, "", id);
    });
  });

  /* ---------------- Reveal on scroll ---------------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ================= Zones & pricing ================= */
  var pillsCtn = $("zonePillsCtn");
  var detailCtn = $("zoneDetailCtn");

  function priceCard(icon, label, value, extraClass) {
    var missing = value === null || value === undefined;
    return '<div class="price-card ' + (extraClass || "") + (missing ? " missing" : "") + '">' +
      '<div class="ic">' + icon + '</div>' +
      '<div class="lbl">' + label + '</div>' +
      '<div class="val">' + (missing ? "⏳ " + MISSING : esc(value)) + '</div></div>';
  }

  function renderZoneDetail(zone) {
    // Zone detail intentionally shows only the weekly hourly pay — no weekly order-count tiers.
    var shifts = zone.shifts.slice().sort(function (a, b) { return b - a; });
    var hourlyHtml = "";
    var hourlyRateText = zone.hourlyRate != null ? num(zone.hourlyRate) + " جنيه لكل ساعة" : MISSING;
    var hasHourly = zone.hourlyRate != null || (zone.hourly && Object.keys(zone.hourly).length);
    if (shifts.length && hasHourly) {
      var rows = shifts.map(function (s) {
        var h6 = D.hourlyWeekly(zone, s, 6);
        var h7 = D.hourlyWeekly(zone, s, 7);
        return "<tr><td>" + num(s) + " ساعات</td>" +
          '<td class="pos">' + (h6 != null ? num(h6) + " جنيه" : MISSING) + "</td>" +
          '<td class="pos">' + (h7 != null ? num(h7) + " جنيه" : MISSING) + "</td></tr>";
      }).join("");
      hourlyHtml = '<table class="shift-table"><thead><tr><th>الشيفت</th><th>٦ أيام / أسبوع</th><th>٧ أيام / أسبوع</th></tr></thead><tbody>' + rows + "</tbody></table>";
      if (zone.hourlyRate != null) {
        hourlyHtml += '<div class="zd-note" style="margin-top:8px">معدل قبض الساعة: <b>' + hourlyRateText + "</b>.</div>";
      }
    } else {
      hourlyHtml = '<div class="zd-note" style="margin-top:0">⏳ قبض الساعات لـ ' + esc(zone.nameAr) + ' — ' + MISSING + ' عند التواصل مع فريق التوظيف. الشيفت المتاح هنا: ' +
        zone.shifts.map(function (s) { return num(s) + " ساعات"; }).join("، ") + ".</div>";
    }

    var welcomeHtml = zone.welcomeBonus !== null
      ? '<div class="wf">🎁 البونص الترحيبي: <b>' + num(zone.welcomeBonus) + ' جنيه</b> خلال الشهر الأول من العمل</div>'
      : '<div class="wf" style="color:#5b6b84">🎁 البونص الترحيبي: ' + MISSING + '</div>';

    detailCtn.innerHTML =
      '<div class="zd-head"><div><h3>📍 ' + esc(zone.nameAr) + '</h3><div class="en">' + esc(zone.nameEn) + '</div></div>' +
      '<div>' + zone.areas.map(function (a) { return '<span class="chip">📍 ' + esc(a) + "</span>"; }).join("") + "</div></div>" +

      '<div class="price-grid">' +
        priceCard("🛵", "الأوردر الناجح الأول (أول ٣ كم)", zone.firstOrder !== null ? num(zone.firstOrder) + " جنيه" : null, "hero-price") +
        priceCard("📏", "الكيلومتر الإضافي", zone.addKm !== null ? num(zone.addKm) + " جنيه" : null) +
        priceCard("↩️", "الكيلومتر الإضافي — أوردر دروبد", zone.droppedAddKm !== null ? num(zone.droppedAddKm) + " جنيه" : null) +
      "</div>" +

      '<div class="zd-box" style="margin-top:16px"><h4>⏰ القبض الأسبوعي (قبض الساعات)</h4>' + hourlyHtml + "</div>" +

      (zone.id === "dokki"
        ? '<div class="zd-note">ℹ️ الدقي فيها شيفت ٥ ساعات بس حالياً، بمتوسط متوقع حوالي ١٠ أوردرات في اليوم. والدقي والمعادي ليهم نفس معدل قبض الساعات: <b>' + hourlyRateText + '</b>. باقي سعر الأوردر والبونص يتم التأكيد عند التواصل.</div>'
        : zone.id === "maadi"
          ? '<div class="zd-note">ℹ️ المعادي والدقي ليهم نفس معدل قبض الساعات: <b>' + hourlyRateText + '</b>. باقي سعر الأوردر والبونص يتم التأكيد عند التواصل.</div>'
          : zone.droppedAddKm === null
          ? '<div class="zd-note">ℹ️ بعض بنود التسعيرة لمنطقة ' + esc(zone.nameAr) + ' لسه ' + MISSING + ' عند التواصل مع فريق التوظيف، ومش بنحط أي رقم غير مؤكد.</div>'
          : "") +

      '<div class="zd-foot">' + welcomeHtml +
        '<button type="button" class="btn btn-yellow btn-sm" data-apply-zone="' + zone.id + '">قدّم على ' + esc(zone.areas[0]) + " 🚀</button></div>";

    var applyBtn = detailCtn.querySelector("[data-apply-zone]");
    if (applyBtn) {
      applyBtn.addEventListener("click", function () { applyForZone(zone.id); });
    }
  }

  function selectZone(id, opts) {
    state.zoneId = id;
    pillsCtn.querySelectorAll(".zone-pill").forEach(function (p) {
      var on = p.dataset.zone === id;
      p.classList.toggle("active", on);
      p.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderZoneDetail(D.zoneById(id));
    if (!opts || !opts.keepCalc) syncCalcToZone();
    if (!opts || !opts.keepForm) syncFormToZone(id);
  }

  D.ZONES.forEach(function (z) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "zone-pill";
    b.dataset.zone = z.id;
    b.setAttribute("role", "tab");
    b.innerHTML = '<span class="zcode">' + z.code + "</span>" + esc(z.nameAr);
    b.addEventListener("click", function () { selectZone(z.id); });
    pillsCtn.appendChild(b);
  });

  /* ================= Calculator ================= */
  var calcZoneSelect = $("calcZoneSelect");
  var calcShiftBtns = $("calcShiftBtns");
  var calcDaysBtns = $("calcDaysBtns");
  var calcResults = $("calcResultsCtn");
  var calcMonthly = $("calcMonthlyCtn");

  D.ZONES.forEach(function (z) {
    var o = document.createElement("option");
    o.value = z.id;
    o.textContent = z.nameAr + " — " + z.nameEn;
    calcZoneSelect.appendChild(o);
  });

  function renderCalcShiftBtns(zone) {
    calcShiftBtns.innerHTML = "";
    zone.shifts.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = num(s) + " ساعات";
      b.dataset.shift = String(s);
      if (state.calcShift === s) b.classList.add("active");
      b.addEventListener("click", function () { state.calcShift = s; renderCalculator(); });
      calcShiftBtns.appendChild(b);
    });
  }

  function resCard(lbl, val, sub, cls) {
    var missing = val === null || val === undefined;
    return '<div class="res-card ' + (cls || "") + (missing ? " missing-card" : "") + '">' +
      '<div class="r-lbl">' + lbl + '</div><div class="r-val">' + (missing ? "⏳ " + MISSING : val) + "</div>" +
      (sub ? '<div class="r-sub">' + sub + "</div>" : "") + "</div>";
  }

  function renderCalculator() {
    var zone = D.zoneById(calcZoneSelect.value || state.zoneId);
    if (zone.shifts.indexOf(state.calcShift) === -1) state.calcShift = preferredShift(zone);
    renderCalcShiftBtns(zone);
    calcDaysBtns.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("active", Number(b.dataset.days) === state.calcDays);
    });

    var r = D.calculate(zone, state.calcShift, state.calcDays);

    // Bonus progress toward the next tier
    var bonusSub = "", bonusProgress = "";
    if (zone.weeklyBonusTiers) {
      if (r.bonusTier) {
        var idx = zone.weeklyBonusTiers.indexOf(r.bonusTier);
        var next = zone.weeklyBonusTiers[idx + 1];
        bonusSub = "وصلت لمستوى +" + num(r.bonusTier.perOrder) + " جنيه للأوردر المؤهل 🎉";
        if (next) {
          var pct = Math.min(100, Math.round((r.weeklyOrders / next.orders) * 100));
          bonusProgress = '<div class="bonus-progress"><div class="bp-bar"><div class="bp-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="bp-txt">فاضلك ' + num(next.orders - r.weeklyOrders) + ' أوردرات في الأسبوع عشان توصل لمستوى +' + num(next.perOrder) + " جنيه</div></div>";
        }
      } else {
        var first = zone.weeklyBonusTiers[0];
        var pct0 = Math.min(100, Math.round((r.weeklyOrders / first.orders) * 100));
        bonusSub = "محتاج توصل لـ " + num(first.orders) + " أوردرات في الأسبوع عشان تبدأ البونص";
        bonusProgress = '<div class="bonus-progress"><div class="bp-bar"><div class="bp-fill" style="width:' + pct0 + '%"></div></div>' +
          '<div class="bp-txt">أنت عندك تقديرياً ' + num(r.weeklyOrders) + " من " + num(first.orders) + " أوردرات</div></div>";
      }
    }

    var baseSub = zone.firstOrder !== null
      ? "تقدير على أساس سعر الأوردر الأول (" + num(zone.firstOrder) + " جنيه لأول ٣ كم) × " + num(r.weeklyOrders) + " أوردر — الرقم الفعلي بيختلف حسب مسافة كل أوردر"
      : null;

    calcResults.innerHTML =
      resCard("🛵 أوردرات يومية متوقعة (متوسط)", r.dailyOrders !== null ? num(r.dailyOrders) + " أوردر" : null, "متوسط تقديري للشيفت ده — مش عدد مضمون") +
      resCard("📅 أوردرات أسبوعية متوقعة", r.weeklyOrders !== null ? num(r.weeklyOrders) + " أوردر" : null, num(r.dailyOrders) + " × " + num(state.calcDays) + " أيام شغل") +
      resCard("💰 أرباح الأوردرات الأساسية / أسبوع", r.baseWeekly !== null ? D.fmtEGP(r.baseWeekly) : null, baseSub, "money") +
      (function () {
        var c = resCard("🏆 البونص الأسبوعي", r.bonusWeekly === 0 ? "0 جنيه" : (r.bonusWeekly !== null ? "+" + D.fmtEGP(r.bonusWeekly) : null), bonusSub, "money");
        return bonusProgress ? c.replace("</div>", bonusProgress + "</div>") : c;
      })() +
      resCard("⏰ قبض الساعات / أسبوع", r.hourlyWeekly !== null ? D.fmtEGP(r.hourlyWeekly) : null,
        r.hourlyWeekly !== null
          ? (zone.hourlyRate != null
            ? num(zone.hourlyRate) + " جنيه/ساعة × " + num(state.calcShift) + " ساعة × " + num(state.calcDays) + " أيام — نظام منفصل عن أرباح الأوردرات"
            : "شيفت " + num(state.calcShift) + " ساعة × " + num(state.calcDays) + " أيام — نظام منفصل عن أرباح الأوردرات")
          : (zone.shifts.indexOf(state.calcShift) > -1 && D.hourlyWeekly(zone, state.calcShift, state.calcDays) === null ? "الشيفت ده مش مؤكد بقبض ساعات في المنطقة دي" : null), "hourly") +
      resCard("🎁 البونص الترحيبي (شهر أول)", zone.welcomeBonus !== null ? D.fmtEGP(zone.welcomeBonus) : null,
        zone.welcomeBonus !== null ? "مرة واحدة خلال الشهر الأول — معروض لوحده ومش داخل في الحساب الشهري" : null, "welcome");

    var monthlyHtml = "";
    if (r.monthlyOrders !== null) {
      monthlyHtml += '<div class="monthly-card orders"><div class="m-lbl">📆 تقدير شهري — نظام الأوردرات<small>أرباح الأوردرات + البونص الأسبوعي × ٤ أسابيع، تقديري</small></div><div class="m-val">≈ ' + D.fmtEGP(r.monthlyOrders) + "</div></div>";
    }
    if (r.monthlyHourly !== null) {
      monthlyHtml += '<div class="monthly-card hours"><div class="m-lbl">📆 تقدير شهري — نظام قبض الساعات<small>قبض الساعات الأسبوعي × ٤ أسابيع، تقديري</small></div><div class="m-val">≈ ' + D.fmtEGP(r.monthlyHourly) + "</div></div>";
    }
    if (!monthlyHtml && r.baseWeekly === null && r.hourlyWeekly === null) {
      monthlyHtml = '<div class="monthly-card orders" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.25)"><div class="m-lbl">📆 التقدير الشهري لـ ' + esc(zone.nameAr) + '<small>تسعيرة وقبض ' + esc(zone.nameAr) + ' ' + MISSING + '</small></div><div class="m-val" style="color:#b9cdee;font-size:16px">⏳ ' + MISSING + "</div></div>";
    }
    calcMonthly.innerHTML = monthlyHtml;
  }

  calcZoneSelect.addEventListener("change", function () {
    selectZone(calcZoneSelect.value);
  });
  calcDaysBtns.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () { state.calcDays = Number(b.dataset.days); renderCalculator(); });
  });

  function syncCalcToZone() {
    var zone = D.zoneById(state.zoneId);
    calcZoneSelect.value = zone.id;
    if (zone.shifts.indexOf(state.calcShift) === -1) state.calcShift = preferredShift(zone);
    renderCalculator();
  }

  /* ================= Application form ================= */
  var form = $("applyForm");
  var zoneInput = $("zoneInput");
  var shiftRow = $("shiftRadioRow");
  var shiftHint = $("shiftHint");

  D.ZONES.forEach(function (z) {
    var o = document.createElement("option");
    o.value = z.id;
    o.textContent = z.nameAr + " — " + z.nameEn;
    zoneInput.appendChild(o);
  });

  // Keep the main zone pills, calculator and form zone in sync.
  function applyForZone(id) {
    selectZone(id);
    var y = $("apply").getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }

  function renderFormShifts(zone) {
    shiftRow.innerHTML = "";
    var icons = { 5: "🌤️", 9: "☀️", 12: "🌙" };
    var labels = { 5: "٥ ساعات", 9: "٩ ساعات", 12: "١٢ ساعة" };
    zone.shifts.forEach(function (s) {
      var lbl = document.createElement("label");
      lbl.className = "opt-card";
      var checked = state.formShift === s ? " checked" : "";
      lbl.innerHTML = '<input type="radio" name="formShift" value="' + s + '"' + checked + ">" +
        '<span class="oc"><span class="ic">' + icons[s] + "</span>" + labels[s] +
        "<small style='font-size:11px;color:#8496b3;font-weight:700'>~" + num(D.SHIFT_AVG_ORDERS[s]) + " أوردرات / يوم</small></span>";
      shiftRow.appendChild(lbl);
    });
    shiftRow.querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("change", function () {
        state.formShift = Number(inp.value);
        hideErr("shiftErr");
        updateSummary();
      });
    });
    shiftHint.textContent = zone.id === "dokki"
      ? "الدقي فيها شيفت ٥ ساعات بس حالياً، بمتوسط متوقع حوالي ١٠ أوردرات في اليوم."
      : "الأوردرات اليومية المكتوبة متوسطات تقديرية حسب الشيفت، والمتاح في كل منطقة بيظهر حسب اختيارك فوق.";
  }

  function pricingSummaryLines(zone, shift) {
    var lines = [];
    lines.push({ k: "المنطقة", v: zone.nameAr });
    lines.push({ k: "الشيفت المفضل", v: shift ? num(shift) + " ساعة" : "—" });
    lines.push({ k: "سعر الأوردر الأول (أول ٣ كم)", v: zone.firstOrder !== null ? num(zone.firstOrder) + " جنيه" : MISSING, cls: "gold" });
    lines.push({ k: "الكيلومتر الإضافي", v: zone.addKm !== null ? num(zone.addKm) + " جنيه" : MISSING });
    var h6 = shift ? D.hourlyWeekly(zone, shift, 6) : null;
    var h7 = shift ? D.hourlyWeekly(zone, shift, 7) : null;
    var hourlyTxt = MISSING;
    if (h6 !== null || h7 !== null) {
      hourlyTxt = (h6 !== null ? num(h6) + " جنيه (٦ أيام)" : MISSING) + " / " + (h7 !== null ? num(h7) + " جنيه (٧ أيام)" : MISSING);
    }
    lines.push({ k: "قبض الساعات الأسبوعي", v: hourlyTxt, cls: "gold" });
    lines.push({ k: "البونص الترحيبي (شهر أول)", v: zone.welcomeBonus !== null ? num(zone.welcomeBonus) + " جنيه" : MISSING, cls: "green" });
    return lines;
  }

  function updateSummary() {
    var zone = D.zoneById(zoneInput.value || state.zoneId);
    $("sumZoneEl").textContent = zone.nameAr;
    $("sumShiftEl").textContent = state.formShift ? num(state.formShift) + " ساعة" : "—";
    $("sumFirstEl").textContent = zone.firstOrder !== null ? num(zone.firstOrder) + " جنيه" : MISSING;
    var h = state.formShift ? D.hourlyWeekly(zone, state.formShift, 7) : null;
    var h6 = state.formShift ? D.hourlyWeekly(zone, state.formShift, 6) : null;
    $("sumHourlyEl").textContent = (h !== null || h6 !== null)
      ? (h6 !== null ? num(h6) + " / " : "") + (h !== null ? num(h) + " جنيه" : MISSING)
      : MISSING;
    $("sumWelcomeEl").textContent = zone.welcomeBonus !== null ? num(zone.welcomeBonus) + " جنيه" : MISSING;
  }

  function syncFormToZone(id) {
    var zone = D.zoneById(id);
    zoneInput.value = zone.id;
    if (zone.shifts.indexOf(state.formShift) === -1) state.formShift = preferredShift(zone);
    renderFormShifts(zone);
    updateSummary();
  }

  zoneInput.addEventListener("change", function () { selectZone(zoneInput.value); });

  /* ---- Form validation ---- */
  function showErr(id, fieldEl) {
    $(id).classList.add("show");
    if (fieldEl) fieldEl.classList.add("err");
  }
  function hideErr(id) {
    $(id).classList.remove("show");
    var map = { fullNameErr: "fullNameInput", phoneErr: "phoneInput", startDateErr: "startDateInput" };
    if (map[id]) $(map[id]).classList.remove("err");
  }
  ["fullNameInput", "phoneInput", "startDateInput"].forEach(function (fid) {
    $(fid).addEventListener("input", function () {
      var errMap = { fullNameInput: "fullNameErr", phoneInput: "phoneErr", startDateInput: "startDateErr" };
      hideErr(errMap[fid]);
    });
  });

  var PHONE_RE = /^01[0125][0-9]{8}$/;
  function validateForm() {
    // Only the mobile number is required — every other field is optional.
    var ok = true;
    var name = $("fullNameInput").value.trim().replace(/\s+/g, " ");
    var phone = $("phoneInput").value.trim().replace(/[\s-]/g, "");
    if (!PHONE_RE.test(phone)) { showErr("phoneErr", $("phoneInput")); ok = false; }
    var dateVal = $("startDateInput").value;
    return {
      ok: ok,
      data: {
        fullName: name,
        phone: phone,
        zoneId: $("zoneInput").value,
        shift: state.formShift,
        transport: document.querySelector('input[name="transport"]:checked')?.value || "موتوسيكل",
        experience: document.querySelector('input[name="experience"]:checked')?.value || "",
        startDate: dateVal,
        notes: $("notesInput").value.trim().slice(0, 1000)
      }
    };
  }

  /* ---- Storage: Supabase when configured, local demo fallback otherwise ---- */
  var supaCfg = window.RIDERFLOW_SUPABASE || {};
  var supabaseReady = !!(supaCfg.url && supaCfg.anonKey);
  var LS_KEY = "riderflow_applications_v1";

  /* ---- Live submission: Google Sheet record + WhatsApp delivery to the recruiter ---- */
  var APPLY_ENDPOINT = "https://script.google.com/macros/s/AKfycbxZEZah6GhiJCH8S4hgkZLfyJJXnF4KHk8w--13PcAQ20Nk9_UMViapu3CiMDzxIk9b/exec";
  var WHATSAPP_NUMBER = "201004932499"; // +20 100 493 2499 — recruitment WhatsApp

  $("privacyNote").textContent = "🔒 اسمك ورقم موبايلك بيتسجلوا في شيت Google خاص بفريق التوظيف بس، وبيتبعت منهم رسالة على واتساب التوظيف عشان يوصلك بسرعة. الشيت مش متاح لأي حد، ورقمك مش بيتنشر ولا بيظهر في أي مكان عام.";

  function loadLocalApps() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveLocalApp(rec) {
    var apps = loadLocalApps();
    apps.push(rec);
    localStorage.setItem(LS_KEY, JSON.stringify(apps));
  }
  function localDuplicate(phone, zoneId) {
    return loadLocalApps().some(function (a) { return a.phone === phone && (a.zone_id === zoneId || a.zone === zoneId); });
  }

  function makeReference() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    return "RF-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + rand;
  }

  function shiftText(shift) { return num(shift) + " ساعات"; }

  function buildWhatsAppLink(data, ref) {
    var zone = D.zoneById(data.zoneId);
    var lines = [
      "🚀 طلب تقديم جديد — Apache (رابيت)",
      "",
      "رقم الطلب: " + ref,
      "الاسم: " + (data.fullName || "—"),
      "الموبايل: " + data.phone,
      "المنطقة: " + zone.nameAr,
      "الشيفت المفضل: " + shiftText(data.shift),
      "وسيلة التنقل: " + (data.transport || "—"),
      "خبرة سابقة: " + (data.experience || "—"),
      "تاريخ البداية: " + (data.startDate || "—"),
      "ملاحظات: " + (data.notes || "—")
    ];
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  /* Records the application in the recruitment sheet, then returns the reference
     plus a ready-to-send WhatsApp link to the recruitment number. */
  async function submitApplication(data, reference) {
    var zone = D.zoneById(data.zoneId);
    var payload = {
      action: "apply",
      name: data.fullName || "",
      phone: data.phone,
      area: zone.nameAr,
      shift: shiftText(data.shift),
      transport: data.transport || "موتوسيكل",
      experience: data.experience || "",
      startDate: data.startDate || "",
      notes: data.notes || ""
    };
    var res = null;
    try {
      var r = await fetch(APPLY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow"
      });
      res = JSON.parse(await r.text());
    } catch (e) {
      res = null;
    }
    if (!res || res.ok !== true) {
      if (res && res.code === "duplicate") {
        var dupErr = new Error("DUPLICATE");
        dupErr.ref = res.ref || "";
        throw dupErr;
      }
      if (res && res.code === "bad_phone") throw new Error("BAD_PHONE");
      throw new Error("SERVER");
    }
    var ref = res.ref || reference;
    return { reference: ref, wa: buildWhatsAppLink(data, ref), zone: zone.nameAr };
  }

  /* ---- Confirm-before-submit flow ---- */
  var modal = $("confirmModal");
  var pendingData = null;
  var pendingRef = null;

  function openConfirm(data) {
    var zone = D.zoneById(data.zoneId);
    var lines = pricingSummaryLines(zone, data.shift);
    lines.unshift({ k: "الاسم", v: data.fullName || "—" });
    $("confirmSummaryEl").innerHTML = lines.map(function (l) {
      return '<div class="m-row"><span class="k">' + esc(l.k) + '</span><span class="v ' + (l.cls || "") + '">' + esc(l.v) + "</span></div>";
    }).join("") +
      '<div class="m-row"><span class="k">وسيلة التنقل</span><span class="v">' + esc(data.transport || "—") + "</span></div>" +
      '<div class="m-row"><span class="k">تاريخ البداية المتوقع</span><span class="v">' + esc(data.startDate || "—") + "</span></div>";
    modal.classList.add("show");
    $("confirmSubmitBtn").focus();
  }
  function closeConfirm() { modal.classList.remove("show"); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var alertEl = $("formAlert");
    alertEl.className = "form-alert";
    alertEl.textContent = "";
    if ($("websiteTrapInput").value) return; // honeypot — silently ignore bots
    var v = validateForm();
    if (!v.ok) {
      alertEl.className = "form-alert error";
      alertEl.textContent = "⚠️ راجع الحقول اللي عليها علامة وبعدين حاول تاني.";
      var firstErr = form.querySelector(".input.err");
      if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    pendingData = v.data;
    pendingRef = makeReference();
    openConfirm(v.data);
  });

  $("confirmCancelBtn").addEventListener("click", closeConfirm);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeConfirm(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeConfirm(); });

  $("confirmSubmitBtn").addEventListener("click", async function () {
    var btn = $("confirmSubmitBtn");
    var alertEl = $("formAlert");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> جاري تسجيل طلبك…';
    try {
      var row = await submitApplication(pendingData, pendingRef);
      closeConfirm();
      showSuccess(row, pendingData);
    } catch (err) {
      closeConfirm();
      alertEl.className = "form-alert error";
      if (err && err.message === "DUPLICATE") {
        var dupRef = String(err.ref || "").trim();
        alertEl.innerHTML = dupRef
          ? "⚠️ الرقم ده متسجل قبل كده برقم طلب <b dir='ltr'>" + esc(dupRef) + "</b>. مش محتاج تبعت الطلب تاني — فريق التوظيف هيتواصل معاك على نفس الرقم."
          : "⚠️ الرقم ده متسجل قبل كده. مش محتاج تبعت الطلب تاني — فريق التوظيف هيتواصل معاك على نفس الرقم.";
      } else if (err && err.message === "BAD_PHONE") {
        alertEl.textContent = "⚠️ رقم الموبايل مش صحيح. اكتب ١١ رقم يبدأ بـ 01.";
      } else {
        alertEl.innerHTML = '⚠️ حصلت مشكلة وإحنا بنسجل طلبك. جرب تاني بعد شوية، أو ابعت بياناتك على واتساب مباشرة: <a href="' + buildWhatsAppLink(pendingData, pendingRef) + '" target="_blank" rel="noopener" style="color:#0b7a3b;font-weight:700;text-decoration:underline">ابعت الطلب على واتساب</a>';
      }
      alertEl.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      btn.disabled = false;
      btn.innerHTML = "✅ أيوه، أكّد تقديم الطلب";
    }
  });

  function showSuccess(row, data) {
    $("formArea").hidden = true;
    var zone = D.zoneById(data.zoneId);
    $("refNumberEl").textContent = row.reference;
    var masked = data.phone.slice(0, 4) + "••••••" + data.phone.slice(-2);
    var namePart = data.fullName ? " باسم <b>" + esc(data.fullName) + "</b>" : "";
    $("successText").innerHTML = "طلبك اتسجل" + namePart + " لمنطقة <b>" + esc(zone.nameAr) + "</b> (شيفت " + num(data.shift) + " ساعة) ووصل لفريق التوظيف.<br>" +
      "آخر خطوة: ابعت الطلب على واتساب التوظيف — الرسالة جاهزة، دوس بس إرسال. هنتواصل معاك على رقم <b dir='ltr'>" + esc(masked) + "</b> لمراجعة بياناتك.";
    var cta = document.getElementById("waSendCta");
    if (!cta) {
      cta = document.createElement("div");
      cta.id = "waSendCta";
      cta.style.cssText = "max-width:440px;margin:16px auto 0;text-align:center";
      $("refNumberEl").parentNode.insertAdjacentElement("afterend", cta);
    }
    cta.innerHTML = '<a class="btn btn-green" href="' + row.wa + '" target="_blank" rel="noopener" style="display:block;width:100%;font-size:18px;padding:16px;text-decoration:none">📲 ابعت الطلب على واتساب</a>' +
      '<p style="margin:10px 0 0;color:#8496b3;font-size:13px">لو الواتساب مفتحش لوحده، دوس على الزرار ده. الرسالة فيها بيانات طلبك وجاهزة للإرسال.</p>';
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      setTimeout(function () { try { window.location.href = row.wa; } catch (e) {} }, 900);
    }
    $("successSummaryEl").innerHTML = '<div class="m-box">' +
      pricingSummaryLines(zone, data.shift).map(function (l) {
        return '<div class="m-row"><span class="k">' + esc(l.k) + '</span><span class="v ' + (l.cls || "") + '">' + esc(l.v) + "</span></div>";
      }).join("") + "</div>";
    $("successArea").hidden = false;
    $("successArea").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("againBtn").addEventListener("click", function () {
    form.reset();
    state.formShift = preferredShift(D.zoneById(state.zoneId));
    document.querySelectorAll('input[name="formShift"]').forEach(function (i) { i.checked = false; });
    syncFormToZone(state.zoneId);
    $("successArea").hidden = true;
    $("formArea").hidden = false;
    $("apply").scrollIntoView({ behavior: "smooth" });
  });

  /* ---- Start date: min = today ---- */
  var today = new Date();
  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  $("startDateInput").min = today.getFullYear() + "-" + pad2(today.getMonth() + 1) + "-" + pad2(today.getDate());

  /* ================= FAQ ================= */
  var FAQS = [
    {
      q: "هل القبض يومي؟",
      a: "أيوه — قبض أرباح الأوردرات يومي حسب تسعيرة منطقة شغلك، زي ما هو موضح في قسم التسعيرة فوق. التفاصيل النهائية لمواعيد القبض وطريقته بيأكدها فريق التوظيف معاك عند التواصل."
    },
    {
      q: "هل فيه قبض ساعات؟",
      a: "أيوه، قبض الساعات الأسبوعي بيختلف حسب الشيفت وعدد أيام الشغل، والأرقام بتظهر في جدول المنطقة. المعادي والدقي سعر الساعة فيهم ٢٧ جنيه، والدقي متاح فيها شيفت ٥ ساعات بس."
    },
    {
      q: "هل البونص الأسبوعي منفصل عن البونص الترحيبي؟",
      a: "أيوه، دول حاجتين منفصلين: البونص الأسبوعي بيتحسب حسب عدد الأوردرات اللي عملتها في الأسبوع (+٣ أو +٦ جنيه للأوردر المؤهل لما توصل للحد الأدنى)، أما البونص الترحيبي فهو مبلغ مرة واحدة للمندوبين الجدد خلال الشهر الأول من العمل في المناطق المؤهلة."
    },
    {
      q: "هل أقدر أختار المنطقة؟",
      a: "أيوه، تقدر تختار المنطقة اللي حابب تشتغل فيها من المقطم، مدينة نصر ومصر الجديدة، أكتوبر، التجمع والرحاب وميفيدا، الشيخ زايد ودريم، أو الدقي. كل منطقة ليها تسعيرة ونظام قبض خاص بيها، وهتتأكد من المنطقة النهائية مع فريق التوظيف عند التواصل."
    },
    {
      q: "هل أقدر أشتغل ٦ أيام بدل ٧؟",
      a: "في مناطق قبض الساعات المؤكدة، الجدول فيه اختيارين: ٦ أيام أو ٧ أيام في الأسبوع، وكل اختيار ليه قبض أسبوعي مختلف حسب الشيفت. راجع جدول قبض الساعات الخاص بمنطقتك فوق، والتأكيد النهائي عند التواصل."
    },
    {
      q: "هل عدد الأوردرات مضمون؟",
      a: "لأ. الأعداد المعروضة (حوالي ١٠ أوردرات لشيفت ٥ ساعات، ١٥ لشيفت ٩ ساعات، و٢٠ لشيفت ١٢ ساعة) متوسطات تقريبية بتتغير حسب المنطقة وحجم الطلب في اليوم، ومش أوردرات مضمونة. فريق التوظيف هيوضح ليك الصورة الأكق في منطقتك عند التواصل."
    }
  ];

  var faqCtn = $("faqListCtn");
  FAQS.forEach(function (f, i) {
    var item = document.createElement("div");
    item.className = "faq-item";
    item.innerHTML =
      '<button type="button" class="faq-q" aria-expanded="false"><span>❓ ' + esc(f.q) + '</span><span class="chev">⌄</span></button>' +
      '<div class="faq-a">' + esc(f.a) + "</div>";
    var btn = item.querySelector(".faq-q");
    btn.addEventListener("click", function () {
      var isOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
    faqCtn.appendChild(item);
  });

  /* ---------------- Init ---------------- */
  selectZone("mokattam");
})();
