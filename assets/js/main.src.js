/* Home Remedies PM — interactions */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     Conversion tracking — GA4 key events + Clarity session tags.
     Clarity tags let you filter recordings down to sessions that
     actually converted.
     --------------------------------------------------------- */
  function track(name, params) {
    var p = params || {};
    if (typeof window.gtag === "function") window.gtag("event", name, p);
    if (typeof window.clarity === "function") {
      window.clarity("set", name, p.form_id || p.method || "true");
      if (name === "generate_lead") window.clarity("upgrade", "lead");
    }
  }

  /* ---------------------------------------------------------
     Call-or-Text chooser + contact-click tracking.
     Tapping any phone link opens a small "Call or Text?" dialog
     instead of dialing straight away — many people would rather
     text. Delegated so it also covers links injected later
     (announcement bar, exit popup). Tracking is preserved:
     contact_phone_click fires on Call, contact_text_click on Text,
     contact_email_click on mailto.
     --------------------------------------------------------- */
  var ctOverlay = null;

  function fmtPhone(raw) {
    var d = (raw || "").replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    return d.length === 10
      ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6)
      : raw.replace(/^tel:/, "");
  }
  function closeCallText() {
    if (ctOverlay) ctOverlay.classList.remove("open");
  }
  function openCallText(telHref) {
    var num = telHref.replace(/^tel:/, "");
    if (!ctOverlay) {
      ctOverlay = document.createElement("div");
      ctOverlay.className = "ct-overlay";
      ctOverlay.setAttribute("role", "dialog");
      ctOverlay.setAttribute("aria-modal", "true");
      ctOverlay.setAttribute("aria-label", "Call or text us");
      document.body.appendChild(ctOverlay);
      ctOverlay.addEventListener("click", function (e) {
        if (e.target === ctOverlay || e.target.closest(".ct-close")) closeCallText();
      });
    }
    ctOverlay.innerHTML =
      '<div class="ct-modal">' +
        '<button class="ct-close" type="button" aria-label="Close">×</button>' +
        '<h3>Call or text us</h3>' +
        '<p class="ct-num">' + fmtPhone(telHref) + '</p>' +
        '<div class="ct-actions">' +
          '<a class="ct-btn ct-btn--call" href="tel:' + num + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>' +
            'Call' +
          '</a>' +
          '<a class="ct-btn ct-btn--text" href="sms:' + num + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
            'Text' +
          '</a>' +
        '</div>' +
      '</div>';
    /* Force a reflow, then add .open — triggers the CSS transition
       reliably even when requestAnimationFrame is throttled (e.g. an
       inactive tab), which rAF-based reveals silently fail to do. */
    ctOverlay.classList.remove("open");
    void ctOverlay.offsetWidth;
    ctOverlay.classList.add("open");
    var call = ctOverlay.querySelector(".ct-btn--call");
    if (call) call.focus();
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="mailto:"], a[href^="sms:"]');
    if (!a) return;
    var href = a.getAttribute("href");

    if (href.indexOf("mailto:") === 0) {
      track("contact_email_click", { method: "email", page_path: location.pathname });
      return;
    }
    if (href.indexOf("sms:") === 0) {                 /* "Text" chosen */
      track("contact_text_click", { method: "sms", page_path: location.pathname });
      return;                                          /* let Messages open */
    }
    /* tel: — inside the chooser it's the "Call" choice (dial + track);
       anywhere else, intercept and offer Call-or-Text first. */
    if (a.closest(".ct-modal")) {
      track("contact_phone_click", { method: "phone", page_path: location.pathname });
      return;
    }
    e.preventDefault();
    openCallText(href);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeCallText();
  });

  /* Sticky header shadow on scroll */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu toggle */
  var toggle = document.querySelector(".nav-toggle");
  var mobileMenu = document.getElementById("mobileMenu");
  function placeMobileMenu() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    document.documentElement.style.setProperty(
      "--menu-top",
      Math.round(header.getBoundingClientRect().bottom) + "px"
    );
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      placeMobileMenu();
      document.body.classList.toggle("nav-open");
      var open = document.body.classList.contains("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  window.addEventListener("resize", placeMobileMenu);
  window.addEventListener("scroll", placeMobileMenu, { passive: true });
  /* Close mobile menu on link click */
  document.querySelectorAll(".mobile-menu a").forEach(function (a) {
    a.addEventListener("click", function () {
      document.body.classList.remove("nav-open");
    });
  });

  /* Reveal on scroll */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    /* threshold 0 (any pixel visible), not a fraction: a tall element
       such as the 50+ card blog grid can never have 12% of itself on
       screen at once, so a fractional threshold leaves it invisible. */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* -----------------------------------------------------------
     Lead delivery — POST straight to Web3Forms so submissions land
     in the inbox server-side (no mailto:, nothing can silently drop)
     ----------------------------------------------------------- */
  var W3F_KEY = "3e9ce654-3f10-49fd-bdce-bcad2fdc6750";
  function sendLead(payload) {
    payload.access_key = W3F_KEY;
    payload.from_name = payload.from_name || "Home Remedies PM Website";
    return fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }

  /* Contact form -> Web3Forms */
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = new FormData(form);
      var name = ((data.get("firstName") || "") + " " + (data.get("lastName") || "")).trim();
      var subjectType = data.get("subject") || "General inquiry";
      var status = document.getElementById("formStatus");
      var btn = form.querySelector('[type="submit"]');
      if (status) { status.textContent = "Sending…"; status.style.color = "var(--forest)"; }
      if (btn) btn.disabled = true;
      // Vendor/service-provider pitches still get emailed through, but don't count as a sales lead in analytics.
      if (subjectType !== "Vendor / service provider") {
        track("generate_lead", { form_id: "contact", lead_type: subjectType });
      }
      sendLead({
        subject: "Website inquiry — " + subjectType + (name ? " (" + name + ")" : ""),
        name: name,
        email: data.get("email") || "",
        phone: data.get("phone") || "",
        regarding: subjectType,
        message: data.get("message") || ""
      }).then(function (res) {
        if (!res || !res.success) throw new Error();
        form.reset();
        if (status) { status.textContent = "Thanks — your message was submitted. We reply within one business day."; status.style.color = "var(--forest)"; }
      }).catch(function () {
        if (status) { status.innerHTML = 'Something went wrong. Please email us at <a href="mailto:homeremediespm@gmail.com">homeremediespm@gmail.com</a> or call (303) 515-1352.'; status.style.color = "#b4432f"; }
      }).then(function () { if (btn) btn.disabled = false; });
    });
  }

  /* Free Rental Analysis form -> Web3Forms */
  var rental = document.getElementById("rentalForm");
  if (rental) {
    rental.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var d = new FormData(rental);
      var name = (d.get("raName") || "").trim();
      var addr = (d.get("raAddress") || "").trim();
      var email = (d.get("raEmail") || "").trim();
      var phone = (d.get("raPhone") || "").trim();
      if (!name || !addr || !email) return;
      var s = document.getElementById("rentalStatus");
      var btn = rental.querySelector('[type="submit"]');
      if (s) { s.textContent = "Sending…"; s.style.color = "var(--forest)"; }
      if (btn) btn.disabled = true;
      track("generate_lead", { form_id: "rental_analysis", lead_type: "Rental analysis" });
      sendLead({
        subject: "Free rental analysis — " + addr,
        name: name,
        email: email,
        phone: phone,
        property_address: addr,
        message: "New FREE RENTAL ANALYSIS request.\n\nProperty address: " + addr +
                 "\nName: " + name + "\nPhone: " + phone + "\nEmail: " + email
      }).then(function (res) {
        if (!res || !res.success) throw new Error();
        rental.reset();
        if (s) { s.textContent = "Thanks — your request is in. We’ll be in touch within one business day, or call (303) 515-1352."; s.style.color = "var(--forest)"; }
      }).catch(function () {
        if (s) { s.innerHTML = 'Something went wrong. Please email <a href="mailto:homeremediespm@gmail.com">homeremediespm@gmail.com</a> or call (303) 515-1352.'; s.style.color = "#b4432f"; }
      }).then(function () { if (btn) btn.disabled = false; });
    });
  }

  /* Footer year */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     Announcement bar — spells out the current month, site-wide
     --------------------------------------------------------- */
  (function announcementBar() {
    if (sessionStorage.getItem("hr_announce_closed") === "1") return;
    var months = ["January","February","March","April","May","June",
      "July","August","September","October","November","December"];
    var month = months[new Date().getMonth()];
    var bar = document.createElement("div");
    bar.className = "announce";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Announcement");
    bar.innerHTML =
      '<div class="announce__inner">' +
        '<span>🏡 Now booking free property consultations for <span class="month">' + month + '</span> — limited spots.</span>' +
        '<a class="announce__cta" href="contact.html">Reserve your spot</a>' +
      '</div>' +
      '<button class="announce__close" type="button" aria-label="Dismiss announcement">×</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    placeMobileMenu();
    bar.querySelector(".announce__close").addEventListener("click", function () {
      bar.remove();
      sessionStorage.setItem("hr_announce_closed", "1");
      placeMobileMenu();
    });
  })();

  /* ---------------------------------------------------------
     Exit-intent lead popup — shows once per visit, emails inquiry
     --------------------------------------------------------- */
  (function exitIntentPopup() {
    if (sessionStorage.getItem("hr_lead_seen") === "1") return;

    var overlay = document.createElement("div");
    overlay.className = "lead-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Free consultation offer");
    overlay.innerHTML =
      '<div class="lead-modal">' +
        '<button class="lead-modal__close" type="button" aria-label="Close">×</button>' +
        '<span class="eyebrow">Before you go</span>' +
        '<h3>Get a free property consultation</h3>' +
        '<p>Tell us where to reach you and we’ll show you exactly what stress-free management or a smooth sale looks like — no obligation.</p>' +
        '<form id="leadForm" novalidate>' +
          '<input type="text" name="leadName" placeholder="Your name" autocomplete="name" required>' +
          '<input type="tel" name="leadPhone" placeholder="Phone number" autocomplete="tel">' +
          '<input type="email" name="leadEmail" placeholder="Email address" autocomplete="email" required>' +
          '<button type="submit">Get my free consultation</button>' +
        '</form>' +
        '<p class="lead-modal__fine">We’ll only use this to contact you about your inquiry.</p>' +
      '</div>';

    function open() {
      if (sessionStorage.getItem("hr_lead_seen") === "1") return;
      if (!overlay.isConnected) document.body.appendChild(overlay);
      requestAnimationFrame(function () { overlay.classList.add("open"); });
      sessionStorage.setItem("hr_lead_seen", "1");
    }
    function close() {
      overlay.classList.remove("open");
      setTimeout(function () { if (overlay.isConnected) overlay.remove(); }, 320);
    }

    /* Desktop: fire when the cursor leaves the top of the viewport */
    document.addEventListener("mouseout", function onOut(e) {
      if (e.clientY <= 0 && !e.relatedTarget) {
        open();
        document.removeEventListener("mouseout", onOut);
      }
    });
    /* Mobile fallback: no exit intent, so show after 25s of engagement */
    setTimeout(open, 25000);

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.classList.contains("lead-modal__close")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay.classList.contains("open")) close();
    });

    overlay.addEventListener("submit", function (e) {
      if (e.target.id !== "leadForm") return;
      e.preventDefault();
      var f = e.target;
      var name = (f.leadName.value || "").trim();
      var phone = (f.leadPhone.value || "").trim();
      var email = (f.leadEmail.value || "").trim();
      if (!name || !email) { (name ? f.leadEmail : f.leadName).focus(); return; }
      var btn = f.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      track("generate_lead", { form_id: "exit_popup", lead_type: "Free consultation" });
      sendLead({
        subject: "Free consultation request — " + name,
        name: name,
        email: email,
        phone: phone,
        message: "New consultation request from the website popup.\n\nName: " + name +
                 "\nPhone: " + phone + "\nEmail: " + email
      }).then(function (res) {
        if (!res || !res.success) throw new Error();
        f.parentNode.innerHTML =
          '<span class="eyebrow">Thank you</span>' +
          '<h3>You’re all set, ' + (name.split(" ")[0] || "there") + '.</h3>' +
          '<p>Your request has been sent — we’ll be in touch shortly. Prefer to talk now? ' +
          'Call <a href="tel:+13035151352">(303) 515-1352</a>.</p>';
        setTimeout(close, 4000);
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = "Get my free consultation"; }
        var fine = overlay.querySelector(".lead-modal__fine");
        if (fine) { fine.innerHTML = 'Something went wrong — please email <a href="mailto:homeremediespm@gmail.com">homeremediespm@gmail.com</a> or call (303) 515-1352.'; fine.style.color = "#b4432f"; }
      });
    });
  })();

  /* ---------------------------------------------------------
     Whole-card click. Cards with a single "Learn more" link are
     often clicked on their icon or title (Clarity dead clicks) —
     make the entire card go where the link goes.
     --------------------------------------------------------- */
  document.querySelectorAll(".card").forEach(function (card) {
    var links = card.querySelectorAll("a[href]");
    if (links.length !== 1) return;
    var href = links[0].getAttribute("href");
    card.classList.add("is-clickable");
    card.addEventListener("click", function (e) {
      if (e.target.closest("a, button, input, select, textarea")) return;
      if (e.metaKey || e.ctrlKey) { window.open(href, "_blank"); return; }
      window.location.href = href;
    });
  });

  /* ---------------------------------------------------------
     Mobile action bar — article pages, plus landing, service,
     and city pages (anything with a hero). Call / Text uses the
     existing tel: chooser. Hidden while the rental form, the
     end-of-page CTA, or the footer is in the viewport.
     --------------------------------------------------------- */
  (function mobileBar() {
    var isArticle = !!document.querySelector(".article-wrap");
    var isLanding = !!document.querySelector("main .page-hero, main .hero");
    if (!isArticle && !isLanding) return;
    var bar = document.createElement("div");
    bar.className = "mobile-bar";
    bar.innerHTML =
      '<a class="btn btn--primary" href="tel:+13035151352">Call / Text</a>' +
      '<a class="btn btn--gold" href="free-rental-analysis.html" data-track="mobile_bar_analysis">Free rental analysis</a>';
    document.body.appendChild(bar);
    document.body.classList.add("has-mobile-bar");
    var watch = [];
    var form = document.getElementById("rentalForm");
    var band = document.querySelector(".cta-band");
    var footer = document.querySelector(".site-footer");
    if (form) watch.push(form);
    if (band) watch.push(band);
    if (footer) watch.push(footer);
    function inView(el) {
      var r = el.getBoundingClientRect();
      return r.top < window.innerHeight && r.bottom > 0;
    }
    function onScroll() {
      var scrolled = window.scrollY > window.innerHeight * 0.8;
      var blocked = watch.some(inView);
      bar.classList.toggle("show", scrolled && !blocked);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    bar.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-track]");
      if (a) track("select_content", { content_type: "mobile_bar", item_id: a.getAttribute("data-track") });
    });
  })();

  /* ---------------------------------------------------------
     Colorado landlord checklist — email gate. Submits to
     Web3Forms, then reveals the checklist and remembers the
     unlock in localStorage so returning readers skip the form.
     --------------------------------------------------------- */
  (function checklistGate() {
    var gate = document.getElementById("checklistForm");
    var list = document.getElementById("checklist");
    if (!gate || !list) return;
    var UNLOCK = "hr_checklist_unlocked";
    function reveal() {
      list.hidden = false;
      var wrap = gate.closest(".checklist-gate");
      if (wrap) wrap.hidden = true;
      var intro = document.getElementById("checklistIntro");
      if (intro) intro.hidden = true;
    }
    var unlocked = false;
    try { unlocked = localStorage.getItem(UNLOCK) === "1"; } catch (e) {}
    if (unlocked || /[?&]unlock=1/.test(location.search)) { reveal(); return; }
    gate.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var d = new FormData(gate);
      var name = (d.get("clName") || "").trim();
      var email = (d.get("clEmail") || "").trim();
      var city = (d.get("clCity") || "").trim();
      var status = document.getElementById("checklistStatus");
      var btn = gate.querySelector('[type="submit"]');
      if (!email || email.indexOf("@") < 1) { if (status) { status.textContent = "Please enter a valid email."; status.style.color = "#b4432f"; } return; }
      if (status) { status.textContent = "One moment…"; status.style.color = "var(--forest)"; }
      if (btn) btn.disabled = true;
      track("generate_lead", { form_id: "landlord_checklist", lead_type: "Checklist download" });
      sendLead({
        subject: "Landlord checklist download — " + (name || email),
        name: name,
        email: email,
        property_city: city,
        message: "New CHECKLIST download.\n\nName: " + name + "\nEmail: " + email + "\nProperty city: " + city
      }).then(function (res) {
        if (!res || !res.success) throw new Error();
        try { localStorage.setItem(UNLOCK, "1"); } catch (e) {}
        reveal();
        list.scrollIntoView({ behavior: "smooth", block: "start" });
      }).catch(function () {
        if (status) { status.innerHTML = 'Something went wrong. Email <a href="mailto:homeremediespm@gmail.com">homeremediespm@gmail.com</a> and we will send it over.'; status.style.color = "#b4432f"; }
      }).then(function () { if (btn) btn.disabled = false; });
    });
    var printBtn = document.getElementById("checklistPrint");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  })();
})();
