const CART_KEY = "veltro-cart";
const THEME_KEY = "veltro-theme";
const FAVORITES_KEY = "veltro-favorites";
const THEMES = ["blau", "violett", "gruen", "orange"];
const MAX_QUANTITY = 99;
const FREE_SHIPPING_CENTS = 5000;

const menuToggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("nav");
const navLinks = document.querySelectorAll(".nav a[data-filter]");
const productList = document.getElementById("product-list");
const productError = document.getElementById("product-error");
const filterButtons = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const resultCount = document.getElementById("result-count");
const favoritesCount = document.getElementById("favorites-count");

const themeToggle = document.getElementById("theme-toggle");
const themeMenu = document.getElementById("theme-menu");
const themeOptions = document.querySelectorAll(".theme-option");

const cartOpen = document.getElementById("cart-open");
const cartClose = document.getElementById("cart-close");
const cartDialog = document.getElementById("cart-dialog");
const cartItems = document.getElementById("cart-items");
const cartEmpty = document.getElementById("cart-empty");
const cartFoot = document.getElementById("cart-foot");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const cartClear = document.getElementById("cart-clear");
const cartShipping = document.getElementById("cart-shipping");
const cartShippingText = document.getElementById("cart-shipping-text");
const cartShippingBar = document.getElementById("cart-shipping-bar");
const cartShippingFill = document.getElementById("cart-shipping-fill");

const quickDialog = document.getElementById("quick-dialog");
const quickClose = document.getElementById("quick-close");
const quickCategory = document.getElementById("quick-category");
const quickTitle = document.getElementById("quick-title");
const quickPrice = document.getElementById("quick-price");
const quickDescription = document.getElementById("quick-description");
const quickAdd = document.getElementById("quick-add");

const toast = document.getElementById("toast");

let allProducts = [];
let currentFilter = "Alle";
let searchTerm = "";
let sortMode = "empfohlen";
let quickProductId = null;
let quickResetTimer = null;
let toastTimer = null;
let previousCartQuantity = null;
let scrollProgressBar = null;
let scrollFrame = null;
let cart = loadCart();
let favorites = loadFavorites();

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const revealObserver = !reduceMotion && "IntersectionObserver" in window
    ? new IntersectionObserver(handleReveal, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" })
    : null;

function handleReveal(entries, observer) {
    entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => {
            entry.target.style.setProperty("--reveal-delay", Math.min(index, 6) * 80 + "ms");
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
}

function revealOnScroll(element) {
    if (!revealObserver) {
        return;
    }

    element.classList.add("reveal");
    revealObserver.observe(element);
}

function initReveal() {
    document
        .querySelectorAll(".section h2, .toolbar, .category, .site-footer")
        .forEach(revealOnScroll);
}

function addSpotlight(element) {
    element.classList.add("has-spotlight");

    const spotlight = document.createElement("span");
    spotlight.className = "spotlight";
    spotlight.setAttribute("aria-hidden", "true");
    element.appendChild(spotlight);
}

function initSpotlight() {
    document
        .querySelectorAll(".site-header, .hero-box, .category")
        .forEach(addSpotlight);
}

document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !(event.target instanceof Element)) {
        return;
    }

    const target = event.target.closest(".has-spotlight");

    if (!target) {
        return;
    }

    const rect = target.getBoundingClientRect();
    target.style.setProperty("--mx", event.clientX - rect.left + "px");
    target.style.setProperty("--my", event.clientY - rect.top + "px");
});

function updateScrollProgress() {
    scrollFrame = null;

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? window.scrollY / scrollable : 0;

    scrollProgressBar.style.setProperty("--progress", String(Math.min(Math.max(progress, 0), 1)));
}

function requestScrollProgress() {
    if (scrollFrame === null) {
        scrollFrame = requestAnimationFrame(updateScrollProgress);
    }
}

function initScrollProgress() {
    scrollProgressBar = document.createElement("div");
    scrollProgressBar.className = "scroll-progress";
    scrollProgressBar.setAttribute("aria-hidden", "true");
    document.body.appendChild(scrollProgressBar);

    window.addEventListener("scroll", requestScrollProgress, { passive: true });
    window.addEventListener("resize", requestScrollProgress);
    updateScrollProgress();
}

function loadTheme() {
    try {
        return localStorage.getItem(THEME_KEY);
    } catch (error) {
        return null;
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
        console.error(error);
    }
}

function applyTheme(theme) {
    const value = THEMES.includes(theme) ? theme : THEMES[0];

    document.documentElement.dataset.theme = value;

    themeOptions.forEach((option) => {
        option.setAttribute("aria-pressed", String(option.dataset.themeValue === value));
    });
}

