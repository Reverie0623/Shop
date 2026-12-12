const productGrid = document.querySelector("#product-grid");
const cartDialog = document.querySelector("#cart-dialog");
const productDialog = document.querySelector("#product-dialog");
const cartLines = document.querySelector("#cart-lines");
const toast = document.querySelector("#toast");

let products = [];
let cart = new Map();
let activeCategory = "All";
let searchQuery = "";
let checkoutPending = false;
let toastTimer;
let detailProductId = null;
let detailQuantity = 1;
let lastOrder = null;

const money = (cents) => new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format(cents / 100);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function getProduct(id) {
  return products.find((product) => product.id === id);
}

function photo(product, className = "", loading = "lazy") {
  return `<img class="${className}" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="${loading}" style="object-position:center ${product.imagePosition}%" />`;
}

function filteredProducts() {
  let visible = products.filter((product) => {
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    const searchable = `${product.name} ${product.category} ${product.description}`.toLowerCase();
    return matchesCategory && searchable.includes(searchQuery);
  });
  const sort = document.querySelector("#sort-select").value;
  if (sort === "price-low") visible = [...visible].sort((a, b) => a.price - b.price);
  if (sort === "price-high") visible = [...visible].sort((a, b) => b.price - a.price);
  return visible;
}

function renderProducts() {
  const visible = filteredProducts();
  productGrid.innerHTML = visible.map((product) => {
    const stockText = product.stock === 0 ? "Sold out" : `${product.stock} in stock`;
    const disabled = product.stock === 0 ? "disabled" : "";
    return `<article class="product-card" data-product-id="${escapeHtml(product.id)}">
      <div class="product-media">
        ${photo(product, "product-background")}
        <div class="product-media-shade" aria-hidden="true"></div>
        <button class="photo-button" type="button" data-action="details" aria-label="View ${escapeHtml(product.name)} details"></button>
        ${product.stock <= 5 && product.stock > 0 ? '<span class="product-badge">Few left</span>' : ""}
        <button class="quick-add" type="button" data-action="quick-add" aria-label="Add ${escapeHtml(product.name)} to bag" ${disabled}>+</button>
        <div class="product-card-copy">
          <div class="product-info-glass">
            <div class="product-overline"><span>${escapeHtml(product.category)}</span><span>${stockText}</span></div>
            <div class="product-title-row">
              <button class="product-name" type="button" data-action="details">${escapeHtml(product.name)}</button>
              <span class="product-price">${money(product.price)}</span>
            </div>
            <p class="product-description">${escapeHtml(product.description)}</p>
            <div class="product-buy-row">
              <div class="quantity-control" aria-label="Choose quantity">
                <button type="button" data-action="decrease-choice" aria-label="Decrease quantity">−</button>
                <input type="number" min="1" max="${product.stock}" value="1" inputmode="numeric" aria-label="Quantity of ${escapeHtml(product.name)}" ${disabled} />
                <button type="button" data-action="increase-choice" aria-label="Increase quantity" ${disabled}>+</button>
              </div>
              <button type="button" class="add-button" data-action="add" ${disabled}>Add to bag <span aria-hidden="true">↗</span></button>
            </div>
            <a class="photo-credit" href="${escapeHtml(product.photoUrl)}" target="_blank" rel="noreferrer">Photo by ${escapeHtml(product.photographer)} ↗</a>
          </div>
        </div>
      </div>
    </article>`;
  }).join("");
  document.querySelector("#product-count").textContent = `${visible.length} ${visible.length === 1 ? "piece" : "pieces"} in this edit`;
  document.querySelector("#all-count").textContent = String(products.length).padStart(2, "0");
  document.querySelector("#empty-results").hidden = visible.length > 0;
  productGrid.hidden = visible.length === 0;
}

