/**
 * UI Helpers - Ant Design component wrappers and utilities
 * Design System: "Compass" Theme
 */

const UI = (function() {
    // Lazy React reference — only accessed inside render functions, never at module load time
    const h = (...args) => window.React?.createElement(...args);
    const antd = window.antd || {};
    
    // Design System Asset Paths - single source of truth
    // Defined in index.html as window.ASSETS for global access
    const ASSETS = window.ASSETS || {
        logo: 'assets/images/logo_icon_compass_20261031_1842.png',
        heroBg: 'assets/images/hero_webp_20261031_1825.png',
        owlMascot: 'assets/images/mascot_neutral_perched_20261031_1826.png',
        emptyStates: {
            'default': 'assets/images/empty_no_opportunities_20261031_1829.png',
            'no-opportunities': 'assets/images/empty_no_opportunities_20261031_1829.png',
            'no-results': 'assets/images/empty_no_results_20261031_1829.png',
            'offline': 'assets/images/empty_offline_20261031_1830.png',
            'first-visit': 'assets/images/empty_first_visit_20261031_1830.png',
            'error': 'assets/images/empty_error_20261031_1831.png',
            'success': 'assets/images/empty_success_20261031_1831.png'
        },
        studentAvatars: 'assets/images/student_avatars_diverse_20261031_1525.png',
        ogImage: 'assets/images/og_image_scholarship_tracker_20261031_1526.png'
    };

    // Check if Ant Design is loaded
    function checkAntd() {
        if (!window.antd) {
            console.warn('Ant Design not loaded. Using fallback.');
            return false;
        }
        return true;
    }

    // Fallback simple components when Ant Design not available
    const Fallback = {
        Button: ({ children, onClick, type='primary', disabled, style, ...props }) => 
            h('button', { 
                className: `btn btn-${type} ${disabled ? 'disabled' : ''}`,
                onClick: disabled ? undefined : onClick,
                style: { ...style, padding: '8px 16px', borderRadius: '4px', border: 'none', cursor: disabled ? 'not-allowed' : 'pointer' },
                disabled,
                ...props
            }, children),

        Input: ({ value, onChange, placeholder, style, ...props }) =>
            h('input', { 
                className: 'form-input',
                value: value || '',
                onChange: e => onChange?.(e.target.value),
                placeholder,
                style: { ...style, padding: '8px 12px', borderRadius: '4px', border: '1px solid #d9d9d9', width: '100%' },
                ...props
            }),

        Select: ({ value, onChange, options, placeholder, style, ...props }) =>
            h('select', {
                className: 'form-select',
                value: value || '',
                onChange: e => onChange?.(e.target.value),
                style: { ...style, padding: '8px 12px', borderRadius: '4px', border: '1px solid #d9d9d9', width: '100%' },
                ...props
            }, [
                h('option', { value: '', key: '' }, placeholder),
                ...(options || []).map(opt => 
                    h('option', { value: opt.value, key: opt.value }, opt.label)
                )
            ]),

        Tag: ({ children, color='blue', closable, onClose, style }) =>
            h('span', {
                className: `tag tag-${color} ${closable ? 'closable' : ''}`,
                style: { ...style, display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: '4px', fontSize: '12px', margin: '2px' },
                onClick: closable ? onClose : undefined
            }, [
                children,
                closable && h('span', { className: 'tag-close', onClick: e => { e.stopPropagation(); onClose?.(); } }, '×')
            ]),

        Badge: ({ count, children, status, text, style }) => {
            if (status) {
                const colors = { success: '#52c41a', processing: '#1890ff', error: '#ff4d4f', warning: '#faad14', default: '#d9d9d9' };
                return h('span', { className: 'badge', style: { ...style, background: colors[status] || colors.default, color: '#fff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' } }, text || status);
            }
            return h('sup', { className: 'badge-count', style: { ...style, background: '#ff4d4f', color: '#fff', borderRadius: '8px', padding: '0 4px', fontSize: '10px', marginLeft: '4px' } }, count);
        },

        Card: ({ title, children, extra, style, ...props }) =>
            h('div', { className: 'card', style: { ...style, border: '1px solid #f0f0f0', borderRadius: '8px', overflow: 'hidden', background: '#fff' }, ...props }, [
                title && h('div', { className: 'card-title', style: { padding: '16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between' } }, [
                    h('span', {}, title),
                    extra
                ]),
                h('div', { className: 'card-content', style: { padding: '16px' } }, children)
            ]),

        Table: ({ columns, dataSource, pagination, rowKey='id', onRow, ...props }) => {
            return h('div', { className: 'table-wrapper', style: { overflowX: 'auto' } }, 
                h('table', { className: 'simple-table', style: { width: '100%', borderCollapse: 'collapse' } }, [
                    h('thead', {}, 
                        h('tr', {}, columns.map(col => 
                            h('th', { key: col.dataIndex, style: { padding: '12px', textAlign: 'left', borderBottom: '2px solid #f0f0f0', background: '#fafafa' } }, col.title)
                        ))
                    ),
                    h('tbody', {}, dataSource.map((row, i) =>
                        h('tr', { key: row[rowKey] || i, onClick: () => onRow?.(row, i), style: { cursor: onRow ? 'pointer' : 'default' } },
                            columns.map(col => 
                                h('td', { key: col.dataIndex, style: { padding: '12px', borderBottom: '1px solid #f0f0f0' } }, 
                                    col.render ? col.render(row[col.dataIndex], row, i) : row[col.dataIndex]
                                )
                            )
                        )
                    ))
                ])
            );
        },

        Modal: ({ open, title, children, onOk, onCancel, okText='OK', cancelText='Cancel', width=520, ...props }) => {
            if (!open) return null;
            return h('div', { className: 'modal-backdrop', style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 } },
                h('div', { className: 'modal', style: { width: width, maxWidth: 'calc(100% - 32px)', background: '#fff', border: '1px solid #d9d9d9', borderRadius: '8px', overflow: 'hidden' } }, [
                    h('div', { className: 'modal-header', style: { padding: '16px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, [
                        h('h4', { style: { margin: 0, fontSize: '16px' } }, title),
                        h('button', { onClick: onCancel, style: { background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#999' } }, '×')
                    ]),
                    h('div', { className: 'modal-body', style: { padding: '24px' } }, children),
                    h('div', { className: 'modal-footer', style: { padding: '16px 24px', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end', gap: '8px' } }, [
                        h('button', { onClick: onCancel, className: 'btn btn-default', style: { marginRight: '8px' } }, cancelText),
                        h('button', { onClick: onOk, className: 'btn btn-primary' }, okText)
                    ])
                ])
            );
        },

        Message: {
            success: (msg) => alert(`Done: ${msg}`),
            error: (msg) => alert(`Error: ${msg}`),
            warning: (msg) => alert(`Warning: ${msg}`),
            info: (msg) => alert(`Info: ${msg}`)
        },

        Notification: {
            open: (config) => {
                const { message, description, type='info' } = config;
                console.log(`[${type.toUpperCase()}] ${message}: ${description}`);
            }
        },

        Form: {
            Item: ({ label, name, rules, children, ...props }) => 
                h('div', { className: 'form-item', style: { marginBottom: '16px' } }, [
                    label && h('label', { style: { display: 'block', marginBottom: '8px', fontWeight: 500 } }, label),
                    children
                ])
        },

        Space: ({ children, direction='horizontal', size='small', ...props }) => {
            const gap = { small: '8px', middle: '16px', large: '24px' }[size] || '8px';
            return h('div', { className: 'space', style: { display: 'flex', flexDirection: direction, gap, ...props } }, children);
        },

        Divider: ({ children, orientation='left', ...props }) => 
            h('div', { className: 'divider', style: { display: 'flex', alignItems: 'center', margin: '16px 0', color: '#999', fontSize: '14px', ...props } }, [
                h('span', { style: { flex: 1, borderTop: '1px solid #f0f0f0' } }),
                children && h('span', { style: { padding: '0 16px' } }, children),
                h('span', { style: { flex: 1, borderTop: '1px solid #f0f0f0' } })
            ]),

        Tooltip: ({ title, children }) => 
            h('span', { className: 'tooltip-wrapper', title, style: { position: 'relative', display: 'inline-block' } }, children),

        Popover: ({ content, trigger='click', children }) => {
            const [open, setOpen] = React.useState(false);
            return h('span', { onClick: () => setOpen(!open) }, [
                children,
                open && h('div', { className: 'popover', style: { position: 'absolute', zIndex: 100, background: '#fff', border: '1px solid #d9d9d9', borderRadius: '4px', padding: '12px', minWidth: '200px' } }, content)
            ]);
        },

        Tabs: ({ items, activeKey, onChange, ...props }) => {
            const [key, setKey] = React.useState(activeKey || (items[0]?.key || ''));
            return h('div', { className: 'tabs' }, [
                h('div', { className: 'tabs-nav', style: { display: 'flex', borderBottom: '1px solid #f0f0f0', marginBottom: '16px' } },
                    items.map(item => 
                        h('button', { 
                            key: item.key, 
                            className: `tab-btn ${key === item.key ? 'active' : ''}`,
                            onClick: () => { setKey(item.key); onChange?.(item.key); },
                            style: { padding: '12px 24px', border: 'none', background: 'none', cursor: 'pointer', fontWeight: key === item.key ? 600 : 400, color: key === item.key ? '#0f766e' : '#666', borderBottom: key === item.key ? '2px solid #0f766e' : '2px solid transparent', marginBottom: '-1px' }
                        }, item.label)
                    )
                ),
                h('div', { className: 'tabs-content' }, 
                    items.find(i => i.key === key)?.children
                )
            ]);
        }
    };

    // Use Ant Design if available, otherwise fallback
    function getComponents() {
        if (checkAntd()) {
            return {
                Button: antd.Button,
                Input: antd.Input,
                Select: antd.Select,
                Tag: antd.Tag,
                Badge: antd.Badge,
                Card: antd.Card,
                Table: antd.Table,
                Modal: antd.Modal,
                Message: antd.message,
                Notification: antd.notification,
                Form: antd.Form,
                Space: antd.Space,
                Divider: antd.Divider,
                Tooltip: antd.Tooltip,
                Popover: antd.Popover,
                Tabs: antd.Tabs,
                DatePicker: antd.DatePicker,
                Slider: antd.Slider,
                Switch: antd.Switch,
                Upload: antd.Upload,
                Avatar: antd.Avatar,
                Statistic: antd.Statistic,
                Timeline: antd.Timeline,
                Collapse: antd.Collapse,
                Descriptions: antd.Descriptions,
                Typography: antd.Typography,
                Alert: antd.Alert,
                Empty: antd.Empty,
                Spin: antd.Spin,
                Dropdown: antd.Dropdown,
                Menu: antd.Menu,
                Layout: antd.Layout,
                Breadcrumb: antd.Breadcrumb,
                Pagination: antd.Pagination,
                Checkbox: antd.Checkbox,
                Radio: antd.Radio,
                Rate: antd.Rate,
                Progress: antd.Progress,
                Skeleton: antd.Skeleton,
                Calendar: antd.Calendar
            };
        }
        return Fallback;
    }

    // ===== FOCUS TRAP UTILITY =====
    let focusTrapCleanup = null;

    function enableFocusTrap(container) {
        if (!container) return;
        
        const focusableElements = container.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        function handleTab(e) {
            if (e.key !== 'Tab') return;
            
            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement?.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement?.focus();
                }
            }
        }

        container.addEventListener('keydown', handleTab);
        firstElement?.focus();

        focusTrapCleanup = () => {
            container.removeEventListener('keydown', handleTab);
            focusTrapCleanup = null;
        };
    }

    function disableFocusTrap() {
        if (focusTrapCleanup) {
            focusTrapCleanup();
        }
    }

    // ===== DESIGN SYSTEM HELPERS =====

    // Asset paths
    function asset(name) {
        return ASSETS[name] || '';
    }

    // Logo component
    function Logo({ size = 'default', className = '' }) {
        const sizes = { sm: 24, default: 32, lg: 48, xl: 64 };
        return h('img', { 
            src: ASSETS.logo, 
            alt: 'My Scholarship Journal',
            className: `logo logo-${size} ${className}`,
            style: { width: sizes[size] || sizes.default, height: sizes[size] || sizes.default }
        });
    }

    // Owl Mascot component - supports expression variants
    function Mascot({ size = 'default', className = '', expression = 'neutral' }) {
        const sizes = { sm: 32, default: 48, lg: 80, xl: 120 };
        const mascotMap = {
            'neutral': ASSETS.owlMascot,
            'happy': 'assets/images/mascot_happy_perched_20261031_1826.png',
            'thinking': 'assets/images/mascot_thinking_perched_20261031_1827.png',
            'proud': 'assets/images/mascot_proud_holding_20261031_1828.png'
        };
        return h('img', { 
            src: mascotMap[expression] || ASSETS.owlMascot, 
            alt: 'Compass - your scholarship guide',
            className: `mascot mascot-${size} mascot-${expression} ${className}`,
            style: { width: sizes[size] || sizes.default, height: sizes[size] || sizes.default }
        });
    }

    // Empty State component
    function EmptyState({ title, description, action, icon = 'default' }) {
        const emptyStateMap = {
            'default': ASSETS.emptyStates.default,
            'no-opportunities': ASSETS.emptyStates['no-opportunities'],
            'no-results': ASSETS.emptyStates['no-results'],
            'offline': ASSETS.emptyStates.offline,
            'first-visit': ASSETS.emptyStates['first-visit'],
            'error': ASSETS.emptyStates.error,
            'success': ASSETS.emptyStates.success
        };
        return h('div', { className: `empty-state empty-state-${icon}` }, [
            h('img', { className: 'empty-state-icon', src: emptyStateMap[icon] || ASSETS.emptyStates.default, alt: '' }),
            h('h3', { className: 'empty-state-title' }, title || 'Nothing found'),
            h('p', { className: 'empty-state-desc' }, description || 'No results match your criteria.'),
            action && h('button', { className: 'btn btn-text', onClick: action }, action.label || 'Action')
        ]);
    }

    // Category Icon component - uses CSS sprite positioning via data-category attribute
    function CategoryIcon({ category, size = 24, className = '' }) {
        // Map category slugs to sprite positions (4x4 grid assumed in CSS)
        const categoryMap = {
            'ai': 'ai',
            'computer-science': 'computer-science',
            'engineering': 'engineering',
            'data-science': 'data-science',
            'robotics': 'robotics',
            'cybersecurity': 'cybersecurity',
            'business': 'business',
            'research': 'research',
            'general': 'general',
            'scholarship': 'scholarship',
            'fellowship': 'fellowship',
            'grant': 'grant',
            'internship': 'internship',
            'exchange': 'exchange',
            'summer-school': 'summer-school'
        };
        
        const spriteCategory = categoryMap[category?.toLowerCase().replace(/\s+/g, '-')] || 'default';
        
        return h('span', { 
            className: `category-icon ${className}`,
            'data-category': spriteCategory,
            style: { width: size, height: size, flexShrink: 0 }
        });
    }

    // Student Avatar component - uses CSS sprite positioning via data-index attribute
    // The sprite is assumed to be a 4x4 grid (16 avatars). Configure via CSS custom properties if different.
    function StudentAvatar({ index = 0, size = 36, className = '' }) {
        const normalizedIndex = index % 16; // Support up to 16 avatars in 4x4 grid
        return h('span', { 
            className: `student-avatar ${className}`,
            'data-index': normalizedIndex,
            style: { 
                width: size, 
                height: size,
                flexShrink: 0,
                borderRadius: '50%'
            }
        });
    }

    // UI Icon component - uses individual icon files
    function UIIcon({ name, size = 24 }) {
        // Map icon names to individual icon files (with timestamps from generation)
        const iconMap = {
            'chevron-left': 'icon_check_circle_20261031_1836',
            'chevron-right': 'icon_check_circle_20261031_1836',
            'chevron-up': 'icon_info_circle_20261031_1837',
            'chevron-down': 'icon_info_circle_20261031_1837',
            'home': 'icon_check_circle_20261031_1836',
            'search': 'icon_info_circle_20261031_1837',
            'filter': 'icon_alert_circle_20261031_1837',
            'menu': 'icon_alert_circle_20261031_1837',
            'add': 'icon_check_circle_20261031_1836',
            'edit': 'icon_document_20261031_1840',
            'delete': 'icon_alert_circle_20261031_1837',
            'duplicate': 'icon_document_20261031_1840',
            'download': 'icon_document_20261031_1840',
            'upload': 'icon_document_20261031_1840',
            'share': 'icon_mail_20261031_1842',
            'copy': 'icon_document_20261031_1840',
            'check': 'icon_check_circle_20261031_1836',
            'close': 'icon_alert_circle_20261031_1837',
            'more-vertical': 'icon_alert_circle_20261031_1837',
            'refresh': 'icon_document_20261031_1840',
            'check-circle': 'icon_check_circle_20261031_1836',
            'alert-circle': 'icon_alert_circle_20261031_1837',
            'info-circle': 'icon_info_circle_20261031_1837',
            'clock': 'icon_calendar_20261031_1838',
            'calendar': 'icon_calendar_20261031_1838',
            'shield': 'icon_shield_20261031_1838',
            'star': 'icon_check_circle_20261031_1836',
            'flag': 'icon_alert_circle_20261031_1837',
            'globe': 'icon_mail_20261031_1842',
            'university': 'icon_mortarboard_20261031_1840',
            'mortarboard': 'icon_mortarboard_20261031_1840',
            'document': 'icon_document_20261031_1840',
            'wallet': 'icon_wallet_20261031_1842',
            'medal': 'icon_check_circle_20261031_1836',
            'map-pin': 'icon_map_pin_20261031_1839',
            'mail': 'icon_mail_20261031_1842',
            'user': 'icon_check_circle_20261031_1836',
            'settings': 'icon_alert_circle_20261031_1837',
            'bell': 'icon_alert_circle_20261031_1837',
            'help-circle': 'icon_info_circle_20261031_1837'
        };
        
        const iconFile = iconMap[name] || 'icon_check_circle_20261031_1836';
        return h('img', { 
            src: `assets/images/${iconFile}.png`, 
            alt: name,
            style: { width: size, height: size, objectFit: 'contain' }
        });
    }

    // ===== FORMAT HELPERS =====
    function formatDate(dateStr) {
        if (!dateStr) return 'TBD';
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function daysUntil(dateStr) {
        if (!dateStr) return null;
        const today = new Date();
        today.setHours(0,0,0,0);
        const target = new Date(dateStr + 'T00:00:00');
        const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
        return diff;
    }

    function formatDaysUntil(dateStr) {
        const days = daysUntil(dateStr);
        if (days === null) return 'TBD';
        if (days < 0) return `${Math.abs(days)} days ago`;
        if (days === 0) return 'Today';
        if (days === 1) return 'Tomorrow';
        return `${days} days`;
    }

    // Live deadline state. The stored `deadlineStatus` field is a snapshot from
    // when the record was written, so the UI must derive the state from the date
    // every time instead of trusting it.
    function deadlineState(opp) {
        if (!opp || !opp.deadline) return { key: 'none', label: 'No deadline', days: null };
        const days = daysUntil(opp.deadline);
        if (days === null) return { key: 'none', label: 'No deadline', days: null };
        if (days < 0) return { key: 'passed', label: `Closed ${Math.abs(days)}d ago`, days };
        if (days === 0) return { key: 'urgent', label: 'Closes today', days };
        if (days <= 7) return { key: 'urgent', label: days === 1 ? 'Closes tomorrow' : `${days} days left`, days };
        if (days <= 30) return { key: 'soon', label: `${days} days left`, days };
        return { key: 'open', label: `in ${days} days`, days };
    }

    // How much of the cost the award covers - the "high value" signal.
    function valueTier(opp) {
        const pct = Number(opp?.fundingPercent) || 0;
        if (pct >= 100) return { key: 'full', label: '100% full ride' };
        if (pct >= 75) return { key: 'high', label: `${pct}% high funding` };
        if (pct > 0) return { key: 'partial', label: `${pct}% partial` };
        return { key: 'none', label: 'Funding unknown' };
    }

    function fundingColor(pct) {
        if (pct >= 100) return 'success';
        if (pct >= 75) return 'info';
        if (pct >= 50) return 'warning';
        return 'default';
    }

    function fundingLabel(pct, type) {
        if (pct >= 100) return 'Full Ride';
        if (pct >= 75) return 'High Funding';
        if (pct >= 50) return 'Partial';
        return 'Low';
    }

    function statusColor(status) {
        const map = {
            'future': 'success',
            'cycle_between_dates': 'warning',
            'past': 'default',
            'rolling': 'info',
            'tbd': 'default'
        };
        return map[status] || 'default';
    }

    function statusLabel(status) {
        const map = {
            'future': 'Open',
            'cycle_between_dates': 'Cycle Pending',
            'past': 'Closed',
            'rolling': 'Rolling',
            'tbd': 'TBD'
        };
        return map[status] || status;
    }

    // Create opportunity card element (enhanced with design system)
    function createOpportunityCard(opp, onClick) {
        const comps = getComponents();
        const Card = comps.Card;
        const Tag = comps.Tag;
        const Badge = comps.Badge;
        const Space = comps.Space;
        const Button = comps.Button;

        const deadlineStatus = opp.deadlineStatus || 'tbd';
        const daysLeft = daysUntil(opp.deadline);

        return h(Card, {
            title: h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' } }, [
                h('div', {}, [
                    h('h4', { style: { margin: '0 0 4px', fontSize: '16px' } }, opp.title),
                    h('p', { style: { margin: 0, color: '#666', fontSize: '13px' } }, opp.provider)
                ]),
                h(Space, { size: 'small' }, [
                    h(Tag, { color: fundingColor(opp.fundingPercent) }, fundingLabel(opp.fundingPercent)),
                    h(Tag, { color: statusColor(deadlineStatus) }, statusLabel(deadlineStatus))
                ])
            ]),
            style: { height: '100%', transition: 'background-color 0.2s', cursor: onClick ? 'pointer' : 'default' },
            onClick
        }, [
            h('div', { style: { marginBottom: '12px' } }, [
                h('p', { style: { margin: '0 0 8px', fontSize: '13px', color: '#444', lineHeight: 1.5 } }, 
                    opp.summary || opp.coverage || 'No summary available.'
                )
            ]),
            h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' } }, [
                h(Tag, { color: 'blue' }, opp.country),
                h(Tag, { color: 'green' }, opp.level),
                ...(opp.tags?.slice(0, 3).map(t => h(Tag, { key: t, color: 'default' }, t)) || [])
            ]),
            h('div', { style: { paddingTop: '12px', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#999' } }, [
                h('span', {}, `Confidence: ${Math.round((opp.confidence || 1) * 100)}%`),
                h('span', {}, opp.deadlineHuman ? `Deadline: ${opp.deadlineHuman}` : 'No deadline')
            ])
        ]);
    }

    return {
        getComponents,
        asset,
        ASSETS,
        Logo,
        Mascot,
        EmptyState,
        CategoryIcon,
        StudentAvatar,
        UIIcon,
        formatDate,
        daysUntil,
        formatDaysUntil,
        deadlineState,
        valueTier,
        fundingColor,
        fundingLabel,
        statusColor,
        statusLabel,
        createOpportunityCard,
        enableFocusTrap,
        disableFocusTrap
    };
})();

window.UI = UI;