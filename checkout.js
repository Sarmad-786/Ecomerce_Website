// Checkout page specific JavaScript 

let cartItems = [];
let subtotal = 0;
let tax = 0;
let total = 0;

document.addEventListener('DOMContentLoaded', function() {
    initializeCheckoutPage();
    if (window.ecommerce && window.ecommerce.updateCartUI) {
        window.ecommerce.updateCartUI();
    }
});

function initializeCheckoutPage() {
    loadCartData();
    
    if (cartItems.length === 0) {
        showEmptyCartState();
    } else {
        showCheckoutContent();
        renderOrderSummary();
        calculateTotals();
    }
    
    setupFormValidation();
}

function loadCartData() {
    cartItems = window.ecommerce.cart || [];
}

function showEmptyCartState() {
    const emptyState = document.getElementById('empty-cart-state');
    const checkoutContent = document.getElementById('checkout-content');
    if (emptyState) emptyState.classList.remove('hidden');
    if (checkoutContent) checkoutContent.classList.add('hidden');
}

function showCheckoutContent() {
    const emptyState = document.getElementById('empty-cart-state');
    const checkoutContent = document.getElementById('checkout-content');
    if (emptyState) emptyState.classList.add('hidden');
    if (checkoutContent) checkoutContent.classList.remove('hidden');
}

function renderOrderSummary() {
    const orderItemsContainer = document.getElementById('order-items');
    if (!orderItemsContainer) return;
    
    orderItemsContainer.innerHTML = cartItems.map(item => `
        <div class="flex items-center gap-3">
            <img src="${item.product.imageUrl}" alt="${item.product.name}" class="w-12 h-12 object-cover rounded">
            <div class="flex-1">
                <h4 class="font-medium text-sm">${item.product.name}</h4>
                <p class="text-sm text-gray-600">Qty: ${item.quantity}</p>
            </div>
            <span class="font-medium">${window.ecommerce.formatPrice(item.product.price * item.quantity)}</span>
        </div>
    `).join('');
}

function calculateTotals() {
    subtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    tax = subtotal * 0.08; // 8% tax
    total = subtotal + tax;
    
    const subtotalEl = document.getElementById('subtotal');
    const taxEl = document.getElementById('tax');
    const totalEl = document.getElementById('total');
    
    if (subtotalEl) subtotalEl.textContent = window.ecommerce.formatPrice(subtotal);
    if (taxEl) taxEl.textContent = window.ecommerce.formatPrice(tax);
    if (totalEl) totalEl.textContent = window.ecommerce.formatPrice(total);
}

// --- KEEPING YOUR VALIDATION LOGIC EXACTLY THE SAME ---

function setupFormValidation() {
    const form = document.getElementById('checkout-form');
    if (!form) return;
    const inputs = form.querySelectorAll('input[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError);
    });
    
    const cardNumberInput = document.getElementById('card-number');
    if (cardNumberInput) cardNumberInput.addEventListener('input', formatCardNumber);
    
    const expiryInput = document.getElementById('expiry-date');
    if (expiryInput) expiryInput.addEventListener('input', formatExpiryDate);
    
    const cvvInput = document.getElementById('cvv');
    if (cvvInput) cvvInput.addEventListener('input', formatCVV);
}

function validateField(event) {
    const field = event.target;
    const fieldName = field.name;
    const fieldValue = field.value.trim();
    clearFieldError(field);
    let isValid = true;
    let errorMessage = '';
    
    if (!fieldValue) {
        isValid = false;
        errorMessage = `${getFieldLabel(fieldName)} is required`;
    } else {
        switch (fieldName) {
            case 'email':
                if (!isValidEmail(fieldValue)) { isValid = false; errorMessage = 'Please enter a valid email address'; }
                break;
            case 'cardNumber':
                if (fieldValue.replace(/\s/g, '').length < 16) { isValid = false; errorMessage = 'Card number must be at least 16 digits'; }
                break;
            case 'expiryDate':
                if (!/^\d{2}\/\d{2}$/.test(fieldValue)) { isValid = false; errorMessage = 'Expiry date must be in MM/YY format'; }
                break;
            case 'cvv':
                if (fieldValue.length < 3) { isValid = false; errorMessage = 'CVV must be at least 3 digits'; }
                break;
            case 'zipCode':
                if (fieldValue.length < 5) { isValid = false; errorMessage = 'ZIP code must be at least 5 characters'; }
                break;
        }
    }
    if (!isValid) showFieldError(field, errorMessage);
    return isValid;
}

