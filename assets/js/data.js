/**
 * Data Layer - Load, save, CRUD for opportunities
 * Reads from embedded data (window.__OPPORTUNITIES__) for offline file:// support
 * Falls back to fetch + localStorage
 */

const DataStore = (function() {
    let cache = null;
    let listeners = [];

    const STORAGE_KEY = 'scholarship_opportunities_v1';
    const JSON_URL = 'data/opportunities.json';

    function notify() {
        listeners.forEach(fn => fn(cache));
    }

    // Diary fields that belong to the user and must survive a data refresh.
    const USER_FIELDS = ['notes', 'personalNotes', 'applicationStatus', 'priority', 'interestLevel', 'mood',
        'tasks', 'documents', 'documentLinks', 'appliedAt', 'interviewDate', 'offerDate', 'rejectedAt', 'reminderDate'];

    function pickUserFields(opp) {
        const out = {};
        USER_FIELDS.forEach(f => { if (opp[f] !== undefined) out[f] = opp[f]; });
        return out;
    }

    function readStored() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && Array.isArray(parsed.opportunities) ? parsed : null;
        } catch (e) {
            console.warn('localStorage read failed:', e);
            return null;
        }
    }

    function loadFromEmbedded() {
        // Primary: embedded data from data-embedded.js (works on file://).
        // User state in localStorage wins over the embedded seed so notes and
        // added opportunities are not wiped on every reload.
        if (window.__OPPORTUNITIES__) {
            const embedded = window.__OPPORTUNITIES__;
            const stored = readStored();
            if (stored) {
                const byId = new Map();
                stored.opportunities.forEach(o => byId.set(o.id, o));
                (embedded.opportunities || []).forEach(o => {
                    const saved = byId.get(o.id);
                    if (!saved) { byId.set(o.id, o); return; }
                    const savedAt = saved.updatedAt || '';
                    const seedAt = o.updatedAt || '';
                    if (savedAt && savedAt >= seedAt) return; // user copy is newer: keep it
                    // Seed is newer: refresh source fields, keep the user's diary.
                    byId.set(o.id, { ...o, ...pickUserFields(saved) });
                });
                cache = { ...embedded, lastUpdated: new Date().toISOString(), opportunities: [...byId.values()] };
            } else {
                cache = embedded;
            }
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
            } catch (e) {}
            notify();
            return Promise.resolve(cache);
        }
        return Promise.reject(new Error('No embedded data'));
    }

    function loadFromFile() {
        return fetch(JSON_URL)
            .then(r => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.json();
            })
            .then(data => {
                cache = data;
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
                } catch (e) {}
                notify();
                return data;
            })
            .catch(err => {
                console.warn('Failed to load from file, trying localStorage:', err);
                return loadFromStorage();
            });
    }

    function loadFromStorage() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                cache = JSON.parse(stored);
                notify();
                return Promise.resolve(cache);
            }
        } catch (e) {
            console.error('localStorage parse error:', e);
        }
        // Fallback empty structure
        cache = { version: '1.0', lastUpdated: new Date().toISOString(), opportunities: [] };
        notify();
        return Promise.resolve(cache);
    }

    function saveToStorage() {
        if (!cache) return Promise.resolve();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
            return Promise.resolve();
        } catch (e) {
            console.error('Failed to save to localStorage:', e);
            return Promise.reject(e);
        }
    }

    // Public API
    return {
        init() {
            // Try embedded first (works offline), then file, then storage
            return loadFromEmbedded()
                .catch(() => loadFromFile())
                .catch(() => loadFromStorage());
        },

        onChange(fn) {
            listeners.push(fn);
            if (cache) fn(cache);
            return () => { listeners = listeners.filter(f => f !== fn); };
        },

        getAll() {
            return cache?.opportunities || [];
        },

        getById(id) {
            return cache?.opportunities?.find(o => o.id === id) || null;
        },

        getBySlug(slug) {
            return cache?.opportunities?.find(o => o.slug === slug) || null;
        },

        create(opportunity) {
            if (!cache) return Promise.reject(new Error('Not initialized'));
            if (!opportunity.id) {
                opportunity.id = opportunity.slug || slugify(opportunity.title);
            }
            if (!opportunity.slug) {
                opportunity.slug = slugify(opportunity.title);
            }
            opportunity.createdAt = opportunity.createdAt || new Date().toISOString();
            opportunity.updatedAt = new Date().toISOString();
            // Diary fields (optional, personal)
            opportunity.applicationStatus = opportunity.applicationStatus || 'saved';
            opportunity.priority = opportunity.priority || 'medium';
            opportunity.interestLevel = opportunity.interestLevel || 'medium';
            opportunity.personalNotes = opportunity.personalNotes || '';
            opportunity.appliedAt = opportunity.appliedAt || null;
            opportunity.interviewDate = opportunity.interviewDate || null;
            opportunity.offerDate = opportunity.offerDate || null;
            opportunity.rejectedAt = opportunity.rejectedAt || null;
            opportunity.documentLinks = opportunity.documentLinks || [];
            opportunity.reminderDate = opportunity.reminderDate || null;
            opportunity.mood = opportunity.mood || 'neutral';
            cache.opportunities.unshift(opportunity);
            cache.lastUpdated = new Date().toISOString();
            return saveToStorage().then(() => { notify(); return opportunity; });
        },

        update(id, updates) {
            if (!cache) return Promise.reject(new Error('Not initialized'));
            const idx = cache.opportunities.findIndex(o => o.id === id);
            if (idx === -1) return Promise.reject(new Error('Not found'));
            cache.opportunities[idx] = { ...cache.opportunities[idx], ...updates, updatedAt: new Date().toISOString() };
            cache.lastUpdated = new Date().toISOString();
            return saveToStorage().then(() => { notify(); return cache.opportunities[idx]; });
        },

        delete(id) {
            if (!cache) return Promise.reject(new Error('Not initialized'));
            cache.opportunities = cache.opportunities.filter(o => o.id !== id);
            cache.lastUpdated = new Date().toISOString();
            return saveToStorage().then(() => { notify(); });
        },

        // Filter helpers
        filter(filters) {
            let ops = this.getAll();
            if (filters.countries?.length) {
                ops = ops.filter(o => filters.countries.includes(o.country));
            }
            if (filters.fundingMin !== undefined) {
                ops = ops.filter(o => o.fundingPercent >= filters.fundingMin);
            }
            if (filters.levels?.length) {
                ops = ops.filter(o => filters.levels.includes(o.level));
            }
            if (filters.deadlineFrom) {
                ops = ops.filter(o => o.deadline && o.deadline >= filters.deadlineFrom);
            }
            if (filters.deadlineTo) {
                ops = ops.filter(o => o.deadline && o.deadline <= filters.deadlineTo);
            }
            if (filters.tags?.length) {
                ops = ops.filter(o => filters.tags.some(t => o.tags?.includes(t)));
            }
            if (filters.search) {
                const s = filters.search.toLowerCase();
                ops = ops.filter(o => 
                    o.provider.toLowerCase().includes(s) ||
                    o.title.toLowerCase().includes(s) ||
                    (o.summary || '').toLowerCase().includes(s) ||
                    o.country.toLowerCase().includes(s) ||
                    (o.eligibility || '').toLowerCase().includes(s)
                );
            }
            return ops;
        },

        sort(ops, field, asc = true) {
            return [...ops].sort((a, b) => {
                let av = a[field], bv = b[field];
                if (av === undefined || av === null) return 1;
                if (bv === undefined || bv === null) return -1;
                if (typeof av === 'string') av = av.toLowerCase();
                if (typeof bv === 'string') bv = bv.toLowerCase();
                if (av < bv) return asc ? -1 : 1;
                if (av > bv) return asc ? 1 : -1;
                return 0;
            });
        },

        // Get unique values for filter dropdowns
        getUniqueCountries() {
            return [...new Set(this.getAll().map(o => o.country).filter(Boolean))].sort();
        },
        getUniqueLevels() {
            return [...new Set(this.getAll().map(o => o.level).filter(Boolean))].sort();
        },
        getUniqueTags() {
            const tags = new Set();
            this.getAll().forEach(o => o.tags?.forEach(t => tags.add(t)));
            return [...tags].sort();
        },
        getUniqueUniversities() {
            const unis = new Set();
            this.getAll().forEach(o => o.universities?.forEach(u => unis.add(u)));
            return [...unis].sort();
        },

        // Export
        exportJSON() {
            return JSON.stringify(cache, null, 2);
        },
        exportCSV() {
            const ops = this.getAll();
            if (!ops.length) return '';
            const headers = ['id','provider','title','country','level','fundingPercent','deadline','deadlineHuman','url'];
            const rows = ops.map(o => headers.map(h => {
                let v = o[h];
                if (Array.isArray(v)) v = v.join('; ');
                return `"${String(v || '').replace(/"/g, '""')}"`;
            }).join(','));
            return [headers.join(','), ...rows].join('\n');
        },

        // Import
        importJSON(jsonStr) {
            try {
                const parsed = JSON.parse(jsonStr);
                if (parsed.opportunities) {
                    cache = parsed;
                    return saveToStorage().then(() => { notify(); return true; });
                }
                return Promise.reject(new Error('Invalid format'));
            } catch (e) {
                return Promise.reject(e);
            }
        }
    };
})();

// Simple slugify helper
function slugify(text) {
    return String(text || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// Make available globally
window.DataStore = DataStore;
window.slugify = slugify;