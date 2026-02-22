// Authentication Service - Copy Devesh V2
const AuthService = {
    // In a real app, this would be a hash or handled by a server.
    // For this portable CMS, we'll use a fixed key that can be changed in settings later.
    config: {
        adminKey: 'Devesh@2005', // Initial default password
        sessionDuration: 3600000 // 1 hour in ms
    },

    login(password) {
        if (password === this.config.adminKey) {
            const token = {
                val: btoa('devesh_' + Date.now()), // Simple mock token
                expiry: Date.now() + this.config.sessionDuration
            };
            localStorage.setItem('copy_devesh_auth', JSON.stringify(token));
            return true;
        }
        return false;
    },

    logout() {
        localStorage.removeItem('copy_devesh_auth');
        window.location.href = 'login.html';
    },

    isAuthenticated() {
        const auth = localStorage.getItem('copy_devesh_auth');
        if (!auth) return false;

        const token = JSON.parse(auth);
        if (Date.now() > token.expiry) {
            localStorage.removeItem('copy_devesh_auth');
            return false;
        }
        return true;
    },

    checkAuth() {
        if (!this.isAuthenticated()) {
            // Check if we are already on login page to avoid infinite loop
            if (!window.location.pathname.includes('login.html')) {
                window.location.href = 'login.html';
            }
        }
    }
};

// Check auth immediately if this script is loaded on a protected page
if (!window.location.pathname.includes('login.html')) {
    AuthService.checkAuth();
}