function cartTotals() {
  let count = 0;
  let subtotalCents = 0;
  for (const [id, quantity] of cart) {
    const product = getProduct(id);
    if (!product) continue;
    count += quantity;
    subtotalCents += product.price * quantity;
  }
  const taxCents = Math.round(subtotalCents * 0.0825);
  return { count, subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
}

function renderCart() {
  const { count, subtotalCents, taxCents, totalCents } = cartTotals();
  document.querySelector("#bag-count").textContent = count;
  document.querySelector("#cart-count").textContent = `(${count})`;
  document.querySelector("#subtotal").textContent = money(subtotalCents);
  document.querySelector("#tax").textContent = money(taxCents);
  document.querySelector("#total").textContent = money(totalCents);
  document.querySelector("#shipping-message").textContent = subtotalCents >= 15000
    ? "Nice. Shipping is on us."
    : `Free shipping when you add ${money(15000 - subtotalCents)} more.`;

  if (cart.size === 0) {
    cartLines.innerHTML = lastOrder
      ? `<div class="order-confirmation"><span class="confirmation-check">✓</span><p class="eyebrow">Confirmed by COBOL · ${escapeHtml(lastOrder.orderId)}</p><h3>Good choice.</h3><p>Your demo order is in. Here’s the final total our backend calculated.</p><div class="confirmation-totals">${lastOrder.items.map((item) => `<span>${item.quantity} × ${escapeHtml(item.name)}</span><strong>${money(item.subtotalCents)}</strong>`).join("")}<span>Subtotal</span><strong>${money(lastOrder.subtotalCents)}</strong><span>Tax</span><strong>${money(lastOrder.taxCents)}</strong><span>Total</span><strong>${money(lastOrder.totalCents)}</strong></div><button class="button button-dark" type="button" data-close="cart-dialog">Back to the edit</button></div>`
      : `<div class="empty-cart"><span class="empty-cart-icon">○</span><h3>Your bag is taking a breather.</h3><p>When something catches your eye, it will be right here.</p><button class="text-link" type="button" data-close="cart-dialog">Keep exploring ↗</button></div>`;
  } else {
    cartLines.innerHTML = [...cart.entries()].map(([id, quantity]) => {
      const product = getProduct(id);
      return `<article class="cart-line" data-product-id="${escapeHtml(id)}">
        <div class="cart-line-image">${photo(product)}</div>
        <div class="cart-line-copy">
          <div class="cart-line-head"><div><p class="cart-category">${escapeHtml(product.category)}</p><h3>${escapeHtml(product.name)}</h3></div><strong>${money(product.price * quantity)}</strong></div>
          <div class="cart-line-controls">
            <div class="quantity-control">
              <button type="button" data-action="decrease-cart" aria-label="Remove one ${escapeHtml(product.name)}">−</button>
              <input type="number" min="1" max="${product.stock}" value="${quantity}" inputmode="numeric" aria-label="Quantity of ${escapeHtml(product.name)}" data-action="cart-quantity" />
              <button type="button" data-action="increase-cart" aria-label="Add one ${escapeHtml(product.name)}" ${quantity >= product.stock ? "disabled" : ""}>+</button>
            </div>
            <button class="remove-link" type="button" data-action="remove">Remove</button>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  const checkoutButton = document.querySelector("#checkout-button");
  checkoutButton.disabled = count === 0 || checkoutPending;
  checkoutButton.querySelector("span:first-child").textContent = checkoutPending ? "A moment…" : "Place demo order";
}

function showToast(message, type = "success") {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast is-visible ${type}`;
  toastTimer = setTimeout(() => { toast.className = "toast"; }, 3200);
}

function openDetails(product) {
  detailProductId = product.id;
  detailQuantity = 1;
  renderDetails();
  productDialog.showModal();
}

function renderDetails() {
  const product = getProduct(detailProductId);
  if (!product) return;
  document.querySelector("#product-detail").innerHTML = `
    <div class="detail-layout">
      <div class="detail-photo">${photo(product, "", "eager")}</div>
      <div class="detail-copy">
        <p class="eyebrow">${escapeHtml(product.category)} · NORTHSTAR EDIT</p>
        <h2 id="detail-title">${escapeHtml(product.name)}</h2>
        <p class="detail-price">${money(product.price)}</p>
        <p class="detail-description">${escapeHtml(product.description)} Chosen for the details you notice every day.</p>
        <div class="detail-stock"><span class="stock-dot"></span>${product.stock} available · Demo inventory</div>
        <div class="detail-order">
          <div class="quantity-control">
            <button type="button" data-action="decrease-detail" aria-label="Decrease quantity">−</button>
            <input type="number" min="1" max="${product.stock}" value="${detailQuantity}" inputmode="numeric" aria-label="Quantity" id="detail-quantity" />
            <button type="button" data-action="increase-detail" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="button button-dark" data-action="add-detail" ${product.stock === 0 ? "disabled" : ""}>Add to bag <span aria-hidden="true">↗</span></button>
        </div>
        <p class="detail-note">Free delivery over $150. No payment collected in this demo.</p>
      </div>
    </div>`;
}

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The store couldn't load.");
    products = data.products;
    renderProducts();
    renderCart();
  } catch (error) {
    document.querySelector("#product-count").textContent = "The collection is unavailable right now.";
    productGrid.innerHTML = `<p class="catalog-error">${escapeHtml(error.message)}</p>`;
    showToast(error.message, "error");
  }
}

function addToCart(product, quantity = 1) {
  const next = (cart.get(product.id) || 0) + quantity;
  if (next > product.stock) {
    showToast(`Only ${product.stock} ${product.name} available.`, "error");
    return false;
  }
  lastOrder = null;
  cart.set(product.id, next);
  renderCart();
  showToast(`${product.name} added to your bag.`);
  return true;
}

function setCartQuantity(id, value) {
  const product = getProduct(id);
  if (!product) return;
  const quantity = Math.min(product.stock, Math.max(1, Math.floor(Number(value) || 1)));
  cart.set(id, quantity);
  renderCart();
}

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const card = button.closest(".product-card");
  const product = getProduct(card?.dataset.productId);
  if (!product) return;
  const input = card.querySelector('input[type="number"]');

  if (button.dataset.action === "details") openDetails(product);
  if (button.dataset.action === "decrease-choice") input.value = Math.max(1, Number(input.value || 1) - 1);
  if (button.dataset.action === "increase-choice") input.value = Math.min(product.stock, Number(input.value || 1) + 1);
  if (button.dataset.action === "quick-add") addToCart(product);
  if (button.dataset.action === "add") {
    const quantity = Math.max(1, Math.min(product.stock, Math.floor(Number(input.value) || 1)));
    addToCart(product, quantity);
  }
});

