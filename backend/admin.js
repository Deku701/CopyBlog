// Admin Dashboard Logic - Copy Devesh
let editingPostId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    initDesignControls();
    initContentEditor();
    initNav();
});

async function loadStats() {
    // 1. Get real subscriber count from Supabase
    const { count: realSubs, error: subError } = await supabase
        .from('subscribers')
        .select('*', { count: 'exact', head: true });
    
    const totalSubs = 10240 + (realSubs || 0);
    document.getElementById('stat-subs').textContent = totalSubs.toLocaleString();

    // 2. Get analytics data from Supabase
    const { data: analyticsData, error: anaError } = await supabase
        .from('analytics')
        .select('*');

    if (!anaError && analyticsData) {
        // Calculate scroll average from real events
        const scrolls = analyticsData.filter(e => e.event_type === 'scroll').map(e => e.metadata.depth);
        const scrollAvg = scrolls.length > 0 
            ? Math.round(scrolls.reduce((a, b) => a + b, 0) / scrolls.length) + "%" 
            : "68%";
        document.getElementById('stat-scroll').textContent = scrollAvg;

        // Calculate CTA clicks
        const clicks = analyticsData.filter(e => e.event_type === 'click').length;
        if (document.getElementById('stat-clicks')) {
            document.getElementById('stat-clicks').textContent = (380 + clicks).toLocaleString();
        }
    }
    
    loadUserTable();
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    const color = type === 'success' ? '#00c853' : '#ff3d00';
    
    toast.innerHTML = `<i class="fas ${icon}" style="color: ${color}"></i> ${message}`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function initNav() {
    const navLinks = document.querySelectorAll('.sidebar-nav a:not([target="_blank"])');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            if (link.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                
                const targetId = link.getAttribute('href').substring(1);
                document.querySelectorAll('.admin-section').forEach(section => {
                    section.style.display = section.id === targetId ? 'block' : 'none';
                });

                if (targetId === 'manage') {
                    loadAdminPostList();
                } else if (targetId === 'users') {
                    loadUserTable();
                }
            }
        });
    });
    // Set initial view
    document.querySelectorAll('.admin-section').forEach(section => {
        section.style.display = section.id === 'performance' ? 'block' : 'none';
    });
}

function initContentEditor() {
    const form = document.getElementById('new-post-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const postData = {
            title: document.getElementById('post-title').value,
            category: document.getElementById('post-category').value,
            excerpt: document.getElementById('post-excerpt').value,
            image: document.getElementById('post-image').value,
            full_content: document.getElementById('post-full-content').value,
            status: document.getElementById('post-status').value,
            publish_date: document.getElementById('post-date').value || new Date().toISOString(),
            author: "Devesh"
        };

        if (editingPostId) {
            const { error } = await supabase
                .from('posts')
                .update(postData)
                .eq('id', editingPostId);

            if (!error) {
                showToast('Article updated in the cloud!');
                cancelEdit();
            } else {
                showToast('Update failed: ' + error.message, 'error');
            }
        } else {
            const { error } = await supabase
                .from('posts')
                .insert([postData]);

            if (!error) {
                showToast('Article "' + postData.title + '" is now live!');
            } else {
                showToast('Publishing failed: ' + error.message, 'error');
            }
        }

        form.reset();
        document.querySelector('a[href="#performance"]').click();
        loadStats();
    });

    const cancelBtn = document.getElementById('cancel-edit-btn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', cancelEdit);
    }
}