function closeThemeMenu() {
    themeMenu.hidden = true;
    themeToggle.setAttribute("aria-expanded", "false");
}

themeToggle.addEventListener("click", () => {
    const willOpen = themeMenu.hidden;
    themeMenu.hidden = !willOpen;
    themeToggle.setAttribute("aria-expanded", String(willOpen));
});

themeOptions.forEach((option) => {
    option.addEventListener("click", () => {
        const theme = option.dataset.themeValue;
        applyTheme(theme);
        saveTheme(theme);
        closeThemeMenu();
    });
});

document.addEventListener("click", (event) => {
    if (!themeMenu.hidden && !event.target.closest(".theme-switcher")) {
        closeThemeMenu();
    }
});

function closeMenu() {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

nav.addEventListener("click", (event) => {
    if (event.target.tagName === "A") {
        closeMenu();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
        return;
    }

    closeMenu();

    if (!themeMenu.hidden) {
        closeThemeMenu();
        themeToggle.focus();
    }
});

function formatPrice(price) {
    return price.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function bumpCartCount() {
    if (reduceMotion) {
        return;
    }

    cartCount.classList.remove("bump");
    void cartCount.offsetWidth;
    cartCount.classList.add("bump");
}

function loadCart() {
    try {
        const stored = JSON.parse(localStorage.getItem(CART_KEY));
        const cleaned = {};

        if (stored && typeof stored === "object" && !Array.isArray(stored)) {
            Object.entries(stored).forEach(([id, quantity]) => {
                if (Number.isInteger(quantity) && quantity > 0) {
                    cleaned[id] = Math.min(quantity, MAX_QUANTITY);
                }
            });
        }

        return cleaned;
    } catch (error) {
        return {};
    }
}

function saveCart() {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
        console.error(error);
    }
}

function loadFavorites() {
    try {
        const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY));

        if (Array.isArray(stored)) {
            return new Set(
                stored
                    .filter((id) => typeof id === "string" || Number.isInteger(id))
                    .map(String)
            );
        }
    } catch (error) {
        return new Set();
    }

    return new Set();
}

function saveFavorites() {
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    } catch (error) {
        console.error(error);
    }
}

function updateFavoritesCount() {
    favoritesCount.textContent = String(favorites.size);
}

function pruneFavorites() {
    [...favorites].forEach((id) => {
        if (!getProduct(id)) {
            favorites.delete(id);
        }
    });

    saveFavorites();
    updateFavoritesCount();
}

function toggleFavorite(id, button) {
    const key = String(id);
    const isFavorite = !favorites.has(key);

    if (isFavorite) {
        favorites.add(key);
    } else {
        favorites.delete(key);
    }

    saveFavorites();
    updateFavoritesCount();
    button.setAttribute("aria-pressed", String(isFavorite));

    if (isFavorite && !reduceMotion) {
        button.classList.remove("pop");
        void button.offsetWidth;
        button.classList.add("pop");
    }

    if (currentFilter === "Favoriten") {
        renderProducts();
    }
}

function getProduct(id) {
    return allProducts.find((product) => String(product.id) === String(id));
}

function updateCart() {
    saveCart();
    renderCart();
}

function addToCart(id) {
    const key = String(id);
    cart[key] = Math.min((cart[key] || 0) + 1, MAX_QUANTITY);
    updateCart();

    const product = getProduct(key);

    if (product && !quickDialog.open && !cartDialog.open) {
        showToast(product.name + " zum Warenkorb hinzugefügt");
    }
}

function changeQuantity(id, change) {
    const next = (cart[id] || 0) + change;

    if (next <= 0) {
        delete cart[id];
    } else {
        cart[id] = Math.min(next, MAX_QUANTITY);
    }

    updateCart();
}

function removeFromCart(id) {
    delete cart[id];
    updateCart();
}

function clearCart() {
    cart = {};
    updateCart();
}

function pruneCart() {
    Object.keys(cart).forEach((id) => {
        if (!getProduct(id)) {
            delete cart[id];
        }
    });
    updateCart();
}

function createQuantityButton(label, action, productName) {
    const button = document.createElement("button");
    button.className = "qty-btn";
    button.type = "button";
    button.dataset.action = action;
    button.textContent = label;
    button.setAttribute(
        "aria-label",
        (action === "increase" ? "Menge erhöhen: " : "Menge verringern: ") + productName
    );
    return button;
}

