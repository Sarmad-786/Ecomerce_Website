// admin.js 

// Restriction Logic: Only allow a specific admin email
firebase.auth().onAuthStateChanged(user => {
    const ADMIN_EMAIL = "muhammadsarmadchughtai098@gmail.com"; 
    
    if (!user) {
        alert("Access Denied: Please login first.");
        window.location.href = "login.html";
    } else if (user.email !== ADMIN_EMAIL) {
        alert("Access Denied: Admin privileges required.");
        window.location.href = "index.html";
    }
});

// Add Product Logic
async function addProduct(event) {
    event.preventDefault();
    const btn = document.getElementById('add-product-btn');
    
    const newProduct = {
        name: document.getElementById('name').value,
        price: parseFloat(document.getElementById('price').value),
        description: document.getElementById('description').value,
        category: document.getElementById('category').value,
        imageUrl: document.getElementById('imageUrl').value,
        inStock: true,
        rating: 5,
        reviewCount: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp() 
    };

    try {
        btn.disabled = true;
        btn.textContent = "Saving...";
        await db.collection('products').add(newProduct);
        window.ecommerce.showToast('Product added successfully!', 'success');
        event.target.reset(); 
    } catch (error) {
        window.ecommerce.showToast('Failed to save: ' + error.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = "Save Product to Database";
    }
}