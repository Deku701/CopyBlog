// Individual Blog Post Logic - Copy Devesh

document.addEventListener('DOMContentLoaded', () => {
    loadPost();
    initArticleTracking();
});

async function loadPost() {
    const urlParams = new URLSearchParams(window.location.search);
    const postId = urlParams.get('id');

    if (!postId) {
        window.location.href = 'index.html';
        return;
    }

    try {
        // Try fetching from Supabase
        const { data: post, error } = await supabase
            .from('posts')
            .select('*')
            .eq('id', postId)
            .single();

        if (error || !post) {
            // Check legacy local storage as backup during migration
            const localPosts = JSON.parse(localStorage.getItem('copy_devesh_posts') || '[]');
            const lPost = localPosts.find(p => p.id == postId);
            if (lPost) {
                renderPost(lPost);
                return;
            }
            
            // Final fallback to JSON
            const resp = await fetch('../backend/posts.json');
            const staticPosts = await resp.json();
            const sPost = staticPosts.find(p => p.id == postId);
            if (sPost) {
                renderPost(sPost);
                return;
            }

            window.location.href = 'index.html';
            return;
        }

        renderPost(post);
    } catch (err) {
        console.error('Post load error:', err);
        window.location.href = 'index.html';
    }
}

function renderPost(post) {
    try {
        // Redirect if is draft and user is not authenticated
        if (post.status === 'Draft' && !AuthService.isAuthenticated()) {
            window.location.href = 'index.html';
            return;
        }

        // Populate header
        document.getElementById('post-category').textContent = post.category;
        document.getElementById('post-title').textContent = post.title;
        document.getElementById('post-date').textContent = post.publish_date ? new Date(post.publish_date).toLocaleDateString() : (post.date || 'Today');
        document.getElementById('post-read-time').innerHTML = `<i class="far fa-clock"></i> ${post.readTime || '5 min'} read`;
        document.getElementById('post-image').src = post.image;
        document.title = `${post.title} | Copy Devesh`;

        // Inject content
        const articleBody = document.getElementById('article-body');
        const fullContent = post.full_content || post.fullContent;
        
        if (fullContent) {
            if (typeof fullContent === 'string') {
                // This is a user-created post or the rich content post
                articleBody.innerHTML = `
                    <p class="lead">${post.excerpt}</p>
                    ${fullContent}
                `;
            } else {
                // This is the special mock post (evolution of aero)
                articleBody.innerHTML = `
                    <p class="lead">${post.excerpt}</p>
                    
                    <h2>The Invisible Performance Barrier</h2>
                    <p>When you watch a race car fly down the main straight, you see glory. But engineers see a battle against the very air we breathe. In modern motorsports, aerodynamics is the single most important performance differentiator.</p>
                    
                    <div class="content-highlight">
                        "Downforce isn't just about sticking to the road; it's about defying the laws of gravity to carry speed where others can't."
                    </div>

                    <h2>The Anatomy of Aero</h2>
                    <p>There are three main components to a race car's aerodynamic package:</p>
                    <ul>
                        <li><strong>Front Wing:</strong> The first point of contact with the air. It manages the 'wake' and directs air toward the floor and sidepods.</li>
                        <li><strong>The Floor:</strong> Often invisible, the floor generates the majority of a car's downforce through Ground Effect.</li>
                        <li><strong>Rear Wing:</strong> Provides stability and helps balance the car.</li>
                    </ul>
                `;
            }
        } else {
            articleBody.innerHTML = `
                <p>${post.excerpt}</p>
                <p>The world of high-stakes racing is often misunderstood as a simple game of speed. In reality, it is an engineering chess match played at 200mph. Every millisecond gained on the track is the result of thousands of hours of simulation, testing, and sheer human endurance.</p>
                
                <h2>The Engineering Edge</h2>
                <p>Modern motorsports machines are the most advanced vehicles on the planet. From F1's hybrid power units to the sophisticated electronics of a MotoGP bike, the tech is years ahead of consumer vehicles.</p>
            `;
        }

        loadRelatedPosts(null, post.id); // Temporary: pass null for allPosts or fetch them
    } catch (err) {
        console.error('Render error:', err);
    }
}

async function loadRelatedPosts(allPosts, currentId) {
    const grid = document.getElementById('related-grid');
    if (!grid) return;

    if (!allPosts) {
        // Fetch them if not provided
        const { data: posts } = await supabase.from('posts').select('*').limit(4);
        allPosts = posts || [];
    }

    const related = allPosts.filter(p => p.id != currentId).slice(0, 3);
    if (related.length === 0) return;

    grid.innerHTML = related.map(post => `
        <article class="post-card" onclick="window.location.href='article.html?id=${post.id}'">
            <div class="post-image">
                <img src="${post.image}" alt="${post.title}">
            </div>
            <div class="post-info">
                <span class="post-category">${post.category}</span>
                <h3>${post.title}</h3>
            </div>
        </article>
    `).join('');
}

function initArticleTracking() {
    const progressBar = document.getElementById('reading-progress');
    const stickySub = document.getElementById('sticky-sub');

    window.addEventListener('scroll', () => {
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = (window.scrollY / scrollHeight) * 100;
        
        // Progress bar
        progressBar.style.width = scrollPercent + '%';

        // Sticky sub visibility (show after 500px)
        if (window.scrollY > 500) {
            stickySub.classList.add('visible');
        } else {
            stickySub.classList.remove('visible');
        }

        // Newsletter trigger (30% scroll)
        if (scrollPercent > 30 && !sessionStorage.getItem('post_cta_triggered')) {
            console.log('Conversion Hook: User highly engaged at 30% scroll');
            sessionStorage.setItem('post_cta_triggered', 'true');
        }
    });
}