cartLines.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.close) {
    document.getElementById(button.dataset.close).close();
    return;
  }
  const line = button.closest(".cart-line");
  const id = line?.dataset.productId;
  const current = cart.get(id) || 0;
  const product = getProduct(id);
  if (!product) return;
  if (button.dataset.action === "remove") cart.delete(id);
  if (button.dataset.action === "decrease-cart") {
    if (current <= 1) cart.delete(id);
    else cart.set(id, current - 1);
  }
  if (button.dataset.action === "increase-cart" && current < product.stock) cart.set(id, current + 1);
  renderCart();
});

cartLines.addEventListener("change", (event) => {
  if (event.target.dataset.action !== "cart-quantity") return;
  const id = event.target.closest(".cart-line")?.dataset.productId;
  setCartQuantity(id, event.target.value);
});

document.querySelector("#product-detail").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const product = getProduct(detailProductId);
  const input = document.querySelector("#detail-quantity");
  if (!product || !input) return;
  if (button.dataset.action === "decrease-detail") detailQuantity = Math.max(1, detailQuantity - 1);
  if (button.dataset.action === "increase-detail") detailQuantity = Math.min(product.stock, detailQuantity + 1);
  if (button.dataset.action === "add-detail") {
    detailQuantity = Math.max(1, Math.min(product.stock, Math.floor(Number(input.value) || 1)));
    if (addToCart(product, detailQuantity)) productDialog.close();
    return;
  }
  input.value = detailQuantity;
});

document.querySelector("#product-detail").addEventListener("change", (event) => {
  if (event.target.id !== "detail-quantity") return;
  const product = getProduct(detailProductId);
  if (!product) return;
  detailQuantity = Math.min(product.stock, Math.max(1, Math.floor(Number(event.target.value) || 1)));
  event.target.value = detailQuantity;
});

document.querySelector("#category-filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    const selected = chip === button;
    chip.classList.toggle("is-selected", selected);
    chip.setAttribute("aria-pressed", String(selected));
  });
  renderProducts();
});

document.querySelector("#search-input").addEventListener("input", (event) => {
  searchQuery = event.target.value.trim().toLowerCase();
  renderProducts();
});
document.querySelector("#sort-select").addEventListener("change", renderProducts);
document.querySelector("#clear-filters").addEventListener("click", () => {
  activeCategory = "All";
  searchQuery = "";
  document.querySelector("#search-input").value = "";
  document.querySelector('[data-category="All"]').click();
});
document.querySelector("#open-cart").addEventListener("click", () => cartDialog.showModal());
document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
});
for (const dialog of [cartDialog, productDialog]) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

document.querySelector("#checkout-button").addEventListener("click", async () => {
  if (checkoutPending || cart.size === 0) return;
  checkoutPending = true;
  renderCart();
  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [...cart].map(([sku, quantity]) => ({ sku, quantity })) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "We couldn't process that order.");
    lastOrder = result;
    cart.clear();
    renderCart();
    showToast(`Demo order placed · ${money(result.totalCents)} total.`);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    checkoutPending = false;
    renderCart();
  }
});

loadProducts();
