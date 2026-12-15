/**
 * My Journal - CRUD interface for my opportunities
 * Diary-first form for tracking personal application progress
 */

const AdminPanel = (function() {
    // Lazy React references — only accessed inside render functions, never at module load time
    const h = (...args) => window.React?.createElement(...args);
    const useState = (...args) => window.React?.useState(...args);
    const useEffect = (...args) => window.React?.useEffect(...args);
    const useRef = (...args) => window.React?.useRef(...args);
    const antd = window.antd || {};
    const UI = window.UI || {};
    const DataStore = window.DataStore || {};
    const Filters = window.Filters || {};

    let isAntd = !!window.antd;

    // ===== FALLBACK COMPONENTS (used when Ant Design not available) =====

    const FallbackForm = ({ initialValues = {}, onFinish, children }) => {
        const [values, setValues] = useState(initialValues);
        const [errors, setErrors] = useState({});
        const [touched, setTouched] = useState({});

        const handleSubmit = (e) => {
            e.preventDefault();
            const newErrors = {};
            // Only validate fields that have required rule
            React.Children.forEach(children, child => {
                if (React.isValidElement(child) && child.props?.name) {
                    const rules = child.props.rules || [];
                    if (rules.some(r => r.required)) {
                        const val = values[child.props.name];
                        if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
                            newErrors[child.props.name] = 'Required';
                        }
                    }
                }
            });
            if (Object.keys(newErrors).length) {
                setErrors(newErrors);
                setTouched(Object.keys(values).reduce((acc, k) => ({ ...acc, [k]: true }), {}));
                return;
            }
            onFinish(values);
        };

        const handleChange = (name, value) => {
            setValues(v => ({ ...v, [name]: value }));
            setErrors(e => ({ ...e, [name]: undefined }));
        };

        const handleBlur = (name) => {
            setTouched(t => ({ ...t, [name]: true }));
        };

        return h('form', { className: 'admin-form', onSubmit: handleSubmit }, [
            React.Children.map(children, child => 
                React.isValidElement(child) 
                    ? React.cloneElement(child, { 
                        value: values[child.props.name] ?? '',
                        onChange: (v) => handleChange(child.props.name, v),
                        onBlur: () => handleBlur(child.props.name),
                        error: errors[child.props.name] && touched[child.props.name] ? errors[child.props.name] : null,
                        label: child.props.label,
                        required: child.props.rules?.some(r => r.required)
                    }) 
                    : child
            ),
            h('div', { className: 'admin-form-actions' }, [
                h('button', { type: 'button', className: 'btn btn-secondary', onClick: () => onFinish(null) }, 'Cancel'),
                h('button', { type: 'submit', className: 'btn btn-primary' }, 'Save')
            ])
        ]);
    };

    const FallbackFormItem = ({ label, name, required, value, onChange, onBlur, error, children }) => {
        return h('div', { className: 'form-item' }, [
            label && h('label', { className: 'form-label' }, 
                label, 
                required && h('span', { className: 'required-indicator' }, '*')
            ),
            React.isValidElement(children) 
                ? React.cloneElement(children, { 
                    value, 
                    onChange: (v) => onChange?.(v),
                    onBlur: () => onBlur?.(name),
                    className: `form-input ${error ? 'has-error' : ''}`
                })
                : children,
            error && h('div', { className: 'form-error' }, error)
        ]);
    };

    const FallbackInput = ({ value, onChange, onBlur, placeholder, type='text', className = '' }) =>
        h('input', { className: `form-input ${className}`, type, value: value ?? '', onChange: e => onChange(e.target.value), onBlur, placeholder });

    const FallbackTextArea = ({ value, onChange, onBlur, placeholder, rows=4, className = '' }) =>
        h('textarea', { className: `form-textarea ${className}`, value: value ?? '', onChange: e => onChange(e.target.value), onBlur, placeholder, rows });

    const FallbackSelect = ({ value, onChange, onBlur, options, placeholder, className = '' }) =>
        h('select', { className: `form-select ${className}`, value: value ?? '', onChange: e => onChange(e.target.value), onBlur }, [
            h('option', { value: '' }, placeholder),
            ...(options || []).map(opt => h('option', { key: opt.value, value: opt.value }, opt.label))
        ]);

    const FallbackSlider = ({ value, onChange, min=0, max=100, step=1, marks, className = '' }) =>
        h('div', { className: `form-slider ${className}` }, [
            h('input', { type: 'range', min, max, step, value, onChange: e => onChange(parseInt(e.target.value, 10)) }),
            h('div', { className: 'slider-marks' },
                Object.entries(marks || {}).map(([k, v]) => h('span', { key: k }, v))
            )
        ]);

    const FallbackDatePicker = ({ value, onChange, onBlur, placeholder, className = '' }) =>
        h('input', { type: 'date', className: `form-input ${className}`, value: value || '', onChange: e => onChange(e.target.value), onBlur, placeholder });

    const FallbackTagInput = ({ value, onChange, onBlur, placeholder, options=[], className = '' }) => {
        const [inputVal, setInputVal] = useState('');
        // Accept both arrays and comma-separated strings
        const tags = Array.isArray(value) ? value : (value ? String(value).split(',').map(s => s.trim()).filter(Boolean) : []);
        
        const addTag = (tag) => {
            const trimmed = tag.trim();
            if (trimmed && !tags.includes(trimmed)) {
                onChange([...tags, trimmed]);
            }
            setInputVal('');
        };
        
        const removeTag = (tag) => {
            onChange(tags.filter(t => t !== tag));
        };

        return h('div', { className: `tag-input ${className}` }, [
            ...tags.map(tag => h('span', { key: tag, className: 'tag-input-tag' }, [
                tag,
                h('span', { className: 'tag-input-tag-remove', onClick: () => removeTag(tag) }, '×')
            ])),
            h('input', { 
                type: 'text', 
                value: inputVal, 
                onChange: e => setInputVal(e.target.value),
                onBlur,
                onKeyDown: e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(inputVal); } },
                placeholder: tags.length ? '' : placeholder,
                className: 'tag-input-field'
            })
        ]);
    };

    const FallbackUpload = ({ value, onChange, accept, className = '' }) => {
        const [files, setFiles] = useState(value || []);
        
        const handleChange = (e) => {
            const newFiles = Array.from(e.target.files);
            const combined = [...files, ...newFiles];
            setFiles(combined);
            onChange(combined);
        };

        return h('div', { className: `form-upload ${className}` }, [
            h('input', { type: 'file', multiple: true, accept, onChange: handleChange, className: 'upload-input', ref: el => window.fileInputRef = el }),
            h('button', { type: 'button', className: 'btn btn-secondary', onClick: () => window.fileInputRef?.click() }, 'Upload Files'),
            files.length && h('ul', { className: 'upload-file-list' }, 
                files.map((f, i) => h('li', { key: i }, `${f.name} (${(f.size/1024).toFixed(1)} KB)`))
            )
        ]);
    };

    const FallbackSwitch = ({ value, onChange, checkedChildren='On', unCheckedChildren='Off', className = '' }) =>
        h('label', { className: `form-switch ${className}` }, [
            h('input', { type: 'checkbox', checked: value, onChange: e => onChange(e.target.checked) }),
            h('span', {}, value ? checkedChildren : unCheckedChildren)
        ]);

    // Get form components based on Ant Design availability
    function getFormComponents() {
        if (isAntd) {
            const { Form, Input, TextArea, Select, Slider, DatePicker, Upload, Switch, Tag } = antd;
            return { Form, FormItem: Form.Item, Input, TextArea, Select, Slider, DatePicker, Upload, Switch, Tag };
        }
        return { 
            Form: FallbackForm, 
            FormItem: FallbackFormItem, 
            Input: FallbackInput, 
            TextArea: FallbackTextArea, 
            Select: FallbackSelect, 
            Slider: FallbackSlider, 
            DatePicker: FallbackDatePicker, 
            Upload: FallbackUpload, 
            Switch: FallbackSwitch,
            Tag: ({ children, color, onClose, closable }) => h('span', { 
                className: `tag tag-${color} ${closable ? 'closable' : ''}`, 
                onClick: closable ? onClose : undefined
            }, [children, closable && h('span', { onClick: e => { e.stopPropagation(); onClose?.(); } }, '×')])
        };
    }

    // ===== SHARED HELPERS =====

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
            // Diary fields
            applicationStatus: 'saved', priority: 'medium', interestLevel: 'medium',
            personalNotes: '', appliedAt: null, interviewDate: null, offerDate: null,
            rejectedAt: null, documentLinks: [], reminderDate: null, mood: 'neutral'
        };
    }

    function fundingColor(pct) {
        if (pct >= 100) return 'success';
        if (pct >= 75) return 'processing';
        if (pct >= 50) return 'warning';
        return 'default';
    }

    function fundingLabel(pct) {
        if (pct >= 100) return 'Full Ride';
        if (pct >= 75) return 'High Funding';
        if (pct >= 50) return 'Partial';
        return 'Low';
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ===== REACT COMPONENT =====

    function AdminPanelComponent({ onClose }) {
        const comps = getFormComponents();
        const { Form, FormItem, Input, TextArea, Select, Slider, DatePicker, Upload, Switch, Tag } = comps;
        
        const [editingId, setEditingId] = useState(null);
        const [formValues, setFormValues] = useState(getEmptyForm());
        const [showForm, setShowForm] = useState(false);
        const [opportunities, setOpportunities] = useState([]);
        const [loading, setLoading] = useState(false);
        const [error, setError] = useState(null);
        const modalRef = useRef(null);

        useEffect(() => {
            const unsub = DataStore.onChange(data => {
                setOpportunities(data?.opportunities || []);
            });
            DataStore.init();
            return unsub;
        }, []);

        // Focus trap for modal
        useEffect(() => {
            if (showForm && modalRef.current) {
                UI.enableFocusTrap(modalRef.current);
            }
            return () => {
                if (showForm) {
                    UI.disableFocusTrap();
                }
            };
        }, [showForm]);

        function handleEdit(opp) {
            setEditingId(opp.id);
            setFormValues({
                ...opp,
                tags: opp.tags || [],
                universities: opp.universities || [],
                fields: opp.fields || [],
                documents: opp.documents || [],
                tasks: opp.tasks || []
            });
            setShowForm(true);
        }

        function handleNew() {
            setEditingId(null);
            setFormValues(getEmptyForm());
            setShowForm(true);
        }

        function handleDelete(id) {
            if (window.confirm('Remove this from my journal?')) {
                DataStore.delete(id);
            }
        }

        function handleSubmit(values) {
            if (!values) { setShowForm(false); return; }
            setLoading(true);
            setError(null);
            
            const payload = {
                ...values,
                fundingPercent: parseInt(values.fundingPercent, 10) || 0,
                confidence: parseFloat(values.confidence) || 1.0,
                tags: Array.isArray(values.tags) ? values.tags : (values.tags ? String(values.tags).split(',').map(s => s.trim()).filter(Boolean) : []),
                universities: Array.isArray(values.universities) ? values.universities : (values.universities ? String(values.universities).split(',').map(s => s.trim()).filter(Boolean) : []),
                fields: Array.isArray(values.fields) ? values.fields : (values.fields ? String(values.fields).split(',').map(s => s.trim()).filter(Boolean) : []),
                documents: Array.isArray(values.documents) ? values.documents : [],
                tasks: Array.isArray(values.tasks) ? values.tasks : []
            };

            const promise = editingId 
                ? DataStore.update(editingId, payload)
                : DataStore.create(payload);

            promise
                .then(() => {
                    setShowForm(false);
                    setEditingId(null);
                    setFormValues(getEmptyForm());
                    if (isAntd) antd.message.success(editingId ? 'Updated my notes' : 'Saved to my journal');
                })
                .catch(err => {
                    setError(err.message);
                    if (isAntd) antd.message.error(err.message);
                })
                .finally(() => setLoading(false));
        }

        function renderForm() {
            if (!showForm) return null;
            
            return h('div', { className: 'modal-backdrop admin-modal-backdrop', onClick: () => setShowForm(false) }, [
                h('div', { 
                    className: 'modal admin-modal', 
                    ref: modalRef,
                    onClick: e => e.stopPropagation() 
                }, [
                    h('div', { className: 'modal-header admin-modal-header' }, [
                        h('h3', {}, editingId ? 'Edit in My Journal' : 'Add to My Journal'),
                        h('button', { className: 'modal-close', onClick: () => setShowForm(false) }, '×')
                    ]),
                    h('div', { className: 'modal-body admin-modal-body' }, [
                        h(Form, { initialValues: formValues, onFinish: handleSubmit, layout: 'vertical', id: 'admin-form' }, [
                            // Diary section (front and center)
                            h('div', { className: 'form-row' }, [
                                h(FormItem, { label: "What's this opportunity? *", name: 'title', rules: [{ required: true }] }, h(Input, { placeholder: 'Scholarship name' })),
                                h(FormItem, { label: "Who's offering it *", name: 'provider', rules: [{ required: true }] }, h(Input, { placeholder: 'University / Organization' }))
                            ]),
                            h('div', { className: 'form-row' }, [
                                h(FormItem, { label: 'Country *', name: 'country', rules: [{ required: true }] }, 
                                    h(Select, { placeholder: 'Select country', options: [...new Set(opportunities.map(o => o.country).filter(Boolean))].sort().map(c => ({ value: c, label: c })) }
                                )),
                                h(FormItem, { label: 'Level *', name: 'level', rules: [{ required: true }] }, 
                                    h(Select, { placeholder: 'Level', options: [{value:'master',label:'Master'},{value:'phd',label:'PhD'},{value:'any',label:'Any'}].map(o => ({value:o.value,label:o.label})) }
                                )),
                                h(FormItem, { label: 'Funding % *', name: 'fundingPercent', rules: [{ required: true }] }, 
                                    h(Input, { type: 'number', min: 0, max: 100, placeholder: '100' })
                                )
                            ]),
                            h('div', { className: 'form-row' }, [
                                h(FormItem, { label: "My status with this one", name: 'applicationStatus' }, 
                                    h(Select, { options: [
                                        {value:'saved',label:'Saved — just bookmarked'},
                                        {value:'interested',label:'Interested — thinking about it'},
                                        {value:'applying',label:'Applying — working on it'},
                                        {value:'interview',label:'Interview stage'},
                                        {value:'offer',label:'Offer received'},
                                        {value:'rejected',label:'Not this time'},
                                        {value:'not-applying',label:'Not applying'}
                                    ].map(o => ({value:o.value,label:o.label})) }
                                )),
                                h(FormItem, { label: 'How excited am I', name: 'priority' }, 
                                    h(Select, { options: [
                                        {value:'high',label:'High — top priority'},
                                        {value:'medium',label:'Medium'},
                                        {value:'low',label:'Low — just in case'}
                                    ].map(o => ({value:o.value,label:o.label})) }
                                )),
                                h(FormItem, { label: 'My mood about it', name: 'mood' }, 
                                    h(Select, { options: [
                                        {value:'neutral',label:'Neutral'},
                                        {value:'excited',label:'Excited'},
                                        {value:'anxious',label:'Anxious'},
                                        {value:'hopeful',label:'Hopeful'},
                                        {value:'discouraged',label:'Discouraged'}
                                    ].map(o => ({value:o.value,label:o.label})) }
                                ))
                            ]),
                            h(FormItem, { label: "My personal notes", name: 'personalNotes' }, h(TextArea, { rows: 6, placeholder: "What do I think about this one?..." })),
                            h(FormItem, { label: 'Remind me before', name: 'reminderDate' }, h(DatePicker, { placeholder: 'YYYY-MM-DD', format: 'YYYY-MM-DD' })),
                            h(FormItem, { label: 'Documents & links', name: 'documentLinks' }, h(FallbackTagInput, { placeholder: 'Add links or document names...' })),
                            // Source Details (collapsed — technical fields)
                            h(Collapse, { 
                                items: {
                                    'source': h('div', {}, [
                                        h('div', { className: 'form-row' }, [
                                            h(FormItem, { label: 'Deadline (ISO)', name: 'deadline' }, 
                                                h(DatePicker, { placeholder: 'YYYY-MM-DD', format: 'YYYY-MM-DD' })
                                            ),
                                            h(FormItem, { label: 'Deadline (Human)', name: 'deadlineHuman' }, h(Input, { placeholder: 'e.g., December 1, 2027' })),
                                            h(FormItem, { label: 'Official URL', name: 'url' }, h(Input, { placeholder: 'https://...' }))
                                        ]),
                                        h(FormItem, { label: 'Summary', name: 'summary' }, h(TextArea, { rows: 3, placeholder: 'One-paragraph summary' })),
                                        h(FormItem, { label: 'Eligibility', name: 'eligibility' }, h(TextArea, { rows: 4, placeholder: 'Eligibility criteria...' })),
                                        h(FormItem, { label: 'Coverage', name: 'coverage' }, h(TextArea, { rows: 3, placeholder: 'What is covered...' })),
                                        h('div', { className: 'form-row' }, [
                                            h(FormItem, { label: 'Confidence (0-1)', name: 'confidence' }, 
                                                h(Slider, { min: 0, max: 1, step: 0.01, marks: {0:'0',0.5:'0.5',1:'1'} })
                                            ),
                                            h(FormItem, { label: 'Failure Mode', name: 'failureMode' }, 
                                                h(Select, { placeholder: 'None', options: [{value:'',label:'None'},{value:'bot_wall_403',label:'Bot Wall (403)'},{value:'date_not_on_page',label:'Date Not on Page'},{value:'wrong_country',label:'Wrong Country'},{value:'page_silent',label:'Page Silent'},{value:'page_changed',label:'Page Changed'},{value:'cycle_between_dates',label:'Cycle Between Dates'}].map(o => ({value:o.value,label:o.label})) }
                                            ))
                                        ]),
                                        h(FormItem, { label: 'Tags (comma-separated)', name: 'tags' }, h(FallbackTagInput, { placeholder: 'Add tags...' })),
                                        h(FormItem, { label: 'Universities (comma-separated)', name: 'universities' }, h(FallbackTagInput, { placeholder: 'Add universities...' })),
                                        h(FormItem, { label: 'Fields (comma-separated)', name: 'fields' }, h(FallbackTagInput, { placeholder: 'Add fields...' })),
                                        h(FormItem, { label: 'Source', name: 'source' }, h(Input, { placeholder: 'e.g., agent-sweep-2026-10-31' })),
                                        h(FormItem, { label: 'Verified At', name: 'verifiedAt' }, h(DatePicker, { placeholder: 'YYYY-MM-DD', format: 'YYYY-MM-DD' }))
                                    ])
                                },
                                activeKey: []
                            })
                        ])
                    ]),
                    h('div', { className: 'modal-footer admin-modal-footer' }, [
                        h('button', { type: 'button', className: 'btn btn-secondary', onClick: () => setShowForm(false) }, 'Cancel'),
                        h('button', { type: 'submit', form: 'admin-form', className: 'btn btn-primary', disabled: loading }, loading ? 'Saving...' : 'Save')
                    ])
                ])
            ]);
        }

        function renderList() {
            return h('div', { className: 'opportunity-list card' }, 
                opportunities.map(opp => 
                    h('div', { key: opp.id, className: 'list-row' }, [
                        h('div', { className: 'list-row-main' }, [
                            h('div', { className: 'list-row-title' }, opp.title),
                            h('div', { className: 'list-row-provider' }, opp.provider)
                        ]),
                        h('span', { className: `tag tag-${fundingColor(opp.fundingPercent)}` }, fundingLabel(opp.fundingPercent)),
                        h('span', { className: 'list-row-deadline' }, opp.deadlineHuman || 'TBD'),
                        h('div', { className: 'list-row-actions' }, [
                            h('button', { className: 'btn btn-sm btn-secondary', onClick: () => handleEdit(opp) }, 'Edit'),
                            h('button', { className: 'btn btn-sm btn-danger', onClick: () => handleDelete(opp.id) }, 'Delete')
                        ])
                    ])
                )
            );
        }

        return h('div', { className: 'admin-panel card' }, [
            h('div', { className: 'admin-panel-header' }, [
                h('h2', {}, 'My Journal'),
                h('button', { className: 'btn btn-primary', onClick: handleNew }, 'Add to My Journal')
            ]),
            error && h('div', { className: 'alert alert-error' }, error),
            h('div', { className: 'admin-list-container card' }, renderList()),
            renderForm()
        ]);
    }

    // ===== VANILLA JS FALLBACK =====

    function renderAdmin(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        if (window.React && window.ReactDOM) {
            const root = window.ReactDOM.createRoot(container);
            root.render(React.createElement(AdminPanelComponent));
        } else {
            // Vanilla fallback - uses design token classes
            container.innerHTML = `
                <div class="admin-panel card">
                    <div class="admin-panel-header">
                        <h2>My Journal</h2>
                        <button class="btn btn-primary" onclick="AdminPanel.showForm()">Add to My Journal</button>
                    </div>
                    <div id="admin-list" class="admin-list-container card"></div>
                    <div id="admin-form-container"></div>
                </div>
            `;
            renderAdminList();
        }
    }

    function renderAdminList() {
        const container = document.getElementById('admin-list');
        if (!container) return;
        const ops = DataStore.getAll();
        container.innerHTML = ops.map(opp => `
            <div class="list-row">
                <div class="list-row-main">
                    <div class="list-row-title">${escapeHtml(opp.title)}</div>
                    <div class="list-row-provider">${escapeHtml(opp.provider)}</div>
                </div>
                <span class="tag tag-${fundingColor(opp.fundingPercent)}">${fundingLabel(opp.fundingPercent)}</span>
                <span class="list-row-deadline">${escapeHtml(opp.deadlineHuman || 'TBD')}</span>
                <div class="list-row-actions">
                    <button class="btn btn-sm btn-secondary" onclick="AdminPanel.edit('${escapeHtml(opp.id)}')">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="AdminPanel.delete('${escapeHtml(opp.id)}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    function showForm(opp = null) {
        const container = document.getElementById('admin-form-container');
        if (!container) return;
        
        const values = opp || getEmptyForm();
        container.innerHTML = `
            <div class="modal-backdrop admin-modal-backdrop" onclick="AdminPanel.hideForm()">
                <div class="modal admin-modal" onclick="event.stopPropagation()">
                    <div class="modal-header admin-modal-header">
                        <h3>${opp ? 'Edit in My Journal' : 'Add to My Journal'}</h3>
                        <button class="modal-close" onclick="AdminPanel.hideForm()">×</button>
                    </div>
                    <div class="modal-body admin-modal-body">
                        <form id="admin-form" onsubmit="return AdminPanel.submit(event)">
                            <div class="form-row">
                                <div class="form-item">
                                    <label class="form-label">What's this opportunity? *<span class="required-indicator">*</span></label>
                                    <input name="title" class="form-input" value="${escapeHtml(values.title)}" placeholder="Scholarship name" required>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Who's offering it *<span class="required-indicator">*</span></label>
                                    <input name="provider" class="form-input" value="${escapeHtml(values.provider)}" placeholder="University / Organization" required>
                                </div>
                            </div>
                            <div class="form-row">
                                <div class="form-item">
                                    <label class="form-label">Country *<span class="required-indicator">*</span></label>
                                    <input name="country" class="form-input" value="${escapeHtml(values.country)}" placeholder="Country" required>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Level *<span class="required-indicator">*</span></label>
                                    <select name="level" class="form-select" required>
                                        <option value="master" ${values.level==='master'?'selected':''}>Master</option>
                                        <option value="phd" ${values.level==='phd'?'selected':''}>PhD</option>
                                        <option value="any" ${values.level==='any'?'selected':''}>Any</option>
                                    </select>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Funding % *<span class="required-indicator">*</span></label>
                                    <input name="fundingPercent" type="number" min="0" max="100" class="form-input" value="${values.fundingPercent}" placeholder="100" required>
                                </div>
                            </div>
                            <div class="form-row">
                                <div class="form-item">
                                    <label class="form-label">My status with this one</label>
                                    <select name="applicationStatus" class="form-select">
                                        <option value="saved" ${values.applicationStatus==='saved'?'selected':''}>Saved — just bookmarked</option>
                                        <option value="interested" ${values.applicationStatus==='interested'?'selected':''}>Interested — thinking about it</option>
                                        <option value="applying" ${values.applicationStatus==='applying'?'selected':''}>Applying — working on it</option>
                                        <option value="interview" ${values.applicationStatus==='interview'?'selected':''}>Interview stage</option>
                                        <option value="offer" ${values.applicationStatus==='offer'?'selected':''}>Offer received</option>
                                        <option value="rejected" ${values.applicationStatus==='rejected'?'selected':''}>Not this time</option>
                                        <option value="not-applying" ${values.applicationStatus==='not-applying'?'selected':''}>Not applying</option>
                                    </select>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">How excited am I</label>
                                    <select name="priority" class="form-select">
                                        <option value="high" ${values.priority==='high'?'selected':''}>High — top priority</option>
                                        <option value="medium" ${values.priority==='medium'?'selected':''}>Medium</option>
                                        <option value="low" ${values.priority==='low'?'selected':''}>Low — just in case</option>
                                    </select>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">My mood about it</label>
                                    <select name="mood" class="form-select">
                                        <option value="neutral" ${values.mood==='neutral'?'selected':''}>Neutral</option>
                                        <option value="excited" ${values.mood==='excited'?'selected':''}>Excited</option>
                                        <option value="anxious" ${values.mood==='anxious'?'selected':''}>Anxious</option>
                                        <option value="hopeful" ${values.mood==='hopeful'?'selected':''}>Hopeful</option>
                                        <option value="discouraged" ${values.mood==='discouraged'?'selected':''}>Discouraged</option>
                                    </select>
                                </div>
                            </div>
                            <div class="form-item">
                                <label class="form-label">My personal notes</label>
                                <textarea name="personalNotes" rows="6" class="form-textarea" placeholder="What do I think about this one?...">${escapeHtml(values.personalNotes)}</textarea>
                            </div>
                            <div class="form-item">
                                <label class="form-label">Remind me before</label>
                                <input name="reminderDate" type="date" class="form-input" value="${values.reminderDate || ''}">
                            </div>
                            <div class="form-item">
                                <label class="form-label">Documents & links</label>
                                <input name="documentLinks" class="form-input" value="${Array.isArray(values.documentLinks)?values.documentLinks.join(', '):values.documentLinks}" placeholder="Add links or document names...">
                            </div>
                            <details class="source-details" style="margin-top: var(--space-4); border: 1px solid var(--border-color); border-radius: var(--border-radius); padding: var(--space-3); background: var(--bg-color-alt);">
                                <summary style="cursor: pointer; font-weight: var(--font-weight-semibold); list-style: none;">Source Details (technical)</summary>
                                <div class="form-row" style="margin-top: var(--space-3);">
                                    <div class="form-item">
                                        <label class="form-label">Deadline (ISO)</label>
                                        <input name="deadline" type="date" class="form-input" value="${values.deadline}">
                                    </div>
                                    <div class="form-item">
                                        <label class="form-label">Deadline (Human)</label>
                                        <input name="deadlineHuman" class="form-input" value="${escapeHtml(values.deadlineHuman)}" placeholder="e.g., December 1, 2027">
                                    </div>
                                    <div class="form-item">
                                        <label class="form-label">Official URL</label>
                                        <input name="url" class="form-input" value="${escapeHtml(values.url)}" placeholder="https://...">
                                    </div>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Summary</label>
                                    <textarea name="summary" rows="3" class="form-textarea" placeholder="One-paragraph summary">${escapeHtml(values.summary)}</textarea>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Eligibility</label>
                                    <textarea name="eligibility" rows="4" class="form-textarea" placeholder="Eligibility criteria...">${escapeHtml(values.eligibility)}</textarea>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Coverage</label>
                                    <textarea name="coverage" rows="3" class="form-textarea" placeholder="What is covered...">${escapeHtml(values.coverage)}</textarea>
                                </div>
                                <div class="form-row" style="margin-top: var(--space-3);">
                                    <div class="form-item">
                                        <label class="form-label">Confidence (0-1)</label>
                                        <input name="confidence" type="range" min="0" max="1" step="0.01" class="form-input" value="${values.confidence}" oninput="this.nextElementSibling.value=this.value">
                                        <output class="slider-output" style="font-size: 12px; color: #666; margin-left: 8px;">${values.confidence}</output>
                                    </div>
                                    <div class="form-item">
                                        <label class="form-label">Failure Mode</label>
                                        <select name="failureMode" class="form-select">
                                            <option value="">None</option>
                                            <option value="bot_wall_403" ${values.failureMode==='bot_wall_403'?'selected':''}>Bot Wall (403)</option>
                                            <option value="date_not_on_page" ${values.failureMode==='date_not_on_page'?'selected':''}>Date Not on Page</option>
                                            <option value="wrong_country" ${values.failureMode==='wrong_country'?'selected':''}>Wrong Country</option>
                                            <option value="page_silent" ${values.failureMode==='page_silent'?'selected':''}>Page Silent</option>
                                            <option value="page_changed" ${values.failureMode==='page_changed'?'selected':''}>Page Changed</option>
                                            <option value="cycle_between_dates" ${values.failureMode==='cycle_between_dates'?'selected':''}>Cycle Between Dates</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Tags (comma-separated)</label>
                                    <input name="tags" class="form-input" value="${Array.isArray(values.tags)?values.tags.join(', '):values.tags}" placeholder="Add tags...">
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Universities (comma-separated)</label>
                                    <input name="universities" class="form-input" value="${Array.isArray(values.universities)?values.universities.join(', '):values.universities}" placeholder="Add universities...">
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Fields (comma-separated)</label>
                                    <input name="fields" class="form-input" value="${Array.isArray(values.fields)?values.fields.join(', '):values.fields}" placeholder="Add fields...">
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Funding Type</label>
                                    <select name="fundingType" class="form-select">
                                        <option value="full" ${values.fundingType==='full'?'selected':''}>Full</option>
                                        <option value="partial" ${values.fundingType==='partial'?'selected':''}>Partial</option>
                                        <option value="tuition-only" ${values.fundingType==='tuition-only'?'selected':''}>Tuition Only</option>
                                        <option value="stipend-only" ${values.fundingType==='stipend-only'?'selected':''}>Stipend Only</option>
                                        <option value="other" ${values.fundingType==='other'?'selected':''}>Other</option>
                                    </select>
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Source</label>
                                    <input name="source" class="form-input" value="${escapeHtml(values.source)}" placeholder="e.g., agent-sweep-2026-10-31">
                                </div>
                                <div class="form-item">
                                    <label class="form-label">Verified At</label>
                                    <input name="verifiedAt" type="date" class="form-input" value="${values.verifiedAt}">
                                </div>
                            </details>
                            <input type="hidden" name="id" value="${escapeHtml(values.id)}">
                            <input type="hidden" name="slug" value="${escapeHtml(values.slug)}">
                            <div class="modal-footer admin-modal-footer">
                                <button type="button" class="btn btn-secondary" onclick="AdminPanel.hideForm()">Cancel</button>
                                <button type="submit" class="btn btn-primary">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
    }

    function hideForm() {
        const container = document.getElementById('admin-form-container');
        if (container) container.innerHTML = '';
    }

    function edit(id) {
        const opp = DataStore.getById(id);
        if (opp) showForm(opp);
    }

    function deleteOpp(id) {
        if (confirm('Remove this from my journal?')) {
            DataStore.delete(id);
            renderAdminList();
        }
    }

    function submit(event) {
        event.preventDefault();
        const form = event.target;
        const data = new FormData(form);
        const values = {};
        for (let [k, v] of data.entries()) {
            if (k === 'tags' || k === 'universities' || k === 'fields' || k === 'documentLinks') {
                values[k] = v.split(',').map(s => s.trim()).filter(Boolean);
            } else if (k === 'fundingPercent' || k === 'confidence') {
                values[k] = k === 'fundingPercent' ? parseInt(v, 10) : parseFloat(v);
            } else {
                values[k] = v;
            }
        }
        
        const promise = values.id ? DataStore.update(values.id, values) : DataStore.create(values);
        promise.then(() => {
            hideForm();
            renderAdminList();
            alert(values.id ? 'Updated my notes' : 'Saved to my journal');
        }).catch(err => alert('Error: ' + err.message));
        return false;
    }

    return {
        renderAdmin,
        renderAdminList,
        showForm,
        hideForm,
        edit,
        delete: deleteOpp,
        submit,
        AdminPanelComponent
    };
})();

window.AdminPanel = AdminPanel;