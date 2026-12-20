/**
 * Main App - Initialization and page rendering
 * Design System: "Compass" Theme (taste-skill compliant)
 */

const App = (function() {
    const h = (...args) => window.React?.createElement(...args);
    const antd = window.antd || {};
    const DataStore = window.DataStore || {};
    const UI = window.UI || {};
    const Filters = window.Filters || {};
    const Router = window.Router || {};

    let isReact = !!window.React;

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

    // Bottom navigation for phones - thumb reach, one bar, every page.
    function BottomNav() {
        const route = (window.location.hash || '#/').slice(1).split('?')[0] || '/';
        const items = [
            ['#/', 'Journal', '/'],
            ['#/list', 'Opportunities', '/list'],
            ['#/universities', 'Universities', '/universities'],
            ['atlas-3.html', 'Atlas', null],
            ['admin.html', 'Admin', null]
        ];
        const isActive = match => match ? (match === '/' ? route === '/' : route.startsWith(match)) : false;
        return h('nav', { className: 'bottom-nav', 'aria-label': 'Main' },
            items.map(([href, label, match]) => h('a', {
                key: href,
                href,
                className: `bottom-nav-link${isActive(match) ? ' is-active' : ''}`,
                'aria-current': isActive(match) ? 'page' : undefined
            }, label))
        );
    }

    function getEmptyForm() {
        return {
            id: '', slug: '', provider: '', title: '', country: '', level: 'master',
            fundingPercent: 100, fundingType: 'full', coverage: '',
            deadline: '', deadlineHuman: '', deadlineStatus: 'future',
            url: '', summary: '', eligibility: '',
            tags: [], universities: [], fields: [],
            confidence: 1.0, failureMode: null,
            source: 'manual', verifiedAt: new Date().toISOString().split('T')[0],
            notes: '', documents: [], tasks: [],
            applicationStatus: 'saved', priority: 'medium', interestLevel: 'medium',
            personalNotes: '', appliedAt: null, interviewDate: null, offerDate: null,
            rejectedAt: null, documentLinks: [], reminderDate: null, mood: 'neutral'
        };
    }

    function DashboardView() {
        const useState = (...args) => window.React?.useState(...args);
        const useEffect = (...args) => window.React?.useEffect(...args);
        const [opps, setOpps] = useState([]);
        const [monthCursor, setMonthCursor] = useState(() => {
            const d = new Date();
            return new Date(d.getFullYear(), d.getMonth(), 1);
        });
        const [expandedDay, setExpandedDay] = useState(null);
        const [selectedId, setSelectedId] = useState(null);
        const [formMode, setFormMode] = useState(null);
        const [formValues, setFormValues] = useState(getEmptyForm());

        // Passed opportunities are hidden everywhere in the journal UI.
        const visibleOpps = opps.filter(o => UI.deadlineState(o).key !== 'passed');
        const byDay = groupByDeadline(visibleOpps);
        const selectedOpp = opps.find(o => o.id === selectedId);
        const todayStr = formatDate(new Date());

        useEffect(() => {
            const unsub = DataStore.onChange(data => {
                setOpps(data?.opportunities || []);
            });
            DataStore.init();
            return unsub;
        }, []);

        // Bring the note editor into view when it opens.
        useEffect(() => {
            if (formMode || selectedId) {
                const el = document.querySelector('.calendar-view .opportunity-form, .calendar-view .opportunity-detail');
                if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, [formMode, selectedId]);

        function getMonday(d) {
            const date = new Date(d);
            const day = date.getDay() || 7;
            date.setDate(date.getDate() - day + 1);
            return date;
        }

        function getMonthGrid(cursor) {
            const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
            const start = getMonday(first);
            const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
            const offset = Math.round((first - start) / 86400000);
            const weeks = Math.ceil((offset + daysInMonth) / 7);
            return Array.from({ length: weeks * 7 }, (_, i) => {
                const d = new Date(start);
                d.setDate(start.getDate() + i);
                return d;
            });
        }

        function groupByDeadline(ops) {
            const map = {};
            ops.forEach(o => {
                if (o.deadline) {
                    if (!map[o.deadline]) map[o.deadline] = [];
                    map[o.deadline].push(o);
                }
            });
            return map;
        }

        function formatDate(d) {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }

        function prevMonth() {
            setMonthCursor(m => new Date(m.getFullYear(), m.getMonth() - 1, 1));
            setExpandedDay(null);
        }

        function nextMonth() {
            setMonthCursor(m => new Date(m.getFullYear(), m.getMonth() + 1, 1));
            setExpandedDay(null);
        }

        function thisMonth() {
            const d = new Date();
            setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1));
            setExpandedDay(null);
        }

        function handleAdd(dateStr) {
            setFormMode('add');
            setFormValues({
                ...getEmptyForm(),
                deadline: dateStr,
                deadlineHuman: dateStr ? formatHumanDate(new Date(dateStr)) : ''
            });
        }

        function handleEdit(opp) {
            setSelectedId(opp.id);
            setFormMode('edit');
            setFormValues({ ...opp });
        }

        function handleSave() {
            if (formMode === 'add') {
                DataStore.create(formValues);
            } else if (formMode === 'edit' && formValues.id) {
                DataStore.update(formValues.id, formValues);
            }
            setFormMode(null);
            setSelectedId(null);
        }

        function handleCancel() {
            setFormMode(null);
            setSelectedId(null);
        }

        function handleDelete(id) {
            if (window.confirm('Remove this opportunity?')) {
                DataStore.delete(id);
                setSelectedId(null);
            }
        }

        // Dashboard figures - all computed from the journal, nothing invented.
        const today = new Date();
        const monthDays = getMonthGrid(monthCursor);
        const monthLabel = monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const monthOpps = visibleOpps.filter(o => {
            if (!o.deadline) return false;
            const d = new Date(o.deadline + 'T00:00:00');
            return d.getFullYear() === monthCursor.getFullYear() && d.getMonth() === monthCursor.getMonth();
        });
        const monthDeadlines = monthOpps.length;
        const monthUrgent = monthOpps.filter(o => {
            const d = UI.daysUntil(o.deadline);
            return d !== null && d >= 0 && d <= 7;
        }).length;
        const upcoming = opps
            .filter(o => o.deadline && o.deadline >= todayStr)
            .sort((a, b) => (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0));
        const nextOpp = upcoming[0];
        const countries = new Set(opps.map(o => o.country).filter(Boolean)).size;
        const fullRides = opps.filter(o => o.fundingPercent >= 100).length;
        const applied = opps.filter(o => ['applying', 'interview', 'offer', 'rejected'].includes(o.applicationStatus)).length;
        const interviews = opps.filter(o => o.applicationStatus === 'interview').length;
        const offers = opps.filter(o => o.applicationStatus === 'offer').length;
        const ledger = [
            [opps.length, 'tracked'],
            [applied, 'applied'],
            [interviews, 'interviewing'],
            [offers, 'offers']
        ];

        function daysBetween(from, iso) {
            const d = new Date(iso + 'T00:00:00');
            const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
            return Math.round((d - start) / 86400000);
        }

        function formatLongDate(d) {
            return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        }

        function monthShort(iso) {
            if (!iso) return '--';
            return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][new Date(iso + 'T00:00:00').getMonth()];
        }

        function dayNumber(iso) {
            return iso ? new Date(iso + 'T00:00:00').getDate() : '--';
        }

        function exportJournal() {
            try {
                const blob = new Blob([DataStore.exportJSON()], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `scholarship-journal-${formatDate(new Date())}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (err) {
                console.error('Export failed:', err);
            }
        }

        return h('div', { className: 'home calendar-view' }, [
            h('header', { className: 'journal-header' }, [
                h('a', { className: 'journal-brand', href: '#/' }, [
                    h('img', { src: ASSETS.logo, alt: '', className: 'journal-logo' }),
                    h('h1', { className: 'journal-wordmark' }, 'My Scholarship Journal')
                ]),
                h('nav', { className: 'journal-nav', 'aria-label': 'Main' }, [
                    h('a', { href: '#/', className: 'nav-link is-active' }, 'Journal'),
                    h('a', { href: '#/list', className: 'nav-link' }, 'Opportunities'),
                    h('a', { href: '#/universities', className: 'nav-link' }, 'Universities'),
                    h('a', { href: 'atlas-3.html', className: 'nav-link' }, 'Atlas'),
                    h('a', { href: 'admin.html', className: 'nav-link' }, 'Admin')
                ])
            ]),

            h('div', { className: 'dash-head' }, [
                h('div', { className: 'dash-head-main' }, [
                    h('p', { className: 'dash-date' }, formatLongDate(today))
                ]),
                h('div', { className: 'dash-ledger' }, [
                    h('p', { className: 'ledger-line' }, ledger.map(([value, label], i) => [
                        i > 0 && h('span', { key: 'dot' + i, className: 'ledger-dot', 'aria-hidden': 'true' }, '·'),
                        h('span', { key: label, className: 'ledger-item' }, [
                            h('strong', {}, String(value)),
                            ' ' + label
                        ])
                    ])),
                    h('p', { className: 'ledger-sub' },
                        `${countries} countries · ${fullRides} full rides` +
                        (nextOpp ? ` · next ${formatHumanDate(new Date(nextOpp.deadline))}` : ''))
                ])
            ]),

            h('div', { className: 'dash-actions' }, [
                h('button', { className: 'btn btn-primary', onClick: () => handleAdd(todayStr) }, 'Add opportunity'),
                h('a', { href: '#/list', className: 'btn btn-secondary' }, 'Browse opportunities'),
                h('button', { className: 'btn btn-secondary', onClick: exportJournal }, 'Export journal')
            ]),

            h('div', { className: 'dash-board' }, [
                // Phone-first agenda: the month grid is a desktop pattern and is
                // hidden below 600px, this list takes its place.
                h('section', { className: 'dash-panel panel-agenda' }, [
                    h('div', { className: 'panel-head' }, [
                        h('h2', {}, 'Agenda'),
                        h('a', { href: '#/list', className: 'panel-link' }, 'View all')
                    ]),
                    (() => {
                        const dated = [...visibleOpps].filter(o => o.deadline)
                            .sort((a, b) => (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0));
                        if (!dated.length) return h('p', { className: 'panel-empty' }, 'Nothing on the agenda. Add an opportunity when you find one.');
                        const groupLabel = { urgent: 'Closing soon', soon: 'Within a month', open: 'Later' };
                        const rows = [];
                        let lastGroup = null;
                        dated.forEach(opp => {
                            const st = UI.deadlineState(opp);
                            const tier = UI.valueTier(opp);
                            if (st.key !== lastGroup) {
                                lastGroup = st.key;
                                rows.push(h('li', { key: 'group-' + st.key, className: 'agenda-group', 'aria-hidden': 'true' }, groupLabel[st.key] || 'Later'));
                            }
                            rows.push(h('li', {
                                key: opp.id,
                                className: `agenda-row is-${st.key}`,
                                role: 'button',
                                tabIndex: 0,
                                onClick: () => handleEdit(opp),
                                onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleEdit(opp); } }
                            }, [
                                h('span', { className: 'deadline-date', 'aria-hidden': 'true' }, [
                                    h('span', { className: 'deadline-month' }, monthShort(opp.deadline)),
                                    h('span', { className: 'deadline-day' }, dayNumber(opp.deadline))
                                ]),
                                h('span', { className: 'deadline-main' }, [
                                    h('span', { className: 'deadline-title' }, opp.title),
                                    h('span', { className: 'deadline-meta' }, [opp.provider, tier.key === 'full' ? 'full ride' : null].filter(Boolean).join(' · '))
                                ]),
                                h('span', { className: `deadline-when is-${st.key}` }, st.label)
                            ]));
                        });
                        return h('ol', { className: 'agenda-list' }, rows);
                    })()
                ]),
                h('section', { className: 'dash-panel panel-month' }, [
                    h('div', { className: 'month-head' }, [
                        h('div', { className: 'month-head-main' }, [
                            h('h2', { className: 'month-title' }, monthLabel),
                            h('p', { className: 'month-meta' }, [
                                monthDeadlines === 0
                                    ? 'No upcoming deadlines this month'
                                    : monthDeadlines === 1 ? '1 deadline this month' : `${monthDeadlines} deadlines this month`,
                                monthUrgent > 0 ? ` · ${monthUrgent} closing soon` : ''
                            ].join('')),
                            h('p', { className: 'month-legend', 'aria-hidden': 'true' }, [
                                h('span', { className: 'legend-item' }, [h('span', { className: 'legend-dot dot-urgent' }), 'closing soon']),
                                h('span', { className: 'legend-item' }, [h('span', { className: 'legend-dot dot-open' }), 'open'])
                            ])
                        ]),
                        h('div', { className: 'month-switcher' }, [
                            h('button', { className: 'btn btn-ghost btn-sm', 'aria-label': 'Previous month', onClick: prevMonth }, '‹'),
                            h('button', { className: 'btn btn-ghost btn-sm', 'aria-label': 'Next month', onClick: nextMonth }, '›'),
                            h('button', { className: 'btn btn-ghost btn-sm', onClick: thisMonth }, 'Today')
                        ])
                    ]),
                    h('div', { className: 'month-weekdays', 'aria-hidden': 'true' },
                        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(n => h('span', { key: n }, n))),
                    h('div', { className: 'month-grid' }, monthDays.map((d, i) => {
                        const dateStr = formatDate(d);
                        const inMonth = d.getMonth() === monthCursor.getMonth();
                        const isToday = dateStr === todayStr;
                        const dayOpps = byDay[dateStr] || [];
                        const dayStates = dayOpps.map(o => UI.deadlineState(o));
                        const hasUrgent = dayStates.some(s => s.key === 'urgent');
                        const expanded = expandedDay === dateStr;
                        const shown = expanded ? dayOpps : dayOpps.slice(0, 2);
                        const hidden = dayOpps.length - shown.length;
                        const openDay = () => {
                            if (!inMonth) {
                                setMonthCursor(new Date(d.getFullYear(), d.getMonth(), 1));
                                setExpandedDay(null);
                                return;
                            }
                            if (!dayOpps.length) handleAdd(dateStr);
                            else setExpandedDay(expanded ? null : dateStr);
                        };
                        return h('div', {
                            key: i,
                            className: `month-day${inMonth ? '' : ' is-outside'}${isToday ? ' is-today' : ''}${dayOpps.length ? ' has-notes' : ''}${hasUrgent ? ' has-urgent' : ''}${expanded ? ' is-expanded' : ''}`,
                            role: 'button',
                            tabIndex: inMonth ? 0 : -1,
                            'aria-label': inMonth
                                ? `${formatLongDate(d)}, ${dayOpps.length} deadline${dayOpps.length === 1 ? '' : 's'}. ${dayOpps.length ? 'Open to show them.' : 'Open to add one.'}`
                                : `${formatLongDate(d)}. Go to that month.`,
                            onClick: openDay,
                            onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDay(); } }
                        }, [
                            h('span', { className: 'month-day-number' }, d.getDate()),
                            ...(inMonth ? shown.map(opp => {
                                const st = UI.deadlineState(opp);
                                return h('span', {
                                    key: opp.id,
                                    className: `month-chip chip-${st.key}${opp.fundingPercent >= 100 ? ' chip-full' : ''}`,
                                    role: 'button',
                                    tabIndex: 0,
                                    title: `${opp.title} · ${st.label}`,
                                    'aria-label': `${opp.title}, ${st.label}`,
                                    onClick: e => { e.stopPropagation(); handleEdit(opp); },
                                    onKeyDown: e => {
                                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); handleEdit(opp); }
                                    }
                                }, h('span', { className: 'chip-label' }, opp.title));
                            }) : []),
                            hidden > 0 && h('span', {
                                className: 'month-more',
                                role: 'button',
                                tabIndex: 0,
                                onClick: e => { e.stopPropagation(); setExpandedDay(dateStr); },
                                onKeyDown: e => {
                                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setExpandedDay(dateStr); }
                                }
                            }, `+${hidden}`),
                            expanded && h('span', {
                                className: 'month-add',
                                role: 'button',
                                tabIndex: 0,
                                onClick: e => { e.stopPropagation(); handleAdd(dateStr); },
                                onKeyDown: e => {
                                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); handleAdd(dateStr); }
                                }
                            }, '+ Add')
                        ]);
                    }))
                ]),

                h('section', { className: 'dash-panel panel-upcoming' }, [
                    h('div', { className: 'panel-head' }, [
                        h('h2', {}, 'Coming up'),
                        h('a', { href: '#/list', className: 'panel-link' }, 'View all')
                    ]),
                    upcoming.length
                        ? h('ol', { className: 'deadline-list' }, upcoming.slice(0, 6).map(opp => {
                            const st = UI.deadlineState(opp);
                            const tier = UI.valueTier(opp);
                            return h('li', {
                                key: opp.id,
                                className: `deadline-row is-${st.key}`,
                                role: 'button',
                                tabIndex: 0,
                                onClick: () => handleEdit(opp),
                                onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleEdit(opp); } }
                            }, [
                                h('span', { className: 'deadline-date', 'aria-hidden': 'true' }, [
                                    h('span', { className: 'deadline-month' }, monthShort(opp.deadline)),
                                    h('span', { className: 'deadline-day' }, dayNumber(opp.deadline))
                                ]),
                                h('span', { className: 'deadline-main' }, [
                                    h('span', { className: 'deadline-title' }, opp.title),
                                    h('span', { className: 'deadline-meta' }, [opp.provider, opp.country, tier.key === 'full' ? 'full ride' : null].filter(Boolean).join(' · '))
                                ]),
                                h('span', { className: `deadline-when is-${st.key}` }, st.label)
                            ]);
                        }))
                        : h('p', { className: 'panel-empty' }, 'No deadline on the horizon. Add one when you find it.'),
                    h('div', { className: 'panel-compass' }, [
                        h('img', { src: ASSETS.owlMascot, alt: '', className: 'compass-avatar' }),
                        h('p', { className: 'compass-note' }, nextOpp
                            ? `Next deadline ${formatHumanDate(new Date(nextOpp.deadline))} · ${daysUntilText(nextOpp.deadline)}.`
                            : 'No deadline on the horizon. A good week to research.')
                    ])
                ])
            ]),

            h('footer', { className: 'journal-footer' }, [
                h('img', { src: ASSETS.owlMascot, alt: '', className: 'footer-mascot' }),
                h('p', { className: 'footer-note' }, 'Compass keeps the count. Everything stays on this device.'),
                h('span', { className: 'footer-meta' }, `${opps.length} opportunities · ${new Set(opps.map(o => o.country).filter(Boolean)).size} countries`)
            ]),

            h(BottomNav),

            selectedOpp && h('div', { className: 'opportunity-detail' }, [
                h('div', { className: 'detail-header' }, [
                    h('h2', {}, selectedOpp.title),
                    h('div', { className: 'detail-actions' }, [
                        h('button', { className: 'btn btn-ghost', onClick: handleCancel }, 'Back'),
                        h('button', { className: 'btn btn-danger', onClick: () => handleDelete(selectedOpp.id) }, 'Delete')
                    ])
                ]),
                h('div', { className: 'detail-meta' }, [
                    h('div', { className: 'meta-item' }, [
                        h('span', { className: 'meta-label' }, 'Provider'),
                        h('span', { className: 'meta-value' }, selectedOpp.provider)
                    ]),
                    h('div', { className: 'meta-item' }, [
                        h('span', { className: 'meta-label' }, 'Country'),
                        h('span', { className: 'meta-value' }, selectedOpp.country)
                    ]),
                    h('div', { className: 'meta-item' }, [
                        h('span', { className: 'meta-label' }, 'Deadline'),
                        h('span', { className: 'meta-value' }, selectedOpp.deadlineHuman || selectedOpp.deadline)
                    ]),
                    h('div', { className: 'meta-item' }, [
                        h('span', { className: 'meta-label' }, 'Funding'),
                        h('span', { className: 'meta-value' }, `${selectedOpp.fundingPercent}% ${selectedOpp.fundingType}`)
                    ]),
                    selectedOpp.url && h('div', { className: 'meta-item' }, [
                        h('span', { className: 'meta-label' }, 'Official Page'),
                        h('a', { className: 'meta-value', href: selectedOpp.url, target: '_blank' }, 'Open')
                    ])
                ]),
                selectedOpp.summary && h('div', { className: 'detail-section' }, [
                    h('h3', {}, 'Summary'),
                    h('p', {}, selectedOpp.summary)
                ]),
                h('div', { className: 'detail-section' }, [
                    h('h3', {}, 'My Notes'),
                    h('textarea', {
                        className: 'notes-textarea',
                        value: formValues.notes || selectedOpp.notes || '',
                        onChange: e => setFormValues(v => ({ ...v, notes: e.target.value })),
                        rows: 6,
                        placeholder: 'What do I think about this opportunity?'
                    })
                ]),
                h('div', { className: 'detail-actions-bottom' }, [
                    h('button', { className: 'btn btn-ghost', onClick: handleCancel }, 'Cancel'),
                    h('button', { className: 'btn btn-primary', onClick: handleSave }, 'Save Notes')
                ])
            ]),

            formMode && !selectedOpp && h('div', { className: 'opportunity-form' }, [
                h('h2', {}, formMode === 'add' ? 'New Opportunity' : 'Edit Opportunity'),
                h('div', { className: 'form-grid' }, [
                    h('div', { className: 'form-item' }, [
                        h('label', {}, 'Title *'),
                        h('input', {
                            className: 'form-input',
                            value: formValues.title,
                            onChange: e => setFormValues(v => ({ ...v, title: e.target.value })),
                            placeholder: 'Scholarship name'
                        })
                    ]),
                    h('div', { className: 'form-item' }, [
                        h('label', {}, 'Provider *'),
                        h('input', {
                            className: 'form-input',
                            value: formValues.provider,
                            onChange: e => setFormValues(v => ({ ...v, provider: e.target.value })),
                            placeholder: 'University / Organization'
                        })
                    ]),
                    h('div', { className: 'form-item' }, [
                        h('label', {}, 'Country'),
                        h('input', {
                            className: 'form-input',
                            value: formValues.country,
                            onChange: e => setFormValues(v => ({ ...v, country: e.target.value })),
                            placeholder: 'Country'
                        })
                    ]),
                    h('div', { className: 'form-item' }, [
                        h('label', {}, 'Deadline'),
                        h('input', {
                            className: 'form-input',
                            type: 'date',
                            value: formValues.deadline,
                            onChange: e => {
                                const val = e.target.value;
                                setFormValues(v => ({ ...v, deadline: val, deadlineHuman: formatHumanDate(new Date(val)) }));
                            }
                        })
                    ]),
                    h('div', { className: 'form-item' }, [
                        h('label', {}, 'Funding %'),
                        h('input', {
                            className: 'form-input',
                            type: 'number',
                            min: 0,
                            max: 100,
                            value: formValues.fundingPercent,
                            onChange: e => setFormValues(v => ({ ...v, fundingPercent: parseInt(e.target.value, 10) || 0 }))
                        })
                    ]),
                    h('div', { className: 'form-item full' }, [
                        h('label', {}, 'Summary'),
                        h('textarea', {
                            className: 'form-input',
                            value: formValues.summary,
                            onChange: e => setFormValues(v => ({ ...v, summary: e.target.value })),
                            rows: 3,
                            placeholder: 'One-paragraph summary'
                        })
                    ]),
                    h('div', { className: 'form-item full' }, [
                        h('label', {}, 'My Notes'),
                        h('textarea', {
                            className: 'form-input',
                            value: formValues.notes,
                            onChange: e => setFormValues(v => ({ ...v, notes: e.target.value })),
                            rows: 4,
                            placeholder: 'What do I think about this one?'
                        })
                    ])
                ]),
                h('div', { className: 'form-actions' }, [
                    h('button', { className: 'btn btn-ghost', onClick: handleCancel }, 'Cancel'),
                    h('button', { className: 'btn btn-primary', onClick: handleSave }, 'Save')
                ])
            ])
        ]);

        function formatHumanDate(d) {
            if (!(d instanceof Date) || isNaN(d)) return '';
            const name = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
            return `${name} ${d.getDate()}, ${d.getFullYear()}`;
        }

        function daysUntilText(deadline) {
            if (!deadline) return '';
            const d = new Date(deadline);
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            d.setHours(0, 0, 0, 0);
            const diff = Math.round((d - now) / (1000 * 60 * 60 * 24));
            if (diff === 0) return 'Today';
            if (diff === 1) return 'Tomorrow';
            if (diff < 0) return `${Math.abs(diff)} days ago`;
            return `in ${diff} days`;
        }

    }

    function ListPage() {
        const [opps, setOpps] = React.useState([]);
        const [filtered, setFiltered] = React.useState([]);
        const [quick, setQuick] = React.useState('all');
        const [filtersOpen, setFiltersOpen] = React.useState(window.innerWidth > 600);
        const oppsRef = React.useRef([]);

        React.useEffect(() => {
            const unsub = DataStore.onChange(data => {
                const all = data?.opportunities || [];
                oppsRef.current = all;
                setOpps(all);
                setFiltered(Filters.apply(all));
            });
            // Re-apply filters against the latest data (never a stale closure).
            const unsubFilters = Filters.onChange(() => setFiltered(Filters.apply(oppsRef.current)));
            DataStore.init();
            return () => { unsub(); unsubFilters && unsubFilters(); };
        }, []);

        const comps = isReact && antd ? {
            Button: antd.Button,
            Select: antd.Select,
            Input: antd.Input,
            DatePicker: antd.DatePicker,
            Slider: antd.Slider,
            Collapse: antd.Collapse,
            Tag: antd.Tag,
            Form: antd.Form
        } : {
            Button: ({ children, onClick, type='primary', ...props }) => h('button', { className: `btn btn-${type}`, onClick, ...props }, children),
            Select: ({ value, onChange, options, placeholder, style }) => h('select', { value: value||'', onChange: e=>onChange(e.target.value), style: {width:'100%',padding:'8px 12px',borderRadius:'4px',border:'1px solid #d9d9d9',...style} }, [h('option',{value:''},placeholder),...(options||[]).map(o=>h('option',{key:o.value,value:o.value},o.label))]),
            Input: ({ value, onChange, placeholder, style }) => h('input', { value: value||'', onChange: e=>onChange(e.target.value), placeholder, style: {width:'100%',padding:'8px 12px',borderRadius:'4px',border:'1px solid #d9d9d9',...style} }),
            DatePicker: ({ value, onChange, placeholder, style }) => h('input', { type:'date', value: value||'', onChange: e=>onChange(e.target.value), placeholder, style: {width:'100%',padding:'8px 12px',borderRadius:'4px',border:'1px solid #d9d9d9',...style} }),
            Slider: ({ value, onChange, min=0, max=100, marks }) => h('div',{className:'slider-container'},[h('input',{type:'range',min,max,step:1,value,onChange:e=>onChange(parseInt(e.target.value)),style:{width:'100%'}}),h('div',{style:{display:'flex',justifyContent:'space-between',fontSize:'12px',color:'#999'}},Object.entries(marks||{}).map(([k,v])=>h('span',{key:k},v)))]),
            Collapse: ({ items, activeKey, onChange }) => h('div',{},[h('div',{style:{display:'flex',gap:'8px',marginBottom:'16px'}},Object.keys(items).map(k=>h('button',{key:k,onClick:()=>onChange?.(k===activeKey?[]:[k]),style:{padding:'8px 16px',border:'1px solid #d9d9d9',borderRadius:'4px',background:activeKey?.includes(k)?'var(--primary-color)':'#fff',color:activeKey?.includes(k)?'#fff':'#333',cursor:'pointer'}},k))),activeKey?.length&&items[activeKey[0]]]),
            Form: ({ children, layout='vertical', onFinish }) => h('form', { onSubmit: e => { e.preventDefault(); onFinish?.(new FormData(e.target)); } }, children)
        };

        const { Button, Select, Input, DatePicker, Slider, Collapse, Tag, Form } = comps;

        const s = Filters.getState();
        const countries = DataStore.getUniqueCountries();
        const levels = DataStore.getUniqueLevels();
        const tags = DataStore.getUniqueTags();
        const activeFilterCount = [s.countries?.length, s.levels?.length, s.tags?.length, s.fundingMin > 0].filter(Boolean).length;

        // Passed opportunities are hidden; the rest rank by deadline closeness.
        const visible = filtered.filter(o => UI.deadlineState(o).key !== 'passed');
        function matchQuick(o, q) {
            const st = UI.deadlineState(o);
            if (q === 'urgent') return st.key === 'urgent';
            if (q === 'open') return st.key === 'urgent' || st.key === 'soon' || st.key === 'open';
            if (q === 'full') return (Number(o.fundingPercent) || 0) >= 100;
            return true;
        }
        const quickDefs = [
            ['all', 'All'],
            ['urgent', 'Closing soon'],
            ['open', 'Open'],
            ['full', 'Full rides']
        ];
        function byCloseness(list) {
            if (s.sortBy !== 'deadline') return list;
            return [...list].sort((a, b) => {
                const da = UI.deadlineState(a).days;
                const db = UI.deadlineState(b).days;
                const va = da === null ? Number.MAX_SAFE_INTEGER : da;
                const vb = db === null ? Number.MAX_SAFE_INTEGER : db;
                return va - vb;
            });
        }
        const displayed = byCloseness(visible.filter(o => matchQuick(o, quick)));

        return h('div', { className: 'page list' }, [
            h('div', { className: 'page-header' }, [
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, [
                    h('img', { src: ASSETS.logo, alt: '', style: { width: '32px', height: '32px' } }),
                    h('h1', {}, 'Opportunities I\'m Tracking')
                ]),
                h('a', { href: 'admin.html', className: 'btn btn-ghost' }, 'Add Opportunity')
            ]),

            h('div', { className: 'section filters-section' }, [
                h('details', {
                    className: 'filters-shell',
                    open: filtersOpen,
                    onToggle: e => setFiltersOpen(e.target.open)
                }, [
                    h('summary', { className: 'filters-summary' }, [
                        h('span', { className: 'filters-summary-title' }, 'Filters'),
                        h('span', { className: 'filters-summary-hint' }, activeFilterCount ? `${activeFilterCount} active` : 'country · level · funding · tags')
                    ]),
                    h(Form, { onSubmit: e => e.preventDefault() }, [
                    h('div', { className: 'filter-grid' }, [
                        h('div', { className: 'filter-item' }, [
                            h('label', { htmlFor: 'countries' }, 'Countries'),
                            h(Select, { id: 'countries', mode: 'multiple', placeholder: 'All', value: s.countries, onChange: v => Filters.setState({ countries: v }), options: countries.map(c => ({ value: c, label: c })) })
                        ]),
                        h('div', { className: 'filter-item' }, [
                            h('label', { htmlFor: 'levels' }, 'Level'),
                            h(Select, { id: 'levels', mode: 'multiple', placeholder: 'All', value: s.levels, onChange: v => Filters.setState({ levels: v }), options: levels.map(l => ({ value: l, label: l })) })
                        ]),
                        h('div', { className: 'filter-item' }, [
                            h('label', { htmlFor: 'fundingPercent' }, 'Funding %'),
                            h(Slider, { id: 'fundingPercent', min: 0, max: 100, step: 25, value: s.fundingMin, onChange: v => Filters.setState({ fundingMin: v }), marks: {0:'0',25:'25',50:'50',75:'75',100:'100'} })
                        ]),
                        h('div', { className: 'filter-item' }, [
                            h('label', { htmlFor: 'tags' }, 'Tags'),
                            h(Select, { id: 'tags', mode: 'multiple', placeholder: 'All', value: s.tags, onChange: v => Filters.setState({ tags: v }), options: tags.map(t => ({ value: t, label: t })) })
                        ])
                    ])
                ])
                ])
            ]),

            h('div', { className: 'section' }, [
                // Search stays out of the collapsible filters - it is the primary
                // mobile tool and must never need a tap to reveal.
                h('div', { className: 'search-row' }, [
                    h(Input, { id: 'search', placeholder: 'Search opportunities...', value: s.search, onChange: e => Filters.setState({ search: e.target.value }) })
                ]),
                h('div', { className: 'quick-chips', role: 'tablist', 'aria-label': 'Quick filters' },
                    quickDefs.map(([key, label]) => {
                        const count = visible.filter(o => matchQuick(o, key)).length;
                        return h('button', {
                            key,
                            role: 'tab',
                            'aria-selected': quick === key,
                            className: `quick-chip${quick === key ? ' is-active' : ''}`,
                            onClick: () => setQuick(key)
                        }, `${label} ${count}`);
                    })
                ),
                h('h2', {}, `Results (${displayed.length} of ${visible.length})`),
                displayed.length === 0 ? h('div', { className: 'empty-state empty-state-no-opportunities' }, [
                    h('img', { className: 'empty-state-icon', src: ASSETS.emptyStates['no-opportunities'], alt: 'No results found' }),
                    h('h3', { className: 'empty-state-title' }, 'No opportunities match your filters'),
                    h('p', { className: 'empty-state-desc' }, 'Try adjusting your filters or search terms.'),
                    h(Button, { type: 'text', onClick: () => { Filters.reset(); setQuick('all'); } }, 'Reset all filters')
                ]) : h('div', { className: 'card-list' }, displayed.map(opp => {
                    const st = UI.deadlineState(opp);
                    const tier = UI.valueTier(opp);
                    const dt = opp.deadline ? new Date(opp.deadline + 'T00:00:00') : null;
                    const mon = dt ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dt.getMonth()] : '--';
                    const day = dt ? dt.getDate() : '';
                    return h('article', { className: `card-item is-${st.key}`, key: opp.id }, [
                        h('div', { className: 'card-head' }, [
                            h('span', { className: 'card-date', 'aria-hidden': 'true' }, [
                                h('span', { className: 'card-date-month' }, mon),
                                h('span', { className: 'card-date-day' }, day)
                            ]),
                            h('div', { className: 'card-head-main' }, [
                                h('h3', {}, h('a', { href: `#/detail/${opp.slug}`, className: 'card-link' }, opp.title)),
                                h('p', { className: 'card-provider' }, [opp.provider, opp.country].filter(Boolean).join(' · '))
                            ])
                        ]),
                        h('div', { className: 'card-meta' }, [
                            h('span', { className: `tag tag-deadline-${st.key}` }, st.label),
                            h('span', { className: `tag tag-value-${tier.key}` }, tier.label),
                            opp.applicationStatus && opp.applicationStatus !== 'saved' &&
                                h('span', { className: `tag tag-status-${opp.applicationStatus}` }, opp.applicationStatus.replace(/-/g, ' '))
                        ])
                    ]);
                }))
            ]),

            h(BottomNav)
        ]);
    }

    function UniversitiesPage() {
        const [data, setData] = React.useState({});

        React.useEffect(() => {
            const unsub = DataStore.onChange(d => {
                // Passed opportunities are hidden from the journal views.
                const ops = (d?.opportunities || []).filter(o => UI.deadlineState(o).key !== 'passed');
                const byUni = {};
                ops.forEach(opp => {
                    (opp.universities || [opp.provider]).forEach(uni => {
                        if (!byUni[uni]) byUni[uni] = { name: uni, country: opp.country, count: 0, fullRides: 0, nextDeadline: null, opportunities: [] };
                        byUni[uni].count++;
                        if (opp.fundingPercent >= 100) byUni[uni].fullRides++;
                        if (opp.deadline && UI.deadlineState(opp).key !== 'passed') {
                            if (!byUni[uni].nextDeadline || opp.deadline < byUni[uni].nextDeadline) {
                                byUni[uni].nextDeadline = opp.deadline;
                            }
                        }
                        byUni[uni].opportunities.push(opp);
                    });
                });
                setData(byUni);
            });
            DataStore.init();
            return unsub;
        }, []);

        return h('div', { className: 'page universities' }, [
            h('div', { className: 'page-header' }, [
                h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, [
                    h('img', { src: ASSETS.logo, alt: '', style: { width: '32px', height: '32px' } }),
                    h('h1', {}, 'Universities & Organizations')
                ]),
                h('a', { href: '#/list', className: 'btn btn-ghost' }, 'Back to My Research')
            ]),

            h('div', { className: 'section' }, [
                h('h2', {}, `${Object.keys(data).length} Institutions`),
                h('div', { className: 'university-list' }, Object.values(data).sort((a,b) => b.fullRides - a.fullRides || b.count - a.count).map(uni => h('article', { className: 'card-item', key: uni.name }, [
                    h('h3', {}, uni.name),
                    h('p', { className: 'card-provider' }, uni.country),
                    h('div', { className: 'card-meta' }, [
                        h('span', { className: 'tag tag-country' }, uni.country),
                        h('span', { className: 'tag tag-funding' }, `${uni.fullRides} full rides`)
                    ]),
                    h('p', {}, `${uni.count} opportunity${uni.count !== 1 ? 's' : ''} tracked`),
                    h('a', { href: `#/list?universities=${encodeURIComponent(uni.name)}`, className: 'btn-ghost' }, 'View Opportunities')
                ])))
                ]),
                h(BottomNav)
            ]);
    }

    function DetailPage({ params }) {
        const [opp, setOpp] = React.useState(null);
        const slug = params?.slug;

        // Always stay subscribed so notes/tasks edits re-render immediately.
        React.useEffect(() => {
            const sync = d => {
                const found = d?.opportunities?.find(o => o.slug === slug);
                if (found) setOpp(found);
            };
            setOpp(DataStore.getBySlug(slug) || null);
            const unsub = DataStore.onChange(sync);
            return unsub;
        }, [slug]);

        const [activeTab, setActiveTab] = React.useState('detail-requirements');
        const [notesValue, setNotesValue] = React.useState('');
        const [notesSaved, setNotesSaved] = React.useState(false);
        const [newTask, setNewTask] = React.useState('');

        React.useEffect(() => { setNotesValue(opp?.notes || ''); }, [opp?.id]);

        // Keep the section tabs honest: the highlighted tab follows the section
        // actually on screen while reading, not just the last one clicked.
        React.useEffect(() => {
            if (!opp || !window.IntersectionObserver) return;
            const obs = new IntersectionObserver(entries => {
                entries.forEach(en => { if (en.isIntersecting) setActiveTab(en.target.id); });
            }, { rootMargin: '-20% 0px -65% 0px' });
            ['detail-requirements', 'detail-notes', 'detail-tasks', 'detail-history'].forEach(id => {
                const el = document.getElementById(id);
                if (el) obs.observe(el);
            });
            return () => obs.disconnect();
        }, [opp]);

        if (!opp) {
            return h('div', { className: 'page detail', style: { textAlign: 'center', padding: '80px 24px' } }, [
                h('img', { src: ASSETS.owlMascot, alt: 'Loading', style: { width: '80px', height: '80px', marginBottom: '16px', opacity: 0.5 } }),
                h('h1', {}, 'Loading opportunity...')
            ]);
        }

        const jumpTo = id => () => {
            setActiveTab(id);
            const el = document.getElementById(id);
            if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };

        const st = UI.deadlineState(opp);
        const tier = UI.valueTier(opp);

        const saveNotes = () => {
            DataStore.update(opp.id, { notes: notesValue });
            setNotesSaved(true);
            setTimeout(() => setNotesSaved(false), 1600);
        };

        const addTask = () => {
            const text = newTask.trim();
            if (!text) return;
            DataStore.update(opp.id, { tasks: [...(opp.tasks || []), { text, done: false }] });
            setNewTask('');
        };

        const glance = [
            ['Deadline', opp.deadlineHuman || opp.deadline || 'No deadline'],
            ['Funding', `${opp.fundingPercent}%${opp.fundingType ? ' ' + opp.fundingType : ''}`],
            ['Level', opp.level || 'master'],
            ['Country', opp.country || '-'],
            ['Verified', opp.verifiedAt || '-'],
            ['Confidence', `${Math.round((opp.confidence || 1) * 100)}%`]
        ];

        return h('div', { className: 'page detail' }, [
            h('div', { className: `detail-hero is-${st.key}` }, [
                h('a', { href: '#/list', className: 'detail-back' }, '‹ Opportunities'),
                h('h1', { className: 'detail-title' }, opp.title),
                h('p', { className: 'detail-provider' }, opp.provider),
                h('div', { className: 'detail-badges' }, [
                    h('span', { className: `tag tag-deadline-${st.key}` }, st.label),
                    h('span', { className: `tag tag-value-${tier.key}` }, tier.label),
                    opp.country && h('span', { className: 'tag tag-country' }, opp.country)
                ]),
                h('p', { className: 'detail-countdown' },
                    st.days === null ? 'No deadline recorded'
                        : st.days < 0 ? [h('strong', { key: 'n' }, String(Math.abs(st.days))), ' days ago']
                        : st.days === 0 ? [h('strong', { key: 'n' }, 'Today'), ' is the last day']
                        : [h('strong', { key: 'n' }, String(st.days)), st.days === 1 ? ' day left' : ' days left']),
                h('div', { className: 'detail-cta' }, [
                    opp.url && h('a', { href: opp.url, target: '_blank', rel: 'noopener', className: 'btn btn-primary' }, 'Apply on official page'),
                    h('a', { href: '#/list', className: 'btn btn-secondary' }, 'Back to opportunities')
                ])
            ]),

            st.key === 'passed' && h('div', { className: 'alert alert-warning', role: 'status' },
                `This opportunity closed ${Math.abs(st.days)} days ago. Check the official page for the next cycle.`),

            h('dl', { className: 'glance-grid' }, glance.map(([k, v]) =>
                h('div', { className: 'glance-item', key: k }, [h('dt', {}, k), h('dd', {}, String(v))])
            )),

            opp.summary && h('section', { className: 'detail-block' }, [
                h('h2', {}, 'Summary'),
                h('p', {}, opp.summary)
            ]),

            opp.coverage && h('section', { className: 'detail-block' }, [
                h('h2', {}, "What's covered"),
                h('p', {}, opp.coverage)
            ]),

            h('div', { className: 'tabs-wrap', role: 'tablist', 'aria-label': 'Sections' }, [
                [['detail-requirements', 'Eligibility'], ['detail-notes', 'My notes'], ['detail-tasks', 'Tasks'], ['detail-history', 'History']].map(([id, label]) =>
                    h('button', {
                        key: id,
                        className: `tab-btn${activeTab === id ? ' active' : ''}`,
                        role: 'tab',
                        'aria-selected': activeTab === id,
                        onClick: jumpTo(id)
                    }, label)
                )
            ]),

            h('section', { className: 'detail-block', id: 'detail-notes' }, [
                h('h2', {}, 'My notes'),
                h('textarea', {
                    className: 'detail-textarea',
                    value: notesValue,
                    onChange: e => setNotesValue(e.target.value),
                    rows: 6,
                    placeholder: 'What do I think about this opportunity?'
                }),
                h('div', { className: 'detail-block-actions' }, [
                    notesSaved && h('span', { className: 'saved-note', role: 'status' }, 'Saved'),
                    h('button', { className: 'btn btn-primary btn-sm', onClick: saveNotes }, 'Save notes')
                ])
            ]),

            h('section', { className: 'detail-block', id: 'detail-requirements' }, [
                h('h2', {}, 'Eligibility'),
                h('p', { className: 'detail-prose' }, opp.eligibility || 'Not specified on record. Check the official page.')
            ]),

            h('section', { className: 'detail-block', id: 'detail-tasks' }, [
                h('h2', {}, 'Tasks'),
                (opp.tasks || []).length
                    ? h('ul', { className: 'task-list' }, opp.tasks.map((task, i) => h('li', { key: i }, [
                        h('input', { type: 'checkbox', checked: task.done, onChange: e => { const updated = [...opp.tasks]; updated[i] = { ...updated[i], done: e.target.checked }; DataStore.update(opp.id, { tasks: updated }); } }),
                        h('span', { className: 'task-text', style: { textDecoration: task.done ? 'line-through' : 'none' } }, task.text),
                        task.dueDate && h('span', { className: 'task-due' }, `Due: ${UI.formatDaysUntil(task.dueDate)}`)
                    ])))
                    : h('p', { className: 'detail-muted' }, 'No tasks yet. Add the first step below.'),
                h('div', { className: 'task-add-row' }, [
                    h('input', {
                        className: 'task-add-input',
                        value: newTask,
                        placeholder: 'Add a task, e.g. request transcript',
                        onChange: e => setNewTask(e.target.value),
                        onKeyDown: e => { if (e.key === 'Enter') addTask(); }
                    }),
                    h('button', { className: 'btn btn-secondary btn-sm', onClick: addTask }, 'Add')
                ])
            ]),

            h('div', { className: 'section', id: 'detail-history' }, [
                h('h2', {}, 'History'),
                h('div', { className: 'history-list' }, [
                    h('div', { className: 'history-item' }, [
                        h('span', { className: 'history-label' }, 'Created'),
                        h('span', { className: 'history-value' }, opp.createdAt)
                    ]),
                    h('div', { className: 'history-item' }, [
                        h('span', { className: 'history-label' }, 'Last Updated'),
                        h('span', { className: 'history-value' }, opp.updatedAt)
                    ]),
                    h('div', { className: 'history-item' }, [
                        h('span', { className: 'history-label' }, 'Verified'),
                        h('span', { className: 'history-value' }, opp.verifiedAt)
                    ])
                ])
            ]),

            h(BottomNav)
        ]);
    }

    function init() {
        Router.addRoute('/', () => h(DashboardView));
        // Component routes must be rendered as elements, not called as plain
        // functions - calling them directly breaks React hooks.
        Router.addRoute('/list', () => h(ListPage));
        Router.addRoute('/universities', () => h(UniversitiesPage));
        Router.addRoute('/detail/:slug', ctx => h(DetailPage, { params: ctx.params }));
        Router.addRoute('*', () => h(DashboardView));
        Router.start();
        DataStore.init();
    }

    return { init };
})();

window.App = App;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}