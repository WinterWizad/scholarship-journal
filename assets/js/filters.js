/**
 * Filters & Search Logic
 */

const Filters = (function() {
    let state = {
        countries: [],
        fundingMin: 0,
        levels: [],
        deadlineFrom: '',
        deadlineTo: '',
        tags: [],
        search: '',
        sortBy: 'deadline',
        sortAsc: true,
        viewMode: 'cards' // 'cards' | 'table'
    };

    const listeners = [];

    function notify() {
        listeners.forEach(fn => fn(state));
    }

    function getState() {
        return { ...state };
    }

    function setState(partial) {
        state = { ...state, ...partial };
        // Save to URL hash
        saveToURL();
        notify();
        return state;
    }

    function reset() {
        state = {
            countries: [],
            fundingMin: 0,
            levels: [],
            deadlineFrom: '',
            deadlineTo: '',
            tags: [],
            search: '',
            sortBy: 'deadline',
            sortAsc: true,
            viewMode: 'cards'
        };
        saveToURL();
        notify();
    }

    // URL sync for shareable filter links (kept inside the current route)
    function saveToURL() {
        const params = new URLSearchParams();
        if (state.countries.length) params.set('countries', state.countries.join(','));
        if (state.fundingMin > 0) params.set('funding', state.fundingMin);
        if (state.levels.length) params.set('levels', state.levels.join(','));
        if (state.deadlineFrom) params.set('from', state.deadlineFrom);
        if (state.deadlineTo) params.set('to', state.deadlineTo);
        if (state.tags.length) params.set('tags', state.tags.join(','));
        if (state.search) params.set('q', state.search);
        if (state.sortBy !== 'deadline') params.set('sort', state.sortBy);
        if (!state.sortAsc) params.set('order', 'desc');
        if (state.viewMode !== 'cards') params.set('view', state.viewMode);
        const qs = params.toString();
        const current = window.location.hash.slice(1) || '/';
        const path = current.split('?')[0] || '/';
        const hash = path + (qs ? '?' + qs : '');
        if (window.location.hash !== '#' + hash) {
            window.history.replaceState(null, '', '#' + hash);
        }
    }

    function loadFromURL() {
        const raw = window.location.hash.slice(1);
        const qIndex = raw.indexOf('?');
        if (qIndex === -1) return;
        const params = new URLSearchParams(raw.slice(qIndex + 1));
        const updates = {};
        if (params.has('countries')) updates.countries = params.get('countries').split(',').filter(Boolean);
        if (params.has('funding')) updates.fundingMin = parseInt(params.get('funding'), 10);
        if (params.has('levels')) updates.levels = params.get('levels').split(',').filter(Boolean);
        if (params.has('from')) updates.deadlineFrom = params.get('from');
        if (params.has('to')) updates.deadlineTo = params.get('to');
        if (params.has('tags')) updates.tags = params.get('tags').split(',').filter(Boolean);
        if (params.has('q')) updates.search = params.get('q');
        if (params.has('sort')) updates.sortBy = params.get('sort');
        if (params.has('order')) updates.sortAsc = params.get('order') !== 'desc';
        if (params.has('view')) updates.viewMode = params.get('view');
        state = { ...state, ...updates };
    }

    // Apply filters to opportunities array
    function apply(opportunities) {
        let result = [...opportunities];

        if (state.countries.length) {
            result = result.filter(o => state.countries.includes(o.country));
        }
        if (state.fundingMin > 0) {
            result = result.filter(o => o.fundingPercent >= state.fundingMin);
        }
        if (state.levels.length) {
            result = result.filter(o => state.levels.includes(o.level));
        }
        if (state.deadlineFrom) {
            result = result.filter(o => o.deadline && o.deadline >= state.deadlineFrom);
        }
        if (state.deadlineTo) {
            result = result.filter(o => o.deadline && o.deadline <= state.deadlineTo);
        }
        if (state.tags.length) {
            result = result.filter(o => state.tags.some(t => o.tags?.includes(t)));
        }
        if (state.search) {
            const s = state.search.toLowerCase();
            result = result.filter(o => 
                o.provider.toLowerCase().includes(s) ||
                o.title.toLowerCase().includes(s) ||
                (o.summary || '').toLowerCase().includes(s) ||
                o.country.toLowerCase().includes(s) ||
                (o.eligibility || '').toLowerCase().includes(s)
            );
        }

        // Sort
        result.sort((a, b) => {
            let av = a[state.sortBy], bv = b[state.sortBy];
            // Missing values always sink to the bottom - including empty strings,
            // which would otherwise sort ahead of every real date.
            const aEmpty = av === undefined || av === null || av === '';
            const bEmpty = bv === undefined || bv === null || bv === '';
            if (aEmpty && bEmpty) return 0;
            if (aEmpty) return 1;
            if (bEmpty) return -1;
            if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
            if (av < bv) return state.sortAsc ? -1 : 1;
            if (av > bv) return state.sortAsc ? 1 : -1;
            return 0;
        });

        return result;
    }

    function onChange(fn) {
        listeners.push(fn);
        fn(state);
        return () => {
            const i = listeners.indexOf(fn);
            if (i !== -1) listeners.splice(i, 1);
        };
    }

    // Initialize from URL on load
    loadFromURL();

    return {
        getState,
        setState,
        reset,
        apply,
        onChange
    };
})();

window.Filters = Filters;