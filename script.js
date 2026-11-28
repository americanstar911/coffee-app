const drinks = [
  {
    id: "cappuccino",
    name: "Cappuccino",
    description: "Espresso, steamed milk",
    price: 4.5,
    category: "Coffee",
    image: "assets/cappuccino.png",
    alt: "Cappuccino with latte art served in a white cup",
    details:
      "A classic Italian espresso topped with a thick layer of steamed milk foam. Smooth, rich and perfectly balanced.",
    options: "Medium, oat milk",
  },
  {
    id: "flat-white",
    name: "Flat White",
    description: "Double shot, silky milk",
    price: 4.8,
    category: "Coffee",
    image: "assets/flat-white.png",
    alt: "Flat white coffee with heart-shaped latte art",
    details: "A double shot of espresso softened with silky steamed milk.",
    options: "Medium",
  },
  {
    id: "matcha-latte",
    name: "Matcha Latte",
    description: "Ceremonial matcha, oat milk",
    price: 5.2,
    category: "Tea",
    image: "assets/matcha-latte.png",
    alt: "Green matcha latte served in a white cup",
    details: "Ceremonial matcha whisked smooth and served with oat milk.",
    options: "Large, almond milk",
  },
  {
    id: "cold-brew",
    name: "Cold Brew",
    description: "18h steeped, over ice",
    price: 4.2,
    category: "Coffee",
    image: "assets/cold-brew.png",
    alt: "Glass of dark cold brew coffee over ice",
    details: "Slow-steeped for 18 hours and served chilled over ice.",
    options: "Medium, extra ice",
  },
];

const initialCart = [
  { drinkId: "cappuccino", options: "Medium, oat milk", quantity: 1 },
  { drinkId: "matcha-latte", options: "Large, almond milk", quantity: 2 },
  { drinkId: "cold-brew", options: "Medium, extra ice", quantity: 1 },
];
const cartStorageKey = "coffee-app-cart";
const deliveryFee = 2;
const categories = ["All", "Coffee", "Tea", "Dessert"];
const sizes = ["Small", "Medium", "Large"];
const profileRows = [
  { label: "Order history", icon: "orders.svg" },
  { label: "Saved addresses", icon: "addresses.svg" },
  { label: "Payment methods", icon: "payment.svg" },
  { label: "Notifications", icon: "notifications.svg" },
  { label: "Help & support", icon: "help.svg" },
];

const chipTemplate = document.querySelector("#chip-template");
const drinkTemplate = document.querySelector("#drink-card-template");
const cartItemTemplate = document.querySelector("#cart-item-template");
const profileRowTemplate = document.querySelector("#profile-row-template");
const buttonTemplate = document.querySelector("#button-template");
const statusMessage = document.querySelector("#app-status");
const cartList = document.querySelector("#cart-items");
let activeCategory = "All";
let searchQuery = "";
let selectedDrink = drinks[0];
let selectedSize = "Medium";
let cartNeedsSeed = false;
let statusTimeout;

function announce(message) {
  window.clearTimeout(statusTimeout);
  statusMessage.textContent = message;
  statusMessage.hidden = false;
  statusTimeout = window.setTimeout(() => {
    statusMessage.hidden = true;
    statusMessage.textContent = "";
  }, 2000);
}

function findDrink(id) {
  return drinks.find((drink) => drink.id === id);
}

function validateCart(value) {
  if (!Array.isArray(value)) throw new TypeError("Saved cart must be a list.");

  return value.map((item) => {
    const drink = item && findDrink(item.drinkId);
    if (
      !drink ||
      typeof item.options !== "string" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      throw new TypeError("Saved cart contains an invalid item.");
    }

    return { drinkId: drink.id, options: item.options, quantity: item.quantity };
  });
}

function loadCart() {
  let savedCart;
  try {
    savedCart = window.localStorage.getItem(cartStorageKey);
  } catch (error) {
    console.error("Could not read the saved cart from localStorage.", error);
    announce("Your saved cart could not be read. The starter cart is shown.");
    return initialCart.map((item) => ({ ...item }));
  }

  if (savedCart === null) {
    cartNeedsSeed = true;
    return initialCart.map((item) => ({ ...item }));
  }

  try {
    return validateCart(JSON.parse(savedCart));
  } catch (error) {
    console.error("Could not restore the saved cart.", error);
    announce("Your saved cart was invalid. The starter cart is shown.");
    return initialCart.map((item) => ({ ...item }));
  }
}

let cart = loadCart();

