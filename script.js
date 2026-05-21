/* ==========================================================================
   RESOLVEFLOW DASHBOARD CORE LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State ---
    let complaints = [];
    let activities = [];
    let activeTab = 'dashboard';
    let currentSelectedComplaint = null;
    let autoSimulateInterval = null;

    // --- Hardcoded Starter Demo Database ---
    const STARTER_COMPLAINTS = [
        {
            id: 'RF-8921',
            title: 'System dashboard heap out-of-memory error',
            category: 'Technical',
            priority: 'High',
            status: 'In Progress',
            date: '2026-05-19',
            description: 'Whenever we execute compile-production in our staging workspaces, the Webpack process crashes with an Out-of-Memory heap overflow. We attempted to scale the Node limits up to 8GB via --max-old-space-size but it failed to bypass the core loader constraint.',
            userName: 'Liam Henderson',
            userEmail: 'liam.h@sandboxtools.com',
            attachmentName: 'build_crash_dump.log',
            timeline: {
                Submitted: '2026-05-19 09:12',
                Review: '2026-05-19 11:30',
                Progress: '2026-05-19 14:00',
                Resolved: null
            },
            notes: 'Assigned to Principal Architect. Heap heapdump analyzed; investigating circular module imports in routing.'
        },
        {
            id: 'RF-8104',
            title: 'Double billed for enterprise subscription invoice #992',
            category: 'Billing',
            priority: 'High',
            status: 'Pending',
            date: '2026-05-20',
            description: 'Our automated Stripe corporate billing sequence fired twice for invoice #992. Checking our records, we were charged $1,250.00 twice on May 20th. Kindly issue a direct refund to our card ending in 4921 as soon as possible.',
            userName: 'Marcus Sterling',
            userEmail: 'finance@sterlingcorp.com',
            attachmentName: 'Stripe_Invoice_Receipt.pdf',
            timeline: {
                Submitted: '2026-05-20 08:45',
                Review: '2026-05-20 10:15',
                Progress: null,
                Resolved: null
            },
            notes: 'Awaiting billing support escalation review.'
        },
        {
            id: 'RF-7729',
            title: 'Incorrect API rate-limit headers',
            category: 'Technical',
            priority: 'Medium',
            status: 'Resolved',
            date: '2026-05-18',
            description: 'The response headers for x-ratelimit-remaining count down past 0 to negative digits when concurrent parallel requests are initiated. This causes our downstream middleware SDK to incorrectly flag false-positive rate throttle exceptions.',
            userName: 'Divya Patel',
            userEmail: 'divya@devstack.io',
            attachmentName: null,
            timeline: {
                Submitted: '2026-05-18 13:40',
                Review: '2026-05-18 14:10',
                Progress: '2026-05-18 15:30',
                Resolved: '2026-05-19 10:00'
            },
            notes: 'Patched Redis lock-increment atomic race condition. Fixed headers reporting correct figures.'
        },
        {
            id: 'RF-7612',
            title: 'Customer portal support widgets loading latency',
            category: 'Customer Service',
            priority: 'Low',
            status: 'In Progress',
            date: '2026-05-17',
            description: 'The support widget loads nearly 6.8 seconds after DOMContentLoaded, causing the browser to experience intense layout shifting (CLS). Need asynchronous script bundles loading optimization.',
            userName: 'Charlotte Dubois',
            userEmail: 'c.dubois@voguefashion.fr',
            attachmentName: 'page_speed_insights.png',
            timeline: {
                Submitted: '2026-05-17 10:05',
                Review: '2026-05-17 12:20',
                Progress: '2026-05-18 09:00',
                Resolved: null
            },
            notes: 'Investigating bundle splitting methods and cloudfront CDN routing latencies.'
        },
        {
            id: 'RF-7341',
            title: 'Security concern: Weak CORS policy on public API endpoints',
            category: 'Security',
            priority: 'High',
            status: 'Resolved',
            date: '2026-05-16',
            description: 'We discovered that public endpoints under api/v1/metrics have an Access-Control-Allow-Origin header set to wildcard (*). Although this endpoint contains aggregate metrics, it should restrict access to certified domains only.',
            userName: 'Alexei Volkov',
            userEmail: 'security@volkovdefense.com',
            attachmentName: 'cors_vulnerability.json',
            timeline: {
                Submitted: '2026-05-16 16:30',
                Review: '2026-05-16 16:45',
                Progress: '2026-05-16 17:00',
                Resolved: '2026-05-17 11:20'
            },
            notes: 'CORS whitelist configuration updated. Restricted to subdomain endpoints under authorized tenancy domains.'
        }
    ];

    const STARTER_ACTIVITIES = [
        { userName: 'Marcus Sterling', action: 'filed a billing dispute', ticketId: 'RF-8104', type: 'urgent', time: '1 hr ago' },
        { userName: 'Sarah Jenkins', action: 'marked incident as in progress', ticketId: 'RF-8921', type: 'normal', time: '2 hrs ago' },
        { userName: 'Divya Patel', action: 'resolved ticket on API ratelimits', ticketId: 'RF-7729', type: 'normal', time: '1 day ago' },
        { userName: 'Charlotte Dubois', action: 'filed layout shift bug report', ticketId: 'RF-7612', type: 'normal', time: '2 days ago' },
        { userName: 'Alexei Volkov', action: 'resolved CORS policy issue', ticketId: 'RF-7341', type: 'urgent', time: '3 days ago' }
    ];

    // --- DOM Elements Cache ---
    const els = {
        sidebar: document.getElementById('sidebar'),
        menuToggleBtn: document.getElementById('menuToggleBtn'),
        closeSidebarBtn: document.getElementById('closeSidebarBtn'),
        navItems: document.querySelectorAll('.nav-item'),
        panels: document.querySelectorAll('.panel'),
        
        // Navigation Elements
        themeToggleBtn: document.getElementById('themeToggleBtn'),
        globalSearchInput: document.getElementById('globalSearchInput'),
        notificationDropdownBtn: document.getElementById('notificationDropdownBtn'),
        notificationMenu: document.getElementById('notificationMenu'),
        notificationList: document.getElementById('notificationList'),
        notificationBadge: document.getElementById('notificationBadge'),
        markAllReadBtn: document.getElementById('markAllReadBtn'),
        userDropdownBtn: document.getElementById('userDropdownBtn'),
        profileMenu: document.getElementById('profileMenu'),
        logoutBtn: document.getElementById('logoutBtn'),

        // Dashboard Stats
        statTotal: document.getElementById('stat-total'),
        statPending: document.getElementById('stat-pending'),
        statProgress: document.getElementById('stat-progress'),
        statResolved: document.getElementById('stat-resolved'),
        sidebarComplaintCount: document.getElementById('sidebar-complaint-count'),
        dashboardNewComplaintBtn: document.getElementById('dashboardNewComplaintBtn'),
        svgChartWrapper: document.getElementById('svgChartWrapper'),
        chartPeriodSelect: document.getElementById('chartPeriodSelect'),
        refreshActivityBtn: document.getElementById('refreshActivityBtn'),
        activityTimelineList: document.getElementById('activityTimelineList'),

        // Complaints Panel Elements
        tableSearchInput: document.getElementById('tableSearchInput'),
        categoryFilter: document.getElementById('categoryFilter'),
        priorityFilter: document.getElementById('priorityFilter'),
        statusFilter: document.getElementById('statusFilter'),
        sortBySelect: document.getElementById('sortBySelect'),
        complaintsTableBody: document.getElementById('complaintsTableBody'),
        tableEmptyState: document.getElementById('tableEmptyState'),
        clearFiltersBtn: document.getElementById('clearFiltersBtn'),
        btnExportData: document.getElementById('btnExportData'),

        // Form Submit Panel
        submitComplaintForm: document.getElementById('submitComplaintForm'),
        dropZone: document.getElementById('dropZone'),
        fileAttachment: document.getElementById('fileAttachment'),
        selectedFileIndicator: document.getElementById('selectedFileIndicator'),
        fileNamePlaceholder: document.getElementById('fileNamePlaceholder'),
        btnRemoveAttachment: document.getElementById('btnRemoveAttachment'),
        btnResetForm: document.getElementById('btnResetForm'),

        // Settings Panel
        adminDisplayNameInput: document.getElementById('adminDisplayNameInput'),
        btnSaveAdminProfile: document.getElementById('btnSaveAdminProfile'),
        profileImagePreview: document.getElementById('profileImagePreview'),
        btnResetDatabase: document.getElementById('btnResetDatabase'),
        btnWipeDatabase: document.getElementById('btnWipeDatabase'),
        settingToastToggle: document.getElementById('settingToastToggle'),
        settingAutoSimulationToggle: document.getElementById('settingAutoSimulationToggle'),

        // Modal Elements
        detailModal: document.getElementById('detailModal'),
        closeModalBtn: document.getElementById('closeModalBtn'),
        modalCategory: document.getElementById('modalCategory'),
        modalTicketId: document.getElementById('modalTicketId'),
        modalTitle: document.getElementById('modalTitle'),
        modalUserName: document.getElementById('modalUserName'),
        modalUserEmail: document.getElementById('modalUserEmail'),
        modalUserInitials: document.getElementById('modalUserInitials'),
        modalPriority: document.getElementById('modalPriority'),
        modalDate: document.getElementById('modalDate'),
        modalDescription: document.getElementById('modalDescription'),
        modalAttachmentBox: document.getElementById('modalAttachmentBox'),
        modalAttachmentName: document.getElementById('modalAttachmentName'),
        adminStatusSelect: document.getElementById('adminStatusSelect'),
        adminNoteInput: document.getElementById('adminNoteInput'),
        btnSaveAdminStatus: document.getElementById('btnSaveAdminStatus'),
        
        // Modal Timeline step components
        timelineSubmitted: document.querySelector('.timeline-step.step-submitted'),
        timelineReview: document.querySelector('.timeline-step.step-review'),
        timelineInprogress: document.querySelector('.timeline-step.step-inprogress'),
        timelineResolved: document.querySelector('.timeline-step.step-resolved'),
        timelineBars: document.querySelectorAll('.timeline-bar'),
        timelineDateSubmitted: document.getElementById('timelineDateSubmitted'),
        timelineDateReview: document.getElementById('timelineDateReview'),
        timelineDateProgress: document.getElementById('timelineDateProgress'),
        timelineDateResolved: document.getElementById('timelineDateResolved'),

        toastContainer: document.getElementById('toastContainer')
    };

    // --- Toast Alert Helper ---
    function showToast(message, type = 'success') {
        if (!els.settingToastToggle.checked) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconName = 'check-circle';
        if (type === 'warning') iconName = 'alert-triangle';
        if (type === 'error') iconName = 'x-circle';
        if (type === 'info') iconName = 'info';

        toast.innerHTML = `
            <i data-lucide="${iconName}" class="toast-icon"></i>
            <span class="toast-message">${message}</span>
            <button class="btn-close-toast" aria-label="Close message">
                <i data-lucide="x" style="width: 14px; height: 14px;"></i>
            </button>
        `;
        
        els.toastContainer.appendChild(toast);
        lucide.createIcons({ attrs: { class: 'toast-icon' } });

        // Close toast on close button click
        toast.querySelector('.btn-close-toast').addEventListener('click', () => {
            closeToast(toast);
        });

        // Auto collapse after 4.5s
        setTimeout(() => {
            closeToast(toast);
        }, 4500);
    }

    function closeToast(toast) {
        toast.classList.add('toast-fade-out');
        toast.addEventListener('animationend', (e) => {
            if (e.animationName === 'toastFadeOut') {
                toast.remove();
            }
        });
    }

    // --- State Storage Helpers ---
    function loadState() {
        const storedComplaints = localStorage.getItem('rf_complaints');
        const storedActivities = localStorage.getItem('rf_activities');
        const storedTheme = localStorage.getItem('rf_theme') || 'light';
        const storedAdminName = localStorage.getItem('rf_admin_name') || 'Sarah Jenkins';

        if (storedComplaints) {
            complaints = JSON.parse(storedComplaints);
        } else {
            complaints = [...STARTER_COMPLAINTS];
            localStorage.setItem('rf_complaints', JSON.stringify(complaints));
        }

        if (storedActivities) {
            activities = JSON.parse(storedActivities);
        } else {
            activities = [...STARTER_ACTIVITIES];
            localStorage.setItem('rf_activities', JSON.stringify(activities));
        }

        // Apply theme variables
        document.documentElement.setAttribute('data-theme', storedTheme);
        els.adminDisplayNameInput.value = storedAdminName;
        updateNavbarAdminName(storedAdminName);
    }

    function saveComplaints() {
        localStorage.setItem('rf_complaints', JSON.stringify(complaints));
        updateDashboardCounters();
        renderComplaintsTable();
        renderSVGChart();
    }

    function saveActivities() {
        localStorage.setItem('rf_activities', JSON.stringify(activities));
        renderActivityFeed();
    }

    function updateNavbarAdminName(name) {
        document.querySelector('.user-name').textContent = name;
        document.querySelector('.profile-name').textContent = name.split(' ')[0];
    }

    function logActivity(userName, action, ticketId, type = 'normal') {
        const newAct = {
            userName,
            action,
            ticketId,
            type,
            time: 'Just now'
        };
        activities.unshift(newAct);
        if (activities.length > 10) activities.pop(); // Keep log tidy
        saveActivities();
    }

    // --- Panel / Tab Switcher ---
    function switchTab(tabId) {
        activeTab = tabId;
        
        // Sidebar active link update
        els.navItems.forEach(item => {
            if (item.getAttribute('data-tab') === tabId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Switch visible panel layout
        els.panels.forEach(panel => {
            if (panel.id === `panel-${tabId}`) {
                panel.classList.add('active');
            } else {
                panel.classList.remove('active');
            }
        });

        // Close sidebar on mobile after choosing item
        if (window.innerWidth <= 768) {
            els.sidebar.classList.remove('open');
        }

        // Trigger updates depending on tab focus
        if (tabId === 'dashboard') {
            renderSVGChart();
            renderActivityFeed();
        } else if (tabId === 'complaints') {
            renderComplaintsTable();
        }
    }

    // Connect trigger click actions to profile menus
    document.querySelectorAll('[data-tab]').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = trigger.getAttribute('data-tab');
            switchTab(tabId);
            // Hide dropdown menus upon navigation trigger
            els.profileMenu.classList.remove('show');
            els.notificationMenu.classList.remove('show');
        });
    });

    // --- Dashboard Counters UI Update ---
    function updateDashboardCounters() {
        const counts = {
            total: complaints.length,
            pending: complaints.filter(c => c.status === 'Pending').length,
            progress: complaints.filter(c => c.status === 'In Progress').length,
            resolved: complaints.filter(c => c.status === 'Resolved').length
        };

        els.statTotal.textContent = counts.total;
        els.statPending.textContent = counts.pending;
        els.statProgress.textContent = counts.progress;
        els.statResolved.textContent = counts.resolved;
        
        els.sidebarComplaintCount.textContent = counts.total;
    }

    // --- Activity Feed Timeline Renderer ---
    function renderActivityFeed() {
        els.activityTimelineList.innerHTML = '';
        if (activities.length === 0) {
            els.activityTimelineList.innerHTML = '<div class="text-muted text-center" style="font-size: 0.85rem; padding: 20px;">No recent action logs recorded.</div>';
            return;
        }

        activities.forEach(act => {
            const initials = act.userName.split(' ').map(n => n[0]).join('');
            const isUrgent = act.type === 'urgent' ? 'urgent' : '';
            const row = document.createElement('div');
            row.className = `timeline-item ${isUrgent}`;
            row.innerHTML = `
                <div class="timeline-avatar-wrap">${initials}</div>
                <div class="timeline-text-wrap">
                    <p class="timeline-text">
                        <strong>${act.userName}</strong> ${act.action} 
                        <a href="#" class="ticket-id-tag inline-ticket" data-id="${act.ticketId}">${act.ticketId}</a>
                    </p>
                    <span class="timeline-meta">${act.time}</span>
                </div>
            `;
            els.activityTimelineList.appendChild(row);
        });

        // Attach click listener to dynamic ticket references in activities
        document.querySelectorAll('.inline-ticket').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                openComplaintDetailModal(el.getAttribute('data-id'));
            });
        });
    }

    // --- Responsive SVG Chart Rendering ---
    function renderSVGChart() {
        els.svgChartWrapper.innerHTML = '';
        
        // Define dimension variables
        const width = els.svgChartWrapper.clientWidth || 500;
        const height = els.svgChartWrapper.clientHeight || 220;
        const padding = { top: 20, right: 30, bottom: 30, left: 40 };
        
        // Group data based on classification
        // Let's plot counts by category as a modern dual-bar SVG or historical trends
        const categories = ['Technical', 'Billing', 'Customer Service', 'Product Defect', 'Security', 'Other'];
        
        const catStats = categories.map(cat => {
            return {
                category: cat,
                total: complaints.filter(c => c.category === cat).length,
                resolved: complaints.filter(c => c.category === cat && c.status === 'Resolved').length
            };
        });

        const maxVal = Math.max(...catStats.map(s => s.total), 5); // Fallback peak height limit

        // Build core elements
        let svgHtml = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="overflow: visible;">`;
        
        // Draw grid lines
        const gridCount = 4;
        for (let i = 0; i <= gridCount; i++) {
            const y = padding.top + (height - padding.top - padding.bottom) * (1 - i / gridCount);
            const value = Math.round(maxVal * (i / gridCount));
            // Horizontal gridlines
            svgHtml += `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="4,4" />`;
            // Y-Axis labels
            svgHtml += `<text x="${padding.left - 12}" y="${y + 4}" fill="var(--text-muted)" font-size="10" font-weight="600" text-anchor="end">${value}</text>`;
        }

        // Draw Bars
        const chartWidth = width - padding.left - padding.right;
        const colWidth = chartWidth / catStats.length;
        const barWidth = Math.min(colWidth * 0.35, 18);

        catStats.forEach((stat, idx) => {
            const xCenter = padding.left + (idx * colWidth) + (colWidth / 2);
            
            // Total height calculations
            const hTotal = ((height - padding.top - padding.bottom) * (stat.total / maxVal));
            const yTotal = height - padding.bottom - hTotal;

            // Resolved height calculations
            const hRes = ((height - padding.top - padding.bottom) * (stat.resolved / maxVal));
            const yRes = height - padding.bottom - hRes;

            // Draw Total bar (Indigo theme gradient)
            const xTotal = xCenter - barWidth - 2;
            if (stat.total > 0) {
                svgHtml += `
                    <rect x="${xTotal}" y="${yTotal}" width="${barWidth}" height="${hTotal}" rx="3" fill="var(--accent-primary)" opacity="0.85">
                        <title>Total: ${stat.total} tickets</title>
                    </rect>
                `;
            } else {
                // Empty state indicator dot
                svgHtml += `<circle cx="${xTotal + barWidth/2}" cy="${height - padding.bottom - 4}" r="2" fill="var(--text-muted)" />`;
            }

            // Draw Resolved bar (Emerald theme gradient)
            const xRes = xCenter + 2;
            if (stat.resolved > 0) {
                svgHtml += `
                    <rect x="${xRes}" y="${yRes}" width="${barWidth}" height="${hRes}" rx="3" fill="var(--color-resolved)" opacity="0.85">
                        <title>Resolved: ${stat.resolved} tickets</title>
                    </rect>
                `;
            } else if (stat.total > 0) {
                // Total is active but resolved is empty
                svgHtml += `<circle cx="${xRes + barWidth/2}" cy="${height - padding.bottom - 4}" r="2" fill="var(--text-muted)" />`;
            }

            // X-Axis text Labels
            let cleanLabel = stat.category;
            if (cleanLabel.length > 8 && width < 600) {
                cleanLabel = cleanLabel.substring(0, 5) + '...';
            }
            svgHtml += `<text x="${xCenter}" y="${height - padding.bottom + 18}" fill="var(--text-secondary)" font-size="10" font-weight="600" text-anchor="middle">${cleanLabel}</text>`;
        });

        // Bottom axis solid border line
        svgHtml += `<line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="var(--border-color)" stroke-width="1.5" />`;

        svgHtml += `</svg>`;
        els.svgChartWrapper.innerHTML = svgHtml;
    }

    // Handle SVG resizing on browser window layouts changes
    window.addEventListener('resize', () => {
        if (activeTab === 'dashboard') {
            renderSVGChart();
        }
    });

    // --- Table Filtering, Sorting, and Searching ---
    function renderComplaintsTable() {
        const query = els.tableSearchInput.value.toLowerCase().trim();
        const categoryVal = els.categoryFilter.value;
        const priorityVal = els.priorityFilter.value;
        const statusVal = els.statusFilter.value;
        const sortBy = els.sortBySelect.value;

        // Perform Filters
        let filtered = complaints.filter(c => {
            // Search text Match
            const searchMatch = c.id.toLowerCase().includes(query) || 
                                c.title.toLowerCase().includes(query) || 
                                c.userName.toLowerCase().includes(query) ||
                                c.description.toLowerCase().includes(query);
            
            // Category Match
            const catMatch = categoryVal === 'all' || c.category === categoryVal;
            // Priority Match
            const prioMatch = priorityVal === 'all' || c.priority === priorityVal;
            // Status Match
            const statusMatch = statusVal === 'all' || c.status === statusVal;

            return searchMatch && catMatch && prioMatch && statusMatch;
        });

        // Sort items
        filtered.sort((a, b) => {
            if (sortBy === 'newest') {
                return new Date(b.date) - new Date(a.date);
            } else if (sortBy === 'oldest') {
                return new Date(a.date) - new Date(b.date);
            } else if (sortBy === 'priority-desc') {
                const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            }
            return 0;
        });

        // Output to screen
        els.complaintsTableBody.innerHTML = '';
        
        if (filtered.length === 0) {
            els.tableEmptyState.classList.remove('hidden');
            return;
        }
        els.tableEmptyState.classList.add('hidden');

        filtered.forEach(c => {
            const tr = document.createElement('tr');
            
            // Determine priority styling
            const priorityClass = `priority-${c.priority.toLowerCase()}`;
            const priorityBadgeStr = `<span class="badge-priority ${priorityClass}">${c.priority}</span>`;

            // Determine status styling
            const statusClass = c.status === 'In Progress' ? 'status-progress' : (c.status === 'Resolved' ? 'status-resolved' : 'status-pending');
            const statusBadgeStr = `<span class="badge-status ${statusClass}">${c.status}</span>`;

            // Date format custom
            const dObj = new Date(c.date);
            const formattedDate = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            tr.innerHTML = `
                <td><span class="ticket-id-tag">${c.id}</span></td>
                <td><span class="table-complaint-title">${c.title}</span></td>
                <td>
                    <div class="table-user-cell">
                        <strong>${c.userName}</strong>
                        <span class="user-email-sub">${c.userEmail}</span>
                    </div>
                </td>
                <td>${c.category}</td>
                <td>${priorityBadgeStr}</td>
                <td>${statusBadgeStr}</td>
                <td>${formattedDate}</td>
                <td>
                    <button class="btn-icon-sm btn-inspect-complaint" data-id="${c.id}" title="Inspect ticket">
                        <i data-lucide="eye"></i>
                    </button>
                </td>
            `;

            els.complaintsTableBody.appendChild(tr);
        });

        // Initialize lucide icons in dynamic table elements
        lucide.createIcons();

        // Attach click triggers to detail viewers buttons
        document.querySelectorAll('.btn-inspect-complaint').forEach(btn => {
            btn.addEventListener('click', () => {
                const complaintId = btn.getAttribute('data-id');
                openComplaintDetailModal(complaintId);
            });
        });
    }

    // Attach filters event listeners
    [els.tableSearchInput, els.categoryFilter, els.priorityFilter, els.statusFilter, els.sortBySelect].forEach(input => {
        input.addEventListener('change', renderComplaintsTable);
        input.addEventListener('input', renderComplaintsTable);
    });

    els.clearFiltersBtn.addEventListener('click', () => {
        els.tableSearchInput.value = '';
        els.categoryFilter.value = 'all';
        els.priorityFilter.value = 'all';
        els.statusFilter.value = 'all';
        els.sortBySelect.value = 'newest';
        renderComplaintsTable();
        showToast('Active database filters cleared', 'info');
    });

    // --- Global search box matching in Navbar ---
    els.globalSearchInput.addEventListener('input', () => {
        const query = els.globalSearchInput.value;
        els.tableSearchInput.value = query;
        switchTab('complaints');
        renderComplaintsTable();
    });

    // --- Modal Detailed ticket Manager ---
    function openComplaintDetailModal(id) {
        const ticket = complaints.find(c => c.id === id);
        if (!ticket) return;

        currentSelectedComplaint = ticket;

        // Set Text details
        els.modalCategory.textContent = ticket.category;
        els.modalTicketId.textContent = ticket.id;
        els.modalTitle.textContent = ticket.title;
        els.modalUserName.textContent = ticket.userName;
        els.modalUserEmail.textContent = ticket.userEmail;
        els.modalUserInitials.textContent = ticket.userName.split(' ').map(n => n[0]).join('');
        
        // Priority styling override
        const prioColors = { 'High': 'priority-high', 'Medium': 'priority-medium', 'Low': 'priority-low' };
        els.modalPriority.className = `badge ${prioColors[ticket.priority] || 'priority-low'}`;
        els.modalPriority.textContent = ticket.priority;

        const dObj = new Date(ticket.date);
        els.modalDate.textContent = dObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        els.modalDescription.textContent = ticket.description;

        // Attachment details
        if (ticket.attachmentName) {
            els.modalAttachmentBox.classList.remove('hidden');
            els.modalAttachmentName.textContent = ticket.attachmentName;
        } else {
            els.modalAttachmentBox.classList.add('hidden');
        }

        // Timeline variables update
        updateModalTimeline(ticket);

        // Prepopulate Admin controllers
        els.adminStatusSelect.value = ticket.status;
        els.adminNoteInput.value = ticket.notes || '';

        // Trigger Show modal class
        els.detailModal.classList.add('show');
    }

    function updateModalTimeline(ticket) {
        // Reset states
        els.timelineSubmitted.classList.remove('active');
        els.timelineReview.classList.remove('active');
        els.timelineInprogress.classList.remove('active');
        els.timelineResolved.classList.remove('active');
        els.timelineBars.forEach(b => b.classList.remove('active'));

        els.timelineDateSubmitted.textContent = ticket.timeline.Submitted || '-';
        els.timelineDateReview.textContent = ticket.timeline.Review || '-';
        els.timelineDateProgress.textContent = ticket.timeline.Progress || '-';
        els.timelineDateResolved.textContent = ticket.timeline.Resolved || '-';

        // Apply progressive active states
        els.timelineSubmitted.classList.add('active');
        
        if (ticket.timeline.Review) {
            els.timelineReview.classList.add('active');
            els.timelineBars[0].classList.add('active');
        }

        if (ticket.timeline.Progress) {
            els.timelineInprogress.classList.add('active');
            els.timelineBars[1].classList.add('active');
        }

        if (ticket.timeline.Resolved) {
            els.timelineResolved.classList.add('active');
            els.timelineBars[2].classList.add('active');
        }
    }

    // Modal Admin Ticket State Updates
    els.btnSaveAdminStatus.addEventListener('click', () => {
        if (!currentSelectedComplaint) return;

        const originalStatus = currentSelectedComplaint.status;
        const newStatus = els.adminStatusSelect.value;
        const note = els.adminNoteInput.value.trim();

        currentSelectedComplaint.status = newStatus;
        currentSelectedComplaint.notes = note;

        // Date String helper
        const now = new Date();
        const stamp = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0') + ' ' + String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');

        // Manage timeline object
        if (newStatus === 'Pending') {
            currentSelectedComplaint.timeline.Progress = null;
            currentSelectedComplaint.timeline.Resolved = null;
        } else if (newStatus === 'In Progress') {
            if (!currentSelectedComplaint.timeline.Review) currentSelectedComplaint.timeline.Review = stamp;
            if (!currentSelectedComplaint.timeline.Progress) currentSelectedComplaint.timeline.Progress = stamp;
            currentSelectedComplaint.timeline.Resolved = null;
        } else if (newStatus === 'Resolved') {
            if (!currentSelectedComplaint.timeline.Review) currentSelectedComplaint.timeline.Review = stamp;
            if (!currentSelectedComplaint.timeline.Progress) currentSelectedComplaint.timeline.Progress = stamp;
            if (!currentSelectedComplaint.timeline.Resolved) currentSelectedComplaint.timeline.Resolved = stamp;
        }

        // Save states back to DB
        saveComplaints();
        updateModalTimeline(currentSelectedComplaint);

        // Audit Logs
        const adminName = els.adminDisplayNameInput.value || 'Sarah Jenkins';
        if (originalStatus !== newStatus) {
            logActivity(adminName, `escalated ticket status to ${newStatus}`, currentSelectedComplaint.id, newStatus === 'Resolved' ? 'normal' : 'urgent');
            showToast(`Ticket status successfully updated to ${newStatus}!`, 'success');
        } else {
            showToast('Ticket notes updated', 'info');
        }

        // Close modal
        els.detailModal.classList.remove('show');
    });

    els.closeModalBtn.addEventListener('click', () => {
        els.detailModal.classList.remove('show');
    });

    // Close modal if backdrop clicked
    els.detailModal.addEventListener('click', (e) => {
        if (e.target === els.detailModal) {
            els.detailModal.classList.remove('show');
        }
    });

    // --- Submit New Ticket Form Handler ---
    
    // File drag & drop simulator events
    els.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        els.dropZone.style.borderColor = 'var(--accent-primary)';
    });

    els.dropZone.addEventListener('dragleave', () => {
        els.dropZone.style.borderColor = 'var(--border-color)';
    });

    els.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        els.dropZone.style.borderColor = 'var(--border-color)';
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileUpload(files[0]);
        }
    });

    els.fileAttachment.addEventListener('change', () => {
        if (els.fileAttachment.files.length > 0) {
            handleFileUpload(els.fileAttachment.files[0]);
        }
    });

    function handleFileUpload(file) {
        els.fileNamePlaceholder.textContent = `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        els.selectedFileIndicator.classList.remove('hidden');
        document.querySelector('.drop-zone-content').classList.add('hidden');
        showToast(`Document: ${file.name} attached.`, 'info');
    }

    els.btnRemoveAttachment.addEventListener('click', (e) => {
        e.stopPropagation();
        els.fileAttachment.value = '';
        els.selectedFileIndicator.classList.add('hidden');
        document.querySelector('.drop-zone-content').classList.remove('hidden');
    });

    // Form Submission Actions
    els.submitComplaintForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Perform Form Validations
        const title = document.getElementById('complaintTitle').value.trim();
        const category = document.getElementById('complaintCategory').value;
        const priority = document.querySelector('input[name="complaintPriority"]:checked').value;
        const desc = document.getElementById('complaintDescription').value.trim();
        const name = document.getElementById('userName').value.trim();
        const email = document.getElementById('userEmail').value.trim();

        let hasError = false;

        // Reset errors
        document.querySelectorAll('.form-group').forEach(grp => grp.classList.remove('has-error'));

        if (!title) {
            document.getElementById('err-title').parentElement.classList.add('has-error');
            hasError = true;
        }

        if (!category) {
            document.getElementById('err-category').parentElement.classList.add('has-error');
            hasError = true;
        }

        if (desc.length < 20) {
            document.getElementById('err-description').parentElement.classList.add('has-error');
            hasError = true;
        }

        if (!name) {
            document.getElementById('err-name').parentElement.classList.add('has-error');
            hasError = true;
        }

        // Email regex
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            document.getElementById('err-email').parentElement.classList.add('has-error');
            hasError = true;
        }

        if (hasError) {
            showToast('Form validation failed. Please check required fields.', 'error');
            return;
        }

        // Generate unique ticket ID sequence
        const ticketNum = Math.floor(1000 + Math.random() * 9000);
        const ticketId = `RF-${ticketNum}`;

        const now = new Date();
        const dateStamp = now.toISOString().split('T')[0];
        const stamp = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0') + ' ' + String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');

        // Attachment file
        let fileText = null;
        if (els.fileAttachment.files.length > 0) {
            fileText = els.fileAttachment.files[0].name;
        }

        // Construct complete complaint schema object
        const complaintTicket = {
            id: ticketId,
            title: title,
            category: category,
            priority: priority,
            status: 'Pending',
            date: dateStamp,
            description: desc,
            userName: name,
            userEmail: email,
            attachmentName: fileText,
            timeline: {
                Submitted: stamp,
                Review: stamp, // Mock administrative fast validation
                Progress: null,
                Resolved: null
            },
            notes: 'Awaiting support assignment.'
        };

        // Prepend and save state
        complaints.unshift(complaintTicket);
        saveComplaints();
        
        // Log log
        logActivity(name, `filed a new ticket classified under ${category}`, ticketId, priority === 'High' ? 'urgent' : 'normal');

        showToast(`Complaint filed! Assigned Ticket ID: ${ticketId}`, 'success');

        // Reset inputs and tabs redirection
        resetDraftForm();
        switchTab('dashboard');
    });

    function resetDraftForm() {
        els.submitComplaintForm.reset();
        els.fileAttachment.value = '';
        els.selectedFileIndicator.classList.add('hidden');
        document.querySelector('.drop-zone-content').classList.remove('hidden');
        document.querySelectorAll('.form-group').forEach(grp => grp.classList.remove('has-error'));
    }

    els.btnResetForm.addEventListener('click', () => {
        resetDraftForm();
        showToast('Ticket draft discarded', 'info');
        switchTab('dashboard');
    });

    els.dashboardNewComplaintBtn.addEventListener('click', () => {
        switchTab('submit');
    });

    // --- Settings Profile & Simulation controls ---
    els.btnSaveAdminProfile.addEventListener('click', () => {
        const nameVal = els.adminDisplayNameInput.value.trim();
        if (!nameVal) {
            showToast('Display name cannot be blank', 'error');
            return;
        }
        localStorage.setItem('rf_admin_name', nameVal);
        updateNavbarAdminName(nameVal);
        showToast('Admin Profile updated successfully', 'success');
    });

    els.btnResetDatabase.addEventListener('click', () => {
        if (confirm('Are you sure you want to restore pristine demo data? This will overwrite your changes.')) {
            complaints = [...STARTER_COMPLAINTS];
            activities = [...STARTER_ACTIVITIES];
            localStorage.setItem('rf_complaints', JSON.stringify(complaints));
            localStorage.setItem('rf_activities', JSON.stringify(activities));
            
            updateDashboardCounters();
            renderComplaintsTable();
            renderSVGChart();
            renderActivityFeed();
            showToast('Demo Database successfully restored', 'success');
        }
    });

    els.btnWipeDatabase.addEventListener('click', () => {
        if (confirm('CAUTION: Wipe entire local storage database? All data will be irreversibly lost.')) {
            localStorage.clear();
            complaints = [];
            activities = [];
            
            updateDashboardCounters();
            renderComplaintsTable();
            renderSVGChart();
            renderActivityFeed();
            showToast('Sandbox database completely wiped', 'error');
        }
    });

    // CSV File Exporter Compiler
    els.btnExportData.addEventListener('click', () => {
        if (complaints.length === 0) {
            showToast('No complaint tickets available to export', 'warning');
            return;
        }

        // CSV Headers definition
        let csvContent = 'data:text/csv;charset=utf-8,';
        csvContent += 'Ticket ID,Title,User Name,Email,Category,Priority,Status,Date\n';

        complaints.forEach(c => {
            const cleanTitle = c.title.replace(/"/g, '""');
            const cleanName = c.userName.replace(/"/g, '""');
            csvContent += `"${c.id}","${cleanTitle}","${cleanName}","${c.userEmail}","${c.category}","${c.priority}","${c.status}","${c.date}"\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `ResolveFlow_Complaints_Export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('CSV export downloaded', 'success');
    });

    // --- Periodic Simulation Background Updates ---
    els.settingAutoSimulationToggle.addEventListener('change', () => {
        if (els.settingAutoSimulationToggle.checked) {
            showToast('Auto Background simulation started (every 90s)', 'info');
            autoSimulateInterval = setInterval(simulateBackgroundTicket, 90000);
        } else {
            showToast('Auto simulation terminated', 'info');
            clearInterval(autoSimulateInterval);
        }
    });

    const SIMULATED_USERS = [
        { name: 'Diana Prince', email: 'diana.p@themyscira.gov' },
        { name: 'Bruce Wayne', email: 'bruce@wayneenterprise.com' },
        { name: 'Peter Parker', email: 'dailybugle@parkerpics.com' },
        { name: 'Wanda Maximoff', email: 'wanda.m@westview.io' }
    ];

    const SIMULATED_TITLES = [
        { title: 'Corporate VPN credentials synchronization error', cat: 'Technical', desc: 'Attempting to hook VPN profiles back to AD returns authentication lock exceptions.', prio: 'High' },
        { title: 'Billing receipt missing enterprise VAT ID fields', cat: 'Billing', desc: 'Our corporate compliance team rejected our transaction billing logs because it did not include tax ID numbers.', prio: 'Medium' },
        { title: 'Awaiting resolution for premium analytics integrations', cat: 'Other', desc: 'The dashboard charts are loading blank metrics after embedding into standard iframe targets.', prio: 'Low' }
    ];

    function simulateBackgroundTicket() {
        const u = SIMULATED_USERS[Math.floor(Math.random() * SIMULATED_USERS.length)];
        const t = SIMULATED_TITLES[Math.floor(Math.random() * SIMULATED_TITLES.length)];
        const ticketNum = Math.floor(1000 + Math.random() * 9000);
        const ticketId = `RF-${ticketNum}`;

        const now = new Date();
        const dateStamp = now.toISOString().split('T')[0];
        const stamp = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0') + ' ' + String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');

        const newTicket = {
            id: ticketId,
            title: t.title,
            category: t.cat,
            priority: t.prio,
            status: 'Pending',
            date: dateStamp,
            description: t.desc,
            userName: u.name,
            userEmail: u.email,
            attachmentName: null,
            timeline: {
                Submitted: stamp,
                Review: stamp,
                Progress: null,
                Resolved: null
            },
            notes: 'Automated sandbox trigger filed ticket.'
        };

        complaints.unshift(newTicket);
        saveComplaints();
        logActivity(u.name, `filed a new ticket classified under ${t.cat}`, ticketId, t.prio === 'High' ? 'urgent' : 'normal');
        showToast(`[Simulation] ${u.name} filed new ticket ${ticketId}!`, 'info');
    }

    // --- Responsive Mobile Sidebar Overlay Drawer ---
    els.menuToggleBtn.addEventListener('click', () => {
        els.sidebar.classList.add('open');
    });

    els.closeSidebarBtn.addEventListener('click', () => {
        els.sidebar.classList.remove('open');
    });

    // Close sidebar if user clicks main content backdrop (mobile)
    document.querySelector('.main-content').addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && els.sidebar.classList.contains('open') && !els.menuToggleBtn.contains(e.target)) {
            els.sidebar.classList.remove('open');
        }
    });

    // --- Header Dropdown Controllers ---
    els.userDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        els.profileMenu.classList.toggle('show');
        els.notificationMenu.classList.remove('show');
    });

    els.notificationDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        els.notificationMenu.classList.toggle('show');
        els.profileMenu.classList.remove('show');
    });

    document.addEventListener('click', () => {
        els.profileMenu.classList.remove('show');
        els.notificationMenu.classList.remove('show');
    });

    // Notification dropdown mock activities
    const NOTIFICATIONS = [
        { id: 1, type: 'critical', title: 'Urgent Billing Dispute Raised', desc: 'Marcus Sterling filed RF-8104 on Stripes receipt.', time: '10 mins ago', read: false },
        { id: 2, type: 'assignment', title: 'New Technical assignment added', desc: 'Sarah Jenkins assigned RF-8921 heap crash error.', time: '2 hrs ago', read: false },
        { id: 3, type: 'complete', title: 'Complaint resolved', desc: 'Divya Patel closed RF-7729 Redis locks issue.', time: '1 day ago', read: true }
    ];

    function renderNotifications() {
        els.notificationList.innerHTML = '';
        let unreadCount = 0;

        NOTIFICATIONS.forEach(not => {
            if (!not.read) unreadCount++;
            const unreadClass = not.read ? '' : 'unread';
            
            let color = 'var(--accent-primary)';
            let iconName = 'bell';
            if (not.type === 'critical') { color = 'var(--color-danger)'; iconName = 'shield-alert'; }
            if (not.type === 'complete') { color = 'var(--color-resolved)'; iconName = 'check-circle'; }

            const div = document.createElement('div');
            div.className = `notification-item ${unreadClass}`;
            div.innerHTML = `
                <div class="noti-icon" style="background-color: ${color}1a; color: ${color}">
                    <i data-lucide="${iconName}" style="width: 16px; height: 16px;"></i>
                </div>
                <div>
                    <h4 class="noti-title">${not.title}</h4>
                    <p class="user-email-sub" style="margin-bottom: 2px;">${not.desc}</p>
                    <span class="noti-time">${not.time}</span>
                </div>
            `;
            
            div.addEventListener('click', () => {
                not.read = true;
                renderNotifications();
                showToast(`Opened: ${not.title}`, 'info');
            });

            els.notificationList.appendChild(div);
        });

        els.notificationBadge.textContent = unreadCount;
        if (unreadCount === 0) {
            els.notificationBadge.style.display = 'none';
        } else {
            els.notificationBadge.style.display = 'flex';
        }

        lucide.createIcons();
    }

    els.markAllReadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        NOTIFICATIONS.forEach(not => not.read = true);
        renderNotifications();
        showToast('All notifications marked as read', 'info');
    });

    els.logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Simulating SaaS Sign Out...', 'warning');
        setTimeout(() => {
            alert('ResolveFlow: Signed Out of Sandbox.');
        }, 800);
    });

    // --- Dark & Light Mode Theme Toggle Manager ---
    els.themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('rf_theme', nextTheme);
        
        showToast(`Theme changed to ${nextTheme} mode!`, 'info');
    });

    // --- Application Startup Initializer ---
    loadState();
    updateDashboardCounters();
    renderActivityFeed();
    renderNotifications();
    switchTab('dashboard');
});