function createCartItem(product, quantity) {
    const item = document.createElement("li");
    item.className = "cart-item";
    item.dataset.id = String(product.id);

    const main = document.createElement("div");
    main.className = "cart-item-main";

    const name = document.createElement("p");
    name.className = "cart-item-name";
    name.textContent = product.name;

    const unitPrice = document.createElement("p");
    unitPrice.className = "cart-item-price";
    unitPrice.textContent = formatPrice(product.price) + " pro Stück";

    const controls = document.createElement("div");
    controls.className = "cart-qty";

    const value = document.createElement("span");
    value.className = "qty-value";
    value.textContent = String(quantity);

    controls.append(
        createQuantityButton("−", "decrease", product.name),
        value,
        createQuantityButton("+", "increase", product.name)
    );

    main.append(name, unitPrice, controls);

    const side = document.createElement("div");
    side.className = "cart-item-side";

    const lineTotal = document.createElement("p");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = formatPrice((Math.round(product.price * 100) * quantity) / 100);

    const remove = document.createElement("button");
    remove.className = "cart-remove";
    remove.type = "button";
    remove.dataset.action = "remove";
    remove.textContent = "Entfernen";
    remove.setAttribute("aria-label", product.name + " entfernen");

    side.append(lineTotal, remove);
    item.append(main, side);
    return item;
}

function renderShipping(totalCents, hasItems) {
    const missingCents = FREE_SHIPPING_CENTS - totalCents;
    const progress = Math.min(totalCents / FREE_SHIPPING_CENTS, 1);

    cartShippingFill.style.width = Math.round(progress * 100) + "%";
    cartShippingBar.setAttribute("aria-valuemax", String(FREE_SHIPPING_CENTS / 100));
    cartShippingBar.setAttribute(
        "aria-valuenow",
        String(Math.min(totalCents, FREE_SHIPPING_CENTS) / 100)
    );

    cartShippingText.textContent = missingCents > 0
        ? "Noch " + formatPrice(missingCents / 100) + " bis zum kostenlosen Versand"
        : "Du bekommst kostenlosen Versand";

    cartShipping.classList.toggle("is-complete", missingCents <= 0);
    cartShipping.hidden = !hasItems;
}

function renderCart() {
    const entries = Object.entries(cart);
    const totalQuantity = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
    let totalCents = 0;

    cartItems.replaceChildren();

    entries.forEach(([id, quantity]) => {
        const product = getProduct(id);

        if (!product) {
            return;
        }

        totalCents += Math.round(product.price * 100) * quantity;
        cartItems.appendChild(createCartItem(product, quantity));
    });

    if (previousCartQuantity !== null && totalQuantity > previousCartQuantity) {
        bumpCartCount();
    }

    previousCartQuantity = totalQuantity;

    cartCount.textContent = String(totalQuantity);
    cartTotal.textContent = formatPrice(totalCents / 100);
    cartEmpty.hidden = totalQuantity > 0;
    cartFoot.hidden = totalQuantity === 0;
    renderShipping(totalCents, totalQuantity > 0);
}

cartOpen.addEventListener("click", () => {
    cartDialog.showModal();
});

cartClose.addEventListener("click", () => {
    cartDialog.close();
});

cartDialog.addEventListener("click", (event) => {
    if (event.target === cartDialog) {
        cartDialog.close();
    }
});

cartClear.addEventListener("click", clearCart);

cartItems.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");

    if (!button) {
        return;
    }

    const id = button.closest(".cart-item").dataset.id;

    if (button.dataset.action === "increase") {
        changeQuantity(id, 1);
    } else if (button.dataset.action === "decrease") {
        changeQuantity(id, -1);
    } else if (button.dataset.action === "remove") {
        removeFromCart(id);
    }
});

function resetQuickAddLabel() {
    clearTimeout(quickResetTimer);
    quickAdd.textContent = "In den Warenkorb";
}

function openQuickView(product) {
    quickProductId = product.id;
    quickCategory.textContent = product.category;
    quickTitle.textContent = product.name;
    quickPrice.textContent = formatPrice(product.price);
    quickDescription.textContent =
        product.description || "Zu diesem Produkt gibt es noch keine Beschreibung.";
    resetQuickAddLabel();
    quickDialog.showModal();
}

quickAdd.addEventListener("click", () => {
    if (quickProductId === null) {
        return;
    }

    addToCart(quickProductId);
    quickAdd.textContent = "Hinzugefügt ✓";
    clearTimeout(quickResetTimer);
    quickResetTimer = setTimeout(resetQuickAddLabel, 1400);
});

quickClose.addEventListener("click", () => {
    quickDialog.close();
});

quickDialog.addEventListener("click", (event) => {
    if (event.target === quickDialog) {
        quickDialog.close();
    }
});

quickDialog.addEventListener("close", () => {
    resetQuickAddLabel();
    quickProductId = null;
});

