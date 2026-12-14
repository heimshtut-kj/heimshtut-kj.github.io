/* Heimshtut site script (Oct 30 2026): email links, weekly email signup, place-a-listing forms.
   Settings (Mailchimp link, Sola payment link, prices) live in config.js only. */
(function () {
  "use strict";
  var C = window.HEIMSHTUT_CONFIG || {}, d = document;
  var PHONE = C.phone || "845-414-8007", LISTINGS = C.listingsEmail || "classifieds@heimshtut.com", RENTALS = C.rentalsEmail || "mail@heimshtut.com", ADS = C.adsEmail || "ads@heimshtut.com";
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function enc(s) { return encodeURIComponent(s); }
  function mailto(to, subject, body) { return "mailto:" + to + "?subject=" + enc(subject) + (body ? "&body=" + enc(body) : ""); }
  function money(n) { n = +n; return isFinite(n) && n > 0 ? "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : ""; }
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. email links: the email opens as usual; on a computer a small helper offers Gmail / Outlook / copy,
     for computers with no email program set up (there a mailto link does nothing). ---------- */
  var toast = null, toastT = null;
  function parseMailto(h) {
    var m = /^mailto:([^?]*)\??(.*)$/i.exec(h || ""); if (!m) return null;
    var q = {}; m[2].split("&").forEach(function (kv) { var p = kv.split("="); if (p[0]) q[p[0].toLowerCase()] = decodeURIComponent((p[1] || "").replace(/\+/g, "%20")); });
    return { to: decodeURIComponent(m[1]), subject: q.subject || "", body: q.body || "" };
  }
  function mailHelper(h) {
    var m = parseMailto(h); if (!m) return;
    if (!toast) { toast = d.createElement("div"); toast.className = "mail-toast"; toast.setAttribute("role", "status"); d.body.appendChild(toast); }
    var gm = "https://mail.google.com/mail/?view=cm&fs=1&to=" + enc(m.to) + "&su=" + enc(m.subject) + "&body=" + enc(m.body);
    var ol = "https://outlook.live.com/mail/0/deeplink/compose?to=" + enc(m.to) + "&subject=" + enc(m.subject) + "&body=" + enc(m.body);
    toast.innerHTML = '<span>Email didn\u2019t open? Write to <b>' + esc(m.to) + '</b> with</span>' +
      '<a href="' + esc(gm) + '" target="_blank" rel="noopener">Gmail</a><a href="' + esc(ol) + '" target="_blank" rel="noopener">Outlook</a>' +
      '<button type="button" data-copy>Copy address</button><button type="button" class="mt-x" aria-label="Close">\u00d7</button>';
    toast.classList.add("on");
    $("[data-copy]", toast).onclick = function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(m.to) : Promise.reject()).then(function () { b.textContent = "Copied \u2713"; }, function () { b.textContent = m.to; }); };
    $(".mt-x", toast).onclick = function () { toast.classList.remove("on"); };
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("on"); }, 12000);
  }
  if (fine) d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (!a || e.defaultPrevented) return;
    setTimeout(function () { mailHelper(a.getAttribute("href")); }, 400);
  });
  function openMail(h) { location.href = h; if (fine) setTimeout(function () { mailHelper(h); }, 400); }

  /* ---------- 2. weekly email signup (home page) ---------- */
  $$("form[data-signup]").forEach(function (f) {
    var msg = $(".su-msg", f), btn = $("button[type=submit]", f);
    function say(t, kind, sub) { msg.textContent = t; msg.className = "su-msg " + (kind || ""); if (sub) { var sm = d.createElement("small"); sm.className = "su-sub"; sm.textContent = sub; msg.appendChild(sm); } }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var HPN = C.mailchimpHoneypot || "b_c882a32780273e44ffaf06c38_1a14b3166f", hp = f.elements[HPN] || f.elements.b_hp;
      if (hp && hp.value) return;                                       // bots fill the hidden field
      var email = (f.elements.EMAIL.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say("Please type a valid email address.", "err"); f.elements.EMAIL.focus(); return; }
      var url = (C.mailchimpFormAction || "").trim();
      if (!/^https:\/\/[\w.-]+\.list-manage\.com\/subscribe\/post\?/.test(url)) {
        say("We opened an email so you can sign up.", "ok");
        openMail(mailto(ADS, "Subscribe", "Please add me to the weekly Heimshtut email.\n\nEmail: " + email));
        return;
      }
      btn.disabled = true; say("Signing you up\u2026");
      var cb = "hsMc" + Date.now(), s = d.createElement("script"), done = false;
      function fallback() {                                          // JSONP blocked: post the real Mailchimp form in a new tab
        if (done) return; done = true; cleanup();
        var g = d.createElement("form"); g.method = "post"; g.action = url; g.target = "_blank"; g.style.display = "none";
        [["EMAIL", email], [HPN, ""]].forEach(function (kv) { var i = d.createElement("input"); i.name = kv[0]; i.value = kv[1]; g.appendChild(i); });
        d.body.appendChild(g); g.submit(); g.remove(); btn.disabled = false; say("Almost done \u2014 finish in the Mailchimp tab that opened.", "ok");
      }
      function cleanup() { try { delete window[cb]; } catch (x) { window[cb] = null; } s.remove(); }
      window[cb] = function (r) {
        if (done) return; done = true; cleanup(); btn.disabled = false;
        var t = String((r && r.msg) || "").replace(/<[^>]+>/g, "").replace(/^\d+\s*-\s*/, "");
        if (r && r.result === "success") { say("\u2713 Subscribed.", "ok done"); f.reset(); }
        else if (/already subscribed/i.test(t)) say("You are already on the list. Thank you!", "ok");
        else if (/captcha|robot|too many/i.test(t)) { done = false; fallback(); }
        else say(t || "That didn\u2019t go through. Please try again.", "err");
      };
      s.src = url.replace("/subscribe/post?", "/subscribe/post-json?") + "&EMAIL=" + enc(email) + "&" + enc(HPN) + "=&c=" + cb;
      s.onerror = fallback; setTimeout(fallback, 9000); d.body.appendChild(s);
    });
  });

  /* ---------- 3. place a listing: live preview -> continue to payment (Sola PaymentSITE) ---------- */
  var KIND = {
    rental: { title: "Rental listing", pre: "R", price: function () { return C.prices && C.prices.rentalMonthly; }, per: " / month", recurring: true },
    classified: { title: "Classified ad", pre: "C", price: function () { return C.prices && C.prices.classified; }, per: "", recurring: false },
    invitation: { title: "Wedding invitation", pre: "I", price: function () { return C.prices && C.prices.invitation; }, per: "", recurring: false }
  };
  function val(f, n) { var el = f.elements[n]; if (!el) return ""; if (el.tagName === "SELECT") { var o = el.options[el.selectedIndex]; return o && o.value ? (o.hasAttribute("data-label") ? o.getAttribute("data-label") : o.text) : ""; } return (el.value || "").trim(); }
  function phoneFmt(p) { var x = String(p).replace(/\D/g, ""); if (x.length === 11 && x[0] === "1") x = x.slice(1); return x.length === 10 ? x.slice(0, 3) + "-" + x.slice(3, 6) + "-" + x.slice(6) : p; }
  function lines(t) { return esc(t).replace(/\n/g, "<br>"); }
  function rentalHTML(f, photo) {
    var type = val(f, "type"), beds = val(f, "rooms"), area = val(f, "area"), rent = val(f, "rent"), desc = val(f, "description"), ph = val(f, "phone"), em = val(f, "email"), nm = val(f, "name");
    var head = [type, beds].filter(Boolean).join(" \u00b7 ");
    return (photo ? '<div class="lp-photo"><img src="' + photo + '" alt=""></div>' : "") +
      '<div class="lp-body"><p class="lp-tag">' + (esc(head) || '<span class="lp-ph">Type \u00b7 rooms</span>') + '</p>' +
      '<p class="lp-price">' + (money(rent) ? esc(money(rent)) + '<small> / month</small>' : '<span class="lp-ph">$ rent / month</span>') + '</p>' +
      '<p class="lp-area">' + (esc(area) || '<span class="lp-ph">Address or area</span>') + '</p>' +
      '<p class="lp-desc" dir="auto">' + (lines(desc) || '<span class="lp-ph">Your description shows here.</span>') + '</p>' +
      '<p class="lp-contact">' + (nm ? esc(nm) + " \u00b7 " : "") + (ph ? '\u260e ' + esc(phoneFmt(ph)) : '<span class="lp-ph">\u260e phone</span>') + (em ? ' \u00b7 ' + esc(em) : "") + '</p></div>';
  }
  function fmtBytes(n) {
    if (!n || n < 1024) return (n || 0) + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
    return (n / (1024 * 1024)).toFixed(2) + " MB";
  }
  function invitationHTML(f, pdfFile) {
    var ph = val(f, "phone"), em = val(f, "email"), nm = val(f, "name");
    var fileHTML = pdfFile
      ? '<div class="lp-inv-file"><span class="lp-inv-badge">PDF</span><div class="lp-inv-meta"><span class="lp-inv-name">' + esc(pdfFile.name) + '</span><span class="lp-inv-size">' + esc(fmtBytes(pdfFile.size)) + ' · Ready to submit</span></div></div><p class="lp-inv-ready">&#10003; Clear invitation PDF attached — no typing needed.</p>'
      : '<div class="lp-inv-file"><span class="lp-inv-badge">PDF</span><div class="lp-inv-meta"><span class="lp-inv-name"><span class="lp-ph">No PDF uploaded yet</span></span><span class="lp-inv-size">Upload a clear PDF of your wedding invitation</span></div></div>';
    return '<div class="lp-body"><p class="lp-inv-head"><span lang="yi" dir="rtl">חתונה אינוויטעשען</span><span>Wedding Invitation</span></p>' +
      fileHTML +
      '<p class="lp-contact">' + (nm ? esc(nm) + " \u00b7 " : "") + (ph ? '\u260e ' + esc(phoneFmt(ph)) : '<span class="lp-ph">\u260e phone</span>') + (em ? ' \u00b7 ' + esc(em) : "") + '</p></div>';
  }
  function classifiedHTML(f) {
    var sel = f.elements.category, o = sel && sel.options[sel.selectedIndex], yi = o && o.value ? o.getAttribute("data-yi") : "", en = o && o.value ? o.getAttribute("data-label") : "";
    var txt = val(f, "text"), ph = val(f, "phone"), em = val(f, "email"), nm = val(f, "name");
    return '<div class="lp-body"><p class="lp-cat">' + (en ? '<span lang="yi" dir="rtl">' + esc(yi) + '</span><span>' + esc(en) + '</span>' : '<span class="lp-ph">Category</span>') + '</p>' +
      '<p class="lp-text" dir="auto">' + (lines(txt) || '<span class="lp-ph">Your ad text shows here, the way it will be printed.</span>') + '</p>' +
      '<p class="lp-contact">' + (nm ? esc(nm) + " \u00b7 " : "") + (ph ? '\u260e ' + esc(phoneFmt(ph)) : '<span class="lp-ph">\u260e phone</span>') + (em ? ' \u00b7 ' + esc(em) : "") + '</p></div>';
  }
  function plainText(kind, f) {
    var L = [];
    if (kind === "rental") {
      L.push("Type: " + val(f, "type"), "Rooms: " + val(f, "rooms"), "Address / area: " + val(f, "area"), "Rent per month: " + (money(val(f, "rent")) || val(f, "rent")),
        "", "Description:", val(f, "description"), "", "Contact: " + [val(f, "name"), phoneFmt(val(f, "phone")), val(f, "email")].filter(Boolean).join(" \u00b7 "));
      if (f.elements.photo && f.elements.photo.files && f.elements.photo.files[0]) L.push("", "Photo: I will attach it to this email.");
    } else if (kind === "invitation") {
      var pf = f.elements.pdf && f.elements.pdf.files && f.elements.pdf.files[0];
      L.push("Type: Wedding Invitation", "PDF File: " + (pf ? pf.name + " (" + fmtBytes(pf.size) + ")" : "(attached)"), "", "Contact: " + [val(f, "name"), phoneFmt(val(f, "phone")), val(f, "email")].filter(Boolean).join(" \u00b7 "));
    } else {
      var cs = f.elements.category, co = cs && cs.options[cs.selectedIndex];
      L.push("Category: " + (co && co.value ? co.text : ""), "", "Ad text:", val(f, "text"), "", "Contact: " + [val(f, "name"), phoneFmt(val(f, "phone")), val(f, "email")].filter(Boolean).join(" \u00b7 "));
    }
    return L.join("\n");
  }
  function makeRef(pre) {
    var t = new Date(), a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += a[Math.floor(Math.random() * a.length)];
    return pre + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + ("0" + t.getDate()).slice(-2) + "-" + r;
  }
  function solaLink(base, amount, ref, kind, f) {
    // Sola (formerly Cardknox) PaymentSITE: fields prefill from the query string (docs.solapayments.com/products/paymentsite)
    var q = ["xAmount=" + enc((+amount).toFixed(2)), "xInvoice=" + enc(ref), "xDescription=" + enc(KIND[kind].title + " " + ref),
      "xCustom01=" + enc(ref), "xCustom02=" + enc(plainText(kind, f).replace(/\s+/g, " ").slice(0, 240))];
    var em = val(f, "email"), ph = val(f, "phone"); if (em) q.push("xEmail=" + enc(em)); if (ph) q.push("xBillPhone=" + enc(ph));
    q.push("xRedirectURL=" + enc(location.origin + location.pathname + "?paid=" + ref));
    return base + (base.indexOf("?") >= 0 ? "&" : "?") + q.join("&");
  }
  /* prices: sale (regular crossed out) + monthly cancel line, from config.js */
  function getClassifiedPlans() {
    var list = (C.prices && Array.isArray(C.prices.classifiedPlans) && C.prices.classifiedPlans.length)
      ? C.prices.classifiedPlans
      : [
          { id: "1w", weeks: 1, label: "1 week",  price: 15, note: "One issue" },
          { id: "2w", weeks: 2, label: "2 weeks", price: 25, note: "Save $5",  badge: "Save $5" },
          { id: "4w", weeks: 4, label: "4 weeks", price: 45, note: "Save $15", badge: "Best value" }
        ];
    return list;
  }
  function priceHTML(kind) {
    var P = C.prices || {}, h = "";
    if (kind === "classified") {
      var now = +P.classified || 0;
      if (!(now > 0)) return "";
      var plans = getClassifiedPlans();
      if (plans.length > 1) {
        h = plans.map(function (pl, idx) {
          return (idx === 0 ? '<b class="pt-now">' + esc(money(pl.price)) + '</b>' : '<b>' + esc(money(pl.price)) + '</b>') +
            '<small class="pt-note"> / ' + esc(pl.label) + '</small>';
        }).join('<small class="pt-note"> · </small>');
      } else {
        h = '<b class="pt-now">' + esc(money(now)) + '</b><small class="pt-note"> per ad</small>';
      }
    } else if (kind === "rental") {
      var m = +P.rentalMonthly || 0;
      if (!(m > 0)) return "";
      h = '<b class="pt-now">' + esc(money(m)) + '</b><small class="pt-note"> / month</small>';
    } else if (kind === "invitation") {
      var inv = +P.invitation || 0, reg = +P.invitationRegular || 0;
      if (!(inv > 0)) return "";
      h = (reg > inv ? '<span class="pt-sale">Special</span><s class="pt-reg">' + esc(money(reg)) + '</s>' : '') + '<b class="pt-now">' + esc(money(inv)) + '</b><small class="pt-note"> per invitation</small>';
    }
    return h;
  }
  function cancelHTML() {
    var em = C.rentalsEmail || "mail@heimshtut.com";
    return 'Billed monthly until you cancel. To cancel, call <a href="tel:+18454148007">' + esc(PHONE) + '</a> or email <a href="' + esc(mailto(em, "Cancel my rental listing")) + '">' + esc(em) + '</a>.';
  }
  $$("[data-price-tag]").forEach(function (el) {
    var kind = el.getAttribute("data-price-tag"), h = priceHTML(kind);
    if (!h) { el.hidden = true; var c0 = $("[data-cancel-line]", el.parentNode); if (c0) c0.hidden = true; return; }
    el.innerHTML = h; el.hidden = false;
    var c = $("[data-cancel-line]", el.parentNode); if (c) { if (kind === "rental") { c.innerHTML = cancelHTML(); c.hidden = false; } else c.hidden = true; }
  });

  $$("form[data-listing]").forEach(function (f) {
    var kind = f.getAttribute("data-listing"), K = KIND[kind], box = f.closest(".lst"), prev = $(".lp", box), step2 = $(".lst-pay", box), photoURL = "", selectedPdf = null;
    function render() { prev.innerHTML = kind === "rental" ? rentalHTML(f, photoURL) : kind === "invitation" ? invitationHTML(f, selectedPdf) : classifiedHTML(f); }
    f.addEventListener("input", render); f.addEventListener("change", render);
    $$("[data-msg]", f).forEach(function (el) { el.addEventListener("input", function () { el.setCustomValidity(""); }); });
    var cnt = $(".cnt", f), ta = f.elements.text;
    if (cnt && ta) { var upd = function () { cnt.textContent = ta.value.length + " / " + ta.maxLength; }; ta.addEventListener("input", upd); upd(); }
    if (f.elements.pdf) {
      var pdfInp = f.elements.pdf, dropEl = pdfInp.closest(".pdf-drop"), pillEl = $("[data-pdf-pill]", f), errEl = $("[data-pdf-err]", f);
      var setPdfErr = function (m) { if (errEl) { errEl.textContent = m || ""; errEl.hidden = !m; } pdfInp.setCustomValidity(m || ""); };
      var handlePdfPick = function () {
        var file = pdfInp.files && pdfInp.files[0];
        selectedPdf = null;
        if (dropEl) dropEl.classList.remove("has-file");
        if (pillEl) { pillEl.hidden = true; pillEl.textContent = ""; }
        if (!file) { setPdfErr(""); render(); return; }
        if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
          setPdfErr("Please choose a PDF file (.pdf).");
          pdfInp.value = "";
          render();
          return;
        }
        if (file.size > 15 * 1024 * 1024) {
          setPdfErr("PDF must be 15 MB or smaller. For larger files, please email ads@heimshtut.com.");
          pdfInp.value = "";
          render();
          return;
        }
        setPdfErr("");
        selectedPdf = file;
        if (dropEl) dropEl.classList.add("has-file");
        if (pillEl) { pillEl.textContent = "\u2713 " + file.name + " (" + fmtBytes(file.size) + ")"; pillEl.hidden = false; }
        render();
      };
      pdfInp.addEventListener("change", handlePdfPick);
      if (dropEl) {
        ["dragenter", "dragover"].forEach(function (ev) { dropEl.addEventListener(ev, function () { dropEl.classList.add("is-drag"); }); });
        ["dragleave", "drop"].forEach(function (ev) { dropEl.addEventListener(ev, function () { dropEl.classList.remove("is-drag"); }); });
      }
    }
    if (f.elements.photo) f.elements.photo.addEventListener("change", function () {
      if (photoURL) URL.revokeObjectURL(photoURL); var file = this.files && this.files[0];
      photoURL = file && /^image\//.test(file.type) ? URL.createObjectURL(file) : ""; render();
    });
    render();

    function collectListing() {
      if (kind === "invitation") {
        return {
          pdfFilename: selectedPdf ? selectedPdf.name : "",
          pdfSizeBytes: selectedPdf ? selectedPdf.size : 0,
          name: val(f, "name"),
          phone: val(f, "phone"),
          email: val(f, "email")
        };
      }
      if (kind === "rental") {
        var ts = f.elements.type, to = ts && ts.options[ts.selectedIndex];
        var rs = f.elements.rooms, ro = rs && rs.options[rs.selectedIndex];
        return {
          type: val(f, "type"),
          typeLabel: to && to.value ? to.text : "",
          rooms: val(f, "rooms"),
          roomsLabel: ro && ro.value ? (ro.getAttribute("data-label") || ro.text) : "",
          area: val(f, "area"),
          rent: Number(val(f, "rent")) || 0,
          description: val(f, "description"),
          name: val(f, "name"),
          phone: val(f, "phone"),
          email: val(f, "email"),
          hasPhotoNote: Boolean(photoURL)
        };
      }
      var cs = f.elements.category, co = cs && cs.options[cs.selectedIndex];
      return {
        category: val(f, "category"),
        categoryLabel: co && co.value ? (co.getAttribute("data-label") || co.text) : "",
        text: val(f, "text"),
        name: val(f, "name"),
        phone: val(f, "phone"),
        email: val(f, "email")
      };
    }

    var ifieldsReady = false;
    var ifieldsMounted = false;
    var lastCardState = { issuer: "", cardValid: false, cvvValid: false, cardLen: 0, cvvLen: 0 };

    function issuerLabel(code) {
      var m = { visa: "Visa", mastercard: "Mastercard", amex: "Amex", discover: "Discover", diners: "Diners", jcb: "JCB" };
      return m[(code || "").toLowerCase()] || "";
    }

    function initSolaIfields(ifKey, cardBox, cvvBox, brandEl) {
      if (ifieldsReady) return;
      if (typeof window.setAccount !== "function") {
        setTimeout(function () { initSolaIfields(ifKey, cardBox, cvvBox, brandEl); }, 150);
        return;
      }
      ifieldsReady = true;
      var innerStyle = {
        border: "0",
        outline: "0",
        margin: "0",
        padding: "0",
        width: "100%",
        height: "44px",
        "line-height": "44px",
        background: "transparent",
        "font-family": "Inter, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
        "font-size": "16px",
        color: "#231c1f",
        "box-sizing": "border-box"
      };
      try {
        window.setAccount(ifKey, "HeimshtutWeb", "1.0.0");
        if (typeof window.setIfieldStyle === "function") {
          window.setIfieldStyle("card-number", innerStyle);
          window.setIfieldStyle("cvv", innerStyle);
        }
        if (typeof window.enableAutoFormatting === "function") {
          window.enableAutoFormatting(" ");
        }
        if (typeof window.addIfieldCallback === "function") {
          window.addIfieldCallback("focus", function (d) {
            if (d && d.ifield === "card-number") cardBox.classList.add("is-focused");
            if (d && d.ifield === "cvv") cvvBox.classList.add("is-focused");
          });
          window.addIfieldCallback("blur", function (d) {
            if (d && d.ifield === "card-number") cardBox.classList.remove("is-focused");
            if (d && d.ifield === "cvv") cvvBox.classList.remove("is-focused");
          });
          var onState = function (d) {
            if (!d) return;
            lastCardState.issuer = d.issuer || "";
            lastCardState.cardValid = Boolean(d.cardNumberIsValid);
            lastCardState.cvvValid = Boolean(d.cvvIsValid);
            lastCardState.cardLen = d.cardNumberFormattedLength || 0;
            lastCardState.cvvLen = d.cvvLength || 0;
            var lbl = issuerLabel(d.issuer);
            if (brandEl) {
              brandEl.textContent = lbl;
              brandEl.hidden = !lbl;
            }
            cardBox.classList.toggle("is-valid", lastCardState.cardLen > 0 && lastCardState.cardValid);
            cardBox.classList.toggle("is-invalid", lastCardState.cardLen > 0 && !lastCardState.cardValid && lastCardState.cardLen >= 12);
            cvvBox.classList.toggle("is-valid", lastCardState.cvvLen > 0 && lastCardState.cvvValid);
            cvvBox.classList.toggle("is-invalid", lastCardState.cvvLen > 0 && !lastCardState.cvvValid && lastCardState.cvvLen >= 3);
          };
          window.addIfieldCallback("input", onState);
          window.addIfieldCallback("issuerupdated", onState);
        }
      } catch (err) {
        // iFields init error will surface cleanly if submit is attempted
      }
    }

    function renderReceipt(res, listingSnapshot, previewHtml) {
      var isRental = kind === "rental", isInvitation = kind === "invitation";
      var targetEmail = isRental ? RENTALS : isInvitation ? ADS : LISTINGS;
      var nextBill = res.recurring && res.recurring.nextChargeDate ? res.recurring.nextChargeDate : "";
      var paidAmt = res.amountFormatted || money(res.amount);
      var cardStr = res.maskedCard ? [res.cardType, res.maskedCard].filter(Boolean).join(" ") : "Card";
      var nowStr = new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
      var serviceLabel = isRental
        ? "Rental Listing ($45/mo recurring)"
        : isInvitation
          ? "Wedding Invitation Ad ($100 Special)"
          : "Classified Ad (" + (res.planLabel || "1 week") + ")";

      var receiptText = [
        "HEIMSHTUT PAYMENT RECEIPT",
        "Date: " + nowStr,
        "Reference #: " + res.listingRef,
        "Sola Confirmation #: " + (res.solaRefNum || "—"),
        "Service: " + serviceLabel,
        "Amount Paid Today: " + paidAmt,
        res.maskedCard ? "Payment Method: " + cardStr : "",
        isInvitation && res.pdfFilename ? "Uploaded PDF: " + res.pdfFilename : "",
        isRental && nextBill ? "Next Monthly Charge: " + nextBill + " ($45.00/mo until cancelled)" : "",
        "",
        plainText(kind, f)
      ].filter(function (line, i, arr) { return line !== "" || (i > 0 && arr[i - 1] !== ""); }).join("\n");

      var recurNote = "";
      if (isRental) {
        if (res.recurring && res.recurring.active) {
          recurNote = '<p class="pay-note-ok"><b>Monthly billing active:</b> Your card will be charged $45/month starting <b>' + esc(nextBill) + '</b>. Cancel anytime by calling <a href="tel:+18454148007">' + esc(PHONE) + '</a> or emailing <a href="' + esc(mailto(RENTALS, "Cancel rental " + res.listingRef)) + '">' + esc(RENTALS) + '</a>.</p>';
        } else {
          recurNote = '<p class="pay-note-ok"><b>Today’s $45 payment succeeded!</b> Our office received your rental details and will complete your monthly billing schedule (no extra charge today).</p>';
        }
      }

      var h = '<div class="pay-done">' +
        '<div class="pay-done-head"><span class="pay-check" aria-hidden="true">&#10003;</span><div><p class="eyebrow">Payment confirmed</p><h3>Thank you! Your ' + (isRental ? "rental listing" : isInvitation ? "wedding invitation PDF" : "classified ad") + ' is submitted.</h3></div></div>' +
        '<dl class="pay-meta">' +
          '<div><dt>Reference #</dt><dd><b>' + esc(res.listingRef) + '</b></dd></div>' +
          '<div><dt>Sola Confirmation #</dt><dd><b>' + esc(res.solaRefNum || "—") + '</b></dd></div>' +
          '<div><dt>Amount Paid</dt><dd><b>' + esc(paidAmt) + (isRental ? " / mo" : (res.planLabel ? " (" + esc(res.planLabel) + ")" : "")) + '</b></dd></div>' +
          (res.maskedCard ? '<div><dt>Card</dt><dd>' + esc(cardStr) + '</dd></div>' : '') +
        '</dl>' +
        recurNote +
        (res.customerReceiptSent ? '<p class="note">A payment receipt has also been emailed to <b>' + esc(listingSnapshot.email) + '</b>.</p>' : '') +
        (isInvitation && res.pdfUrl ? '<p class="pay-note-ok"><b>Invitation PDF received!</b> Your file <b>' + esc(res.pdfFilename || "invitation.pdf") + '</b> has been sent to our ads desk with your order.</p>' : '') +
        '<div class="lp lp-final ' + (isRental ? "lp-rental" : isInvitation ? "lp-invitation" : "lp-classified") + '">' + previewHtml + '</div>' +
        '<div class="pay-acts">' +
          (isInvitation && res.pdfUrl ? '<a class="btn" href="' + esc(res.pdfUrl) + '" target="_blank" rel="noopener">View uploaded PDF</a>' : '') +
          '<button type="button" class="btn' + (isInvitation && res.pdfUrl ? ' btn-outline' : '') + '" data-print-receipt>Print receipt</button>' +
          '<button type="button" class="btn btn-outline" data-copy-receipt>Copy receipt</button>' +
        '</div>' +
        '<p><a class="linkbtn" href="' + esc(location.pathname) + '">Submit another ' + (isRental ? "rental" : isInvitation ? "invitation" : "classified") + '</a></p>' +
      '</div>';

      step2.innerHTML = h;
      ifieldsMounted = false;
      ifieldsReady = false;

      // Build clean dedicated print-only receipt (used by Print receipt & Ctrl/Cmd+P)
      var oldPr = d.getElementById("heim-print-receipt");
      if (oldPr && oldPr.parentNode) oldPr.parentNode.removeChild(oldPr);
      var detailsRows = "";
      if (isInvitation) {
        detailsRows =
          '<tr><th>Uploaded File</th><td>' + esc(res.pdfFilename || listingSnapshot.pdfFilename || "Invitation.pdf") +
          (listingSnapshot.pdfSizeBytes ? " (" + esc(fmtBytes(listingSnapshot.pdfSizeBytes)) + ")" : "") + '</td></tr>';
      } else if (isRental) {
        detailsRows =
          '<tr><th>Property</th><td>' + esc([listingSnapshot.typeLabel, listingSnapshot.roomsLabel, listingSnapshot.area].filter(Boolean).join(" · ")) +
          (listingSnapshot.rent ? " · " + esc(money(listingSnapshot.rent)) + "/mo" : "") + '</td></tr>' +
          (listingSnapshot.description ? '<tr><th>Details</th><td>' + esc(listingSnapshot.description) + '</td></tr>' : '') +
          (nextBill ? '<tr><th>Billing Schedule</th><td>$45.00/month starting ' + esc(nextBill) + ' (until cancelled)</td></tr>' : '');
      } else {
        detailsRows =
          '<tr><th>Category</th><td>' + esc(listingSnapshot.categoryLabel || listingSnapshot.category || "Classified") + '</td></tr>' +
          (listingSnapshot.text ? '<tr><th>Ad Copy</th><td>' + esc(listingSnapshot.text) + '</td></tr>' : '');
      }
      var prEl = d.createElement("section");
      prEl.id = "heim-print-receipt";
      prEl.setAttribute("aria-label", "Payment receipt");
      prEl.innerHTML =
        '<div class="pr-head">' +
          '<div><div class="pr-brand">HEIMSHTUT</div><div class="pr-sub">Kiryas Joel Weekly · 845-414-8007 · www.heimshtut.com</div></div>' +
          '<div class="pr-right"><div class="pr-title">PAYMENT RECEIPT</div><div class="pr-date">' + esc(nowStr) + '</div><span class="pr-badge">PAID</span></div>' +
        '</div>' +
        '<div class="pr-grid">' +
          '<div><span>Reference #</span><b>' + esc(res.listingRef) + '</b></div>' +
          '<div><span>Confirmation #</span><b>' + esc(res.solaRefNum || "—") + '</b></div>' +
          '<div><span>Customer</span><b>' + esc(listingSnapshot.name || "—") + '</b></div>' +
          '<div><span>Contact</span><b>' + esc([listingSnapshot.phone, listingSnapshot.email].filter(Boolean).join(" · ") || "—") + '</b></div>' +
          '<div><span>Payment Method</span><b>' + esc(cardStr) + '</b></div>' +
          '<div><span>Status</span><b>Paid &amp; Submitted</b></div>' +
        '</div>' +
        '<table class="pr-table">' +
          '<thead><tr><th>Description</th><th class="pr-num">Amount</th></tr></thead>' +
          '<tbody><tr><td>' + esc(serviceLabel) + '</td><td class="pr-num">' + esc(paidAmt) + '</td></tr></tbody>' +
          '<tfoot><tr><th>Total Charged Today</th><th class="pr-num">' + esc(paidAmt) + '</th></tr></tfoot>' +
        '</table>' +
        '<table class="pr-details"><tbody>' + detailsRows + '</tbody></table>' +
        '<p class="pr-foot">Thank you for advertising with Heimshtut! Questions or changes: <b>' + esc(targetEmail) + '</b> · <b>' + esc(PHONE) + '</b>.</p>';
      d.body.appendChild(prEl);
      d.body.classList.add("has-print-receipt");

      var cpBtn = $("[data-copy-receipt]", step2);
      if (cpBtn) cpBtn.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(receiptText).then(function () {
            cpBtn.textContent = "Receipt copied!";
            setTimeout(function () { cpBtn.textContent = "Copy receipt"; }, 2500);
          });
        }
      };
      var prBtn = $("[data-print-receipt]", step2);
      if (prBtn) prBtn.onclick = function () { window.print(); };
      step2.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function showSolaCheckout(price, ifKey, endpoint) {
      var isRental = kind === "rental", isInvitation = kind === "invitation";
      var ver = (C.solaIfieldsVersion || "3.5.2607.1401").trim();
      var iframeSrc = "https://cdn.cardknox.com/ifields/" + encodeURIComponent(ver) + "/ifield.htm";
      var cPlans = (isRental || isInvitation) ? [] : getClassifiedPlans();
      var selectedPlan = cPlans[0] || { id: "1w", weeks: 1, label: "1 week", price: price };
      function currentBtnLabel() {
        if (isRental) return "Pay " + money(price) + "/mo & Submit Rental";
        if (isInvitation) return "Pay " + money(price) + " & Submit Invitation";
        return "Pay " + money(selectedPlan.price) + " & Submit Ad (" + selectedPlan.label + ")";
      }
      var btnLabel = currentBtnLabel();

      if (!ifieldsMounted) {
        var priceBoxHTML = isRental
          ? '<div class="pay-price-box">' +
              '<p class="pay-price price-tag">' + (priceHTML(kind) || esc(money(price)) + esc(K.per)) + '</p>' +
              '<p class="cancel-line">' + cancelHTML() + '</p>' +
            '</div>'
          : isInvitation
          ? '<div class="pay-price-box">' +
              '<p class="pay-price price-tag">' + (priceHTML(kind) || esc(money(price))) + '</p>' +
              '<p class="pay-subnote">One-time charge · Printed in Heimshtut · Delivered to ads@heimshtut.com</p>' +
            '</div>'
          : '<div class="plan-picker" role="radiogroup" aria-label="Choose how many weeks">' +
              '<p class="plan-title">Choose duration</p>' +
              cPlans.map(function (pl, idx) {
                return '<label class="plan-opt' + (idx === 0 ? ' is-selected' : '') + '">' +
                  '<input type="radio" name="classifiedPlan" value="' + esc(pl.id) + '"' + (idx === 0 ? ' checked' : '') + '>' +
                  '<span class="plan-left"><b>' + esc(pl.label) + '</b>' +
                    (pl.badge ? '<em class="plan-badge">' + esc(pl.badge) + '</em>' : '<small>' + esc(pl.note || 'One-time') + '</small>') +
                  '</span>' +
                  '<strong class="plan-price">' + esc(money(pl.price)) + '</strong>' +
                '</label>';
              }).join('') +
              '<p class="pay-subnote">One-time charge · Mailed to every home in Kiryas Joel</p>' +
            '</div>';

        var h = '<div class="pay-grid">' +
          '<div class="pay-summary">' +
            '<p class="eyebrow">Step 2 of 2 · Review &amp; payment</p>' +
            '<h3>' + (isRental ? "Review your rental" : isInvitation ? "Review your invitation" : "Review your classified") + '</h3>' +
            '<div class="lp lp-final ' + (isRental ? "lp-rental" : isInvitation ? "lp-invitation" : "lp-classified") + '" data-pay-preview></div>' +
            priceBoxHTML +
            '<p><button type="button" class="linkbtn" data-back>&#8592; Edit listing details</button></p>' +
          '</div>' +
          '<div class="pay-card">' +
            '<div class="pay-card-head">' +
              '<h3>Secure card payment</h3>' +
              '<span class="pay-lock" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> SSL Encrypted</span>' +
            '</div>' +
            '<form class="sola-form" novalidate>' +
              '<div class="fld">' +
                '<span class="fld-top">Card number <em class="card-brand" data-card-brand hidden></em></span>' +
                '<div class="ifield-box" data-ifield-wrap="card-number">' +
                  '<iframe class="ifield-frame" data-ifields-id="card-number" data-ifields-placeholder="1234 5678 9012 3456" src="' + esc(iframeSrc) + '" title="Card number" frameborder="0" scrolling="no"></iframe>' +
                '</div>' +
                '<input type="hidden" name="xCardNum" data-ifields-id="card-number-token">' +
              '</div>' +
              '<div class="row2">' +
                '<label class="fld"><span>Expiration <em>(MM / YY)</em></span>' +
                  '<input type="text" name="exp" required inputmode="numeric" autocomplete="cc-exp" placeholder="MM / YY" maxlength="7"></label>' +
                '<div class="fld"><span>CVV <em>(optional)</em></span>' +
                  '<div class="ifield-box" data-ifield-wrap="cvv">' +
                    '<iframe class="ifield-frame" data-ifields-id="cvv" data-ifields-placeholder="123" src="' + esc(iframeSrc) + '" title="Security code (CVV, optional)" frameborder="0" scrolling="no"></iframe>' +
                  '</div>' +
                  '<input type="hidden" name="xCVV" data-ifields-id="cvv-token">' +
                '</div>' +
              '</div>' +
              '<div class="row2">' +
                '<label class="fld"><span>Name on card <em>(optional)</em></span>' +
                  '<input type="text" name="cardName" maxlength="100" autocomplete="cc-name" placeholder="Full name on card"></label>' +
                '<label class="fld"><span>Billing ZIP code <em>(optional)</em></span>' +
                  '<input type="text" name="zip" inputmode="numeric" autocomplete="postal-code" maxlength="12" placeholder="10950"></label>' +
              '</div>' +
              (isRental
                ? '<label class="consent-box"><input type="checkbox" name="recurringConsent" required><span><b>I authorize Heimshtut to charge ' + esc(money(price)) + '/month until I cancel.</b><small>Charged ' + esc(money(price)) + ' today, then ' + esc(money(price)) + ' monthly starting next month. Cancel anytime by calling ' + esc(PHONE) + ' or emailing ' + esc(RENTALS) + '.</small></span></label>'
                : '') +
              '<label data-ifields-id="card-data-error" class="sr-ifield-err" hidden></label>' +
              '<div class="pay-err" data-pay-err role="alert" hidden></div>' +
              '<button type="submit" class="btn pay-submit" data-pay-btn><span class="pay-spin" hidden></span><span data-pay-btn-text>' + esc(btnLabel) + '</span></button>' +
              '<p class="pay-trust"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Secured by <b>Sola Payments</b> · Card details encrypted directly by Sola</p>' +
            '</form>' +
          '</div>' +
        '</div>';

        step2.innerHTML = h;
        ifieldsMounted = true;

        var solaForm = $(".sola-form", step2);
        var expInput = solaForm.elements.exp;
        var errBox = $("[data-pay-err]", step2);
        var ifErrLabel = $("[data-ifields-id='card-data-error']", step2);
        var submitBtn = $("[data-pay-btn]", step2);
        var submitTxt = $("[data-pay-btn-text]", step2);
        var spinEl = $(".pay-spin", step2);
        var cardWrap = $("[data-ifield-wrap='card-number']", step2);
        var cvvWrap = $("[data-ifield-wrap='cvv']", step2);
        var brandEl = $("[data-card-brand]", step2);

        function setErr(msg) {
          if (!msg) { errBox.hidden = true; errBox.textContent = ""; return; }
          errBox.textContent = msg;
          errBox.hidden = false;
        }
        function setBusy(busy) {
          submitBtn.disabled = busy;
          spinEl.hidden = !busy;
          submitTxt.textContent = busy ? "Processing payment…" : currentBtnLabel();
        }
        if (!isRental && !isInvitation) {
          $$('input[name="classifiedPlan"]', step2).forEach(function (rad) {
            rad.addEventListener("change", function () {
              var found = cPlans.filter(function (p) { return p.id === rad.value; })[0];
              if (found) selectedPlan = found;
              $$(".plan-opt", step2).forEach(function (lbl) {
                var inp = $("input", lbl);
                lbl.classList.toggle("is-selected", Boolean(inp && inp.checked));
              });
              if (submitTxt && !submitBtn.disabled) submitTxt.textContent = currentBtnLabel();
            });
          });
        }

        // Auto-format MM / YY
        expInput.addEventListener("input", function () {
          var d = expInput.value.replace(/\D/g, "").slice(0, 4);
          if (d.length >= 3) expInput.value = d.slice(0, 2) + " / " + d.slice(2);
          else expInput.value = d;
        });

        $("[data-back]", step2).onclick = function () {
          setErr("");
          box.classList.remove("paying");
          step2.hidden = true;
          f.scrollIntoView({ behavior: "smooth", block: "start" });
        };

        // Initialize iFields once iframes load
        var iframes = $$("iframe.ifield-frame", step2);
        var loadedCount = 0;
        iframes.forEach(function (fr) {
          fr.addEventListener("load", function () {
            loadedCount += 1;
            if (loadedCount >= iframes.length) initSolaIfields(ifKey, cardWrap, cvvWrap, brandEl);
          });
        });
        setTimeout(function () { initSolaIfields(ifKey, cardWrap, cvvWrap, brandEl); }, 600);

        solaForm.addEventListener("submit", function (ev) {
          ev.preventDefault();
          setErr("");

          var expDigits = (expInput.value || "").replace(/\D/g, "");
          if (!/^\d{4}$/.test(expDigits)) {
            setErr("Please enter the card expiration date as MM / YY.");
            expInput.focus();
            return;
          }
          var mm = parseInt(expDigits.slice(0, 2), 10);
          var yy = 2000 + parseInt(expDigits.slice(2, 4), 10);
          var now = new Date();
          if (mm < 1 || mm > 12) {
            setErr("Expiration month must be between 01 and 12.");
            expInput.focus();
            return;
          }
          if (yy < now.getFullYear() || (yy === now.getFullYear() && mm < (now.getMonth() + 1))) {
            setErr("This card appears to be expired. Please check the expiration date.");
            expInput.focus();
            return;
          }
          var cardName = (solaForm.elements.cardName.value || "").trim();
          var zip = (solaForm.elements.zip.value || "").trim();
          if (zip && zip.length < 3) {
            setErr("Please enter a valid billing ZIP code or leave it blank.");
            solaForm.elements.zip.focus();
            return;
          }
          var hasCvv = lastCardState.cvvLen > 0;
          if (hasCvv && !lastCardState.cvvValid) {
            setErr("Please enter a valid CVV or leave it blank.");
            return;
          }
          if (isRental && (!solaForm.elements.recurringConsent || !solaForm.elements.recurringConsent.checked)) {
            setErr("Please check the authorization box to confirm the $45/month recurring charge.");
            if (solaForm.elements.recurringConsent) solaForm.elements.recurringConsent.focus();
            return;
          }
          if (typeof window.getTokens !== "function") {
            setErr("Secure card fields are still loading. Please wait a second and try again.");
            return;
          }

          var cvvFrame = $("[data-ifields-id='cvv']", solaForm);
          if (!hasCvv && cvvFrame) {
            cvvFrame.setAttribute("data-ifields-id", "cvv-optional");
          }
          function restoreCvvFrame() {
            if (cvvFrame && cvvFrame.getAttribute("data-ifields-id") !== "cvv") {
              cvvFrame.setAttribute("data-ifields-id", "cvv");
            }
          }

          setBusy(true);
          window.getTokens(
            function () {
              restoreCvvFrame();
              var cardTok = ($("[data-ifields-id='card-number-token']", solaForm) || {}).value || "";
              var cvvTok = hasCvv ? (($("[data-ifields-id='cvv-token']", solaForm) || {}).value || "") : "";
              if (!cardTok || (hasCvv && !cvvTok)) {
                setBusy(false);
                setErr((ifErrLabel && ifErrLabel.textContent.trim()) || (hasCvv ? "Please enter a valid card number and CVV." : "Please enter a valid card number."));
                return;
              }
              var listingSnapshot = collectListing();
              var previewHtml = prev.innerHTML;
              var reqPayload = {
                kind: kind,
                classifiedPlan: (isRental || isInvitation) ? undefined : selectedPlan.id,
                cardToken: cardTok,
                cvvToken: cvvTok,
                exp: expDigits,
                cardName: cardName,
                zip: zip,
                recurringConsent: isRental ? true : false,
                listing: listingSnapshot
              };
              var fetchOpts;
              if (isInvitation) {
                if (!selectedPdf) {
                  setBusy(false);
                  setErr("Please go back and upload your wedding invitation PDF.");
                  return;
                }
                var fd = new FormData();
                fd.append("payload", JSON.stringify(reqPayload));
                fd.append("pdf", selectedPdf, selectedPdf.name);
                fetchOpts = { method: "POST", body: fd };
              } else {
                fetchOpts = {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(reqPayload)
                };
              }
              fetch(endpoint, fetchOpts)
              .then(function (r) { return r.json().catch(function () { return { ok: false, error: "Unexpected server response." }; }); })
              .then(function (res) {
                setBusy(false);
                if (res && res.ok) {
                  renderReceipt(res, listingSnapshot, previewHtml);
                } else {
                  setErr((res && res.error) || "Payment could not be completed. Please check your card details and try again.");
                }
              })
              .catch(function () {
                setBusy(false);
                setErr("Connection error while processing payment. Please try again or call " + PHONE + ".");
              });
            },
            function () {
              restoreCvvFrame();
              setBusy(false);
              var msg = (ifErrLabel && ifErrLabel.textContent.trim()) || (hasCvv ? "Please check your card number and CVV security code." : "Please check your card number.");
              setErr(msg);
            },
            30000
          );
        });
      }

      // Refresh preview card & prefill cardholder name from Step 1 if empty
      var prevSlot = $("[data-pay-preview]", step2);
      if (prevSlot) prevSlot.innerHTML = prev.innerHTML;
      var cn = $(".sola-form", step2) && $(".sola-form", step2).elements.cardName;
      if (cn && !cn.value.trim() && val(f, "name")) cn.value = val(f, "name");

      box.classList.add("paying");
      step2.hidden = false;
      step2.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      $$("[data-msg]", f).forEach(function (el) { el.setCustomValidity(el.required && !(el.value || "").trim() ? el.getAttribute("data-msg") : ""); });
      if (!f.checkValidity()) { f.reportValidity && f.reportValidity(); return; }

      var price = +(K.price() || 0);
      var ifKey = (C.solaIfieldsKey || "").trim();
      var payEndpoint = (C.solaPayEndpoint || "").trim();
      if (price > 0 && /^ifields_/.test(ifKey) && /^https:\/\//.test(payEndpoint)) {
        showSolaCheckout(price, ifKey, payEndpoint);
        return;
      }

      // Fallback if iFields config is ever cleared (PaymentSITE link or email fallback)
      var ref = makeRef(K.pre), base = (C.solaPaymentSiteUrl || "").trim(), canPay = price > 0 && /^https:\/\//.test(base);
      var subj = K.title + " " + ref, body = "Listing number: " + ref + (price > 0 ? "\nPrice: " + money(price) + (K.recurring ? " / month (billed monthly until cancelled)" : (+(C.prices || {}).classifiedRegular > price ? " (sale, reg. " + money(+C.prices.classifiedRegular) + ")" : "")) : "") + "\n\n" + plainText(kind, f) + "\n";
      var h = '<p class="eyebrow">Step 2 of 2</p><h3>Review &amp; payment</h3>' +
        '<div class="lp lp-final ' + (kind === "rental" ? "lp-rental" : "lp-classified") + '">' + prev.innerHTML + '</div>' +
        '<p class="ref">Listing number <b>' + esc(ref) + '</b></p>';
      if (price > 0) h += '<p class="pay-price price-tag">' + (priceHTML(kind) || esc(money(price)) + esc(K.per)) + '</p>' +
        (K.recurring ? '<p class="cancel-line">' + cancelHTML() + '</p>' : '');
      if (canPay) {
        h += '<a class="btn" href="' + esc(solaLink(base, price, ref, kind, f)) + '">Continue to secure card payment</a>' +
          '<p class="note">You will pay on our secure payment page (Sola).</p>';
      } else {
        h += '<div class="soon"><b>Payment link coming soon \u2014 call <a href="tel:+18454148007">' + esc(PHONE) + '</a></b>' +
          '<p>Meanwhile, send us your listing by email and we will call you to finish.' + (kind === "rental" && photoURL ? " Please attach your photo to the email." : "") + '</p></div>' +
          '<div class="pay-acts"><a class="btn" data-mail href="' + esc(mailto(kind === "rental" ? RENTALS : LISTINGS, subj, body)) + '">Email my listing</a>' +
          '<a class="btn btn-outline" href="tel:+18454148007">Call ' + esc(PHONE) + '</a></div>';
      }
      h += '<p><button type="button" class="linkbtn" data-back>\u2190 Back to edit</button></p>';
      step2.innerHTML = h; box.classList.add("paying"); step2.hidden = false;
      $("[data-back]", step2).onclick = function () { box.classList.remove("paying"); step2.hidden = true; f.scrollIntoView({ behavior: "smooth", block: "start" }); };
      step2.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  // back from the payment page
  var paid = /[?&]paid=([A-Z0-9-]{6,20})/.exec(location.search), pb = $(".paid-banner");
  if (paid && pb) { pb.hidden = false; $("b", pb).textContent = paid[1]; }
})();