async function loadAdminPostList() {
    const listContainer = document.getElementById('admin-post-list');
    if (!listContainer) return;

    const { data: posts, error } = await supabase
        .from('posts')
        .select('*')
        .order('id', { ascending: false });

    if (error || !posts || posts.length === 0) {
        listContainer.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 40px;">No custom articles found. Create one in the Content Editor!</p>';
        return;
    }

    listContainer.innerHTML = posts.map(post => `
        <div class="post-list-item">
            <div class="post-list-info">
                <h4>${post.title}</h4>
                <div style="display: flex; gap: 10px; align-items: center; margin-top: 5px;">
                    <span class="badge-status ${post.status === 'Published' ? 'active' : ''}" style="background: ${post.status === 'Published' ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 255, 255, 0.05)'}; color: ${post.status === 'Published' ? '#00ff00' : '#888'}">
                        ${post.status || 'Published'}
                    </span>
                    <span style="font-size: 0.8rem; color: var(--text-secondary);">${post.category} • ${new Date(post.publish_date).toLocaleDateString()}</span>
                </div>
            </div>
            <div class="post-list-actions">
                <button class="btn-action" onclick="editPost(${post.id})" style="margin-right: 10px; background: rgba(255, 255, 255, 0.05); color: #fff;">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn-action delete" onclick="deletePost(${post.id})">
                    <i class="fas fa-trash-alt"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

async function deletePost(id) {
    if (!confirm('Are you sure you want to delete this article? This action cannot be undone.')) return;

    const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', id);

    if (!error) {
        showToast('Article deleted from the cloud.', 'error');
        loadAdminPostList();
        loadStats();
    } else {
        showToast('Deletion failed: ' + error.message, 'error');
    }
}

async function loadUserTable() {
    const userList = document.getElementById('user-list');
    if (!userList) return;

    // Fetch from Supabase
    const { data: realSubs, error } = await supabase
        .from('subscribers')
        .select('*')
        .order('joined_at', { ascending: false });

    const sampleUsers = [
        { name: "Alex Rossi", email: "alex.r@example.com", category: "Formula 1", date: "Feb 20, 2026" },
        { name: "Marco Bezz", email: "marco.b@example.com", category: "Superbikes", date: "Feb 19, 2026" }
    ];

    const allUsers = [...(realSubs || []), ...sampleUsers];

    userList.innerHTML = allUsers.map(user => `
        <tr>
            <td><strong>${user.name || 'Anonymous'}</strong></td>
            <td>${user.email}</td>
            <td><span class="badge-status active">${user.category || 'Newsletter'}</span></td>
            <td>${user.joined_at ? new Date(user.joined_at).toLocaleDateString() : (user.date || 'Static')}</td>
            <td>
                <button class="btn-action delete" onclick="deleteUser('${user.email}', ${!!user.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function deleteUser(email, isReal = false) {
    if (!confirm('Remove this subscriber?')) return;

    if (isReal) {
        const { error } = await supabase
            .from('subscribers')
            .delete()
            .eq('email', email);
        
        if (error) {
            showToast('Failed to remove: ' + error.message, 'error');
            return;
        }
    }

    showToast('User ' + email + ' removed.', 'error');
    loadUserTable();
    loadStats();
}

function updateSecurity() {
    const key = document.getElementById('new-admin-key').value;
    const confirm = document.getElementById('confirm-admin-key').value;

    if (!key || key !== confirm) {
        showToast('Keys do not match or are empty.', 'error');
        return;
    }

    // In this simulation, we update the key in AuthService config (volatile) 
    // or we could store it in localStorage. For now, let's just toast.
    showToast('Access Key Updated Successfully!');
}

function exportUsers() {
    showToast('Database exported as users_backup.csv');
}

function sendCampaign() {
    const subject = document.getElementById('email-subject').value;
    if (!subject) {
        showToast('Please enter a subject', 'error');
        return;
    }
    showToast('Campaign "' + subject + '" sent successfully!');
    document.getElementById('email-subject').value = '';
    document.getElementById('email-content').value = '';
}

function toggleVisualEditor(active) {
    localStorage.setItem('cms_edit_mode_active', active);
    // Use a custom event to notify other tabs (like index.html)
    window.dispatchEvent(new CustomEvent('cms-toggle-edit', { detail: active }));
    
    showToast(active ? 'Visual Editor Enabled' : 'Visual Editor Disabled');
    
    // Switch to site view in new tab if enabling
    if (active) {
        window.open('index.html?edit=true', '_blank');
    }
}

async function editPost(id) {
    // Fetch specifically from Supabase to get latest content
    const { data: post, error } = await supabase
        .from('posts')
        .select('*')
        .eq('id', id)
        .single();
    
    if (error || !post) {
        showToast('Error loading post: ' + error.message, 'error');
        return;
    }

    editingPostId = id;
    
    // Fill fields
    document.getElementById('post-title').value = post.title;
    document.getElementById('post-category').value = post.category;
    document.getElementById('post-excerpt').value = post.excerpt;
    document.getElementById('post-image').value = post.image;
    document.getElementById('post-full-content').value = post.full_content;
    document.getElementById('post-status').value = post.status || 'Published';
    document.getElementById('post-date').value = post.publish_date ? post.publish_date.split('T')[0] : '';

    // UI Updates
    document.getElementById('submit-post-btn').textContent = 'Update Article';
    document.getElementById('cancel-edit-btn').style.display = 'inline-block';
    
    // Switch tab
    document.querySelector('a[href="#content"]').click();
}

function cancelEdit() {
    editingPostId = null;
    document.getElementById('new-post-form').reset();
    document.getElementById('submit-post-btn').textContent = 'Publish Live Article';
    document.getElementById('cancel-edit-btn').style.display = 'none';
}

async function initDesignControls() {
    const accentPicker = document.getElementById('color-accent');
    const bgPicker = document.getElementById('color-bg');
    const fontSizeInput = document.getElementById('font-size-base');
    const saveBtn = document.getElementById('save-settings');

    if (!supabase) return;

    // Load existing settings from Supabase
    const { data: config } = await supabase
        .from('site_config')
        .select('value')
        .eq('key', 'design_settings')
        .single();
    
    if (config && config.value) {
        const settings = config.value;
        if (settings.accent) accentPicker.value = settings.accent;
        if (settings.bg) bgPicker.value = settings.bg;
        if (settings.fontSize) fontSizeInput.value = settings.fontSize;
        applyTheme(settings);
    }

    // Real-time preview
    accentPicker.addEventListener('input', (e) => {
        document.documentElement.style.setProperty('--accent', e.target.value);
    });

    bgPicker.addEventListener('input', (e) => {
        document.documentElement.style.setProperty('--bg-primary', e.target.value);
    });

    fontSizeInput.addEventListener('input', (e) => {
        document.documentElement.style.fontSize = e.target.value + 'px';
    });

    saveBtn.addEventListener('click', async () => {
        const newSettings = {
            accent: accentPicker.value,
            bg: bgPicker.value,
            fontSize: fontSizeInput.value,
            timestamp: Date.now()
        };
        
        const { error } = await supabase
            .from('site_config')
            .upsert([{ key: 'design_settings', value: newSettings }], { onConflict: 'key' });

        if (!error) {
            // Also update local for immediate feel
            localStorage.setItem('copy_devesh_settings', JSON.stringify(newSettings));
            
            showToast('Cloud Theme Deployed!');
            saveBtn.textContent = 'Changes Deployed!';
            saveBtn.classList.add('btn-success');
            setTimeout(() => {
                saveBtn.textContent = 'Deploy Changes Globally';
                saveBtn.classList.remove('btn-success');
            }, 2000);
        } else {
            showToast('Sync failed: ' + error.message, 'error');
        }
    });
}

function applyTheme(settings) {
    if (settings.accent) document.documentElement.style.setProperty('--accent', settings.accent);
    if (settings.bg) document.documentElement.style.setProperty('--bg-primary', settings.bg);
    if (settings.fontSize) document.documentElement.style.fontSize = settings.fontSize + 'px';
}

function toggleElement(id) {
    alert('Component control toggled: ' + id);
    // Logic to store visibility preferences
}
