// Behavioral Tracker - Copy Devesh V2
const Tracker = {
    stats: {
        pageVisits: 0,
        dwellTime: 0,
        maxScroll: 0,
        clicks: 0,
        startTime: Date.now()
    },

    init() {
        this.trackVisit();
        this.trackScroll();
        this.trackClicks();
        this.startDwellTracking();
        
        // Save stats periodically or on exit
        window.addEventListener('beforeunload', () => this.saveToLocal());
    },

    async trackVisit() {
        const page = window.location.pathname.split('/').pop() || 'index.html';
        
        await supabase.from('analytics').insert([{
            event_type: 'visit',
            page_url: page,
            metadata: { user_agent: navigator.userAgent }
        }]);
    },

    trackScroll() {
        let maxSent = 0;
        window.addEventListener('scroll', () => {
            const scrollPercent = Math.round((window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100);
            
            // Only sync to cloud at major milestones (25%, 50%, 75%, 100%) to save on requests
            if (scrollPercent >= maxSent + 25) {
                maxSent = Math.floor(scrollPercent / 25) * 25;
                this.syncEvent('scroll', { depth: maxSent });
            }
        });
    },

    trackClicks() {
        document.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') {
                this.syncEvent('click', { 
                    element: e.target.innerText || e.target.id || 'button',
                    tag: e.target.tagName 
                });
            }
        });
    },

    async syncEvent(type, metadata) {
        const page = window.location.pathname.split('/').pop() || 'index.html';
        await supabase.from('analytics').insert([{
            event_type: type,
            page_url: page,
            metadata: metadata
        }]);
    },

    startDwellTracking() {
        // Simple implementation: track if they stay > 30s
        setTimeout(() => {
            this.syncEvent('dwell', { seconds: 30 });
        }, 30000);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.supabase) Tracker.init();
});
