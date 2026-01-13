// script.js - MST SHOP Main Logic

// 1. Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyA36tHz_Attu-z1YDBy-iadzqAOeAJP2Hc",
    authDomain: "ecommerce-backend-design-96755.firebaseapp.com",
    projectId: "ecommerce-backend-design-96755",
    storageBucket: "ecommerce-backend-design-96755.firebasestorage.app",
    messagingSenderId: "182457272034",
    appId: "1:182457272034:web:12bba7438c60bedc7880bb",
    measurementId: "G-8VBC0KD81Z"
};

// 2. Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();
const auth = firebase.auth();

// Constants
const ADMIN_EMAIL = "muhammadsarmadchughtai098@gmail.com";

// Global products array
let products = [];

// Shopping cart functionality
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    loadProductsFromFirestore(); 
    updateCartUI();
    startCountdownTimer();
});

// UPDATED: Now uses real-time snapshot for instant Admin updates
async function loadProductsFromFirestore() {
    db.collection('products').onSnapshot(snapshot => {
        products = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        if (window.ecommerce) {
            window.ecommerce.products = products;
        }
        
        renderAllSections();
    }, error => {
        console.error("Error fetching products: ", error);
    });
}

function renderAllSections() {
    loadFeaturedProducts();
    loadHomeProducts();
    loadElectronicsProducts();
    loadRecommendedProducts();
}

function loadFeaturedProducts() {
    const container = document.getElementById('featured-products');
    if (!container) return;
    const featuredProducts = products.slice(0, 5);
    container.innerHTML = featuredProducts.map(product => createCompactProductCard(product)).join('');
}

function loadHomeProducts() {
    const container = document.getElementById('home-products');
    if (!container) return;
    const homeProducts = products.filter(p => p.category === 'home').slice(0, 4);
    container.innerHTML = homeProducts.map(product => createFeaturedProductCard(product)).join('');
}

function loadElectronicsProducts() {
    const container = document.getElementById('electronics-products');
    if (!container) return;
    const electronicsProducts = products.filter(p => p.category === 'electronics').slice(0, 4);
    container.innerHTML = electronicsProducts.map(product => createFeaturedProductCard(product)).join('');
}

function loadRecommendedProducts() {
    const container = document.getElementById('recommended-products');
    if (!container) return;
    // Set container to a responsive grid: 2 columns on mobile, 5 on desktop
    container.className = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4";
    container.innerHTML = products.map(product => createCompactProductCard(product)).join('');
}

