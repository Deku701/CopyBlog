// Motorsports Blog Logic - Copy Devesh

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    loadFeaturedPosts();
    initNewsletter();
    initScrollEffects();
}

// 1. Load Featured Posts from JSON
async function loadFeaturedPosts() {
    const postsGrid = document.getElementById('posts-grid');
    if (!postsGrid) return;

    try {
        // Fetch posts from Supabase (Real Backend)
        const { data: posts, error } = await supabase
            .from('posts')
            .select('*')
            .eq('status', 'Published')
            .order('publish_date', { ascending: false });

        if (error) throw error;

        // Fallback to static posts if DB is empty
        let allPosts = posts || [];
        if (allPosts.length === 0) {
            const resp = await fetch('../backend/posts.json');
            allPosts = await resp.json();
        }

        postsGrid.innerHTML = allPosts.map(post => `
            <article class="post-card" onclick="window.location.href='article.html?id=${post.id}'">
                <div class="post-image">
                    <img src="${post.image}" alt="${post.title}" loading="lazy">
                </div>
                <div class="post-info">
                    <span class="post-category">${post.category}</span>
                    <h3>${post.title}</h3>
                    <div class="post-meta">
                        <span><i class="far fa-clock"></i> ${post.readTime}</span>
                        <span>By ${post.author}</span>
                    </div>
                </div>
            </article>
        `).join('');
    } catch (error) {
        console.error('Error loading posts:', error);
        postsGrid.innerHTML = '<p class="error">Failed to load latest insights. Please refresh.</p>';
    }
}

// 2. Newsletter Capture System
function initNewsletter() {
    const form = document.getElementById('subscribe-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = form.querySelector('input').value;
        
        // Simulation of newsletter signup
        form.innerHTML = `
            <div class="success-message">
                <h3>Welcome to the Inner Circle!</h3>
                <p>Check your inbox for your first insider breakdown.</p>
            </div>
        `;
        
        console.log('New subscriber:', email);
        // Track conversion in localStorage for Admin Dashboard
        trackConversion('newsletter_signup');
    });
}

// 3. Behavioral Tracking (Simple Simulation)
function trackConversion(type) {
    let stats = JSON.parse(localStorage.getItem('copy_devesh_stats') || '{"newsletter": 0, "clicks": 0}');
    if (type === 'newsletter_signup') stats.newsletter++;
    if (type === 'cta_click') stats.clicks++;
    localStorage.setItem('copy_devesh_stats', JSON.stringify(stats));
}

// 4. Scroll Effects & Sticky Elements
function initScrollEffects() {
    const nav = document.querySelector('nav');
    
    window.addEventListener('scroll', () => {
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = (window.scrollY / scrollHeight) * 100;

        // Progress bar
        const progressBar = document.getElementById('reading-progress');
        if (progressBar) progressBar.style.width = scrollPercent + '%';

        // Sticky nav class
        if (window.scrollY > 50) {
            nav.classList.add('nav-scrolled');
        } else {
            nav.classList.remove('nav-scrolled');
        }

        // Scroll Depth CTA (logic placeholder)
        checkScrollDepth();
    });
}

function checkScrollDepth() {
    const scrollPercent = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
    
    // Trigger something at 30% scroll depth
    if (scrollPercent > 30 && !sessionStorage.getItem('scroll_cta_triggered')) {
        console.log('User reached 30% - Show Inline CTA or Sticky Button');
        sessionStorage.setItem('scroll_cta_triggered', 'true');
    }
}

// 5. Exit Intent Popup
function initExitIntent() {
    const popup = document.getElementById('exit-popup');
    if (!popup) return;

    const closeBtn = popup.querySelector('.close-popup');

    const handleMouseOut = (e) => {
        if (e.clientY <= 0 && !sessionStorage.getItem('exit_popup_shown')) {
            popup.style.display = 'flex';
            sessionStorage.setItem('exit_popup_shown', 'true');
        }
    };

    document.addEventListener('mouseleave', handleMouseOut);

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            popup.style.display = 'none';
        });
    }

    // Close on background click
    popup.addEventListener('click', (e) => {
        if (e.target === popup) popup.style.display = 'none';
    });
}

// Initialize on load
initExitIntent();

// 6. Newsletter Subscription Capture
const subscribeForm = document.getElementById('subscribe-form');
if (subscribeForm) {
    subscribeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = subscribeForm.querySelector('input[type="email"]').value;
        const name = email.split('@')[0];
        const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
        
        // Sync to Supabase
        const { error } = await supabase
            .from('subscribers')
            .upsert([{ 
                email: email, 
                name: formattedName,
                category: 'Newsletter'
            }], { onConflict: 'email' });

        if (!error) {
            alert('Welcome to the inner circle! You will receive our next breakdown soon.');
            subscribeForm.reset();
        } else {
            console.error('Subscription error:', error);
            alert('Something went wrong. Please try again or contact support.');
        }
    });
}