function clearFieldError(field) {
    if (typeof field === 'object') {
        field.classList.remove('border-red-500');
        const errorElement = field.parentNode.querySelector('.field-error');
        if (errorElement) errorElement.remove();
    }
}

function showFieldError(field, message) {
    field.classList.add('border-red-500');
    const errorElement = document.createElement('div');
    errorElement.className = 'field-error text-red-500 text-sm mt-1';
    errorElement.textContent = message;
    field.parentNode.appendChild(errorElement);
}

function getFieldLabel(fieldName) {
    const labels = { firstName: 'First Name', lastName: 'Last Name', email: 'Email', address: 'Address', city: 'City', zipCode: 'ZIP Code', cardNumber: 'Card Number', expiryDate: 'Expiry Date', cvv: 'CVV' };
    return labels[fieldName] || fieldName;
}

function formatCardNumber(event) {
    let value = event.target.value.replace(/\s/g, '').replace(/[^0-9]/gi, '');
    let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
    if (formattedValue.length > 19) formattedValue = formattedValue.substr(0, 19);
    event.target.value = formattedValue;
}

function formatExpiryDate(event) {
    let value = event.target.value.replace(/\D/g, '');
    if (value.length >= 2) value = value.substring(0, 2) + '/' + value.substring(2, 4);
    event.target.value = value;
}

function formatCVV(event) {
    let value = event.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.substring(0, 4);
    event.target.value = value;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// --- UPDATED SUBMIT LOGIC FOR FIREBASE ---

function submitOrder(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const orderData = {};
    
    for (let [key, value] of formData.entries()) {
        orderData[key] = value.trim();
    }
    
    let isFormValid = true;
    const inputs = form.querySelectorAll('input[required]');
    inputs.forEach(input => {
        if (!validateField({ target: input })) isFormValid = false;
    });
    
    if (!isFormValid) {
        window.ecommerce.showToast('Please correct the errors in the form', 'error');
        return;
    }
    
    if (cartItems.length === 0) {
        window.ecommerce.showToast('Your cart is empty', 'error');
        return;
    }
    
    showOrderProcessing();
    
    // Updated: Send directly to Firebase instead of just local storage
    processOrder(orderData);
}

function showOrderProcessing() {
    const button = document.getElementById('place-order-btn');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    if (button) {
        button.disabled = true;
        button.classList.add('opacity-75');
    }
    if (btnText) btnText.textContent = 'Processing...';
    if (btnSpinner) btnSpinner.classList.remove('hidden');
}

function hideOrderProcessing() {
    const button = document.getElementById('place-order-btn');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    if (button) {
        button.disabled = false;
        button.classList.remove('opacity-75');
    }
    if (btnText) btnText.textContent = 'Place Order';
    if (btnSpinner) btnSpinner.classList.add('hidden');
}

// --- FIREBASE PROCESSOR ---

async function processOrder(orderData) {
    try {
        // Create the official order object
        const order = {
            customer: {
                firstName: orderData.firstName,
                lastName: orderData.lastName,
                email: orderData.email,
                address: orderData.address,
                city: orderData.city,
                zipCode: orderData.zipCode
            },
            items: cartItems,
            subtotal: subtotal,
            tax: tax,
            total: total,
            status: 'confirmed',
            // Use Firebase Server Timestamp for better accuracy
            orderDate: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // 1. Save to Firebase Firestore "orders" collection
        await db.collection('orders').add(order);
        
        // 2. Keep local storage backup if desired
        const localOrders = JSON.parse(localStorage.getItem('orders') || '[]');
        localOrders.push({ ...order, id: Date.now(), orderDate: new Date().toISOString() });
        localStorage.setItem('orders', JSON.stringify(localOrders));
        
        // 3. Clear cart
        window.ecommerce.clearCart();
        
        window.ecommerce.showToast('Order placed successfully! Thank you.', 'success');
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        
    } catch (error) {
        console.error('Firebase Order Error:', error);
        window.ecommerce.showToast('Error processing order. Check console.', 'error');
        hideOrderProcessing();
    }
}

function searchProducts() {
    const query = document.getElementById('search-input').value.trim();
    if (query) {
        localStorage.setItem('searchQuery', query);
        window.location.href = 'category.html';
    }
}

function toggleCart() { return window.ecommerce.toggleCart(); }
function goToCheckout() { return window.ecommerce.goToCheckout(); }

document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') searchProducts();
        });
    }
});