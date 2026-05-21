(function () {
  "use strict";

  const cfg = window.RIDER_FORM_CONFIG || {};
  const CITIES = Array.isArray(cfg.cities) ? cfg.cities.slice() : [];
  const API_URL = (cfg.apiUrl || "").trim();

  const I18N = {
    en: {
      title: "Apollo 247 Rider Grievance Form",
      subtitle: "Share your concern — we're here to help",
      requiredNotePrefix: "Fields marked",
      requiredNoteSuffix: "are required.",
      fullName: "Full Name",
      fullNamePlaceholder: "Enter your name",
      mobile: "Mobile Number",
      mobilePlaceholder: "e.g. 9876543210",
      city: "City",
      cityPlaceholder: "Select your city",
      grievance: "Grievance / Reason",
      grievancePlaceholder: "Describe your grievance or concern...",
      submit: "Submit Form",
      submitting: "Submitting...",
      successTitle: "Thank you!",
      successMsg: "Your grievance has been recorded. Our team will reach out shortly.",
      successClose: "Submit another",
      errors: {
        fullName: "Please enter your full name.",
        mobile: "Enter a valid 10-digit Indian mobile number.",
        city: "Please select your city.",
        grievance: "Please describe your grievance (at least 5 characters).",
        network: "Could not submit. Please check your connection and try again.",
        config: "Form is not yet connected to the backend. Please contact support.",
        server: "Something went wrong on our end. Please try again."
      }
    },
    hi: {
      title: "अपोलो 247 राइडर शिकायत फॉर्म",
      subtitle: "अपनी चिंता साझा करें — हम मदद के लिए यहाँ हैं",
      requiredNotePrefix: "जिन फ़ील्ड पर",
      requiredNoteSuffix: "है वे अनिवार्य हैं।",
      fullName: "पूरा नाम",
      fullNamePlaceholder: "अपना नाम दर्ज करें",
      mobile: "मोबाइल नंबर",
      mobilePlaceholder: "जैसे 9876543210",
      city: "शहर",
      cityPlaceholder: "अपना शहर चुनें",
      grievance: "शिकायत / कारण",
      grievancePlaceholder: "अपनी शिकायत या समस्या बताएं...",
      submit: "फॉर्म भेजें",
      submitting: "भेजा जा रहा है...",
      successTitle: "धन्यवाद!",
      successMsg: "आपकी शिकायत दर्ज कर ली गई है। हमारी टीम जल्द ही आपसे संपर्क करेगी।",
      successClose: "एक और शिकायत भेजें",
      errors: {
        fullName: "कृपया अपना पूरा नाम दर्ज करें।",
        mobile: "कृपया मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।",
        city: "कृपया अपना शहर चुनें।",
        grievance: "कृपया अपनी शिकायत बताएं (कम से कम 5 अक्षर)।",
        network: "भेजना संभव नहीं हो सका। कृपया इंटरनेट जाँचकर पुनः प्रयास करें।",
        config: "फॉर्म अभी बैकएंड से कनेक्ट नहीं है। कृपया सहायता से संपर्क करें।",
        server: "हमारी ओर से कुछ गलत हुआ। कृपया पुनः प्रयास करें।"
      }
    }
  };

  const form = document.getElementById("grievanceForm");
  const citySelect = document.getElementById("city");
  const grievance = document.getElementById("grievance");
  const grievanceCount = document.getElementById("grievanceCount");
  const submitBtn = document.getElementById("submitBtn");
  const statusEl = document.getElementById("formStatus");
  const successOverlay = document.getElementById("successOverlay");
  const successCloseBtn = document.getElementById("successCloseBtn");
  const langButtons = document.querySelectorAll(".lang-toggle__btn");

  let currentLang = "en";

  function populateCities() {
    const placeholderOpt = citySelect.querySelector("option[disabled]");
    while (citySelect.options.length > 1) citySelect.remove(1);
    CITIES.forEach(function (c) {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      citySelect.appendChild(opt);
    });
    if (placeholderOpt) {
      placeholderOpt.textContent = I18N[currentLang].cityPlaceholder;
    }
  }

  function applyLang(lang) {
    if (!I18N[lang]) return;
    currentLang = lang;
    document.body.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (I18N[lang][key]) el.textContent = I18N[lang][key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      const key = el.getAttribute("data-i18n-placeholder");
      if (I18N[lang][key]) el.setAttribute("placeholder", I18N[lang][key]);
    });

    langButtons.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-lang") === lang);
    });

    // any visible inline errors get re-translated
    Object.keys(I18N[lang].errors).forEach(function (field) {
      const err = document.querySelector('[data-error-for="' + field + '"]');
      if (err && err.dataset.shown === "1") {
        err.textContent = I18N[lang].errors[field];
      }
    });
  }

  function clearError(name) {
    const err = document.querySelector('[data-error-for="' + name + '"]');
    if (!err) return;
    err.textContent = "";
    err.dataset.shown = "0";
    const wrap = document.getElementById(name);
    if (wrap && wrap.parentElement) wrap.parentElement.classList.remove("is-invalid");
  }

  function showError(name, msg) {
    const err = document.querySelector('[data-error-for="' + name + '"]');
    if (!err) return;
    err.textContent = msg;
    err.dataset.shown = "1";
    const field = document.getElementById(name);
    if (field && field.parentElement) field.parentElement.classList.add("is-invalid");
  }

  function validate(values) {
    const t = I18N[currentLang].errors;
    const errors = {};
    if (!values.fullName || values.fullName.trim().length < 2) errors.fullName = t.fullName;
    if (!/^[6-9]\d{9}$/.test(values.mobile)) errors.mobile = t.mobile;
    if (!values.city) errors.city = t.city;
    if (!values.grievance || values.grievance.trim().length < 5) errors.grievance = t.grievance;
    return errors;
  }

  function setStatus(msg, isError) {
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", !!isError);
  }

  function setSubmitting(isSubmitting) {
    submitBtn.disabled = isSubmitting;
    submitBtn.classList.toggle("is-loading", isSubmitting);
    const label = submitBtn.querySelector("[data-i18n]");
    if (label) {
      label.textContent = isSubmitting
        ? I18N[currentLang].submitting
        : I18N[currentLang].submit;
    }
  }

  function showSuccess() {
    successOverlay.hidden = false;
  }

  function resetFormAndHideSuccess() {
    form.reset();
    grievanceCount.textContent = "0";
    setStatus("");
    successOverlay.hidden = true;
    ["fullName", "mobile", "city", "grievance"].forEach(clearError);
    citySelect.selectedIndex = 0;
  }

  async function submitForm(values) {
    if (!API_URL || API_URL.indexOf("REPLACE_WITH_") === 0) {
      throw new Error("CONFIG_MISSING");
    }
    // Apps Script web apps don't accept custom CORS preflight, so send as
    // text/plain (a "simple" request) with a JSON body. The Apps Script
    // doPost handler parses e.postData.contents as JSON.
    const res = await fetch(API_URL, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(values)
    });
    if (!res.ok) throw new Error("HTTP_" + res.status);
    const data = await res.json().catch(function () {
      return { ok: false };
    });
    if (!data || data.ok !== true) throw new Error("SERVER_ERROR");
    return data;
  }

  // ── wire up ────────────────────────────────────────────────────────────────

  populateCities();
  applyLang("en");

  langButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyLang(btn.getAttribute("data-lang"));
    });
  });

  grievance.addEventListener("input", function () {
    grievanceCount.textContent = String(grievance.value.length);
    clearError("grievance");
  });

  ["fullName", "mobile", "city"].forEach(function (name) {
    const el = document.getElementById(name);
    if (!el) return;
    el.addEventListener("input", function () {
      clearError(name);
    });
    el.addEventListener("change", function () {
      clearError(name);
    });
  });

  // restrict mobile input to digits, max 10
  const mobileInput = document.getElementById("mobile");
  mobileInput.addEventListener("input", function () {
    const cleaned = mobileInput.value.replace(/\D+/g, "").slice(0, 10);
    if (cleaned !== mobileInput.value) mobileInput.value = cleaned;
  });

  successCloseBtn.addEventListener("click", resetFormAndHideSuccess);

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    setStatus("");

    const values = {
      fullName: form.fullName.value.trim(),
      mobile: form.mobile.value.trim(),
      city: form.city.value,
      grievance: form.grievance.value.trim(),
      lang: currentLang,
      pageUrl: location.href,
      userAgent: navigator.userAgent
    };

    const errors = validate(values);
    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      errorKeys.forEach(function (k) {
        showError(k, errors[k]);
      });
      const first = document.getElementById(errorKeys[0]);
      if (first && typeof first.focus === "function") first.focus();
      return;
    }

    setSubmitting(true);
    try {
      await submitForm(values);
      showSuccess();
    } catch (err) {
      const t = I18N[currentLang].errors;
      let msg = t.network;
      if (err && err.message === "CONFIG_MISSING") msg = t.config;
      else if (err && /^HTTP_/.test(err.message)) msg = t.server;
      else if (err && err.message === "SERVER_ERROR") msg = t.server;
      setStatus(msg, true);
    } finally {
      setSubmitting(false);
    }
  });
})();