// UPDATED: Added Admin buttons and Mobile-Responsive styles
function createCompactProductCard(product) {
    const currentUser = firebase.auth().currentUser;
    const isAdmin = currentUser && currentUser.email === ADMIN_EMAIL;
    const discount = product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;
    const price = typeof product.price === 'number' ? product.price : parseFloat(product.price);
    
    return `
        <div class="bg-white rounded-lg shadow product-card relative overflow-hidden group">
            ${isAdmin ? `
                <div class="absolute top-1 left-1 z-10 flex gap-1">
                    <button onclick="openEditModal('${product.id}')" class="bg-blue-600 text-white w-7 h-7 rounded-full flex items-center justify-center hover:bg-blue-700 shadow">
                        <i class="fas fa-edit text-[10px]"></i>
                    </button>
                    <button onclick="deleteProduct('${product.id}')" class="bg-red-600 text-white w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-700 shadow">
                        <i class="fas fa-trash text-[10px]"></i>
                    </button>
                </div>
            ` : ''}
            <div class="p-2 sm:p-4 cursor-pointer" onclick="goToProduct('${product.id}')">
                <div class="aspect-square relative mb-2 overflow-hidden rounded-md">
                    <img src="${product.imageUrl}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300">
                    ${discount > 0 ? `<span class="absolute top-1 right-1 bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded">-${discount}%</span>` : ''}
                </div>
                <h4 class="font-medium text-xs sm:text-sm mb-1 line-clamp-2 h-8 sm:h-10">${product.name}</h4>
                <div class="flex justify-between items-center mt-1">
                    <span class="font-bold text-blue-600 text-sm sm:text-base">$${price.toFixed(2)}</span>
                    <button onclick="event.stopPropagation(); addToCart('${product.id}')" class="text-gray-400 hover:text-blue-600">
                        <i class="fas fa-cart-plus text-sm sm:text-base"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// --- NEW ADMIN LOGIC: ADD/EDIT/DELETE ---

async function deleteProduct(id) {
    if (confirm("Permanently delete this product?")) {
        try {
            await db.collection('products').doc(id).delete();
            showToast("Product Deleted", "success");
        } catch (e) { alert(e.message); }
    }
}

function openAddProductModal() {
    const modalForm = document.getElementById('add-product-form');
    if (modalForm) modalForm.reset();
    document.getElementById('p-id').value = "";
    document.getElementById('modal-title').innerText = "Add New Product";
    document.getElementById('admin-product-modal').classList.remove('hidden');
}

function openEditModal(id) {
    const p = products.find(prod => prod.id === id);
    if (!p) return;
    document.getElementById('modal-title').innerText = "Edit Product";
    document.getElementById('p-id').value = p.id;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-price').value = p.price;
    document.getElementById('p-image').value = p.imageUrl;
    document.getElementById('p-category').value = p.category;
    document.getElementById('admin-product-modal').classList.remove('hidden');
}

function closeAddProductModal() {
    document.getElementById('admin-product-modal').classList.add('hidden');
}

// Admin Form Submission Handling
document.getElementById('add-product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('p-id').value;
    const data = {
        name: document.getElementById('p-name').value,
        price: parseFloat(document.getElementById('p-price').value),
        imageUrl: document.getElementById('p-image').value,
        category: document.getElementById('p-category').value
    };

    try {
        if (id) {
            await db.collection('products').doc(id).update(data);
            showToast("Product Updated!", "success");
        } else {
            await db.collection('products').add(data);
            showToast("Product Added!", "success");
        }
        closeAddProductModal();
    } catch (err) { alert(err.message); }
});

// --- EXISTING UTILS ---

function createFeaturedProductCard(product) {
    const price = typeof product.price === 'number' ? product.price : parseFloat(product.price);
    return `
        <div class="cursor-pointer group" onclick="goToProduct('${product.id}')">
            <div class="aspect-square relative mb-3">
                <img src="${product.imageUrl}" alt="${product.name}" class="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform">
            </div>
            <h4 class="font-medium mb-1 line-clamp-2">${product.name}</h4>
            <p class="text-blue-600 font-semibold">From USD ${price.toFixed(2)}</p>
        </div>
    `;
}

function goToProduct(productId) {
    localStorage.setItem('selectedProduct', productId);
    window.location.href = 'product.html';
}

function goToCategory(category) {
    localStorage.setItem('selectedCategory', category);
    window.location.href = 'category.html';
}

function goToCheckout() {
    if (cart.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    window.location.href = 'checkout.html';
}

function addToCart(productId, quantity = 1) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const existingItem = cart.find(item => item.productId === productId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({ productId: productId, quantity: quantity, product: product });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    renderCartItems(); 
    showToast(`${product.name} added to cart!`, 'success');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.productId !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    renderCartItems();
}

function updateQuantity(productId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }
    const item = cart.find(item => item.productId === productId);
    if (item) {
        item.quantity = newQuantity;
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartUI();
        renderCartItems();
    }
}

function clearCart() {
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartUI();
    renderCartItems();
}

function updateCartUI() {
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const cartCountElement = document.getElementById('cart-count');
    const cartTotalElement = document.getElementById('cart-total');
    if (cartCountElement) {
        if (cartCount > 0) {
            cartCountElement.textContent = cartCount;
            cartCountElement.classList.remove('hidden');
        } else {
            cartCountElement.classList.add('hidden');
        }
    }
    if (cartTotalElement) {
        cartTotalElement.textContent = `$${cartTotal.toFixed(2)}`;
    }
}

function toggleCart() {
    const modal = document.getElementById('cart-modal');
    const sidebar = document.getElementById('cart-sidebar');
    if (!modal || !sidebar) return;
    if (modal.classList.contains('hidden')) {
        modal.classList.remove('hidden');
        setTimeout(() => { sidebar.style.transform = 'translateX(0)'; }, 10);
        renderCartItems();
    } else {
        sidebar.style.transform = 'translateX(100%)';
        setTimeout(() => { modal.classList.add('hidden'); }, 300);
    }
}

function renderCartItems() {
    const container = document.getElementById('cart-items');
    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = `<div class="text-center py-10 text-gray-400"><i class="fas fa-shopping-cart text-4xl mb-3"></i><p>Your cart is empty</p></div>`;
        return;
    }
    container.innerHTML = cart.map(item => `
        <div class="flex items-center gap-4 p-4 border-b">
            <img src="${item.product.imageUrl}" alt="${item.product.name}" class="w-12 h-12 object-cover rounded">
            <div class="flex-1">
                <div class="text-sm font-medium line-clamp-1">${item.product.name}</div>
                <div class="text-blue-600 font-bold">$${parseFloat(item.product.price).toFixed(2)}</div>
                <div class="flex items-center gap-2 mt-2">
                    <button class="w-6 h-6 border rounded" onclick="updateQuantity('${item.productId}', ${item.quantity - 1})">-</button>
                    <span class="text-sm">${item.quantity}</span>
                    <button class="w-6 h-6 border rounded" onclick="updateQuantity('${item.productId}', ${item.quantity + 1})">+</button>
                    <button onclick="removeFromCart('${item.productId}')" class="ml-auto text-red-500 hover:text-red-700"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('');
}