function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("div");
    image.className = "product-image";

    const quickButton = document.createElement("button");
    quickButton.className = "quick-btn";
    quickButton.type = "button";
    quickButton.setAttribute("aria-label", "Schnellansicht: " + product.name);
    quickButton.addEventListener("click", () => openQuickView(product));

    const quickLabel = document.createElement("span");
    quickLabel.className = "quick-label";
    quickLabel.textContent = "Schnellansicht";

    quickButton.appendChild(quickLabel);
    image.appendChild(quickButton);

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "fav-btn";
    favoriteButton.type = "button";
    favoriteButton.setAttribute("aria-label", "Favorit: " + product.name);
    favoriteButton.setAttribute("aria-pressed", String(favorites.has(String(product.id))));
    favoriteButton.innerHTML =
        '<svg class="fav-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path>' +
        "</svg>";
    favoriteButton.addEventListener("click", () => toggleFavorite(product.id, favoriteButton));
    image.appendChild(favoriteButton);

    const name = document.createElement("h3");
    name.className = "product-name";

    const nameButton = document.createElement("button");
    nameButton.className = "name-btn";
    nameButton.type = "button";
    nameButton.textContent = product.name;
    nameButton.addEventListener("click", () => openQuickView(product));
    name.appendChild(nameButton);

    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = product.category;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatPrice(product.price);

    const addButton = document.createElement("button");
    addButton.className = "add-btn";
    addButton.type = "button";
    addButton.textContent = "In den Warenkorb";
    addButton.setAttribute("aria-label", product.name + " in den Warenkorb legen");
    addButton.addEventListener("click", () => addToCart(product.id));

    card.append(image, name, category, price, addButton);
    addSpotlight(card);
    return card;
}

function updateFilterButtons() {
    filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === currentFilter;
        button.setAttribute("aria-pressed", String(isActive));
    });

    navLinks.forEach((link) => {
        const isActive = link.dataset.filter === currentFilter;
        link.classList.toggle("is-active", isActive);

        if (isActive) {
            link.setAttribute("aria-current", "true");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

function getVisibleProducts() {
    let list;

    if (currentFilter === "Alle") {
        list = allProducts;
    } else if (currentFilter === "Favoriten") {
        list = allProducts.filter((product) => favorites.has(String(product.id)));
    } else {
        list = allProducts.filter((product) => product.category === currentFilter);
    }

    const term = searchTerm.trim().toLocaleLowerCase("de");

    if (term) {
        list = list.filter((product) =>
            product.name.toLocaleLowerCase("de").includes(term) ||
            product.category.toLocaleLowerCase("de").includes(term)
        );
    }

    list = [...list];

    if (sortMode === "preis-auf") {
        list.sort((a, b) => a.price - b.price);
    } else if (sortMode === "preis-ab") {
        list.sort((a, b) => b.price - a.price);
    } else if (sortMode === "name") {
        list.sort((a, b) => a.name.localeCompare(b.name, "de"));
    }

    return list;
}

function getEmptyMessage() {
    const term = searchTerm.trim();

    if (term) {
        return "Keine Produkte für „" + term + "“ gefunden.";
    }

    if (currentFilter === "Favoriten") {
        return "Du hast noch keine Favoriten. Tippe bei einem Produkt auf das Herz.";
    }

    return "In dieser Kategorie gibt es noch keine Produkte.";
}

function renderProducts(animate = false) {
    const visibleProducts = getVisibleProducts();

    productList.replaceChildren();

    if (allProducts.length === 0) {
        resultCount.textContent = "";
        return;
    }

    resultCount.textContent =
        visibleProducts.length + (visibleProducts.length === 1 ? " Produkt" : " Produkte");

    if (visibleProducts.length === 0) {
        const empty = document.createElement("p");
        empty.className = "product-empty";
        empty.textContent = getEmptyMessage();
        productList.appendChild(empty);
        return;
    }

    visibleProducts.forEach((product) => {
        const card = createProductCard(product);

        if (animate) {
            revealOnScroll(card);
        }

        productList.appendChild(card);
    });
}

function setFilter(filter) {
    currentFilter = filter;
    updateFilterButtons();
    renderProducts(true);
}

document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-filter]");

    if (trigger) {
        setFilter(trigger.dataset.filter);
    }
});

searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value;
    renderProducts();
});

sortSelect.addEventListener("change", () => {
    sortMode = sortSelect.value;
    renderProducts();
});

async function loadProducts() {
    try {
        const response = await fetch("products.json");

        if (!response.ok) {
            throw new Error("Datei konnte nicht geladen werden");
        }

        allProducts = await response.json();
        pruneCart();
        pruneFavorites();
        renderProducts(true);
    } catch (error) {
        productError.textContent = "Die Produkte konnten nicht geladen werden.";
        console.error(error);
    }
}

applyTheme(loadTheme());
updateFavoritesCount();
initScrollProgress();
initSpotlight();
initReveal();
renderCart();
loadProducts();