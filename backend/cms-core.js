// No-Code Visual Editor Engine - Copy Devesh V2
const CMS = {
    config: {
        editMode: false,
        storageKey: 'copy_devesh_site_config'
    },

    // Default site configuration (used if DB is empty)
    defaults: {
        hero: {
            badge: "The Insider Newsletter",
            title: "Master the Track <br>With <span class=\"highlight\">Copy Devesh</span>",
            subtitle: "Exclusive race breakdowns, engineering insights, and the latest news from the world of elite motorsports.",
            cta1: "Join the Inner Circle",
            cta2: "Read Latest Articles"
        },
        newsletter: {
            title: "Get Ahead of the Pack",
            subtitle: "Join 10,000+ motorsport enthusiasts receiving weekly insider content that you won't find anywhere else."
        },
        branding: {
            name: "COPY DEVESH"
        }
    },

    async init() {
        // Check for ?edit=true in URL to auto-enable editor (handy for Admin redirect)
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('edit') === 'true') {
            this.config.editMode = true;
        }

        await this.loadConfig();
        this.render();
        
        if (this.config.editMode) {
            this.toggleEditable(true);
        }

        // Listen for internal "Edit Mode" toggle signal
        window.addEventListener('cms-toggle-edit', (e) => {
            this.config.editMode = e.detail;
            this.toggleEditable(e.detail);
        });
    },

    async loadConfig() {
        try {
            const { data, error } = await supabase
                .from('site_config')
                .select('value')
                .eq('key', 'main_config')
                .single();

            if (data && data.value) {
                this.siteData = data.value;
            } else {
                this.siteData = this.defaults;
                // If no config, let's create it
                await this.saveConfig(true);
            }
        } catch (err) {
            console.error('CMS Load Error:', err);
            this.siteData = this.defaults;
        }
    },

    async saveConfig(isInitial = false) {
        try {
            const { error } = await supabase
                .from('site_config')
                .upsert([
                    { key: 'main_config', value: this.siteData }
                ], { onConflict: 'key' });

            if (error) throw error;
            if (!isInitial && window.showToast) window.showToast('Design saved to Cloud');
        } catch (err) {
            console.error('CMS Save Error:', err);
        }
    },

    render() {
        // Hero Section
        this.updateText('[data-cms="hero-badge"]', this.siteData.hero.badge);
        this.updateText('[data-cms="hero-title"]', this.siteData.hero.title, true);
        this.updateText('[data-cms="hero-subtitle"]', this.siteData.hero.subtitle);
        this.updateText('[data-cms="hero-cta1"]', this.siteData.hero.cta1);
        this.updateText('[data-cms="hero-cta2"]', this.siteData.hero.cta2);

        // Newsletter Section
        this.updateText('[data-cms="signup-title"]', this.siteData.newsletter.title);
        this.updateText('[data-cms="signup-subtitle"]', this.siteData.newsletter.subtitle);

        // Global Branding
        document.querySelectorAll('[data-cms="brand-name"]').forEach(el => {
            el.textContent = this.siteData.branding.name;
        });
    },

    updateText(selector, text, isHTML = false) {
        const el = document.querySelector(selector);
        if (el) {
            if (isHTML) el.innerHTML = text;
            else el.textContent = text;
        }
    },

    toggleEditable(active) {
        const elements = document.querySelectorAll('[data-cms]');
        elements.forEach(el => {
            if (active) {
                el.setAttribute('contenteditable', 'true');
                el.style.outline = '2px dashed var(--accent)';
                el.style.outlineOffset = '4px';
                el.style.cursor = 'text';

                // Listen for changes
                el.onblur = async () => {
                    this.updateData(el.dataset.cms, el.innerHTML);
                    await this.saveConfig();
                };
            } else {
                el.removeAttribute('contenteditable');
                el.style.outline = 'none';
                el.style.cursor = 'default';
            }
        });
    },

    updateData(key, value) {
        if (key.startsWith('hero-')) {
            const field = key.split('-')[1];
            this.siteData.hero[field] = value;
        } else if (key.startsWith('signup-')) {
            const field = key.split('-')[1];
            this.siteData.newsletter[field] = value;
        } else if (key === 'brand-name') {
            this.siteData.branding.name = value;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.supabase) CMS.init();
});
