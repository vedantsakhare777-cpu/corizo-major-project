function getCart() {
    var raw = JSON.parse(localStorage.getItem("verise_cart")) || [];
    var products = JSON.parse(localStorage.getItem("verise_products")) || [];
    var cart = [];

    for (var i = 0; i < raw.length; i++) {
        var id = typeof raw[i] === "number" ? raw[i] : raw[i].id;
        var qty = typeof raw[i] === "number" ? 1 : raw[i].qty;

        for (var j = 0; j < products.length; j++) {
            if (products[j].id === id) {
                cart.push({ id: id, name: products[j].name, price: products[j].price, quantity: qty });
            }
        }
    }
    return cart;
}

function calculateTotal(cart) {
    var total = 0;

    for (var i = 0; i < cart.length; i++) {
        var price = Number(cart[i].price);
        var quantity = Number(cart[i].quantity || 1);

        total = total + (price * quantity);
    }

    return total;
}

function showCheckoutItems() {
    var cart = getCart();
    var itemsDiv = document.getElementById("orderItems");
    var totalSpan = document.getElementById("total");

    if (!itemsDiv || !totalSpan) {
        return;
    }

    if (cart.length === 0) {
        itemsDiv.innerHTML = "<p>Your cart is empty. Please add products first.</p>";
        totalSpan.innerText = "0";
        return;
    }

    var html = "";

    for (var i = 0; i < cart.length; i++) {
        var name = cart[i].name;
        var price = Number(cart[i].price);
        var quantity = Number(cart[i].quantity || 1);

        html += "<p class='order-item'>" + name +
                " - Rs." + price + " x " + quantity + "</p>";
    }

    itemsDiv.innerHTML = html;
    totalSpan.innerText = calculateTotal(cart).toFixed(2);
}

function placeOrder(event) {
    event.preventDefault();

    var cart = getCart();

    if (cart.length === 0) {
        document.getElementById("message").innerText =
            "Your cart is empty. Please add products first.";
        return;
    }

    var customer = {
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        address: document.getElementById("address").value,
        city: document.getElementById("city").value,
        pincode: document.getElementById("pincode").value
    };

    var orderedProducts = [];

    for (var i = 0; i < cart.length; i++) {
        orderedProducts.push({
            productId: cart[i].id || "",
            name: cart[i].name,
            priceAtPurchase: Number(cart[i].price),
            quantity: Number(cart[i].quantity || 1)
        });
    }

    var order = {
        orderId: "VER" + Date.now(),
        customer: customer,
        products: orderedProducts,
        total: calculateTotal(cart),
        paymentMethod: "Cash on Delivery",
        status: "Order Placed",
                userEmail: sessionStorage.getItem("verise_user") || localStorage.getItem("verise_remember") || "",
        orderDate: new Date().toLocaleString()
    };

    var orders = JSON.parse(localStorage.getItem("orders")) || [];
    orders.unshift(order);
    localStorage.setItem("orders", JSON.stringify(orders));
       localStorage.setItem("verise_cart", "[]");
    window.location.href = "order-confirmation.html";
}

function showMyOrders() {
    var ordersDiv = document.getElementById("ordersList");

    if (!ordersDiv) {
        return;
    }

    var orders = JSON.parse(localStorage.getItem("orders")) || [];
    var me = sessionStorage.getItem("verise_user") || localStorage.getItem("verise_remember");
    orders = orders.filter(function (o) { return o.userEmail === me; });

    if (orders.length === 0) {
        ordersDiv.innerHTML = "<p>You have not placed any orders yet.</p>";
        return;
    }

    var html = "";

    for (var i = 0; i < orders.length; i++) {
        var order = orders[i];

        html += "<div class='order-card'>";
        html += "<h3>Order ID: " + order.orderId + "</h3>";
        html += "<p>Date: " + order.orderDate + "</p>";
        html += "<p>Customer: " + order.customer.name + "</p>";
        html += "<p>Address: " + order.customer.address + ", " +
                order.customer.city + " - " + order.customer.pincode + "</p>";
        html += "<p>Payment: " + order.paymentMethod + "</p>";
        html += "<p>Status: " + order.status + "</p>";
        html += "<h4>Products:</h4>";

        for (var j = 0; j < order.products.length; j++) {
            var product = order.products[j];

            html += "<p>" + product.name + " - Rs." +
                    product.priceAtPurchase + " x " +
                    product.quantity + "</p>";
        }

        html += "<h3>Total: Rs." + order.total.toFixed(2) + "</h3>";
        html += "</div>";
    }

    ordersDiv.innerHTML = html;
}

document.addEventListener("DOMContentLoaded", function() {

    var phone = document.getElementById("phone");
    var pincode = document.getElementById("pincode");

    if (phone) {
        phone.addEventListener("input", function() {
            this.value = this.value.replace(/[^0-9]/g, "");
        });
    }

    if (pincode) {
        pincode.addEventListener("input", function() {
            this.value = this.value.replace(/[^0-9]/g, "");
        });
    }

    var checkoutForm = document.getElementById("checkoutForm");

    if (checkoutForm) {
        showCheckoutItems();
        checkoutForm.addEventListener("submit", placeOrder);
    }

    showMyOrders();
});
