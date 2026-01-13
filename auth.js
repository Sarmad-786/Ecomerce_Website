// auth.js - MST SHOP Authentication

const ADMIN_EMAIL = "muhammadsarmadchughtai098@gmail.com";

// Professional Message Handler for Login Page
function showAuthMessage(message, isError = true) {
    const msgBox = document.getElementById('auth-message');
    if (!msgBox) return;
    
    msgBox.textContent = message;
    msgBox.classList.remove('hidden', 'bg-red-50', 'text-red-600', 'border-red-100', 'bg-green-50', 'text-green-600', 'border-green-100');
    
    if (isError) {
        msgBox.classList.add('bg-red-50', 'text-red-600', 'border-red-100');
    } else {
        msgBox.classList.add('bg-green-50', 'text-green-600', 'border-green-100');
    }
    msgBox.classList.remove('hidden');
}

// Login Logic with Detailed Error Handling
async function handleLogIn(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        await firebase.auth().signInWithEmailAndPassword(email, password);
        showAuthMessage("Success! Access granted. Loading MST SHOP...", false);
        
        setTimeout(() => {
            window.location.href = "index.html";
        }, 1500);
    } catch (error) {
        console.error("Auth Error:", error.code);
        switch (error.code) {
            case 'auth/wrong-password':
                showAuthMessage("Wrong password! Please check and try again.");
                break;
            case 'auth/user-not-found':
                showAuthMessage("No MST SHOP account found for this email.");
                break;
            default:
                showAuthMessage(error.message);
        }
    }
}

// MAIN AUTH LISTENER - Manages UI visibility based on login status
firebase.auth().onAuthStateChanged(user => {
    const userBtn = document.getElementById('user-action-btn');
    const sellBtn = document.getElementById('sell-btn');
    const loginPromo = document.getElementById('login-promo-box'); 
    const adminFab = document.getElementById('floating-add-btn'); 

    if (user) {
        // --- LOGGED IN STATE ---
        if (userBtn) {
            userBtn.innerHTML = `<i class="fas fa-sign-out-alt"></i>`;
            userBtn.title = "Logout " + user.email;
            userBtn.onclick = () => firebase.auth().signOut().then(() => window.location.href = "index.html");
        }

        // HIDE THE "JOIN NOW / LOG IN" PROMO BOX
        if (loginPromo) {
            loginPromo.classList.add('hidden');
        }

        // Show "Sell on MSC Shop.pk"
        if (sellBtn) {
            sellBtn.classList.remove('hidden');
        }

        // Admin check for Edit/Delete icons
        if (user.email === ADMIN_EMAIL) {
            if (adminFab) adminFab.classList.remove('hidden');
            if (typeof renderAllSections === 'function') {
                renderAllSections(); 
            }
        }
    } else {
        // --- LOGGED OUT STATE ---
        if (userBtn) {
            userBtn.innerHTML = `<i class="fas fa-user"></i>`;
            userBtn.onclick = () => window.location.href = 'login.html';
        }
        
        // Show promo box if logged out
        if (loginPromo) {
            loginPromo.classList.remove('hidden');
        }

        if (sellBtn) sellBtn.classList.add('hidden');
        if (adminFab) adminFab.classList.add('hidden');
    }
});