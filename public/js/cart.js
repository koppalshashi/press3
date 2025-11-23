document.addEventListener("DOMContentLoaded", () => {
    loadCart();
    setupCartActions();
    checkAuth();
});

/* ------------------------------
    Load Cart Items
------------------------------ */
function loadCart() {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    const container = document.getElementById("cartContainer");
    const summary = document.getElementById("cartSummary");
    const empty = document.getElementById("emptyCart");

    container.innerHTML = "";

    if (cart.length === 0) {
        empty.style.display = "block";
        summary.style.display = "none";
        return;
    }

    empty.style.display = "none";
    summary.style.display = "block";

    let total = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;

        const row = document.createElement("div");
        row.className = "cart-item";

        row.innerHTML = `
            <img src="${item.coverImage}" class="cart-img">

            <div class="cart-info">
                <h3>${item.title}</h3>
                <p>by ${item.author}</p>
                <p class="cart-price">$${item.price.toFixed(2)}</p>
                
                <div class="cart-qty">
                    <button class="qty-btn" data-id="${item.id}" data-action="minus">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" data-id="${item.id}" data-action="plus">+</button>
                </div>

                <button class="btn-danger remove-btn" data-id="${item.id}">
                    Remove
                </button>
            </div>
        `;

        container.appendChild(row);
    });

    document.getElementById("cartTotal").textContent = total.toFixed(2);
}

/* ------------------------------
    Cart Button Actions
------------------------------ */
function setupCartActions() {
    document.addEventListener("click", function (e) {

        // Quantity buttons
        if (e.target.classList.contains("qty-btn")) {
            const id = e.target.dataset.id;
            const action = e.target.dataset.action;
            updateQuantity(id, action);
        }

        // Remove button
        if (e.target.classList.contains("remove-btn")) {
            const id = e.target.dataset.id;
            removeFromCart(id);
        }

        // Checkout button
        if (e.target.id === "checkoutBtn") {
            checkout();
        }
    });
}

/* ------------------------------
    Update Quantity
------------------------------ */
function updateQuantity(bookId, action) {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    const item = cart.find(i => i.id === bookId);
    if (!item) return;

    if (action === "plus") item.quantity++;
    if (action === "minus" && item.quantity > 1) item.quantity--;

    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
}

/* ------------------------------
    Remove Item
------------------------------ */
function removeFromCart(bookId) {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");

    cart = cart.filter(item => item.id !== bookId);

    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
}

/* ------------------------------
    Checkout Button
------------------------------ */
function checkout() {
    const token = localStorage.getItem("token");

    // If not logged in → redirect to login page
    if (!token) {
        localStorage.setItem("redirectAfterLogin", "/cart.html");
        window.location.href = "/login.html";
        return;
    }

    // TEMPORARY RAZORPAY LINK
    window.location.href = "https://rzp.io/i/your-test-link";
}

/* ------------------------------
    Auth Check for Navbar
------------------------------ */
function checkAuth() {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (token && user) {
        document.getElementById("authLinks").style.display = "none";
        document.getElementById("userLinks").style.display = "flex";
        document.getElementById("userName").textContent = `Hello, ${user.name}`;
        document.getElementById('accountLink').style.display = 'block';
    }
    
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.reload();
        });
    }
}
