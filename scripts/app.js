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

  function setUpHeaderActions() {
    const header = document.querySelector(".site-header");
    if (!header || header.querySelector(".header-actions")) return;

    const actions = document.createElement("div");
    actions.className = "header-actions";
    actions.innerHTML =
      '<a class="header-action" href="shop.html#shop-search" aria-label="Search products" title="Search products"><span aria-hidden="true">⌕</span></a>' +
      '<a class="header-action" href="wishlist.html" data-wishlist-action aria-label="Wishlist" title="Wishlist"><span aria-hidden="true">♡</span><span class="bag-count wishlist-count" data-wishlist-count>0</span></a>' +
      '<a class="header-action header-bag" href="cart.html" data-cart-action aria-label="Shopping bag" title="Shopping bag"><span aria-hidden="true">♢</span><span class="bag-count" data-cart-count>0</span></a>';
    header.appendChild(actions);
    updateHeaderCounts();
  }

  const CART_KEY = "aarohe_cart";
  const WISHLIST_KEY = "aarohe_wishlist";

  function readStoredArray(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function getValidProductIds() {
    return products.map(function (product) { return product.id; });
  }

  function getCart() {
    const validIds = getValidProductIds();
    const stored = readStoredArray(CART_KEY);
    const merged = [];
    stored.forEach(function (item) {
      if (!item || typeof item !== "object" || !validIds.includes(item.id)) return;
      const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
      const existing = merged.find(function (entry) { return entry.id === item.id; });
      if (existing) existing.quantity += quantity;
      else merged.push({ id: item.id, quantity: quantity });
    });
    return merged;
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateHeaderCounts();
  }

  function getWishlist() {
    const validIds = getValidProductIds();
    return readStoredArray(WISHLIST_KEY).filter(function (id, index, list) {
      return validIds.includes(id) && list.indexOf(id) === index;
    });
  }

  function saveWishlist(wishlist) {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    updateHeaderCounts();
  }

  function updateHeaderCounts() {
    const cartCount = getCart().reduce(function (total, item) { return total + item.quantity; }, 0);
    const wishlistCount = getWishlist().length;
    document.querySelectorAll("[data-cart-count]").forEach(function (element) {
      element.textContent = String(cartCount);
    });
    document.querySelectorAll("[data-wishlist-count]").forEach(function (element) {
      element.textContent = String(wishlistCount);
    });
  }

  function addToCart(id, quantity) {
    const product = products.find(function (item) { return item.id === id; });
    if (!product) return;
    const cart = getCart();
    const existing = cart.find(function (item) { return item.id === id; });
    if (existing) existing.quantity += quantity || 1;
    else cart.push({ id: id, quantity: quantity || 1 });
    saveCart(cart);
  }

  function toggleWishlist(id) {
    const wishlist = getWishlist();
    const index = wishlist.indexOf(id);
    if (index >= 0) {
      wishlist.splice(index, 1);
      saveWishlist(wishlist);
      return false;
    }
    wishlist.push(id);
    saveWishlist(wishlist);
    return true;
  }

  function showNotice(message) {
    let notice = document.querySelector(".site-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "site-notice";
      notice.setAttribute("role", "status");
      notice.setAttribute("aria-live", "polite");
      document.body.appendChild(notice);
    }
    notice.textContent = message;
    notice.classList.add("is-visible");
    window.clearTimeout(showNotice.timeout);
    showNotice.timeout = window.setTimeout(function () {
      notice.classList.remove("is-visible");
    }, 3200);
  }

  function whatsappHref(message) {
    const number = config.contact.whatsappNumber.replace(/\D/g, "");
    if (!number) return "";
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  }

  function makeProductCard(product) {
    const detailUrl = "product.html?id=" + encodeURIComponent(product.id);
    const imageAlt = product.name + " — " + product.category;
    const badges = (product.badges || []).map(function (badge) {
      return '<span class="product-badge">' + badge + "</span>";
    }).join("");
    const originalPrice = product.originalPrice
      ? '<span class="product-original-price">' + money.format(product.originalPrice) + "</span>"
      : "";
    const discount = product.originalPrice && product.originalPrice > product.price
      ? '<span class="product-discount">' + Math.round((1 - product.price / product.originalPrice) * 100) + "% off</span>"
      : "";

    const wishlisted = getWishlist().includes(product.id);
    return '<article class="product-card">' +
      '<a class="product-card-media" href="' + detailUrl + '" aria-label="View ' + product.name + '">' +
      '<img src="' + product.image + '" alt="' + imageAlt + '" loading="lazy"><span class="product-badges">' + badges + "</span>" +
      (product.isSample ? '<span class="sample-label">Sample</span>' : "") + "</a>" +
      '<div class="product-card-info">' +
      '<p class="product-card-category">' + product.category + "</p>" +
      '<h3 class="product-card-title"><a href="' + detailUrl + '">' + product.name + "</a></h3>" +
      '<p class="product-card-price">' + money.format(product.price) + originalPrice + discount + "</p>" +
      '<div class="product-card-actions">' +
      '<button class="button button-outline wishlist-card-button' + (wishlisted ? " is-saved" : "") + '" type="button" data-wishlist-product="' + product.id + '" aria-pressed="' + String(wishlisted) + '" aria-label="' + (wishlisted ? "Remove " : "Add ") + product.name + (wishlisted ? " from wishlist" : " to wishlist") + '">' + (wishlisted ? "♥ Saved" : "♡ Wishlist") + "</button>" +
      '<button class="button button-dark" type="button" data-add-cart="' + product.id + '">Add to cart</button>' +
      '<a class="button button-outline view-details-button" href="' + detailUrl + '">View details</a>' +
      '</div></div></article>';
  }

  function renderCards(container, list) {
    container.innerHTML = list.map(makeProductCard).join("");
  }

  function setUpCatalogueActions() {
    document.addEventListener("click", function (event) {
      const cartButton = event.target.closest("[data-add-cart]");
      const wishlistButton = event.target.closest("[data-wishlist-product]");
      if (cartButton) {
        addToCart(cartButton.dataset.addCart, 1);
        showNotice("Added to your shopping bag.");
      }
      if (wishlistButton) {
        const id = wishlistButton.dataset.wishlistProduct;
        const saved = toggleWishlist(id);
        wishlistButton.classList.toggle("is-saved", saved);
        wishlistButton.setAttribute("aria-pressed", String(saved));
        wishlistButton.textContent = saved ? "♥ Saved" : "♡ Wishlist";
        showNotice(saved ? "Added to your wishlist." : "Removed from your wishlist.");
        if (document.body.dataset.page === "wishlist") setUpWishlistPage();
      }
    });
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
      '<div class="product-detail-actions"><button class="button button-dark" type="button" data-add-cart="' + product.id + '">Add to cart</button><button class="button button-outline wishlist-card-button" type="button" data-wishlist-product="' + product.id + '">♡ Wishlist</button>' + whatsappAction + '<a class="button button-outline" href="contact.html?product=' + encodeURIComponent(product.name) + '#contact-form">Ask a question</a></div></div>';
    const detailWishlist = container.querySelector("[data-wishlist-product]");
    if (detailWishlist) {
      const saved = getWishlist().includes(product.id);
      detailWishlist.classList.toggle("is-saved", saved);
      detailWishlist.setAttribute("aria-pressed", String(saved));
      detailWishlist.textContent = saved ? "♥ Saved" : "♡ Wishlist";
    }
  }

  function setUpShop() {
    const grid = document.querySelector('[data-product-grid="shop"]');
    if (!grid) return;

    const filterList = document.querySelector("[data-filter-list]");
    const searchInput = document.querySelector("[data-search]");
    const searchButton = document.querySelector("[data-search-button]");
    const sortSelect = document.querySelector("[data-sort]");
    const priceFilter = document.querySelector("[data-price-filter]");
    const resultCount = document.querySelector("[data-result-count]");
    const emptyState = document.querySelector("[data-empty-state]");
    const categories = Array.from(new Set(products.map(function (product) {
      return product.category;
    })));
    const pageParams = new URLSearchParams(window.location.search);
    let activeCategory = pageParams.get("category") || "All";
    if (activeCategory !== "All" && !categories.includes(activeCategory)) {
      activeCategory = "All";
    }
    const initialQuery = pageParams.get("q");
    if (initialQuery && searchInput) searchInput.value = initialQuery;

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
        let priceMatches = true;
        if (priceFilter && priceFilter.value !== "all") {
          if (priceFilter.value === "under-25000") priceMatches = product.price < 25000;
          if (priceFilter.value === "25000-50000") priceMatches = product.price >= 25000 && product.price < 50000;
          if (priceFilter.value === "50000-75000") priceMatches = product.price >= 50000 && product.price < 75000;
          if (priceFilter.value === "75000-up") priceMatches = product.price >= 75000;
        }
        const queryMatches = !query ||
          product.name.toLocaleLowerCase().includes(query) ||
          product.category.toLocaleLowerCase().includes(query) ||
          product.description.toLocaleLowerCase().includes(query);
        return categoryMatches && priceMatches && queryMatches;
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
        case "bestseller":
          visible.sort(function (a, b) {
            return Number((b.badges || []).includes("Bestseller")) - Number((a.badges || []).includes("Bestseller")) ||
              a.name.localeCompare(b.name);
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
    searchInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        updateProducts();
      }
    });
    if (searchButton) {
      searchButton.addEventListener("click", function () {
        updateProducts();
        searchInput.focus();
      });
    }
    sortSelect.addEventListener("change", updateProducts);
    if (priceFilter) priceFilter.addEventListener("change", updateProducts);
    updateProducts();
    if (window.location.hash === "#shop-search") {
      window.requestAnimationFrame(function () {
        searchInput.focus();
        searchInput.scrollIntoView({ block: "center" });
      });
    }
  }

  function setUpCartPage() {
    const page = document.querySelector("[data-cart-page]");
    if (!page) return;
    const itemsContainer = page.querySelector("[data-cart-items]");
    const summary = page.querySelector("[data-cart-summary]");

    function render() {
      const cart = getCart();
      if (!cart.length) {
        itemsContainer.innerHTML = '<div class="commerce-empty"><span>♢</span><h2>Your bag is <em>waiting.</em></h2><p>Your shopping bag is empty.</p><a class="button button-dark" href="shop.html">Continue shopping</a></div>';
        summary.hidden = true;
        return;
      }

      let total = 0;
      itemsContainer.innerHTML = cart.map(function (item) {
        const product = products.find(function (entry) { return entry.id === item.id; });
        const subtotal = product.price * item.quantity;
        total += subtotal;
        return '<article class="cart-row">' +
          '<a class="cart-image" href="product.html?id=' + encodeURIComponent(product.id) + '"><img src="' + product.image + '" alt="' + product.name + '"></a>' +
          '<div class="cart-item-info"><p class="eyebrow">' + product.category + '</p><h2><a href="product.html?id=' + encodeURIComponent(product.id) + '">' + product.name + '</a></h2><p>' + money.format(product.price) + '</p></div>' +
          '<div class="quantity-control"><button type="button" data-cart-decrease="' + product.id + '" aria-label="Decrease quantity">−</button><span aria-live="polite">' + item.quantity + '</span><button type="button" data-cart-increase="' + product.id + '" aria-label="Increase quantity">+</button></div>' +
          '<p class="cart-subtotal">' + money.format(subtotal) + '</p>' +
          '<button class="cart-remove" type="button" data-cart-remove="' + product.id + '">Remove</button></article>';
      }).join("");
      summary.hidden = false;
      summary.querySelector("[data-cart-total]").textContent = money.format(total);
    }

    page.addEventListener("click", function (event) {
      const increase = event.target.closest("[data-cart-increase]");
      const decrease = event.target.closest("[data-cart-decrease]");
      const remove = event.target.closest("[data-cart-remove]");
      let cart = getCart();
      let changed = false;
      if (increase) {
        const item = cart.find(function (entry) { return entry.id === increase.dataset.cartIncrease; });
        if (item) item.quantity += 1;
        changed = true;
      } else if (decrease) {
        const item = cart.find(function (entry) { return entry.id === decrease.dataset.cartDecrease; });
        if (item) {
          item.quantity -= 1;
          if (item.quantity < 1) cart = cart.filter(function (entry) { return entry.id !== item.id; });
        }
        changed = true;
      } else if (remove) {
        cart = cart.filter(function (entry) { return entry.id !== remove.dataset.cartRemove; });
        changed = true;
        showNotice("Removed from your shopping bag.");
      }
      if (changed) {
        saveCart(cart);
        render();
      }
    });
    render();
  }

  function setUpWishlistPage() {
    const grid = document.querySelector("[data-wishlist-grid]");
    if (!grid) return;
    const empty = document.querySelector("[data-wishlist-empty]");
    const ids = getWishlist();
    const saved = ids.map(function (id) {
      return products.find(function (product) { return product.id === id; });
    }).filter(Boolean);
    empty.hidden = saved.length !== 0;
    grid.hidden = saved.length === 0;
    grid.innerHTML = saved.map(function (product) {
      const detailUrl = "product.html?id=" + encodeURIComponent(product.id);
      return '<article class="product-card wishlist-card">' +
        '<a class="product-card-media" href="' + detailUrl + '"><img src="' + product.image + '" alt="' + product.name + '"></a>' +
        '<div class="product-card-info"><p class="product-card-category">' + product.category + '</p>' +
        '<h3 class="product-card-title"><a href="' + detailUrl + '">' + product.name + '</a></h3>' +
        '<p class="product-card-price">' + money.format(product.price) + '</p>' +
        '<div class="product-card-actions"><button class="button button-dark" type="button" data-wishlist-to-cart="' + product.id + '">Move to cart</button>' +
        '<button class="button button-outline" type="button" data-wishlist-remove="' + product.id + '">Remove</button>' +
        '<a class="button button-outline view-details-button" href="' + detailUrl + '">View details</a></div></div></article>';
    }).join("");
  }

  function setUpCommercePageActions() {
    document.addEventListener("click", function (event) {
      const move = event.target.closest("[data-wishlist-to-cart]");
      const remove = event.target.closest("[data-wishlist-remove]");
      const checkout = event.target.closest("[data-checkout]");
      if (move) {
        addToCart(move.dataset.wishlistToCart, 1);
        toggleWishlist(move.dataset.wishlistToCart);
        showNotice("Moved to your shopping bag.");
        setUpWishlistPage();
      }
      if (remove) {
        const wishlist = getWishlist().filter(function (id) { return id !== remove.dataset.wishlistRemove; });
        saveWishlist(wishlist);
        showNotice("Removed from your wishlist.");
        setUpWishlistPage();
      }
      if (checkout) {
        event.preventDefault();
        showNotice("Checkout will be available in Phase 4.");
      }
    });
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

  function setUpNewsletter() {
    const form = document.querySelector("[data-newsletter-form]");
    if (!form) return;
    const status = form.querySelector("[data-newsletter-status]");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        status.textContent = "Please enter a valid email address.";
        form.querySelector("input").focus();
        return;
      }
      status.textContent = "Thank you — newsletter sign-up is ready to be connected.";
      form.reset();
    });
  }

  setUpNavigation();
  setUpHeaderActions();
  setUpCatalogueActions();
  setUpCommercePageActions();
  setUpProductGrids();
  setUpShop();
  setUpCartPage();
  setUpWishlistPage();
  setUpContactInfo();
  setUpFaq();
  setUpContactForm();
  setUpNewsletter();
}());
