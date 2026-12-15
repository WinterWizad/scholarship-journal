/**
 * Simple Hash-based Router
 */

const Router = (function() {
    let routes = {};
    let currentRoute = null;
    let beforeHooks = [];
    let afterHooks = [];

    function parseHash() {
        const hash = window.location.hash.slice(1) || '/';
        const [path, queryString] = hash.split('?');
        const params = new URLSearchParams(queryString || '');
        const query = {};
        params.forEach((v, k) => query[k] = v);
        return { path, query };
    }

    function matchRoute(path) {
        // Exact match first
        if (routes[path]) return { route: routes[path], params: {} };
        
        // Pattern match
        for (const [pattern, handler] of Object.entries(routes)) {
            if (pattern.includes(':')) {
                const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, '([^/]+)') + '$');
                const match = path.match(regex);
                if (match) {
                    const paramNames = pattern.match(/:([^/]+)/g) || [];
                    const params = {};
                    paramNames.forEach((name, i) => {
                        params[name.slice(1)] = match[i + 1];
                    });
                    return { route: handler, params };
                }
            }
        }
        return { route: routes['*'] || routes['/'], params: {} };
    }

    function navigate(path, replace = false) {
        const hash = '#' + path;
        if (replace) {
            window.history.replaceState(null, '', hash);
        } else {
            window.history.pushState(null, '', hash);
        }
        handleHashChange();
    }

    function renderRoute(handler, ctx) {
        const result = handler(ctx);
        const rootEl = document.getElementById('root');
        if (!rootEl) return;
        // Hide loading fallback once React mounts content
        if (window.__hideLoadingFallback) {
            window.__hideLoadingFallback();
        }
        // Clear previous content only before the first React mount: once the
        // root owns the container, React must be the only one touching its DOM
        // (removing its nodes by hand breaks the tree on the next render).
        if (!rootEl.__reactRoot) {
            while (rootEl.firstChild) {
                rootEl.removeChild(rootEl.firstChild);
            }
        }
        if (result && window.ReactDOM) {
            // Reuse one React root per container: createRoot() must not be
            // called twice on the same element.
            if (!rootEl.__reactRoot) {
                rootEl.__reactRoot = window.ReactDOM.createRoot(rootEl);
            }
            rootEl.__reactRoot.render(result);
        } else if (result === undefined && window.ReactDOM) {
            // Handler returned nothing; render an empty fragment to clear the root
            if (!rootEl.__reactRoot) {
                rootEl.__reactRoot = window.ReactDOM.createRoot(rootEl);
            }
            rootEl.__reactRoot.render(window.React.createElement('div'));
        }
    }

    function handleHashChange() {
        const { path, query } = parseHash();
        const { route, params } = matchRoute(path);
        const ctx = { path, query, params };
        
        // Run before hooks
        for (const hook of beforeHooks) {
            const result = hook({ path, query, params, route });
            if (result === false) return; // Cancel navigation
        }
        
        currentRoute = { path, query, params, route };
        
        if (route) {
            renderRoute(route, ctx);
        }
        
        // Run after hooks
        for (const hook of afterHooks) {
            hook({ path, query, params, route });
        }
    }

    function addRoute(path, handler) {
        routes[path] = handler;
    }

    function beforeEach(hook) {
        beforeHooks.push(hook);
    }

    function afterEach(hook) {
        afterHooks.push(hook);
    }

    function getCurrentRoute() {
        return currentRoute;
    }

    function start() {
        window.addEventListener('hashchange', handleHashChange);
        // Initial load
        handleHashChange();
    }

    return {
        addRoute,
        navigate,
        beforeEach,
        afterEach,
        getCurrentRoute,
        start,
        parseHash
    };
})();

window.Router = Router;