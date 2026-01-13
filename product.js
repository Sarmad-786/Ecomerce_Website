// Product detail page specific JavaScript 

let currentProduct = null;
let selectedImageIndex = 0;
let quantity = 1;

document.addEventListener('DOMContentLoaded', function() {
    initializeProductPage();
    // Re-linking to the global updateCartUI from script.js
    if (window.ecommerce && window.ecommerce.updateCartUI) {
        window.ecommerce.updateCartUI();
    }
});

async function initializeProductPage() {
    // Retrieves the string ID (e.g., 'ciyDHxahharLBhT9MWKh') from localStorage
    const productId = localStorage.getItem('selectedProduct');
    
    if (!productId || productId === "undefined" || productId === "null") {
        showProductNotFound();
        return;
    }
    
    // Updated: Fetching from Firestore using the ID string
    await loadProductFromFirestore(productId);
}

async function loadProductFromFirestore(productId) {
    try {
        // Accessing the 'db' variable initialized in script.js or firebase-config.js
        const docRef = db.collection('products').doc(productId);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
            currentProduct = {
                id: docSnap.id,
                ...docSnap.data()
            };
            renderProduct();
            updateBreadcrumb();
        } else {
            console.error("No document found in Firestore for ID:", productId);
            showProductNotFound();
        }
    } catch (error) {
        console.error("Error fetching product from Firebase:", error);
        showProductNotFound();
    }
}

function renderProduct() {
    // Safety check for critical elements
    const nameEl = document.getElementById('product-name');
    const descEl = document.getElementById('product-description');
    const priceEl = document.getElementById('current-price');
    const mainImgEl = document.getElementById('main-image');

    if (nameEl) nameEl.textContent = currentProduct.name || "Product Name";
    if (descEl) descEl.textContent = currentProduct.description || "No description available.";
    if (priceEl) priceEl.textContent = window.ecommerce.formatPrice(currentProduct.price || 0);
    
    if (mainImgEl) {
        mainImgEl.src = currentProduct.imageUrl || "";
        mainImgEl.alt = currentProduct.name || "Product Image";
    }
    
    // Update thumbnail images
    const thumbnailContainer = document.getElementById('thumbnail-container');
    if (thumbnailContainer) {
        const images = [currentProduct.imageUrl, currentProduct.imageUrl, currentProduct.imageUrl, currentProduct.imageUrl];
        thumbnailContainer.innerHTML = images.map((img, index) => `
            <div class="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer border-2 ${
                selectedImageIndex === index ? 'border-blue-600' : 'border-transparent'
            }" onclick="selectImage(${index})">
                <img src="${img}" alt="${currentProduct.name} ${index + 1}" class="w-full h-full object-cover">
            </div>
        `).join('');
    }
    
    // Update rating stars
    const starRating = document.getElementById('star-rating');
    if (starRating) starRating.innerHTML = window.ecommerce.getStarRating(currentProduct.rating || 5);
    
    const ratingText = document.getElementById('rating-text');
    if (ratingText) ratingText.textContent = `${currentProduct.rating || 5} (${currentProduct.reviewCount || 0} reviews)`;
    
    // Update stock status
    const stockStatus = document.getElementById('stock-status');
    if (stockStatus) {
        if (currentProduct.inStock) {
            stockStatus.textContent = 'In Stock';
            stockStatus.className = 'text-sm text-green-600 font-medium';
        } else {
            stockStatus.textContent = 'Out of Stock';
            stockStatus.className = 'text-sm text-red-600 font-medium';
        }
    }
    
    // Handle original price and discount
    const originalPrice = document.getElementById('original-price');
    const discountBadge = document.getElementById('discount-badge');
    
    if (currentProduct.originalPrice && originalPrice) {
        originalPrice.textContent = window.ecommerce.formatPrice(currentProduct.originalPrice);
        originalPrice.classList.remove('hidden');
        
        const discount = window.ecommerce.calculateDiscount(currentProduct.originalPrice, currentProduct.price);
        if (discount > 0 && discountBadge) {
            discountBadge.textContent = `-${discount}% off`;
            discountBadge.classList.remove('hidden');
        }
    } else {
        if (originalPrice) originalPrice.classList.add('hidden');
        if (discountBadge) discountBadge.classList.add('hidden');
    }
}

function updateBreadcrumb() {
    const breadcrumbCategory = document.getElementById('breadcrumb-category');
    const breadcrumbProduct = document.getElementById('breadcrumb-product');
    
    if (breadcrumbCategory && currentProduct.category) {
        breadcrumbCategory.textContent = currentProduct.category.charAt(0).toUpperCase() + currentProduct.category.slice(1);
        breadcrumbCategory.href = `category.html?cat=${currentProduct.category}`;
    }
    
    if (breadcrumbProduct) {
        breadcrumbProduct.textContent = currentProduct.name;
    }
}

function selectImage(index) {
    selectedImageIndex = index;
    const mainImage = document.getElementById('main-image');
    if (mainImage) mainImage.src = currentProduct.imageUrl;
}

function increaseQuantity() {
    quantity++;
    document.getElementById('quantity-input').value = quantity;
}

function decreaseQuantity() {
    if (quantity > 1) {
        quantity--;
        document.getElementById('quantity-input').value = quantity;
    }
}

function addToCartFromProduct() {
    if (!currentProduct || !currentProduct.inStock) {
        window.ecommerce.showToast('Product is out of stock', 'error');
        return;
    }
    window.ecommerce.addToCart(currentProduct.id, quantity);
}

function buyNow() {
    if (!currentProduct || !currentProduct.inStock) {
        window.ecommerce.showToast('Product is out of stock', 'error');
        return;
    }
    window.ecommerce.addToCart(currentProduct.id, quantity);
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
}

function showProductNotFound() {
    const container = document.getElementById('product-container');
    const notFound = document.getElementById('product-not-found');
    if (container) container.classList.add('hidden');
    if (notFound) notFound.classList.remove('hidden');
}

function toggleCart() { return window.ecommerce.toggleCart(); }
function goToCheckout() { return window.ecommerce.goToCheckout(); }