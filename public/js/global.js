// Load and update cart count
function updateCartCount() {
    let cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const countEl = document.getElementById("cartCount");

    if (countEl) {
        countEl.textContent = cart.length;
    }
}

// Run once on page load
document.addEventListener("DOMContentLoaded", updateCartCount);
