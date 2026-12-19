(function () {
  "use strict";

  const config = window.AAROHE_CONFIG;
  const products = window.AAROHE_PRODUCTS;
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  function setUpNavigation() {
    const page = document.body.dataset.page === "product"
      ? "shop"
      : document.body.dataset.page;
    document.querySelectorAll("[data-nav]").forEach(function (link) {
      if (link.dataset.nav === page) {
        link.setAttribute("aria-current", "page");
      }
    });

    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".primary-nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      nav.classList.toggle("is-open", !isOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });
  }

  function whatsappHref(message) {
    const number = config.contact.whatsappNumber.replace(/\D/g, "");
    if (!number) return "";
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  }

  function makeProductCard(product) {
    const detailUrl = "product.html?id=" + encodeURIComponent(product.id);
    const imageAlt = product.name + " — " + product.category;
    const badge = product.badge
      ? '<span class="product-badge">' + product.badge + "</span>"
      : "";

    return '<article class="product-card">' +
      '<a class="product-card-media" href="' + detailUrl + '" aria-label="View ' + product.name + '">' +
      '<img src="' + product.image + '" alt="' + imageAlt + '" loading="lazy">' + badge + "</a>" +
      '<div class="product-card-info">' +
      '<p class="product-card-category">' + product.category + "</p>" +
      '<h3 class="product-card-title"><a href="' + detailUrl + '">' + product.name + "</a></h3>" +
      '<p class="product-card-price">' + money.format(product.price) + "</p>" +
      '<div class="product-card-actions"><a class="button button-dark" href="' + detailUrl + '">View piece <span aria-hidden="true">↗</span></a>' +
      '<a class="button button-outline" href="' + detailUrl + '#enquire">Enquire</a></div></div></article>';
  }

  function renderCards(container, list) {
    container.innerHTML = list.map(makeProductCard).join("");
  }

  function setUpProductGrids() {
    document.querySelectorAll('[data-product-grid="featured"]').forEach(function (grid) {
      renderCards(grid, products.filter(function (product) {
        return product.featured;
      }).slice(0, 4));
    });

    const detailId = new URLSearchParams(window.location.search).get("id");
    const currentProduct = products.find(function (product) {
      return product.id === detailId;
    });
    const relatedGrid = document.querySelector('[data-product-grid="related"]');
    if (relatedGrid) {
      const related = currentProduct
        ? products.filter(function (product) {
          return product.id !== currentProduct.id && product.category === currentProduct.category;
        })
        : [];
      const fallback = products.filter(function (product) {
        return !currentProduct || product.id !== currentProduct.id;
      });
      renderCards(relatedGrid, related.concat(fallback.filter(function (product) {
        return !related.some(function (item) { return item.id === product.id; });
      })).slice(0, 4));
    }

    const detail = document.querySelector("[data-product-detail]");
    if (detail && currentProduct) {
      renderProductDetail(detail, currentProduct);
      const breadcrumb = document.querySelector("[data-product-breadcrumb]");
      if (breadcrumb) breadcrumb.textContent = currentProduct.name;
      document.title = currentProduct.name + " — AAROHÉ";
    }
  }

  function renderProductDetail(container, product) {
    const enquiryMessage = "Hello, I would like to enquire about " + product.name + ".";
    const whatsapp = whatsappHref(enquiryMessage);
    const whatsappAction = whatsapp
      ? '<a class="button button-dark" href="' + whatsapp + '" target="_blank" rel="noopener noreferrer">Enquire on WhatsApp <span aria-hidden="true">↗</span></a>'
      : '<a class="button button-dark" href="contact.html?product=' + encodeURIComponent(product.name) + '#contact-form">Enquire about this piece <span aria-hidden="true">↗</span></a>';

    container.innerHTML =
      '<div><img class="product-detail-image" src="' + product.image + '" alt="' + product.name + ' — ' + product.category + '"></div>' +
      '<div class="product-detail-info"><p class="eyebrow">' + product.category + "</p>" +
      "<h1>" + product.name + "</h1><p class=\"product-detail-price\">" + money.format(product.price) + "</p>" +
      '<p class="product-detail-description">' + product.description + "</p>" +
      '<div class="detail-meta"><div><span>Category</span>' + product.category + '</div><div><span>Availability</span>Confirm with the boutique</div><div><span>Price</span>Listed in INR</div></div>' +
      '<div class="product-detail-actions">' + whatsappAction + '<a class="button button-outline" href="contact.html?product=' + encodeURIComponent(product.name) + '#contact-form">Ask a question</a></div></div>';
  }

  function setUpShop() {
    const grid = document.querySelector('[data-product-grid="shop"]');
    if (!grid) return;

    const filterList = document.querySelector("[data-filter-list]");
    const searchInput = document.querySelector("[data-search]");
    const sortSelect = document.querySelector("[data-sort]");
    const resultCount = document.querySelector("[data-result-count]");
    const emptyState = document.querySelector("[data-empty-state]");
    const categories = Array.from(new Set(products.map(function (product) {
      return product.category;
    })));
    let activeCategory = new URLSearchParams(window.location.search).get("category") || "All";
    if (activeCategory !== "All" && !categories.includes(activeCategory)) {
      activeCategory = "All";
    }

    filterList.innerHTML = ["All"].concat(categories).map(function (category) {
      const count = category === "All"
        ? products.length
        : products.filter(function (product) { return product.category === category; }).length;
      return '<button class="filter-button" type="button" data-category="' + category +
        '" aria-pressed="' + String(category === activeCategory) + '">' + category +
        "<span>" + count + "</span></button>";
    }).join("");

    function updateProducts() {
      const query = searchInput.value.trim().toLocaleLowerCase();
      let visible = products.filter(function (product) {
        const categoryMatches = activeCategory === "All" || product.category === activeCategory;
        const queryMatches = !query ||
          product.name.toLocaleLowerCase().includes(query) ||
          product.category.toLocaleLowerCase().includes(query) ||
          product.description.toLocaleLowerCase().includes(query);
        return categoryMatches && queryMatches;
      });

      switch (sortSelect.value) {
        case "price-low":
          visible.sort(function (a, b) { return a.price - b.price; });
          break;
        case "price-high":
          visible.sort(function (a, b) { return b.price - a.price; });
          break;
        case "newest":
          visible.sort(function (a, b) {
            return Number(b.isNew) - Number(a.isNew) || a.name.localeCompare(b.name);
          });
          break;
        default:
          visible.sort(function (a, b) {
            return Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name);
          });
      }

      renderCards(grid, visible);
      resultCount.textContent = visible.length + (visible.length === 1 ? " piece" : " pieces");
      emptyState.hidden = visible.length !== 0;
      filterList.querySelectorAll(".filter-button").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.category === activeCategory));
      });
    }

    filterList.addEventListener("click", function (event) {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      activeCategory = button.dataset.category;
      const url = new URL(window.location.href);
      if (activeCategory === "All") url.searchParams.delete("category");
      else url.searchParams.set("category", activeCategory);
      window.history.replaceState({}, "", url);
      updateProducts();
    });
    searchInput.addEventListener("input", updateProducts);
    sortSelect.addEventListener("change", updateProducts);
    updateProducts();
  }

  function setUpContactInfo() {
    const contact = config.contact;
    document.querySelectorAll('[data-contact="phone"]').forEach(function (element) {
      element.textContent = contact.phone;
      if (contact.whatsappNumber) element.href = "tel:+" + contact.whatsappNumber.replace(/\D/g, "");
      else element.removeAttribute("href");
    });
    document.querySelectorAll('[data-contact="email"]').forEach(function (element) {
      element.textContent = contact.email;
      if (contact.email.indexOf("@") !== -1) element.href = "mailto:" + contact.email;
      else element.removeAttribute("href");
    });
    document.querySelectorAll('[data-contact="address"]').forEach(function (element) {
      element.textContent = contact.address;
    });
    document.querySelectorAll('[data-contact="hours"]').forEach(function (element) {
      element.textContent = contact.hours;
    });
    document.querySelectorAll('[data-contact="maps"]').forEach(function (element) {
      if (contact.mapsUrl) {
        element.href = contact.mapsUrl;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        element.removeAttribute("aria-disabled");
      }
    });
    document.querySelectorAll('[data-social="instagram"], [data-social="facebook"]').forEach(function (element) {
      const platform = element.dataset.social;
      const url = contact.social[platform];
      if (url) {
        element.href = url;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        element.removeAttribute("aria-disabled");
      } else {
        element.href = "#";
        element.setAttribute("aria-disabled", "true");
        element.addEventListener("click", function (event) { event.preventDefault(); });
      }
    });
    document.querySelectorAll('[data-whatsapp="general"]').forEach(function (element) {
      const url = whatsappHref("Hello, I would like to get in touch with AAROHÉ Boutique & Collection.");
      if (url) {
        element.href = url;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        element.removeAttribute("aria-disabled");
      } else {
        element.addEventListener("click", function (event) { event.preventDefault(); });
      }
    });
    document.querySelectorAll("[data-year]").forEach(function (element) {
      element.textContent = String(new Date().getFullYear());
    });
  }

  function setUpFaq() {
    document.querySelectorAll(".faq-list details").forEach(function (item) {
      const summary = item.querySelector("summary");
      summary.addEventListener("click", function () {
        if (item.open) return;
        document.querySelectorAll(".faq-list details").forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  }

  function setUpContactForm() {
    const form = document.querySelector("[data-contact-form]");
    if (!form) return;
    const status = form.querySelector("[data-form-status]");
    const fields = Array.from(form.querySelectorAll("input, textarea"));
    const productName = new URLSearchParams(window.location.search).get("product");
    const messageField = form.elements.namedItem("message");
    if (productName && messageField) {
      messageField.value = "Hello, I would like to enquire about " + productName + ".";
    }

    function validateField(field) {
      const error = form.querySelector('[data-error="' + field.name + '"]');
      if (!error) return field.checkValidity();
      let message = "";
      if (field.validity.valueMissing) message = "Please fill in this field.";
      else if (field.validity.typeMismatch) message = "Please enter a valid email address.";
      else if (field.validity.tooShort) message = "Please add a little more detail.";
      else if (field.validity.patternMismatch) message = "Please enter a valid phone number.";
      field.setAttribute("aria-invalid", String(!field.validity.valid));
      error.textContent = message;
      return field.validity.valid;
    }

    fields.forEach(function (field) {
      field.addEventListener("input", function () {
        if (field.hasAttribute("aria-invalid")) validateField(field);
        status.textContent = "";
      });
      field.addEventListener("blur", function () {
        if (field.value || field.required) validateField(field);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const valid = fields.map(validateField).every(Boolean);
      if (!valid) {
        status.textContent = "Please check the highlighted fields.";
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      status.textContent = "Thanks — your details are valid. This demo form is not connected to a live inbox yet.";
    });
  }

  setUpNavigation();
  setUpProductGrids();
  setUpShop();
  setUpContactInfo();
  setUpFaq();
  setUpContactForm();
}());
