(function () {
  var googleForms = {
    contact: {
      action: "https://docs.google.com/forms/d/e/1FAIpQLSd1S3VAmIp6-n3_3x7Y9MF74h5Lx3k112loNgUaa9IA2ZrCPQ/formResponse",
      entries: {
        fullName: "entry.1992598271",
        email: "entry.17411374",
        phone: "entry.1410479123",
        company: "entry.1848011099",
        message: "entry.518207114"
      },
      success: "Message sent! We will get back to you shortly."
    },
    careers: {
      action: "https://docs.google.com/forms/d/e/1FAIpQLScLgbq3CloK3-7Qx5tDyzX_WC_R2NBBNOtryoLH9Nsdq7pVcg/formResponse",
      entries: {
        name: "entry.291293238",
        email: "entry.44119693",
        mobile: "entry.1981876237",
        address: "entry.38981353"
      },
      success: "Application submitted! We will review it shortly."
    }
  };

  var targetHeadings = new Set([
    "Why Choose Stayble?",
    "Our Core Pillars",
    "✨ Why Work With Us?",
    "Why Work With Us?"
  ]);

  function normalize(text) {
    return text.replace(/\s+/g, " ").trim();
  }

  function setNativeValue(field, value) {
    var descriptor = Object.getOwnPropertyDescriptor(field.constructor.prototype, "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(field, value);
    } else {
      field.value = value;
    }
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function showStatus(form, message, isError) {
    var status = form.querySelector(".stayble-form-status");
    if (!status) {
      status = document.createElement("p");
      status.className = "stayble-form-status";
      form.appendChild(status);
    }
    status.textContent = message;
    status.dataset.state = isError ? "error" : "success";
  }

  function clearForm(form) {
    form.querySelectorAll("input, textarea").forEach(function (field) {
      if (field.type === "submit" || field.type === "button") return;
      setNativeValue(field, "");
    });
  }

  function returnToCareersTop() {
    if (!window.location.pathname.replace(/\/$/, "").endsWith("/careers")) return;

    window.setTimeout(function () {
      document.dispatchEvent(new KeyboardEvent("keydown", {
        key: "Escape",
        code: "Escape",
        bubbles: true
      }));

      window.setTimeout(function () {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }, 250);
    }, 700);
  }

  function submitToGoogle(form, config, values) {
    var body = new URLSearchParams();
    Object.keys(values).forEach(function (key) {
      var entryName = config.entries[key];
      if (entryName) {
        body.append(entryName, values[key] || "");
      }
    });

    return fetch(config.action, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: body.toString()
    });
  }

  function wireGoogleSubmit(form, type, getValues) {
    if (!form || form.dataset.googleSubmitReady === type) return;

    var config = googleForms[type];
    form.dataset.googleSubmitReady = type;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      showStatus(form, "Sending...", false);

      submitToGoogle(form, config, getValues(form))
        .then(function () {
          showStatus(form, config.success, false);
          clearForm(form);
          if (type === "careers") {
            returnToCareersTop();
          }
        })
        .catch(function () {
          showStatus(form, "Oops! Something went wrong, please try again.", true);
        });
    }, true);
  }

  function wireContactForm(card) {
    if (!card) return;

    var form = card.querySelector("form");
    wireGoogleSubmit(form, "contact", function (targetForm) {
      return {
        fullName: targetForm.querySelector("[name='fullName']")?.value,
        email: targetForm.querySelector("[name='email']")?.value,
        phone: targetForm.querySelector("[name='phone']")?.value,
        company: targetForm.querySelector("[name='company']")?.value,
        message: targetForm.querySelector("[name='message']")?.value
      };
    });
  }

  function wireCareersForm(form) {
    wireGoogleSubmit(form, "careers", function (targetForm) {
      return {
        name: targetForm.querySelector("[name='name']")?.value,
        email: targetForm.querySelector("[name='email']")?.value,
        mobile: targetForm.querySelector("[name='mobile']")?.value,
        address: targetForm.querySelector("[name='address']")?.value
      };
    });
  }

  function wireCareersDialog() {
    document.querySelectorAll('[role="dialog"] form').forEach(wireCareersForm);
  }

  function markSections() {
    document.querySelectorAll("h1, h2").forEach(function (heading) {
      var text = normalize(heading.textContent || "");
      if (!targetHeadings.has(text)) return;

      var section = heading.closest("section");
      var framed = heading.closest(".relative.overflow-hidden.py-20");
      var target = section || framed;

      if (target) {
        target.classList.add("stayble-cream-section");
      }
    });

    document.querySelectorAll("h3").forEach(function (heading) {
      var text = normalize(heading.textContent || "");
      if (text !== "Email" && text !== "Location") return;

      var card = heading.closest(".rounded-lg");
      if (card) {
        card.classList.add("stayble-contact-info-card");
      }
    });

    document.querySelectorAll("h3, [class*='text-2xl']").forEach(function (heading) {
      var text = normalize(heading.textContent || "");
      if (text !== "📬 Drop Us a Message") return;

      var card = heading.closest(".rounded-lg, .border");
      if (card) {
        card.classList.add("stayble-message-card");
        wireContactForm(card);
      }
    });

    wireCareersDialog();
  }

  markSections();
  window.addEventListener("load", markSections);

  var observer = new MutationObserver(markSections);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