function searchProducts() {
    const query = document.getElementById('search-input').value.trim();
    if (query) {
        localStorage.setItem('searchQuery', query);
        window.location.href = 'category.html';
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed bottom-4 right-4 z-[200] px-6 py-3 rounded-lg shadow-xl text-white transform transition-all duration-300 translate-y-20 ${type === 'success' ? 'bg-green-600' : 'bg-red-600'}`;
    toast.innerHTML = `<div class="flex items-center"><i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} mr-2"></i><span>${message}</span></div>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.remove('translate-y-20'), 10);
    setTimeout(() => {
        toast.classList.add('translate-y-20');
        setTimeout(() => document.body.removeChild(toast), 300);
    }, 3000);
}

function startCountdownTimer() {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 5);
    function updateTimer() {
        const now = new Date().getTime();
        const distance = targetDate.getTime() - now;
        if (distance < 0) { targetDate.setDate(targetDate.getDate() + 5); return; }
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        const d = document.getElementById('days'), h = document.getElementById('hours'), m = document.getElementById('minutes'), s = document.getElementById('seconds');
        if (d) d.textContent = days.toString().padStart(2, '0');
        if (h) h.textContent = hours.toString().padStart(2, '0');
        if (m) m.textContent = minutes.toString().padStart(2, '0');
        if (s) s.textContent = seconds.toString().padStart(2, '0');
    }
    updateTimer();
    setInterval(updateTimer, 1000);
}

function formatPrice(price) { return `$${parseFloat(price).toFixed(2)}`; }
function calculateDiscount(originalPrice, currentPrice) { return originalPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0; }
function getStarRating(rating) {
    const r = rating || 0;
    const fullStars = Math.floor(r);
    const hasHalfStar = r % 1 !== 0;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '<i class="fas fa-star text-yellow-400"></i>';
    if (hasHalfStar) stars += '<i class="fas fa-star-half-alt text-yellow-400"></i>';
    for (let i = 0; i < 5 - Math.ceil(r); i++) stars += '<i class="far fa-star text-yellow-400"></i>';
    return stars;
}

// EXPORT ALL FUNCTIONS NEEDED BY OTHER FILES
window.ecommerce = {
    renderAllSections,
    products, 
    cart, 
    addToCart, 
    removeFromCart, 
    updateQuantity, 
    clearCart, 
    updateCartUI, 
    toggleCart, 
    goToProduct, 
    goToCategory, 
    goToCheckout, 
    searchProducts, 
    showToast, 
    formatPrice, 
    calculateDiscount, 
    getStarRating,
    deleteProduct,
    openAddProductModal,
    openEditModal
};