function persistCart() {
  try {
    window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  } catch (error) {
    console.error("Could not save the cart to localStorage.", error);
    announce("Your cart could not be saved to this browser.");
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function createChip(label, selected, group) {
  const chip = chipTemplate.content.firstElementChild.cloneNode(true);
  chip.dataset.value = label;
  chip.dataset.group = group;
  chip.setAttribute("aria-pressed", String(selected));
  chip.querySelector(".chip__label").textContent = label;
  chip.classList.toggle("chip--selected", selected);
  return chip;
}

function renderCategories() {
  const list = document.querySelector("#category-list");
  list.replaceChildren(...categories.map((category) => createChip(category, category === activeCategory, "category")));
}

function renderSizes() {
  const list = document.querySelector("#size-list");
  list.replaceChildren(...sizes.map((size) => createChip(size, size === selectedSize, "size")));
}

function renderDrinks() {
  const grid = document.querySelector("#drink-grid");
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const visibleDrinks = drinks.filter((drink) => {
    const matchesCategory = activeCategory === "All" || drink.category === activeCategory;
    const matchesQuery =
      !normalizedQuery ||
      `${drink.name} ${drink.description}`.toLocaleLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });

  grid.replaceChildren(
    ...visibleDrinks.map((drink) => {
      const card = drinkTemplate.content.firstElementChild.cloneNode(true);
      const link = card.querySelector(".drink-card__link");
      const image = card.querySelector(".drink-card__image");
      const addButton = card.querySelector(".icon-button");
      link.dataset.drink = drink.id;
      image.src = drink.image;
      image.alt = drink.alt;
      card.querySelector(".drink-card__name").textContent = drink.name;
      card.querySelector(".drink-card__description").textContent = drink.description;
      card.querySelector(".drink-card__price").textContent = formatCurrency(drink.price);
      addButton.setAttribute("aria-label", `Add ${drink.name} to cart`);
      addButton.addEventListener("click", () => addToCart(drink, drink.options));
      return card;
    }),
  );
  document.querySelector("#no-drinks").hidden = visibleDrinks.length > 0;
}

function renderCart(focusTarget) {
  cartList.replaceChildren(
    ...cart.map((cartEntry) => {
      const drink = findDrink(cartEntry.drinkId);
      const item = cartItemTemplate.content.firstElementChild.cloneNode(true);
      item.dataset.drinkId = cartEntry.drinkId;
      item.dataset.options = cartEntry.options;

      const image = item.querySelector(".cart-item__thumbnail");
      image.src = drink.image;
      image.alt = drink.alt;
      item.querySelector(".cart-item__name").textContent = drink.name;
      item.querySelector(".cart-item__options").textContent = cartEntry.options;
      item.querySelector(".cart-item__amount").textContent = formatCurrency(drink.price);
      item.querySelector(".cart-item__quantity").textContent = String(cartEntry.quantity);
      item.querySelector(".quantity-button--decrease").setAttribute(
        "aria-label",
        `Decrease ${drink.name} quantity`,
      );
      item.querySelector(".quantity-button--increase").setAttribute(
        "aria-label",
        `Increase ${drink.name} quantity`,
      );
      return item;
    }),
  );

  const isEmpty = cart.length === 0;
  document.querySelector("#cart-empty").hidden = !isEmpty;
  document.querySelector("#order-summary").hidden = isEmpty;
  document.querySelector("#cart-actions .button").disabled = isEmpty;

  const subtotal = cart.reduce((total, entry) => total + findDrink(entry.drinkId).price * entry.quantity, 0);
  const fee = isEmpty ? 0 : deliveryFee;
  document.querySelector("#cart-subtotal").textContent = formatCurrency(subtotal);
  document.querySelector("#cart-delivery").textContent = formatCurrency(fee);
  document.querySelector("#cart-total").textContent = formatCurrency(subtotal + fee);

  if (focusTarget) {
    const item = [...cartList.children].find(
      (row) => row.dataset.drinkId === focusTarget.drinkId && row.dataset.options === focusTarget.options,
    );
    item?.querySelector(`.quantity-button--${focusTarget.action}`)?.focus();
  }
}

function addToCart(drink, options) {
  const existingItem = cart.find((entry) => entry.drinkId === drink.id && entry.options === options);
  if (existingItem) existingItem.quantity += 1;
  else cart.push({ drinkId: drink.id, options, quantity: 1 });
  persistCart();
  renderCart();
  announce(`${drink.name} added to cart.`);
}

function changeQuantity(drinkId, options, adjustment, action) {
  const itemIndex = cart.findIndex((entry) => entry.drinkId === drinkId && entry.options === options);
  if (itemIndex === -1) return;

  cart[itemIndex].quantity += adjustment;
  if (cart[itemIndex].quantity === 0) cart.splice(itemIndex, 1);
  persistCart();
  renderCart(cart.some((entry) => entry.drinkId === drinkId && entry.options === options)
    ? { drinkId, options, action }
    : undefined);
}

function createButton(label, style, onClick) {
  const button = buttonTemplate.content.firstElementChild.cloneNode(true);
  button.classList.add(`button--${style}`);
  button.querySelector(".button__label").textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function renderProduct() {
  const image = document.querySelector("#product-image");
  image.src = selectedDrink.image;
  image.alt = selectedDrink.alt;
  document.querySelector("#product-name").textContent = selectedDrink.name;
  document.querySelector("#product-price").textContent = formatCurrency(selectedDrink.price);
  document.querySelector("#product-description").textContent = selectedDrink.details;
  renderSizes();
}

function renderProfile() {
  const list = document.querySelector("#profile-list");
  list.replaceChildren(
    ...profileRows.map(({ label, icon }) => {
      const row = profileRowTemplate.content.firstElementChild.cloneNode(true);
      row.dataset.section = label;
      row.setAttribute("aria-label", label);
      row.querySelector(".profile-row__icon").src = `assets/${icon}`;
      row.querySelector(".profile-row__label").textContent = label;
      return row;
    }),
  );
}

function showView(id) {
  document.querySelectorAll(".view").forEach((view) => {
    const active = view.id === id;
    view.hidden = !active;
    view.classList.toggle("view--active", active);
  });
  const nav = document.querySelector("#bottom-nav");
  nav.hidden = id === "product";
  nav.querySelectorAll("[data-view]").forEach((item) => {
    const active = item.dataset.view === id;
    item.classList.toggle("nav-item--active", active);
    const icon = item.querySelector("img");
    icon.src = item.dataset.view === "profile"
      ? `assets/profile${active ? "-active" : ""}.svg`
      : `assets/${item.dataset.view}-${active ? "active" : "inactive"}.svg`;
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  if (window.location.hash !== `#${id}`) window.history.replaceState(null, "", `#${id}`);
}

renderCategories();
renderSizes();
renderDrinks();
renderProfile();
document.querySelector("#product-actions").append(
  createButton("Add to cart", "primary", () => {
    addToCart(selectedDrink, selectedSize === "Medium" ? selectedDrink.options : selectedSize);
    showView("cart");
  }),
  createButton("Customize", "secondary", () => announce("Customization options are not available yet.")),
);
document.querySelector("#cart-actions").append(createButton("Checkout", "primary", () => {
  announce("Checkout is not available yet.");
}));
renderCart();
document.querySelector("#logout-button").addEventListener("click", () => announce("Log out is not available yet."));

document.querySelector("#drink-search").addEventListener("input", (event) => {
  searchQuery = event.currentTarget.value;
  renderDrinks();
});

document.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (chip) {
    const { value, group } = chip.dataset;
    chip.parentElement.querySelectorAll(".chip").forEach((item) => {
      const selected = item.dataset.value === value;
      item.classList.toggle("chip--selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    if (group === "category") {
      activeCategory = value;
      renderDrinks();
    } else if (group === "size") {
      selectedSize = value;
    }
    return;
  }

  const link = event.target.closest(".drink-card__link");
  if (link) {
    event.preventDefault();
    selectedDrink = findDrink(link.dataset.drink);
    renderProduct();
    showView("product");
    return;
  }

  const profileRow = event.target.closest(".profile-row");
  if (profileRow) announce(`${profileRow.dataset.section} is not available yet.`);
});

document.querySelector("#bottom-nav").addEventListener("click", (event) => {
  const item = event.target.closest("[data-view]");
  if (!item) return;
  event.preventDefault();
  showView(item.dataset.view);
});

cartList.addEventListener("click", (event) => {
  const quantityButton = event.target.closest(".quantity-button");
  if (!quantityButton) return;
  const item = quantityButton.closest(".cart-item");
  const increase = quantityButton.classList.contains("quantity-button--increase");
  changeQuantity(item.dataset.drinkId, item.dataset.options, increase ? 1 : -1, increase ? "increase" : "decrease");
});

window.addEventListener("hashchange", () => {
  const id = window.location.hash.slice(1);
  if (["home", "product", "cart", "profile"].includes(id)) showView(id);
});

if (cartNeedsSeed) persistCart();
const initialView = window.location.hash.slice(1);
showView(["home", "product", "cart", "profile"].includes(initialView) ? initialView : "home");