/* Website chat (tawk.to), Oct 30 2026: loads the chat bubble (bottom-right) on every page that runs this file.
   The issue reader pages do not load site.js, so the bubble never covers the page-flip controls.
   IDs live in config.js (tawkPropertyId / tawkWidgetId); empty = no chat. */
(function () {
  "use strict";
  var C = window.HEIMSHTUT_CONFIG || {}, p = C.tawkPropertyId, w = C.tawkWidgetId;
  if (!p || !w || window.Tawk_API) return;
  window.Tawk_API = {}; window.Tawk_LoadStart = new Date();
  window.Tawk_API.customStyle = { visibility: {
    desktop: { position: "br", xOffset: 20, yOffset: 20 },
    mobile: { position: "br", xOffset: 12, yOffset: 12 } } };
  document.documentElement.classList.add("has-chat");
  var s = document.createElement("script");
  s.async = true; s.charset = "UTF-8"; s.setAttribute("crossorigin", "*");
  s.src = "https://embed.tawk.to/" + p + "/" + w;
  (document.body || document.head).appendChild(s);
})();


// Review-only widget. Set endpoint to the verified Worker origin before enabling.
// Load after site.js. Leave issue-reader pages unchanged.
(() => {
  'use strict';
  const endpoint = 'https://plain-meadow-34a7.ads-3ce.workers.dev';
  if (!endpoint || document.getElementById('heim-ai')) return;
  try {if (new URL(endpoint).protocol !== 'https:') return;}catch{return;}
  const css = document.createElement('style');
  css.textContent = `#heim-ai{position:fixed;right:20px;bottom:20px;z-index:999990;font:15px/1.5 Arial,sans-serif;color:#302629}#heim-ai *{box-sizing:border-box}#heim-ai button,#heim-ai input{font:inherit}#heim-ai button{cursor:pointer}#heim-ai-launch,#heim-ai-send{background:#681e3a;color:#fff;border:0;border-radius:24px;padding:12px 20px;font-weight:700}#heim-ai-panel{width:370px;max-width:calc(100vw - 24px);background:#fffaf3;border:1px solid #d8c8cd;border-radius:18px;box-shadow:0 8px 40px #0003;overflow:hidden}#heim-ai [hidden]{display:none!important}#heim-ai-head{display:flex;align-items:center;justify-content:space-between;background:#681e3a;color:white;padding:14px 18px;font-weight:700}#heim-ai-close{color:white;background:none;border:0;font-size:25px;padding:0 5px}#heim-ai-body{padding:16px;max-height:min(46vh,340px);overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}#heim-ai-status{padding:0 16px;color:#66565b;font-size:13px}#heim-ai-form{display:flex;gap:8px;padding:10px 16px}#heim-ai-input{min-width:0;flex:1;border:1px solid #aa929c;border-radius:8px;padding:10px;background:white;color:#302629}#heim-ai-send{padding:10px 14px;border-radius:8px}#heim-ai-links{padding:0 16px;display:flex;gap:6px 14px;flex-wrap:wrap;font-size:13px}#heim-ai a{color:#681e3a;text-decoration:underline}#heim-ai-human{margin:12px 16px 4px;padding:10px;background:#fff;border:1px solid #681e3a;color:#681e3a;border-radius:8px;font-weight:700;width:calc(100% - 32px)}#heim-ai-note{font-size:11px;color:#66565b;padding:8px 16px 14px;margin:0}#heim-ai-contact{padding:0 16px;font-size:13px}#heim-ai button:focus-visible,#heim-ai input:focus-visible,#heim-ai a:focus-visible{outline:3px solid #da985a;outline-offset:2px}@media(max-width:480px){#heim-ai{right:12px;bottom:12px}#heim-ai-panel{width:calc(100vw - 24px)}}`;
  document.head.appendChild(css);
  const root=document.createElement('section');root.id='heim-ai';root.setAttribute('aria-label','Heimshtut assistant');
  root.innerHTML='<button id="heim-ai-launch" aria-expanded="false" aria-controls="heim-ai-panel">Ask Heimshtut</button><section id="heim-ai-panel" aria-labelledby="heim-ai-title" hidden><header id="heim-ai-head"><span id="heim-ai-title">Heimshtut assistant</span><button id="heim-ai-close" aria-label="Close assistant">×</button></header><div id="heim-ai-body" dir="auto" role="log" aria-live="polite"></div><div id="heim-ai-status" role="status"></div><form id="heim-ai-form"><input id="heim-ai-input" dir="auto" aria-label="Your question" placeholder="Ask about Heimshtut…" maxlength="1200" autocomplete="off" required><button id="heim-ai-send" type="submit">Ask</button></form><nav id="heim-ai-links" aria-label="Official information"><a href="/advertise/">Ads</a><a href="/classifieds/">Classifieds</a><a href="/rentals/">Rentals</a><a href="/invitations/">Invitations</a><a href="/#this-week">This week</a></nav><button id="heim-ai-human" hidden>Talk to a live person</button><p id="heim-ai-contact" hidden><a href="tel:+18454148007">845-414-8007</a> · <a href="mailto:ads@heimshtut.com">Email us</a></p><p id="heim-ai-note">Each question is handled separately. Do not enter payment details or passwords.</p></section>';
  document.body.appendChild(root);
  const $=id=>document.getElementById('heim-ai-'+id);
  const greeting="Hi! I can help with ads, classifieds, rentals, or finding this week's issue. What would you like help with?";
  $('body').textContent=greeting;
  let lastFocus=null;
  function contact(show,human=false){$('human').hidden=!human;$('contact').hidden=!show;}
  contact(false);
  function hideTawk(){try{window.Tawk_API?.hideWidget?.();}catch{}}
  function open(){lastFocus=document.activeElement;hideTawk();$('launch').hidden=true;$('launch').setAttribute('aria-expanded','true');$('panel').hidden=false;$('input').focus();}
  function close(){ $('panel').hidden=true;$('launch').hidden=false;$('launch').setAttribute('aria-expanded','false');lastFocus?.focus?.();}
  $('launch').addEventListener('click',open);$('close').addEventListener('click',close);
  root.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  // Preserve any existing widget callbacks. Hiding the bubble does not disable Tawk AI.
  const api=window.Tawk_API;
  if(api){const onMax=api.onChatMaximized;api.onChatMaximized=function(...args){try{onMax?.apply(this,args);}finally{$('launch').hidden=true;}};const onLoad=api.onLoad;api.onLoad=function(...args){try{onLoad?.apply(this,args);}finally{hideTawk();}};const onMin=api.onChatMinimized;api.onChatMinimized=function(...args){try{onMin?.apply(this,args);}finally{hideTawk();$('launch').hidden=false;}};hideTawk();}
  $('human').addEventListener('click',()=>{
    const api=window.Tawk_API;
    if(typeof api?.maximize!=='function'){$('status').textContent='Live chat is still loading or unavailable. Please call or email our team.';return;}
    try{close();$('launch').hidden=true;api.showWidget();api.maximize();}catch{$('launch').hidden=false;open();$('status').textContent='Could not open live chat. Please call or email our team.';}
  });
  $('form').addEventListener('submit',async e=>{
    e.preventDefault();const message=$('input').value.trim();if(!message)return;
    $('send').disabled=true;$('input').disabled=true;$('status').textContent='Thinking…';contact(false);
    $('body').textContent='You: '+message+'\n\n';
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),25000);
    try{
      const res=await fetch(new URL('/chat',endpoint),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message}),signal:controller.signal,credentials:'omit'});
      const data=await res.json();
      if(typeof data.reply!=='string')throw Error('invalid');
      // Never insert model text as HTML or interpret model-supplied links.
      $('body').textContent='You: '+message+'\n\nAssistant: '+data.reply;
      $('input').value='';contact(Boolean(data.handoff||data.contact),Boolean(data.handoff));$('status').textContent=data.handoff?'Contact options are below.':'';
    }catch{$('body').textContent='The assistant is unavailable right now. Please call 845-414-8007 or email our team.';contact(true);$('status').textContent='';}
    finally{clearTimeout(timer);$('send').disabled=false;$('input').disabled=false;if(!$('panel').hidden)$('input').focus();}
  });
})();
