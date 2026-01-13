// Category page specific JavaScript

let filteredProducts = [];
let currentCategory = null;
let currentFilters = {};
let currentSort = 'featured';

// --- Pagination Variables ---
let lastVisible = null;
const PAGE_SIZE = 12; 

document.addEventListener('DOMContentLoaded', function() {
    initializeCategoryPage();
    if (window.ecommerce && window.ecommerce.updateCartUI) {
        window.ecommerce.updateCartUI();
    }
});

function initializeCategoryPage() {
    // Get parameters from URL
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('cat');
    const filterParam = urlParams.get('filter'); // Detect "offers"
    const searchQuery = localStorage.getItem('searchQuery');
    
    // Set internal filter state for Hot Offers
    if (filterParam === 'offers') {
        currentFilters.onlyOffers = true;
    }

    if (categoryParam) {
        currentCategory = categoryParam;
        localStorage.removeItem('selectedCategory');
    } else {
        currentCategory = localStorage.getItem('selectedCategory');
    }
    
    if (searchQuery) {
        currentFilters.search = searchQuery;
        localStorage.removeItem('searchQuery');
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = searchQuery;
    }
    
    // Set initial UI filters based on category
    if (currentCategory && currentCategory !== 'all') {
        currentFilters.category = currentCategory;
        const categoryCheckbox = document.querySelector(`input[value="${currentCategory}"]`);
        if (categoryCheckbox) {
            categoryCheckbox.checked = true;
        }
    }
    
    updateBreadcrumb(filterParam);
    loadProducts(); 
}

function updateBreadcrumb(filter) {
    const breadcrumbCategory = document.getElementById('breadcrumb-category');
    const categoryName = document.getElementById('category-name');
    
    let displayName = 'All Categories';
    if (filter === 'offers') {
        displayName = 'Hot Offers';
    } else if (currentCategory && currentCategory !== 'all') {
        displayName = currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1);
    }
    
    if (breadcrumbCategory) breadcrumbCategory.textContent = displayName;
    if (categoryName) categoryName.textContent = displayName;
}

async function loadProducts(isLoadMore = false) {
    showLoading();
    
    try {
        // Fetch products from Firestore
        let query = db.collection('products');

        // Apply Category Filter in Firebase if we aren't in "Offers" mode
        if (currentFilters.category && currentFilters.category !== 'all' && !currentFilters.onlyOffers) {
            query = query.where('category', '==', currentFilters.category);
        }

        const snapshot = await query.get();
        
        if (snapshot.empty) {
            if (!isLoadMore) {
                filteredProducts = [];
                renderProducts();
            }
            hideLoading();
            return;
        }

        const fetchedItems = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // APPLY HOT OFFERS FILTERING (Client-side to avoid index errors)
        let processedItems = fetchedItems;
        if (currentFilters.onlyOffers) {
            processedItems = processedItems.filter(p => p.originalPrice || p.offerLabel);
        }

        // Apply Search Filter locally
        if (currentFilters.search) {
            const term = currentFilters.search.toLowerCase();
            processedItems = processedItems.filter(p => 
                p.name.toLowerCase().includes(term) || 
                (p.description && p.description.toLowerCase().includes(term))
            );
        }

        filteredProducts = processedItems;

        // Apply global sorting from ecommerce object
        if (window.ecommerce && window.ecommerce.sortProducts) {
            filteredProducts = window.ecommerce.sortProducts(filteredProducts, currentSort);
        }
        
        renderProducts();

    } catch (error) {
        console.error("Load Error:", error);
        window.ecommerce.showToast('Error loading dataset', 'error');
    } finally {
        hideLoading();
    }
}

function renderProducts() {
    const container = document.getElementById('products-container');
    const productCount = document.getElementById('product-count');
    const emptyState = document.getElementById('empty-state');
    
    if (productCount) productCount.textContent = filteredProducts.length;
    
    if (filteredProducts.length === 0) {
        if (container) container.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    
    if (container) container.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');
    
    container.innerHTML = filteredProducts.map(product => createProductListItem(product)).join('');
}

function createProductListItem(product) {
    // Admin check for inline editing
    const isAdmin = auth.currentUser && auth.currentUser.email === "muhammadsarmadchughtai098@gmail.com";
    const discount = window.ecommerce.calculateDiscount(product.originalPrice, product.price);
    const stars = window.ecommerce.getStarRating(product.rating || 5);
    
    return `
        <div class="flex items-center gap-4 p-4 bg-white shadow-sm rounded-lg hover:bg-gray-100 transition-colors mb-4 relative">
            ${isAdmin ? `
                <div class="absolute top-2 right-2">
                    <button onclick="window.ecommerce.openEditModal('${product.id}')" class="bg-blue-600 text-white p-2 rounded-full shadow hover:bg-blue-700">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            ` : ''}
            <div class="cursor-pointer" onclick="window.ecommerce.goToProduct('${product.id}')">
                <img src="${product.imageUrl}" alt="${product.name}" class="w-24 h-24 object-cover rounded-lg">
            </div>
            <div class="flex-1">
                <div class="cursor-pointer" onclick="window.ecommerce.goToProduct('${product.id}')">
                    <h3 class="font-semibold text-lg hover:text-blue-600">${product.name}</h3>
                </div>
                <div class="flex items-center gap-2 mt-1">
                    <span class="text-2xl font-bold text-blue-600">${window.ecommerce.formatPrice(product.price)}</span>
                    ${product.originalPrice ? `<span class="text-gray-500 line-through text-sm">${window.ecommerce.formatPrice(product.originalPrice)}</span>` : ''}
                    ${product.offerLabel ? `<span class="bg-orange-500 text-white text-xs px-2 py-1 rounded ml-2">${product.offerLabel}</span>` : 
                    (discount > 0 ? `<span class="bg-red-100 text-red-600 text-xs px-2 py-1 rounded ml-2">-${discount}%</span>` : '')}
                </div>
                <div class="flex items-center gap-2 mt-2">
                    <div class="flex items-center">${stars}</div>
                    <span class="text-sm text-gray-600">${product.reviewCount || 0} orders</span>
                </div>
            </div>
            <div class="flex flex-col gap-2">
                <button onclick="window.ecommerce.addToCart('${product.id}')" class="w-32 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700">Add to Cart</button>
            </div>
        </div>
    `;
}

function applyFilters() {
    currentFilters.onlyOffers = false; // Reset Hot Offers mode if user clicks a category
    const categoryCheckboxes = document.querySelectorAll('input[type="checkbox"][value]');
    const selected = Array.from(categoryCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
    
    currentFilters.category = selected.length > 0 ? selected[0] : 'all';
    loadProducts();
}

function applySorting() {
    currentSort = document.getElementById('sort-select').value;
    if (window.ecommerce && window.ecommerce.sortProducts) {
        filteredProducts = window.ecommerce.sortProducts(filteredProducts, currentSort);
        renderProducts();
    }
}

function showLoading() {
    const el = document.getElementById('loading-state');
    if (el) el.classList.remove('hidden');
}

function hideLoading() {
    const el = document.getElementById('loading-state');
    if (el) el.classList.add('hidden');
}

function toggleCart() { return window.ecommerce.toggleCart(); }