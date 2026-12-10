
function isMobileViewport() {
    return window.innerWidth <= 640;
}

function compactAxisTick(val) {
    if (typeof val !== 'number' || Number.isNaN(val)) return val;
    const abs = Math.abs(val);
    if (abs >= 1e6) return (val / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (abs >= 1e3) return (val / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return val;
}

function applyResponsiveChartOptions(config) {
    if (!config || !isMobileViewport()) return config;
    const opts = config.options = config.options || {};
    const type = config.type;
    const isHorizontal = opts.indexAxis === 'y';
    const labelCount = Array.isArray(config.data?.labels) ? config.data.labels.length : 0;

    if (opts.maintainAspectRatio === undefined && opts.aspectRatio === undefined) {
        if (type === 'doughnut' || type === 'pie') {
            opts.aspectRatio = 1.05;
        } else if (isHorizontal) {
            opts.aspectRatio = labelCount > 14 ? 0.65 : (labelCount > 8 ? 0.85 : 1.15);
        } else {
            opts.aspectRatio = 1.22;
        }
    }

    if (type === 'doughnut' || type === 'pie') {
        opts.layout = { padding: 8, ...(opts.layout || {}) };
    }

    const plugins = opts.plugins = opts.plugins || {};
    if (plugins.legend && plugins.legend.labels) {
        plugins.legend.labels.padding = Math.min(plugins.legend.labels.padding || 12, 10);
        plugins.legend.labels.boxWidth = 10;
        plugins.legend.labels.font = { ...(plugins.legend.labels.font || {}), size: 11 };
    }
    if (plugins.datalabels) {
        plugins.datalabels.font = { ...(plugins.datalabels.font || {}), size: 10, weight: '700' };
    }

    if (type !== 'doughnut' && type !== 'pie' && !isHorizontal) {
        opts.scales = opts.scales || {};
        opts.scales.x = opts.scales.x || {};
        opts.scales.x.ticks = {
            autoSkip: true,
            maxTicksLimit: 6,
            maxRotation: 40,
            font: { size: 10 },
            ...(opts.scales.x.ticks || {})
        };
        ['y', 'y1'].forEach(axisKey => {
            if (!opts.scales[axisKey]) return;
            if (opts.scales[axisKey].title) {
                opts.scales[axisKey].title.display = false;
            }
            opts.scales[axisKey].ticks = {
                maxTicksLimit: 5,
                font: { size: 10 },
                callback: (value) => compactAxisTick(value),
                ...(opts.scales[axisKey].ticks || {})
            };
        });
        if (!opts.scales.y) {
            opts.scales.y = {
                ticks: {
                    maxTicksLimit: 5,
                    font: { size: 10 },
                    callback: (value) => compactAxisTick(value)
                }
            };
        }
    } else if (isHorizontal) {
        opts.scales = opts.scales || {};
        opts.scales.x = opts.scales.x || {};
        opts.scales.x.ticks = {
            autoSkip: true,
            maxTicksLimit: 4,
            font: { size: 10 },
            callback: (value) => compactAxisTick(value),
            ...(opts.scales.x.ticks || {})
        };
        opts.scales.y = opts.scales.y || {};
        opts.scales.y.ticks = {
            autoSkip: false,
            font: { size: 10 },
            ...(opts.scales.y.ticks || {})
        };
    }

    return config;
}

function prepareInlineHeaderLegend(ctx, config) {
    if (!config) return null;
    const type = config.type;
    if (type === 'doughnut' || type === 'pie') return null;

    const opts = config.options = config.options || {};
    const plugins = opts.plugins = opts.plugins || {};
    const legendOpts = plugins.legend || {};
    if (legendOpts.display === false || legendOpts.position === 'bottom') return null;

    const canvas = ctx?.canvas || (typeof ctx === 'string' ? document.getElementById(ctx) : null);
    const card = canvas?.closest?.('.chart-card');
    if (!card) return null;

    let header = card.querySelector('.chart-card-header');
    if (!header) {
        const heading = card.querySelector('h3');
        if (!heading) return null;
        header = document.createElement('div');
        header.className = 'chart-card-header';
        heading.parentNode.insertBefore(header, heading);
        header.appendChild(heading);
    }

    let legendContainer = header.querySelector('.chart-inline-legend');
    if (!legendContainer) {
        legendContainer = document.createElement('div');
        legendContainer.className = 'chart-inline-legend';
        header.appendChild(legendContainer);
    }

    plugins.legend = { ...legendOpts, display: false };
    return legendContainer;
}

function renderInlineHeaderLegend(chart, container) {
    if (!chart || !container) return;
    const datasets = chart.data?.datasets || [];
    container.innerHTML = '';

    datasets.forEach((ds, idx) => {
        if (!ds || !ds.label) return;
        const visible = typeof chart.isDatasetVisible === 'function' ? chart.isDatasetVisible(idx) : !ds.hidden;
        const strokeColor = typeof ds.borderColor === 'string'
            ? ds.borderColor
            : (Array.isArray(ds.borderColor) && ds.borderColor.length ? ds.borderColor[0]
                : (typeof ds.backgroundColor === 'string' ? ds.backgroundColor
                    : (Array.isArray(ds.backgroundColor) && ds.backgroundColor.length ? ds.backgroundColor[0] : COLORS.blue)));
        const fillColor = typeof ds.backgroundColor === 'string'
            ? ds.backgroundColor
            : (Array.isArray(ds.backgroundColor) && ds.backgroundColor.length ? ds.backgroundColor[0] : strokeColor);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chart-legend-item${visible ? '' : ' is-hidden'}`;
        btn.setAttribute('aria-pressed', String(visible));

        const dot = document.createElement('span');
        dot.className = 'chart-legend-dot';
        dot.style.backgroundColor = fillColor;
        dot.style.borderColor = strokeColor;

        const lbl = document.createElement('span');
        lbl.className = 'chart-legend-label';
        lbl.textContent = ds.label;

        btn.appendChild(dot);
        btn.appendChild(lbl);
        btn.addEventListener('click', () => {
            if (typeof chart.isDatasetVisible === 'function' && typeof chart.setDatasetVisibility === 'function') {
                const nextVis = !chart.isDatasetVisible(idx);
                chart.setDatasetVisibility(idx, nextVis);
                chart.update();
                renderInlineHeaderLegend(chart, container);
            }
        });
        container.appendChild(btn);
    });
}

function createChart(id, ctx, config) {
    if (!ctx) return null;
    if (typeof charts !== 'undefined' && charts[id]) {
        try { charts[id].destroy(); } catch (e) {}
        delete charts[id];
    }
    if (window.Chart && typeof window.Chart.getChart === 'function') {
        const canvas = ctx.canvas || (typeof ctx === 'string' ? document.getElementById(ctx) : null);
        if (canvas) {
            const existing = window.Chart.getChart(canvas);
            if (existing) {
                try { existing.destroy(); } catch (e) {}
            }
        }
    }
    try {
        applyResponsiveChartOptions(config);
        const inlineLegendContainer = prepareInlineHeaderLegend(ctx, config);
        const instance = new Chart(ctx, config);
        if (inlineLegendContainer) {
            renderInlineHeaderLegend(instance, inlineLegendContainer);
        }
        if (typeof charts !== 'undefined') {
            charts[id] = instance;
        }
        return instance;
    } catch (err) {
        console.error(`Error rendering chart [${id}]:`, err);
        return null;
    }
}


// Global Safe Chart Registry
const activeCharts = {};

function createOrUpdateChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    
    if (activeCharts[canvasId]) {
        try { activeCharts[canvasId].destroy(); } catch (e) {}
        delete activeCharts[canvasId];
    }
    
    if (window.Chart && typeof window.Chart.getChart === 'function') {
        const existing = window.Chart.getChart(canvas);
        if (existing) {
            try { existing.destroy(); } catch (e) {}
        }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    try {
        applyResponsiveChartOptions(config);
        const newChart = new Chart(ctx, config);
        activeCharts[canvasId] = newChart;
        return newChart;
    } catch (err) {
        console.error(`Error creating chart on #${canvasId}:`, err);
        return null;
    }
}

function safeAddListener(target, event, handler) {
    if (!target) return;
    if (typeof target === 'string') {
        const el = document.getElementById(target);
        if (el) el.addEventListener(event, handler);
    } else if (target.addEventListener) {
        target.addEventListener(event, handler);
    } else if (target.length) {
        target.forEach(el => {
            if (el && el.addEventListener) el.addEventListener(event, handler);
        });
    }
}


const PAGE_TITLES_MAP = {
    executive: { title: 'Executive Overview', subtitle: 'Product Cannibalization & Demand Shift Analysis' },
    sales: { title: 'Sales Performance', subtitle: 'Monthly sales trends and before/after comparison' },
    products: { title: 'Product Performance', subtitle: 'Rankings, growth analysis, and revenue contribution' },
    cannibalization: { title: 'Cannibalization Analysis', subtitle: 'Demand shifts, P6 volume loss, and customer migration' },
    customers: { title: 'Customer Insights', subtitle: 'Customer retention, switching behavior, and regional breakdown' },
    pricing: { title: 'Pricing Analysis', subtitle: 'Price elasticity, price band distribution, and revenue impact' },
    marketing: { title: 'Marketing Analysis', subtitle: 'Campaign ROI, marketing spend efficiency, and conversion' },
    inventory: { title: 'Inventory Analysis', subtitle: 'Stock availability, out-of-stock records, and supply chain' },
    regional: { title: 'Regional Analysis', subtitle: 'Geographic revenue breakdown and regional growth' },
    recommendations: { title: 'Strategic Recommendations', subtitle: 'Actionable insights and optimization strategies' },
    creator: { title: 'Creator Profile', subtitle: 'About the author and project portfolio' }
};

function updateFilterHubPageHeader(pageId) {
    const info = PAGE_TITLES_MAP[pageId] || PAGE_TITLES_MAP.executive;
    const tEl = document.getElementById('filter-hub-page-title');
    const sEl = document.getElementById('filter-hub-page-subtitle');
    const mEl = document.getElementById('mobilePageTitle');
    if (tEl) tEl.textContent = info.title;
    if (sEl) sEl.textContent = info.subtitle;
    if (mEl) mEl.textContent = info.title;
}

function openMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (sidebar) sidebar.classList.add('mobile-open');
    if (backdrop) backdrop.classList.add('active');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('mobile-drawer-open');
}

function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (backdrop) backdrop.classList.remove('active');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('mobile-drawer-open');
}

function syncMobileBottomNav(page) {
    // Bottom navigation bar removed; sidebar drawer handles mobile navigation
}

/**
 * Creates an open/close controller for a mobile modal pop-up with enter/exit animation and backdrop handling.
 */
function createMobilePopupController({ popupId, backdropId, triggerId, bodyClass, onCloseCleanup }) {
    let closeTimer = null;

    function open() {
        const popup = document.getElementById(popupId);
        const backdrop = document.getElementById(backdropId);
        const trigger = document.getElementById(triggerId);
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
        if (popup) {
            popup.classList.remove('is-mobile-closing');
            popup.classList.add('is-mobile-open');
        }
        if (backdrop) {
            backdrop.classList.remove('is-closing');
            backdrop.classList.add('active');
        }
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        document.body.classList.add(bodyClass);
        if (window.lucide && window.lucide.createIcons) {
            window.lucide.createIcons();
        }
    }

    function close(immediate = false) {
        const popup = document.getElementById(popupId);
        const backdrop = document.getElementById(backdropId);
        const trigger = document.getElementById(triggerId);
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }

        const cleanup = () => {
            if (popup) popup.classList.remove('is-mobile-open', 'is-mobile-closing');
            if (backdrop) backdrop.classList.remove('active', 'is-closing');
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
            document.body.classList.remove(bodyClass);
            if (typeof onCloseCleanup === 'function') onCloseCleanup();
        };

        if (immediate || !popup || !popup.classList.contains('is-mobile-open')) {
            cleanup();
            return;
        }

        document.body.classList.remove(bodyClass);
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        popup.classList.add('is-mobile-closing');
        if (backdrop) backdrop.classList.add('is-closing');
        closeTimer = setTimeout(() => {
            closeTimer = null;
            cleanup();
        }, 160);
    }

    return { open, close };
}

const mobileFilterPopup = createMobilePopupController({
    popupId: 'filterControlHub',
    backdropId: 'mobileFilterBackdrop',
    triggerId: 'mobileTopFilterBtn',
    bodyClass: 'mobile-filter-open',
    onCloseCleanup: () => {
        document.querySelectorAll('.slicer-popover-menu').forEach(m => m.classList.remove('open'));
        resetEmptySlicersToAll();
    }
});

const mobileStoryPopup = createMobilePopupController({
    popupId: 'execStoryBanner',
    backdropId: 'mobileStoryBackdrop',
    triggerId: 'execStoryMobileTrigger',
    bodyClass: 'mobile-story-open'
});

function openMobileFilterPopup() {
    mobileStoryPopup.close(true);
    mobileFilterPopup.open();
}

function closeMobileFilterPopup(immediate = false) {
    mobileFilterPopup.close(immediate);
}

function openMobileStoryPopup() {
    mobileFilterPopup.close(true);
    mobileStoryPopup.open();
}

function closeMobileStoryPopup(immediate = false) {
    mobileStoryPopup.close(immediate);
}

function initMobileNavigation() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const closeBtn = document.getElementById('mobileSidebarClose');
    const backdrop = document.getElementById('sidebarBackdrop');
    const mobileThemeBtn = document.getElementById('mobileThemeBtn');
    const themeToggle = document.getElementById('themeToggle');
    const topFilterBtn = document.getElementById('mobileTopFilterBtn');
    const filterHub = document.getElementById('filterControlHub');
    const filterBackdrop = document.getElementById('mobileFilterBackdrop');
    const filterCloseBtn = document.getElementById('mobileFilterCloseBtn');
    const filterDoneBtn = document.getElementById('mobileFilterDoneBtn');
    const filterResetBtn = document.getElementById('mobileFilterResetBtn');
    const globalResetBtn = document.getElementById('globalResetBtn');
    const storyTriggerBtn = document.getElementById('execStoryMobileTrigger');
    const storyBanner = document.getElementById('execStoryBanner');
    const storyBackdrop = document.getElementById('mobileStoryBackdrop');
    const storyCloseBtn = document.getElementById('mobileStoryCloseBtn');
    const storyDoneBtn = document.getElementById('mobileStoryDoneBtn');

    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            const sidebar = document.getElementById('sidebar');
            if (sidebar && sidebar.classList.contains('mobile-open')) {
                closeMobileSidebar();
            } else {
                closeMobileFilterPopup();
                closeMobileStoryPopup();
                openMobileSidebar();
            }
        });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeMobileSidebar);
    if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

    if (mobileThemeBtn && themeToggle) {
        mobileThemeBtn.addEventListener('click', () => themeToggle.click());
    }

    if (topFilterBtn && filterHub) {
        topFilterBtn.addEventListener('click', () => {
            if (document.body.classList.contains('page-no-controls')) {
                switchTab('executive');
            }
            if (filterHub.classList.contains('is-mobile-open')) {
                closeMobileFilterPopup();
            } else {
                closeMobileSidebar();
                openMobileFilterPopup();
            }
        });
    }

    if (filterBackdrop) filterBackdrop.addEventListener('click', () => closeMobileFilterPopup(false));
    if (filterCloseBtn) filterCloseBtn.addEventListener('click', () => closeMobileFilterPopup(false));
    if (filterDoneBtn) filterDoneBtn.addEventListener('click', () => closeMobileFilterPopup(false));
    if (filterResetBtn && globalResetBtn) {
        filterResetBtn.addEventListener('click', () => globalResetBtn.click());
    }

    if (storyTriggerBtn && storyBanner) {
        storyTriggerBtn.addEventListener('click', () => {
            if (storyBanner.classList.contains('is-mobile-open')) {
                closeMobileStoryPopup();
            } else {
                closeMobileSidebar();
                openMobileStoryPopup();
            }
        });
    }

    if (storyBackdrop) storyBackdrop.addEventListener('click', () => closeMobileStoryPopup(false));
    if (storyCloseBtn) storyCloseBtn.addEventListener('click', () => closeMobileStoryPopup(false));
    if (storyDoneBtn) storyDoneBtn.addEventListener('click', () => closeMobileStoryPopup(false));

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeMobileSidebar();
            closeMobileFilterPopup();
            closeMobileStoryPopup();
        }
    });

    let wasMobileChart = isMobileViewport();
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        if (window.innerWidth > 900) {
            closeMobileSidebar();
            closeMobileFilterPopup(true);
            closeMobileStoryPopup(true);
        }
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            const nowMobileChart = isMobileViewport();
            if (nowMobileChart !== wasMobileChart) {
                wasMobileChart = nowMobileChart;
                renderedPages.clear();
                renderPage(window.currentPage || 'executive');
            }
        }, 180);
    });
}

function switchTab(page) {
    if (!page) return;
    window.currentPage = page;
    document.querySelectorAll('.nav-link').forEach(l => {
        if (l.dataset.page === page) {
            l.classList.add('active');
        } else {
            l.classList.remove('active');
        }
    });
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const targetPage = document.getElementById(`page-${page}`);
    if (targetPage) targetPage.classList.add('active');

    document.body.classList.toggle('page-no-controls', page === 'creator' || page === 'recommendations');
    const creatorBtn = document.getElementById('sidebarCreatorBtn');
    const mobileProfileBtn = document.getElementById('mobileProfileBtn');
    if (creatorBtn) creatorBtn.classList.toggle('is-active-page', page === 'creator');
    if (mobileProfileBtn) mobileProfileBtn.classList.toggle('is-active', page === 'creator');
    window.__activeDockBtnId = (page === 'creator') ? 'sidebarCreatorBtn' : 'themeToggle';
    setDockFocus(window.__activeDockBtnId);

    syncMobileBottomNav(page);
    closeMobileSidebar();
    closeMobileFilterPopup(true);
    closeMobileStoryPopup(true);
    updateFilterHubPageHeader(page);
    renderPage(page);
    if (window.innerWidth <= 900) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (window.lucide && window.lucide.createIcons) {
        window.lucide.createIcons();
    }
}


function formatSetLabel(setObj, formatter = null) {
    if (!setObj || setObj.has('All') || setObj.size === 0) return null;
    const arr = Array.from(setObj).map(v => (formatter ? formatter(v) : v));
    return arr.length <= 2 ? arr.join(', ') : `${arr.slice(0, 2).join(', ')} (+${arr.length - 2})`;
}

function updateChartTitles(scope) {
    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    const catLabel = formatSetLabel(window.multiSelectState?.['filter-category']);
    const prodLabel = formatSetLabel(window.multiSelectState?.['filter-product'], id => getProductName(id));
    const regLabel = formatSetLabel(window.multiSelectState?.['filter-region']);
    const priceLabel = formatSetLabel(window.multiSelectState?.['filter-price']);

    if (catLabel) {
        setText('title-exec-category', `Sales by Product (${catLabel})`);
        setText('title-sales-cat-ba', `Sales by Product — Before vs After (${catLabel})`);
    } else if (prodLabel) {
        setText('title-exec-category', `Sales for Selected Product (${prodLabel})`);
        setText('title-sales-cat-ba', `Sales — Before vs After (${prodLabel})`);
    } else {
        setText('title-exec-category', 'Sales by Category');
        setText('title-sales-cat-ba', 'Sales by Category — Before vs After Launch');
    }

    if (regLabel) {
        setText('title-exec-region', `Sales by Category (${regLabel})`);
        setText('title-sales-reg-ba', `Sales by Category — Before vs After (${regLabel})`);
        setText('title-cust-region', `Customers by Category (${regLabel})`);
        setText('title-reg-revenue', `Revenue by Category (${regLabel})`);
        setText('title-reg-ba', `Sales — Before vs After (${regLabel})`);
    } else {
        setText('title-exec-region', 'Sales by Region');
        setText('title-sales-reg-ba', 'Sales by Region — Before vs After Launch');
        setText('title-cust-region', 'Customers by Region');
        setText('title-reg-revenue', 'Revenue by Region');
        setText('title-reg-ba', 'Sales — Before vs After by Region');
    }

    if (priceLabel) {
        setText('title-price-band', `Sales by Product (${priceLabel})`);
        setText('title-price-revenue', `Revenue by Product (${priceLabel})`);
    } else {
        setText('title-price-band', 'Sales by Price Band');
        setText('title-price-revenue', 'Revenue by Price Band');
    }
}

/* ═══════════════════════════════════════════════════════════════════════
   P105 — Product Cannibalization Dashboard — Application Logic
   ═══════════════════════════════════════════════════════════════════════ */

const D = DASHBOARD_DATA;
const charts = {};
const COMPANY_NAME = D.company?.name || 'VedaFresh Consumer Goods';
const PRODUCT_NAME_MAP = {};
(D.products || []).forEach(p => {
    PRODUCT_NAME_MAP[p.Product_ID] = p.product_name || p.Product_ID;
});

function getProductName(pid, withSku = false) {
    const name = PRODUCT_NAME_MAP[pid] || pid;
    if (!withSku || name === pid) return name;
    return `${pid} · ${name}`;
}

function getShortProductLabel(pid) {
    const name = PRODUCT_NAME_MAP[pid] || pid;
    if (name === pid) return pid;
    return name.length > 22 ? `${name.slice(0, 20)}…` : name;
}

// ── Chart.js Global Config (Daxa Mint Theme) ────────────────────────

Chart.defaults.color = '#444844';
Chart.defaults.borderColor = 'rgba(197, 199, 195, 0.35)';
Chart.defaults.font.family = "'Commissioner', -apple-system, BlinkMacSystemFont, sans-serif";
Chart.defaults.font.size = 11.5;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.pointStyle = 'circle';
Chart.defaults.plugins.legend.labels.padding = 20;
Chart.defaults.plugins.legend.labels.boxPadding = 8;
Chart.defaults.animation.duration = 650;

function formatTooltipTitle(rawLabel) {
    const label = String(rawLabel || '').trim();
    const ymMatch = /^(\d{4})-(\d{2})$/.exec(label);
    if (ymMatch) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const mIdx = parseInt(ymMatch[2], 10) - 1;
        const mName = months[mIdx] || ymMatch[2];
        const phase = label >= '2024-06' ? 'Post-Launch' : 'Pre-Launch';
        return `${mName} ${ymMatch[1]}  ·  ${phase}`;
    }
    return label;
}

Object.assign(Chart.defaults.plugins.tooltip, {
    enabled: false,
    mode: 'index',
    intersect: false,
    backgroundColor: '#FFFFFF',
    titleColor: '#111815',
    bodyColor: '#242D28',
    borderColor: 'rgba(0, 110, 44, 0.28)',
    borderWidth: 1.2,
    padding: { top: 11, right: 14, bottom: 11, left: 14 },
    cornerRadius: 10,
    boxWidth: 8,
    boxHeight: 8,
    boxPadding: 7,
    bodySpacing: 6,
    titleMarginBottom: 8,
    usePointStyle: true,
    caretSize: 6,
    caretPadding: 6,
    titleFont: { family: "'Red Hat Display', sans-serif", weight: '600', size: 12.5 },
    bodyFont: { family: "'Commissioner', sans-serif", weight: '500', size: 12 },
    footerFont: { family: "'Commissioner', sans-serif", weight: '500', size: 10.5 },
    footerColor: '#4B5751',
    footerMarginTop: 8
});

Object.assign(Chart.defaults.plugins.tooltip.callbacks, {
    title: function(tooltipItems) {
        if (!tooltipItems.length) return '';
        const item = tooltipItems[0];
        return formatTooltipTitle(item.label || item.xLabel || '');
    },
    label: function(context) {
        const datasetLabel = context.dataset.label || '';
        const value = context.raw;
        if (value === null || value === undefined) return '';

        let formattedVal = '';
        if (typeof value === 'number') {
            const labelText = (datasetLabel || '').toLowerCase();
            const xLabel = (context.chart.data.labels[context.dataIndex] || '').toString().toLowerCase();

            if (labelText.includes('revenue') || labelText.includes('spend') || xLabel.includes('revenue')) {
                formattedVal = '₹' + fmtFull(Math.round(value));
            } else if (context.chart.config.type === 'doughnut' || context.chart.config.type === 'pie') {
                const dataArr = context.dataset.data;
                const total = dataArr.reduce((a, b) => a + (b || 0), 0);
                const pct = total ? ((value / total) * 100).toFixed(1) : '0.0';
                formattedVal = `${fmtFull(Math.round(value))} units (${pct}%)`;
            } else if (labelText.includes('roi')) {
                formattedVal = value.toFixed(2) + 'x';
            } else if (labelText.includes('%') || labelText.includes('rate')) {
                formattedVal = (value > 0 && labelText.includes('growth') ? '+' : '') + value.toFixed(1) + '%';
            } else {
                formattedVal = `${fmtFull(Math.round(value))} units`;
            }
        } else {
            formattedVal = value;
        }

        return ` ${datasetLabel || 'Value'}: ${formattedVal}`;
    },
    footer: function() {
        const activeProds = window.filteredProducts || D.products;
        if (activeProds.length < D.products.length) {
            if (activeProds.length === 1) {
                return `Filtered: ${getProductName(activeProds[0].Product_ID, true)} (${activeProds[0].category})`;
            }
            return `Filtered: ${activeProds.length} products selected`;
        }
        return `Scope: Full portfolio (${D.products.length} products)`;
    }
});

function getContrastLabelColor(bgColors, index) {
    const hex = Array.isArray(bgColors) ? bgColors[index % bgColors.length] : bgColors;
    if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return '#FFFFFF';
    const clean = hex.slice(1);
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#003914' : '#FFFFFF';
}

if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
    Chart.defaults.plugins.datalabels = {
        color: (context) => getContrastLabelColor(context.dataset.backgroundColor, context.dataIndex),
        font: { family: "'Commissioner', sans-serif", weight: '600', size: 11 },
        display: function(context) {
            return context.chart.config.type === 'doughnut' || context.chart.config.type === 'pie';
        },
        formatter: (value, context) => {
            const dataArr = context.chart.data.datasets[0].data;
            const sum = dataArr.reduce((a, b) => a + b, 0);
            if (sum === 0 || value === 0) return '';
            return (value * 100 / sum).toFixed(1) + '%';
        }
    };
}

// Reusable vertical launch divider plugin for monthly timelines ('2024-06')
const launchMarkerPlugin = {
    id: 'launchMarker',
    afterDatasetsDraw(chart) {
        const labels = chart.data?.labels || [];
        const launchIdx = labels.indexOf('2024-06');
        if (launchIdx === -1) return;
        const xScale = chart.scales?.x;
        const { top, bottom } = chart.chartArea || {};
        if (!xScale || top === undefined || bottom === undefined) return;

        const xPos = xScale.getPixelForValue(launchIdx);
        const isDark = document.body.classList.contains('dark-theme');
        const lineColor = isDark ? 'rgba(107, 241, 135, 0.72)' : 'rgba(0, 110, 44, 0.68)';
        const pillBg = isDark ? 'rgba(16, 24, 20, 0.92)' : 'rgba(232, 252, 236, 0.96)';
        const pillText = isDark ? '#77FD91' : '#005A23';

        const ctx = chart.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = lineColor;
        ctx.moveTo(xPos, top + 18);
        ctx.lineTo(xPos, bottom);
        ctx.stroke();

        const labelText = 'Jun 2024 Launch';
        ctx.font = "600 10.5px 'Commissioner', sans-serif";
        const textW = ctx.measureText(labelText).width;
        const padX = 7;
        const boxW = textW + padX * 2;
        const boxH = 18;
        const boxX = Math.min(Math.max(xPos - boxW / 2, chart.chartArea.left + 2), chart.chartArea.right - boxW - 2);
        const boxY = top + 2;

        ctx.setLineDash([]);
        ctx.fillStyle = pillBg;
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(boxX, boxY, boxW, boxH, 9);
        } else {
            ctx.rect(boxX, boxY, boxW, boxH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pillText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, boxX + boxW / 2, boxY + boxH / 2 + 0.5);
        ctx.restore();
    }
};

const COLORS = {
    blue:   '#1B1C1B',  teal:   '#00A748',  amber:  '#D97706',
    red:    '#BA1A1A',  green:  '#006E2C',  purple: '#007430',
    pink:   '#444844',  cyan:   '#6BF187',  orange: '#757874',
    blueBg: 'rgba(27,28,27,0.08)',   tealBg: 'rgba(107,241,135,0.24)',
    redBg:  'rgba(186,26,26,0.14)',  greenBg:'rgba(119,253,145,0.24)',
};

const PALETTE = ['#1B1C1B', '#6BF187', '#006E2C', '#757874', '#00A748',
                 '#C6FFC7', '#444844', '#BA1A1A', '#2C3136'];

function applyDaxaChartTheme(isLight) {
    Chart.defaults.color = isLight ? '#444844' : '#C5C7C3';
    Chart.defaults.borderColor = isLight ? 'rgba(197, 199, 195, 0.35)' : 'rgba(68, 72, 68, 0.45)';
    if (Chart.defaults.plugins && Chart.defaults.plugins.tooltip) {
        Chart.defaults.plugins.tooltip.backgroundColor = isLight ? '#FFFFFF' : '#12181D';
        Chart.defaults.plugins.tooltip.titleColor = isLight ? '#111815' : '#EDF2F7';
        Chart.defaults.plugins.tooltip.bodyColor = isLight ? '#242D28' : '#C5C7C3';
        Chart.defaults.plugins.tooltip.borderColor = isLight ? 'rgba(0, 110, 44, 0.28)' : 'rgba(107, 241, 135, 0.32)';
        Chart.defaults.plugins.tooltip.footerColor = isLight ? '#4B5751' : '#8FA099';
    }

    const themeColors = isLight ? {
        blue:   '#1B1C1B',  teal:   '#00A748',  amber:  '#D97706',
        red:    '#BA1A1A',  green:  '#006E2C',  purple: '#007430',
        pink:   '#444844',  cyan:   '#6BF187',  orange: '#757874',
        blueBg: 'rgba(27,28,27,0.08)',   tealBg: 'rgba(107,241,135,0.24)',
        redBg:  'rgba(186,26,26,0.14)',  greenBg:'rgba(119,253,145,0.24)',
    } : {
        blue:   '#C7C6C4',  teal:   '#6BF187',  amber:  '#FBBF24',
        red:    '#FFB4AB',  green:  '#59E078',  purple: '#77FD91',
        pink:   '#8E918E',  cyan:   '#59E078',  orange: '#C5C7C3',
        blueBg: 'rgba(199,198,196,0.12)', tealBg: 'rgba(107,241,135,0.18)',
        redBg:  'rgba(255,180,171,0.16)', greenBg:'rgba(89,224,120,0.18)',
    };
    Object.assign(COLORS, themeColors);

    const nextPalette = isLight
        ? ['#1B1C1B', '#6BF187', '#006E2C', '#757874', '#00A748', '#C6FFC7', '#444844', '#BA1A1A', '#2C3136']
        : ['#6BF187', '#C7C6C4', '#00A748', '#8E918E', '#59E078', '#30353A', '#DEE3E9', '#FFB4AB', '#77FD91'];
    PALETTE.splice(0, PALETTE.length, ...nextPalette);
}

// ── Utility Functions ───────────────────────────────────────────────

function fmt(n, decimals = 0) {
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toFixed(decimals);
}

function fmtFull(n) { return n.toLocaleString('en-IN'); }

const SPARKLINE_CONFIGS = {
    'TOTAL SALES':          { isUp: true,  points: [16, 12, 14, 8, 10, 4, 6, 2] },
    'TOTAL REVENUE':        { isUp: true,  points: [17, 14, 15, 9, 11, 5, 7, 3] },
    'AVG PRICE':            { isUp: true,  points: [12, 11, 11, 10, 9, 8, 8, 7] },
    'CANNIBALIZATION RATE': { isUp: false, points: [4, 6, 5, 10, 9, 14, 13, 17] },
    'CUSTOMER RETENTION':   { isUp: true,  points: [14, 12, 11, 9, 10, 6, 5, 3] },
    'AVG RATING':           { isUp: true,  points: [11, 10, 10, 8, 7, 5, 4, 3] },
    'MARKETING ROI':        { isUp: true,  points: [15, 13, 12, 9, 8, 6, 4, 2] },
    'STOCK AVAILABILITY':   { isUp: true,  points: [10, 8, 10, 7, 8, 5, 4, 3] },
};

function generateSparklineSVG(label, changeClass, color) {
    const labelKey = (label || '').toUpperCase().trim();
    const config = SPARKLINE_CONFIGS[labelKey] || { 
        isUp: changeClass !== 'negative' && color !== 'red', 
        points: [15, 12, 13, 9, 10, 6, 5, 2] 
    };
    
    const isDark = document.body.classList.contains('dark-theme');
    const strokeColor = config.isUp
        ? (isDark ? '#6BF187' : '#00A748')
        : (isDark ? '#FFB4AB' : '#BA1A1A');
    const gradId = `sparkGrad_${labelKey.replace(/[^A-Z]/g, '') || 'DEFAULT'}`;
    
    const pts = config.points;
    const xCoords = [0, 8, 16, 24, 32, 40, 48, 54];
    
    let pathD = `M ${xCoords[0]},${pts[0]}`;
    for (let i = 1; i < xCoords.length; i++) {
        const xc = (xCoords[i - 1] + xCoords[i]) / 2;
        pathD += ` C ${xc},${pts[i - 1]} ${xc},${pts[i]} ${xCoords[i]},${pts[i]}`;
    }
    
    const areaD = `${pathD} L 54,20 L 0,20 Z`;

    return `
        <svg width="54" height="20" viewBox="0 0 54 20" fill="none" class="kpi-spark-svg" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.3"/>
                    <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0"/>
                </linearGradient>
            </defs>
            <path class="spark-area" d="${areaD}" fill="url(#${gradId})" stroke="none" style="stroke:none !important;" />
            <path class="spark-line" d="${pathD}" stroke="${strokeColor}" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" fill="none" style="fill:none !important; stroke:${strokeColor} !important;" />
        </svg>
    `;
}

function createKPI(label, value, change, color, changeLabel, iconName = 'shopping-cart', subtextOverride = null) {
    const card = document.createElement('div');
    card.className = `kpi-card ${color || 'blue'}`;
    const changeClass = typeof change === 'number' ? (change > 0 ? 'positive' : change < 0 ? 'negative' : 'neutral') : 'neutral';
    
    let changeText = '';
    if (subtextOverride) {
        changeText = subtextOverride;
    } else if (typeof change === 'number') {
        const sign = change > 0 ? '↑ +' : change < 0 ? '↓ ' : '';
        changeText = `${sign}${change.toFixed(1)}% ${changeLabel || 'growth'}`;
    } else if (change) {
        changeText = change;
    } else {
        changeText = 'Portfolio metric';
    }

    // Map icon to shopping-cart for sales
    let targetIcon = iconName;
    if (label.toLowerCase().includes('sales')) targetIcon = 'shopping-cart';

    card.innerHTML = `
        <div class="kpi-left-icon-box ${color || 'blue'}">
            <i data-lucide="${targetIcon}"></i>
        </div>
        <div class="kpi-right-content-col">
            <div class="kpi-top-row">
                <div class="kpi-title-text" title="${label}">${label}</div>
                <span class="kpi-growth-text ${changeClass}" title="${changeText}">${changeText}</span>
            </div>
            <div class="kpi-value-text">${value}</div>
        </div>
    `;

    setTimeout(() => {
        if (window.lucide && window.lucide.createIcons) {
            window.lucide.createIcons();
        }
    }, 10);

    return card;
}

function destroyChart(id) {
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

function getCtx(id) {
    destroyChart(id);
    return document.getElementById(id)?.getContext('2d');
}

// ── Navigation ──────────────────────────────────────────────────────

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const page = link.dataset.page;
        if (page) switchTab(page);
    });
});

const renderedPages = new Set();
function renderPage(page) {
    if (renderedPages.has(page)) return;
    renderedPages.add(page);
    const renderers = {
        executive: renderExecutive,
        sales: renderSales,
        products: renderProducts,
        cannibalization: renderCannibalization,
        customers: renderCustomers,
        pricing: renderPricing,
        marketing: renderMarketing,
        inventory: renderInventory,
        regional: renderRegional,
        recommendations: renderRecommendations,
    };
    if (renderers[page]) renderers[page]();
}


// ═══════════════════════════════════════════════════════════════════════

// ── Dynamic Data Aggregators for Filter Responsiveness ─────────────

function getMonthlyProductTrend(prods) {
    const months = D.monthly_trends.months; // 24 months
    const globalSales = D.monthly_trends.sales;
    
    const sumBeforeGlobal = globalSales.slice(0, 17).reduce((a, b) => a + b, 0) || 1;
    const sumAfterGlobal = globalSales.slice(17, 24).reduce((a, b) => a + b, 0) || 1;

    const weightsBefore = globalSales.slice(0, 17).map(v => v / sumBeforeGlobal);
    const weightsAfter = globalSales.slice(17, 24).map(v => v / sumAfterGlobal);

    const monthlySales = new Array(24).fill(0);
    const monthlyRevenue = new Array(24).fill(0);

    const timelineP6 = D.cannibalization?.timeline?.P6?.sales || [];
    const timelineP4 = D.cannibalization?.timeline?.P4?.sales || [];
    const timelineP5 = D.cannibalization?.timeline?.P5?.sales || [];

    prods.forEach(p => {
        const pid = p.Product_ID;
        const price = p.avg_price || 100;

        for (let i = 0; i < 24; i++) {
            let mSales = 0;
            if (pid === 'P6' && timelineP6.length === 24) {
                mSales = timelineP6[i];
            } else if (pid === 'P4' && i >= 17 && timelineP4.length === 7) {
                mSales = timelineP4[i - 17];
            } else if (pid === 'P5' && i >= 17 && timelineP5.length === 7) {
                mSales = timelineP5[i - 17];
            } else if (i < 17) {
                if (p.is_launched) {
                    mSales = 0;
                } else {
                    const totalBeforeSales = (p.sales_before || p.avg_before || 25) * 17;
                    mSales = totalBeforeSales * weightsBefore[i];
                }
            } else {
                const totalAfterSales = (p.sales_after || p.avg_after || 25) * 7;
                mSales = totalAfterSales * weightsAfter[i - 17];
            }

            monthlySales[i] += mSales;
            monthlyRevenue[i] += mSales * price;
        }
    });

    let scaleOther = 1;
    if (window.filterRegion && window.filterRegion !== 'All') {
        const rData = D.regions.find(r => r.Region === window.filterRegion);
        if (rData) scaleOther *= (rData.total_sales / D.kpis.total_sales);
    }
    if (window.filterSegment && window.filterSegment !== 'All') {
        scaleOther *= (window.filterSegment === 'High Value' ? 0.4 : (window.filterSegment === 'Mid Value' ? 0.35 : 0.25));
    }
    if (window.filterPrice && window.filterPrice !== 'All') {
        scaleOther *= (window.filterPrice === 'Low' ? 0.2 : (window.filterPrice === 'Medium' ? 0.5 : 0.3));
    }

    const scaledSales = monthlySales.map(s => Math.round(s * scaleOther));
    const scaledRevenue = monthlyRevenue.map(r => Math.round(r * scaleOther));

    const dateFiltSales = applyDateFilter(months, scaledSales);
    const dateFiltRev = applyDateFilter(months, scaledRevenue);

    return {
        months: dateFiltSales.months,
        sales: dateFiltSales.data,
        revenue: dateFiltRev.data
    };
}

function getRegionDataForProducts(prods) {
    let scaleOther = 1;
    if (window.filterDate && window.filterDate !== 'All') {
        const dFilt = applyDateFilter(D.monthly_trends.months, D.monthly_trends.sales);
        const dateSales = dFilt.data.reduce((a, b) => a + b, 0);
        const allSales = D.monthly_trends.sales.reduce((a, b) => a + b, 0);
        scaleOther *= (dateSales / allSales) || 1;
    }
    if (window.filterSegment && window.filterSegment !== 'All') {
        scaleOther *= (window.filterSegment === 'High Value' ? 0.4 : (window.filterSegment === 'Mid Value' ? 0.35 : 0.25));
    }
    if (window.filterPrice && window.filterPrice !== 'All') {
        scaleOther *= (window.filterPrice === 'Low' ? 0.2 : (window.filterPrice === 'Medium' ? 0.5 : 0.3));
    }

    const catShares = {
        'Household':     { East: 0.265, North: 0.242, South: 0.248, West: 0.245 },
        'Personal Care': { East: 0.238, North: 0.261, South: 0.254, West: 0.247 },
        'Beverages':     { East: 0.241, North: 0.245, South: 0.262, West: 0.252 },
        'Dairy':         { East: 0.252, North: 0.248, South: 0.241, West: 0.259 },
        'Snacks':        { East: 0.246, North: 0.258, South: 0.245, West: 0.251 },
    };

    const regions = ['East', 'North', 'South', 'West'];
    const regionSalesMap = { East: 0, North: 0, South: 0, West: 0 };
    const regionRevMap = { East: 0, North: 0, South: 0, West: 0 };

    prods.forEach(p => {
        const shares = catShares[p.category] || { East: 0.25, North: 0.25, South: 0.25, West: 0.25 };
        regions.forEach(r => {
            regionSalesMap[r] += p.total_sales * shares[r] * scaleOther;
            regionRevMap[r] += p.total_revenue * shares[r] * scaleOther;
        });
    });

    if (window.filterRegion && window.filterRegion !== 'All') {
        regions.forEach(r => {
            if (r !== window.filterRegion) {
                regionSalesMap[r] = 0;
                regionRevMap[r] = 0;
            }
        });
    }

    return {
        regions,
        sales: regions.map(r => Math.round(regionSalesMap[r])),
        revenue: regions.map(r => Math.round(regionRevMap[r]))
    };
}

function getPriceBandDataForProducts(prods) {
    let scaleOther = 1;
    if (window.filterDate && window.filterDate !== 'All') {
        const dFilt = applyDateFilter(D.monthly_trends.months, D.monthly_trends.sales);
        const dateSales = dFilt.data.reduce((a, b) => a + b, 0);
        const allSales = D.monthly_trends.sales.reduce((a, b) => a + b, 0);
        scaleOther *= (dateSales / allSales) || 1;
    }
    if (window.filterRegion && window.filterRegion !== 'All') {
        const rData = D.regions.find(r => r.Region === window.filterRegion);
        if (rData) scaleOther *= (rData.total_sales / D.kpis.total_sales);
    }
    if (window.filterSegment && window.filterSegment !== 'All') {
        scaleOther *= (window.filterSegment === 'High Value' ? 0.4 : (window.filterSegment === 'Mid Value' ? 0.35 : 0.25));
    }

    const bandsDef = [
        { band: 'Budget (0-50)',     min: 0,   max: 50 },
        { band: 'Mid (51-100)',      min: 50,  max: 100 },
        { band: 'Premium (101-200)', min: 100, max: 200 },
        { band: 'Luxury (201+)',     min: 200, max: 9999 }
    ];

    const labels = bandsDef.map(b => b.band);
    const avgSalesArr = [];
    const revenueArr = [];

    bandsDef.forEach(b => {
        let matching = prods.filter(p => p.avg_price > b.min && p.avg_price <= b.max);
        if (window.filterPrice && window.filterPrice !== 'All') {
            if (window.filterPrice === 'Low' && b.band !== 'Budget (0-50)') matching = [];
            if (window.filterPrice === 'Medium' && !['Mid (51-100)', 'Premium (101-200)'].includes(b.band)) matching = [];
            if (window.filterPrice === 'High' && b.band !== 'Luxury (201+)') matching = [];
        }

        const totalRev = matching.reduce((sum, p) => sum + p.total_revenue, 0) * scaleOther;
        const totalSales = matching.reduce((sum, p) => sum + p.total_sales, 0) * scaleOther;
        const avgSales = matching.length ? (totalSales / matching.length) / 24 : 0;

        revenueArr.push(Math.round(totalRev));
        avgSalesArr.push(Number(avgSales.toFixed(2)));
    });

    return { labels, revenue: revenueArr, avgSales: avgSalesArr };
}



// ═══════════════════════════════════════════════════════════════════════
// UNIFIED DATA SELECTOR PIPELINE (ONE-STOP REAL-TIME FILTER ENGINE)
// ═══════════════════════════════════════════════════════════════════════

function getActiveFilterArray(id) {
    const s = window.multiSelectState && window.multiSelectState[id];
    if (!s || s.has('All') || s.size === 0) return null;
    return Array.from(s);
}

function getSegmentScale() {
    const segs = getActiveFilterArray('filter-segment');
    if (!segs) return 1;
    const weights = { 'High Value': 0.4, 'Mid Value': 0.35, 'Budget': 0.25 };
    return segs.reduce((sum, seg) => sum + (weights[seg] || 0), 0) || 1;
}

function getFilteredDatasetScope() {
    const prods = window.filteredProducts || D.products;
    const isFiltered = prods.length < D.products.length;
    const activeDates = getActiveFilterArray('filter-date');
    const activeRegions = getActiveFilterArray('filter-region');
    const activeSegs = getActiveFilterArray('filter-segment');
    const activePrices = getActiveFilterArray('filter-price');

    const segScale = getSegmentScale();
    const hasSecondaryFilter = !!(activeDates || activeRegions || activeSegs || activePrices);

    let regionRatio = 1;
    if (activeRegions && D.region_by_product) {
        let totalProdSales = 0;
        let selectedRegSales = 0;
        prods.forEach(p => {
            totalProdSales += p.total_sales || 0;
            const rp = D.region_by_product[p.Product_ID];
            if (rp) {
                activeRegions.forEach(r => {
                    selectedRegSales += (rp[r]?.sales || 0);
                });
            }
        });
        regionRatio = totalProdSales > 0 ? (selectedRegSales / totalProdSales) : 0;
    }

    const scaleOther = segScale * regionRatio;

    // 1. Exact Monthly Timeline from D.monthly_by_product
    const months = D.monthly_trends.months;
    const monthlySales = new Array(months.length).fill(0);
    const monthlyRevenue = new Array(months.length).fill(0);

    prods.forEach(p => {
        const pm = D.monthly_by_product && D.monthly_by_product[p.Product_ID];
        if (pm && pm.sales && pm.revenue) {
            for (let i = 0; i < months.length; i++) {
                monthlySales[i] += pm.sales[i] || 0;
                monthlyRevenue[i] += pm.revenue[i] || 0;
            }
        }
    });

    const scaledSales = monthlySales.map(s => Math.round(s * scaleOther));
    const scaledRevenue = monthlyRevenue.map(r => Math.round(r * scaleOther));
    const dateFiltSales = applyDateFilter(months, scaledSales);
    const dateFiltRev = applyDateFilter(months, scaledRevenue);

    // 2. Exact Regional Matrix from D.region_by_product
    const allRegions = ['East', 'North', 'South', 'West'];
    let regLabels = allRegions;
    let regSales = [];
    let regRevenue = [];
    let regSalesBefore = [];
    let regSalesAfter = [];
    let regCustomers = [];

    if (activeRegions) {
        const uniqueCats = [...new Set(prods.map(p => p.category))];
        regLabels = uniqueCats;
        regSales = uniqueCats.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => {
                const rp = D.region_by_product?.[p.Product_ID];
                const rSum = rp ? activeRegions.reduce((rs, r) => rs + (rp[r]?.sales || 0), 0) : 0;
                return sum + rSum * segScale;
            }, 0)
        ));
        regRevenue = uniqueCats.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => {
                const rp = D.region_by_product?.[p.Product_ID];
                const rSum = rp ? activeRegions.reduce((rs, r) => rs + (rp[r]?.revenue || 0), 0) : 0;
                return sum + rSum * segScale;
            }, 0)
        ));
        regSalesBefore = uniqueCats.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => {
                const rp = D.region_by_product?.[p.Product_ID];
                const rSum = rp ? activeRegions.reduce((rs, r) => rs + (rp[r]?.sales_before || 0), 0) : 0;
                return sum + rSum * segScale;
            }, 0)
        ));
        regSalesAfter = uniqueCats.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => {
                const rp = D.region_by_product?.[p.Product_ID];
                const rSum = rp ? activeRegions.reduce((rs, r) => rs + (rp[r]?.sales_after || 0), 0) : 0;
                return sum + rSum * segScale;
            }, 0)
        ));
        regCustomers = uniqueCats.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => {
                const rp = D.region_by_product?.[p.Product_ID];
                const rSum = rp ? activeRegions.reduce((rs, r) => rs + (rp[r]?.customers || 0), 0) : 0;
                return sum + rSum * segScale;
            }, 0)
        ));
    } else {
        regSales = allRegions.map(r => Math.round(
            prods.reduce((sum, p) => sum + ((D.region_by_product?.[p.Product_ID]?.[r]?.sales || 0) * segScale), 0)
        ));
        regRevenue = allRegions.map(r => Math.round(
            prods.reduce((sum, p) => sum + ((D.region_by_product?.[p.Product_ID]?.[r]?.revenue || 0) * segScale), 0)
        ));
        regSalesBefore = allRegions.map(r => Math.round(
            prods.reduce((sum, p) => sum + ((D.region_by_product?.[p.Product_ID]?.[r]?.sales_before || 0) * segScale), 0)
        ));
        regSalesAfter = allRegions.map(r => Math.round(
            prods.reduce((sum, p) => sum + ((D.region_by_product?.[p.Product_ID]?.[r]?.sales_after || 0) * segScale), 0)
        ));
        regCustomers = allRegions.map(r => {
            if (!isFiltered && !activeSegs) {
                const rd = D.regions.find(item => item.Region === r);
                return rd ? rd.customers : 0;
            }
            const rd = D.regions.find(item => item.Region === r);
            const baseCust = rd ? rd.customers : 0;
            const fullRegSales = rd ? rd.total_sales : 1;
            const curRegSales = prods.reduce((sum, p) => sum + (D.region_by_product?.[p.Product_ID]?.[r]?.sales || 0), 0);
            return Math.round(baseCust * (curRegSales / fullRegSales) * segScale);
        });
    }

    // 3. Dynamic Category Data (Category vs Product Drill-Down)
    const uniqueCats = [...new Set(prods.map(p => p.category))];
    let catLabels = uniqueCats;
    let catSales = [];

    if (uniqueCats.length === 1 || prods.length <= 5) {
        catLabels = prods.map(p => getProductName(p.Product_ID));
        catSales = prods.map(p => Math.round(p.total_sales * scaleOther));
    } else {
        catLabels = uniqueCats;
        catSales = catLabels.map(cat => Math.round(
            prods.filter(p => p.category === cat).reduce((sum, p) => sum + (p.total_sales * scaleOther), 0)
        ));
    }

    // 4. Dynamic Price Bands (Price Band vs Product Drill-Down)
    const bandsDef = [
        { band: 'Budget (0-50)',     min: 0,   max: 50 },
        { band: 'Mid (51-100)',      min: 50,  max: 100 },
        { band: 'Premium (101-200)', min: 100, max: 200 },
        { band: 'Luxury (201+)',     min: 200, max: 9999 }
    ];
    let priceLabels = bandsDef.map(b => b.band);
    let priceAvgSales = [];
    let priceRevenue = [];

    if (activePrices) {
        priceLabels = prods.map(p => getProductName(p.Product_ID));
        priceRevenue = prods.map(p => Math.round(p.total_revenue * scaleOther));
        priceAvgSales = prods.map(p => Number(((p.total_sales / 24) * scaleOther).toFixed(2)));
    } else {
        bandsDef.forEach(b => {
            const matching = prods.filter(p => p.avg_price > b.min && p.avg_price <= b.max);
            const totalR = matching.reduce((sum, p) => sum + p.total_revenue, 0) * scaleOther;
            const totalS = matching.reduce((sum, p) => sum + p.total_sales, 0) * scaleOther;
            priceRevenue.push(Math.round(totalR));
            priceAvgSales.push(Number((matching.length ? (totalS / matching.length) / 24 : 0).toFixed(2)));
        });
    }

    return {
        prods,
        isFiltered,
        hasSecondaryFilter,
        segScale,
        regionRatio,
        scaleOther,
        activeRegions,
        timeline: {
            months: dateFiltSales.months,
            sales: dateFiltSales.data,
            revenue: dateFiltRev.data
        },
        regions: {
            labels: regLabels,
            sales: regSales,
            revenue: regRevenue,
            salesBefore: regSalesBefore,
            salesAfter: regSalesAfter,
            customers: regCustomers
        },
        categories: {
            labels: catLabels,
            sales: catSales
        },
        priceBands: {
            labels: priceLabels,
            avgSales: priceAvgSales,
            revenue: priceRevenue
        }
    };
}


// PAGE 1: EXECUTIVE OVERVIEW
// ═══════════════════════════════════════════════════════════════════════

function applyDateFilter(months, dataArray) {
    const activeDates = getActiveFilterArray('filter-date');
    if (!activeDates) return { months, data: dataArray };
    const filteredMonths = [];
    const filteredData = [];
    months.forEach((m, i) => {
        if (activeDates.some(d => m.startsWith(d))) {
            filteredMonths.push(m);
            if (dataArray && dataArray.length > i) {
                filteredData.push(dataArray[i]);
            }
        }
    });
    return { months: filteredMonths, data: filteredData };
}

function renderExecutive() {
    const scope = getFilteredDatasetScope();
    updateChartTitles(scope);
    const prods = scope.prods;
    const isUnfiltered = !scope.isFiltered && !scope.hasSecondaryFilter;

    // Update Executive Company Profile card dynamically with active scope
    const cpName = document.getElementById('cpName');
    const cpMono = document.getElementById('cpMonogram');
    const cpInd = document.getElementById('cpIndustry');
    const cpSku = document.getElementById('cpSkuCount');
    const cpSkuSub = document.getElementById('cpSkuSub');
    const cpMix = document.getElementById('cpMixCount');
    const cpMixSub = document.getElementById('cpMixSub');
    const cpReg = document.getElementById('cpRegionCount');
    const cpRegSub = document.getElementById('cpRegionSub');
    const cpCust = document.getElementById('cpCustCount');
    if (cpName && D.company) cpName.textContent = D.company.name;
    if (cpMono && D.company) cpMono.textContent = D.company.short_code;
    if (cpInd && D.company) cpInd.textContent = D.company.industry;
    if (cpSku) cpSku.textContent = `${prods.length} ${prods.length === 1 ? 'Product' : 'Products'}`;
    if (cpSkuSub) {
        const lCount = prods.filter(p => p.is_launched).length;
        cpSkuSub.textContent = `${lCount} New • ${prods.length - lCount} Existing`;
    }
    if (cpMix) {
        const catCnt = new Set(prods.map(p => p.category)).size;
        cpMix.textContent = `${catCnt} ${catCnt === 1 ? 'Category' : 'Categories'}`;
    }
    if (cpMixSub) {
        const grpCnt = new Set(prods.map(p => p.group)).size;
        cpMixSub.textContent = `${grpCnt} Product ${grpCnt === 1 ? 'Group' : 'Groups'}`;
    }
    if (cpReg && cpRegSub) {
        const regs = scope.activeRegions || (D.regions || []).map(r => r.Region);
        cpReg.textContent = `${regs.length} ${regs.length === 1 ? 'Region' : 'Regions'}`;
        cpRegSub.textContent = regs.join(' • ');
    }
    if (cpCust) {
        const custScale = (prods.length / D.products.length) * scope.scaleOther;
        const custVal = isUnfiltered ? D.kpis.total_customers : Math.round(D.kpis.total_customers * custScale);
        cpCust.textContent = fmtFull(custVal);
    }

    // 1. Exact Total Sales & Total Revenue from active Scope Timeline
    const totalSales = scope.timeline.sales.reduce((a, b) => a + b, 0);
    const totalRevenue = scope.timeline.revenue.reduce((a, b) => a + b, 0);

    // 2. Weighted Average Price
    const avgPrice = isUnfiltered
        ? D.kpis.avg_price
        : (totalSales > 0 ? (totalRevenue / totalSales) : (prods.length ? prods.reduce((sum, p) => sum + p.avg_price, 0) / prods.length : D.kpis.avg_price));

    // 3. Sales & Revenue Growth % (Split dynamically at launch month '2024-06')
    let salesGrowth = null;
    let revGrowth = null;
    let growthSubtext = null;

    if (isUnfiltered) {
        salesGrowth = D.kpis.sales_growth;
        revGrowth = D.kpis.revenue_growth;
    } else {
        const beforeSales = [], afterSales = [], beforeRev = [], afterRev = [];
        scope.timeline.months.forEach((m, idx) => {
            if (m < '2024-06') {
                beforeSales.push(scope.timeline.sales[idx] || 0);
                beforeRev.push(scope.timeline.revenue[idx] || 0);
            } else {
                afterSales.push(scope.timeline.sales[idx] || 0);
                afterRev.push(scope.timeline.revenue[idx] || 0);
            }
        });
        if (beforeSales.length > 0 && afterSales.length > 0) {
            const avgSB = beforeSales.reduce((a, b) => a + b, 0) / beforeSales.length;
            const avgSA = afterSales.reduce((a, b) => a + b, 0) / afterSales.length;
            const avgRB = beforeRev.reduce((a, b) => a + b, 0) / beforeRev.length;
            const avgRA = afterRev.reduce((a, b) => a + b, 0) / afterRev.length;
            salesGrowth = avgSB > 0 ? ((avgSA - avgSB) / avgSB) * 100 : null;
            revGrowth = avgRB > 0 ? ((avgRA - avgRB) / avgRB) * 100 : null;
        } else if (afterSales.length === 0) {
            growthSubtext = 'Pre-launch period';
        } else {
            growthSubtext = 'Post-launch period';
        }
    }

    // 4. Cannibalization Rate
    let cannRate = D.kpis.cann_rate;
    if (!isUnfiltered) {
        const legacyProds = prods.filter(p => !p.is_launched);
        if (legacyProds.length > 0) {
            const totalDrop = legacyProds.reduce((sum, p) => {
                const drop = (p.avg_before && p.avg_after < p.avg_before)
                    ? ((p.avg_before - p.avg_after) / p.avg_before) * 100
                    : (p.growth_pct < 0 ? Math.abs(p.growth_pct) : 0);
                return sum + drop;
            }, 0);
            cannRate = totalDrop / legacyProds.length;
        } else {
            cannRate = 0.0;
        }
    }

    // 5. Customer Retention Rate
    let retentionRate = D.kpis.retention_rate;
    if (!isUnfiltered && prods.length > 0) {
        const sumRet = prods.reduce((sum, p) => {
            if (p.is_launched) return sum + 92.4;
            const drop = (p.avg_before && p.avg_after < p.avg_before)
                ? ((p.avg_before - p.avg_after) / p.avg_before) * 100
                : (p.growth_pct < 0 ? Math.abs(p.growth_pct) : 0);
            return sum + Math.max(62.0, D.kpis.retention_rate - (drop * 0.35));
        }, 0);
        retentionRate = sumRet / prods.length;
    }

    // 6. Average Rating
    const avgRating = isUnfiltered
        ? D.kpis.avg_rating
        : (prods.length > 0 ? prods.reduce((sum, p) => sum + (p.avg_rating || 4.0), 0) / prods.length : D.kpis.avg_rating);

    // 7. Marketing ROI (Exact sum(revenue) / sum(mkt_spend))
    let mktRoi = D.kpis.mkt_roi;
    if (!isUnfiltered && prods.length > 0) {
        const totRev = prods.reduce((s, p) => s + (p.total_revenue || 0), 0);
        const totSpend = prods.reduce((s, p) => s + (p.mkt_spend || 0), 0);
        mktRoi = totSpend > 0 ? (totRev / totSpend) : D.kpis.mkt_roi;
    }

    // 8. Stock Availability Rate
    let stockAvail = D.kpis.stock_avail;
    if (!isUnfiltered && prods.length > 0) {
        stockAvail = prods.reduce((s, p) => s + (p.stock_avail ?? D.kpis.stock_avail), 0) / prods.length;
    }

    const isDark = document.body.classList.contains('dark-theme');
    const grid = document.getElementById('kpi-grid');
    if (grid) {
        grid.innerHTML = '';
        grid.appendChild(createKPI('Total Sales', fmtFull(totalSales) + ' units', salesGrowth, 'blue', 'growth', 'package', growthSubtext));
        grid.appendChild(createKPI('Total Revenue', '₹' + fmt(totalRevenue), revGrowth, 'teal', 'growth', 'dollar-sign', growthSubtext));
        grid.appendChild(createKPI('Avg Price', '₹' + avgPrice.toFixed(2), null, 'amber', '', 'tag', prods.length === 1 ? 'Product unit price' : 'Weighted average price'));
        grid.appendChild(createKPI('Cannibalization Rate', cannRate.toFixed(1) + '%', null, 'red', '', 'git-compare', prods.length === 1 ? (prods[0].is_launched ? 'Newly Launched Line' : 'Cannibalized Line') : (isUnfiltered ? 'Impact rate' : 'Filtered scope rate')));
        grid.appendChild(createKPI('Customer Retention', retentionRate.toFixed(1) + '%', null, 'green', '', 'users', isUnfiltered ? 'Active retention rate' : 'Active scope retention'));
        grid.appendChild(createKPI('Avg Rating', avgRating.toFixed(2) + ' / 5', null, 'purple', '', 'star', 'Out of 5.0 scale'));
        grid.appendChild(createKPI('Marketing ROI', mktRoi.toFixed(2) + 'x', null, 'cyan', '', 'target', 'Revenue per ₹ spend'));
        grid.appendChild(createKPI('Stock Availability', stockAvail.toFixed(1) + '%', null, 'pink', '', 'boxes', isUnfiltered ? 'In-stock rate' : 'In-stock rate (Scope)'));
    }

    const ctx = getCtx('chart-exec-trend');
    if (ctx) {
        const launchIdx = scope.timeline.months.indexOf('2024-06');
        const revBarBg = scope.timeline.months.map((m, i) =>
            (launchIdx > -1 && i >= launchIdx)
                ? (isDark ? 'rgba(107, 241, 135, 0.45)' : 'rgba(0, 167, 72, 0.36)')
                : (isDark ? 'rgba(107, 241, 135, 0.20)' : 'rgba(0, 167, 72, 0.16)')
        );
        const revBarBorder = scope.timeline.months.map((m, i) =>
            (launchIdx > -1 && i >= launchIdx) ? COLORS.teal : 'rgba(0, 167, 72, 0.55)'
        );
        createChart('chart-exec-trend', ctx, {
            type: 'bar',
            data: {
                labels: scope.timeline.months,
                datasets: [{
                    type: 'line',
                    label: 'Sales (Units)',
                    data: scope.timeline.sales,
                    borderColor: COLORS.blue,
                    backgroundColor: COLORS.blue,
                    fill: false,
                    tension: 0.32,
                    borderWidth: 2.5,
                    pointRadius: 2.5,
                    pointHoverRadius: 5,
                    order: 1,
                    yAxisID: 'y'
                }, {
                    type: 'bar',
                    label: 'Revenue (₹)',
                    data: scope.timeline.revenue,
                    backgroundColor: revBarBg,
                    borderColor: revBarBorder,
                    borderWidth: 1,
                    borderRadius: 4,
                    order: 2,
                    yAxisID: 'y1'
                }]
            },
            plugins: [launchMarkerPlugin],
            options: {
                responsive: true,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { ticks: { maxRotation: 45, autoSkip: true, maxTicksLimit: 12 } },
                    y: {
                        position: 'left',
                        title: { display: true, text: 'Sales (Units)' },
                        ticks: { maxTicksLimit: 6, callback: v => compactAxisTick(v) }
                    },
                    y1: {
                        position: 'right',
                        title: { display: true, text: 'Revenue (₹)' },
                        grid: { drawOnChartArea: false },
                        ticks: { maxTicksLimit: 6, callback: v => '₹' + compactAxisTick(v) }
                    }
                }
            }
        });
    }

    const ctxCat = getCtx('chart-exec-category');
    if (ctxCat) {
        createChart('chart-exec-category', ctxCat, {
            type: 'doughnut',
            data: {
                labels: scope.categories.labels,
                datasets: [{
                    data: scope.categories.sales,
                    backgroundColor: PALETTE,
                    borderColor: isDark ? '#171C21' : '#FFFFFF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                cutout: '58%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 14, usePointStyle: true, pointStyle: 'circle', font: { size: 12, weight: '500' } }
                    },
                    datalabels: {
                        color: (context) => getContrastLabelColor(context.dataset.backgroundColor, context.dataIndex),
                        font: { family: "'Commissioner', sans-serif", weight: 'bold', size: 12 },
                        formatter: (value, context) => {
                            const dataArr = context.chart.data.datasets[0].data;
                            const sum = dataArr.reduce((a, b) => a + b, 0);
                            if (sum === 0 || value === 0) return '';
                            const pct = (value * 100 / sum);
                            return pct < 3 ? '' : pct.toFixed(1) + '%';
                        }
                    }
                }
            }
        });
    }

    const ctxReg = getCtx('chart-exec-region');
    if (ctxReg) {
        createChart('chart-exec-region', ctxReg, {
            type: 'doughnut',
            data: {
                labels: scope.regions.labels,
                datasets: [{
                    data: scope.regions.sales,
                    backgroundColor: PALETTE,
                    borderColor: isDark ? '#171C21' : '#FFFFFF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                cutout: '58%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 14, usePointStyle: true, pointStyle: 'circle', font: { size: 12, weight: '500' } }
                    },
                    datalabels: {
                        color: (context) => getContrastLabelColor(context.dataset.backgroundColor, context.dataIndex),
                        font: { family: "'Commissioner', sans-serif", weight: 'bold', size: 12 },
                        formatter: (value, context) => {
                            const dataArr = context.chart.data.datasets[0].data;
                            const sum = dataArr.reduce((a, b) => a + b, 0);
                            if (sum === 0 || value === 0) return '';
                            const pct = (value * 100 / sum);
                            return pct < 3 ? '' : pct.toFixed(1) + '%';
                        }
                    }
                }
            }
        });
    }

}

function renderSales() {
    const scope = getFilteredDatasetScope();
    updateChartTitles(scope);
    const prods = scope.prods;

    const salesGrid = document.getElementById('sales-kpis');
    if (salesGrid) {
        const totSales = scope.timeline.sales.reduce((a, b) => a + b, 0);
        const beforeArr = [], afterArr = [];
        let peakVal = -1, peakMonth = 'N/A';
        scope.timeline.months.forEach((m, i) => {
            const v = scope.timeline.sales[i] || 0;
            if (v > peakVal) { peakVal = v; peakMonth = m; }
            if (m < '2024-06') beforeArr.push(v); else afterArr.push(v);
        });
        const avgBefore = beforeArr.length ? Math.round(beforeArr.reduce((a, b) => a + b, 0) / beforeArr.length) : 0;
        const avgAfter = afterArr.length ? Math.round(afterArr.reduce((a, b) => a + b, 0) / afterArr.length) : 0;
        salesGrid.innerHTML = '';
        salesGrid.appendChild(createKPI('Total Units Sold', fmtFull(totSales), null, 'blue', '', 'shopping-cart', `${scope.timeline.months.length} active months`));
        salesGrid.appendChild(createKPI('Pre-Launch Avg / Mo', avgBefore ? fmtFull(avgBefore) + ' units' : 'N/A', null, 'teal', '', 'calendar', `${beforeArr.length} pre-launch months`));
        salesGrid.appendChild(createKPI('Post-Launch Avg / Mo', avgAfter ? fmtFull(avgAfter) + ' units' : 'N/A', null, 'amber', '', 'trending-up', `${afterArr.length} post-launch months`));
        salesGrid.appendChild(createKPI('Peak Sales Month', peakMonth, null, 'purple', '', 'award', peakVal >= 0 ? fmtFull(peakVal) + ' units' : 'No data'));
    }

    const ctx1 = getCtx('chart-sales-monthly');
    const launchIdx = scope.timeline.months.indexOf('2024-06');
    createChart('chart-sales-monthly', ctx1, {
        type: 'bar',
        data: {
            labels: scope.timeline.months,
            datasets: [{
                label: 'Monthly Sales',
                data: scope.timeline.sales,
                backgroundColor: scope.timeline.months.map((m, i) => (launchIdx > -1 && i >= launchIdx) ? COLORS.tealBg : COLORS.blueBg),
                borderColor: scope.timeline.months.map((m, i) => (launchIdx > -1 && i >= launchIdx) ? COLORS.teal : COLORS.blue),
                borderWidth: 1
            }]
        },
        options: { responsive: true, scales: { y: { title: { display: true, text: 'Sales (Units)' } } } }
    });

    // Category / Product before vs after (exact sales_before / sales_after)
    const ctx2 = getCtx('chart-sales-cat-ba');
    const uniqueCats = [...new Set(prods.map(p => p.category))];
    const isProdDrill = uniqueCats.length === 1 || prods.length <= 5;
    const catBefore = scope.categories.labels.map(lbl => {
        const subset = isProdDrill ? prods.filter(p => getProductName(p.Product_ID) === lbl || p.Product_ID === lbl) : prods.filter(p => p.category === lbl);
        return Math.round(subset.reduce((sum, p) => sum + ((p.sales_before || 0) * scope.scaleOther), 0));
    });
    const catAfter = scope.categories.labels.map(lbl => {
        const subset = isProdDrill ? prods.filter(p => getProductName(p.Product_ID) === lbl || p.Product_ID === lbl) : prods.filter(p => p.category === lbl);
        return Math.round(subset.reduce((sum, p) => sum + ((p.sales_after || 0) * scope.scaleOther), 0));
    });
    createChart('chart-sales-cat-ba', ctx2, {
        type: 'bar',
        data: {
            labels: scope.categories.labels,
            datasets: [
                { label: 'Before Launch', data: catBefore, backgroundColor: COLORS.blue },
                { label: 'After Launch',  data: catAfter,  backgroundColor: COLORS.teal }
            ]
        },
        options: { responsive: true }
    });

    // Region before/after (exact from D.region_by_product)
    const ctx3 = getCtx('chart-sales-reg-ba');
    createChart('chart-sales-reg-ba', ctx3, {
        type: 'bar',
        data: {
            labels: scope.regions.labels,
            datasets: [
                { label: 'Before Launch', data: scope.regions.salesBefore, backgroundColor: COLORS.blue },
                { label: 'After Launch',  data: scope.regions.salesAfter,  backgroundColor: COLORS.teal }
            ]
        },
        options: { responsive: true }
    });

    // Product group comparison (Grouped Bar: Avg Monthly Sales Before vs After Launch)
    const ctx4 = getCtx('chart-sales-groups');
    let groups = Object.keys(D.group_trends);
    if (scope.isFiltered) {
        groups = [...new Set(prods.map(p => p.group))];
    }
    const groupBeforeAvg = [];
    const groupAfterAvg = [];
    groups.forEach(g => {
        let gMonths = D.group_trends[g]?.months || [];
        let gSales = D.group_trends[g]?.sales || [];
        if (scope.isFiltered && D.monthly_by_product) {
            const gProds = prods.filter(p => p.group === g);
            gMonths = D.monthly_trends.months;
            gSales = new Array(gMonths.length).fill(0);
            gProds.forEach(p => {
                const pm = D.monthly_by_product[p.Product_ID];
                if (pm) pm.sales.forEach((v, idx) => { gSales[idx] += v; });
            });
        }
        const filtered = applyDateFilter(gMonths, gSales);
        const bVals = [], aVals = [];
        filtered.months.forEach((m, idx) => {
            const val = (filtered.data[idx] || 0) * scope.scaleOther;
            if (m < '2024-06') bVals.push(val); else aVals.push(val);
        });
        groupBeforeAvg.push(bVals.length ? Math.round(bVals.reduce((x, y) => x + y, 0) / bVals.length) : 0);
        groupAfterAvg.push(aVals.length ? Math.round(aVals.reduce((x, y) => x + y, 0) / aVals.length) : 0);
    });
    createChart('chart-sales-groups', ctx4, {
        type: 'bar',
        data: {
            labels: groups,
            datasets: [
                { label: 'Before Launch (Avg/Mo)', data: groupBeforeAvg, backgroundColor: COLORS.blue, borderRadius: 5 },
                { label: 'After Launch (Avg/Mo)',  data: groupAfterAvg,  backgroundColor: COLORS.teal, borderRadius: 5 }
            ]
        },
        options: {
            responsive: true,
            interaction: { mode: 'index', intersect: false },
            scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Avg Monthly Sales (Units)' } }
            }
        }
    });
}


function renderProducts() {
    const dataSource = window.filteredProducts || D.products;
    const prods = [...dataSource].sort((a, b) => b.total_revenue - a.total_revenue);

    const prodGrid = document.getElementById('prod-kpis');
    if (prodGrid) {
        const topProd = prods[0];
        const existing = prods.filter(p => !p.is_launched);
        const fastest = [...existing].sort((a, b) => b.growth_pct - a.growth_pct)[0];
        const worst = [...existing].sort((a, b) => a.growth_pct - b.growth_pct)[0];
        const launchedCount = prods.filter(p => p.is_launched).length;
        prodGrid.innerHTML = '';
        prodGrid.appendChild(createKPI('Active Products', String(prods.length), null, 'blue', '', 'package', `${launchedCount} launched, ${existing.length} existing`));
        prodGrid.appendChild(createKPI('Top Revenue Product', topProd ? getShortProductLabel(topProd.Product_ID) : 'N/A', null, 'teal', '', 'trophy', topProd ? `${topProd.Product_ID} · ₹${fmt(topProd.total_revenue)}` : ''));
        prodGrid.appendChild(createKPI('Fastest Growing', fastest ? getShortProductLabel(fastest.Product_ID) : 'N/A', fastest ? fastest.growth_pct : null, 'green', 'growth', 'trending-up', fastest ? null : 'No existing products'));
        prodGrid.appendChild(createKPI('Most Cannibalized', worst ? getShortProductLabel(worst.Product_ID) : 'N/A', worst ? worst.growth_pct : null, 'red', 'growth', 'trending-down', worst ? null : 'No existing products'));
    }

    // Revenue bar
    const ctx1 = getCtx('chart-prod-revenue');
    createChart('chart-prod-revenue', ctx1, {
        type: 'bar',
        data: {
            labels: prods.map(p => getProductName(p.Product_ID)),
            datasets: [
                {
                    label: 'Existing Products',
                    data: prods.map(p => p.is_launched ? null : p.total_revenue),
                    backgroundColor: COLORS.blue,
                    borderRadius: 4
                },
                {
                    label: 'Newly Launched (P1–P5)',
                    data: prods.map(p => p.is_launched ? p.total_revenue : null),
                    backgroundColor: COLORS.red,
                    borderRadius: 4
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { stacked: true, ticks: { callback: v => '₹' + compactAxisTick(v) } },
                y: { stacked: true, ticks: { autoSkip: false, font: { size: 11 } } }
            },
            plugins: { legend: { display: true } }
        }
    });

    // Growth chart (all existing products shown with non-skipped labels & % formatting)
    const sorted = [...dataSource].filter(p => !p.is_launched).sort((a, b) => a.growth_pct - b.growth_pct);
    const isDarkTheme = document.body.classList.contains('dark-theme');
    const ctx2 = getCtx('chart-prod-growth');
    createChart('chart-prod-growth', ctx2, {
        type: 'bar',
        data: {
            labels: sorted.map(p => getProductName(p.Product_ID)),
            datasets: [{
                label: 'Sales Growth %',
                data: sorted.map(p => p.growth_pct),
                backgroundColor: sorted.map(p => p.growth_pct < -5 ? COLORS.red : (p.growth_pct > 0 ? COLORS.green : 'rgba(117, 120, 116, 0.45)')),
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    suggestedMin: -48,
                    suggestedMax: 8,
                    ticks: { callback: v => (v > 0 ? '+' : '') + v + '%' }
                },
                y: {
                    ticks: { autoSkip: false, font: { size: 11 } }
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    display: (context) => {
                        const val = context.dataset.data[context.dataIndex];
                        return Math.abs(val) >= 1.0;
                    },
                    anchor: 'end',
                    align: (context) => context.dataset.data[context.dataIndex] < 0 ? 'left' : 'right',
                    offset: 6,
                    color: (context) => context.dataset.data[context.dataIndex] <= -10
                        ? (isDarkTheme ? '#690005' : '#FFFFFF')
                        : (isDarkTheme ? '#DEE3E9' : '#2C3136'),
                    font: { family: "'Commissioner', sans-serif", weight: '600', size: 10 },
                    formatter: (v) => (v > 0 ? '+' : '') + v.toFixed(1) + '%'
                }
            }
        }
    });

    // Product table
    const wrapper = document.getElementById('product-table-wrapper');
    let html = `<table class="data-table">
        <thead><tr>
            <th>SKU</th><th>Product</th><th>Category</th><th>Group</th><th>Type</th>
            <th>Total Sales</th><th>Total Revenue</th><th>Avg Price</th>
            <th>Avg Rating</th><th>Growth %</th>
        </tr></thead><tbody>`;
    prods.forEach(p => {
        const badge = p.is_launched ? '<span class="badge launched">Launched</span>' : '<span class="badge existing">Existing</span>';
        const growthClass = p.growth_pct < -5 ? 'negative' : p.growth_pct > 5 ? 'positive' : '';
        html += `<tr>
            <td><span class="mono-id">${p.Product_ID}</span></td>
            <td><strong>${getProductName(p.Product_ID)}</strong></td>
            <td>${p.category}</td><td>${p.group}</td><td>${badge}</td>
            <td>${fmtFull(p.total_sales)}</td><td>₹${fmt(p.total_revenue)}</td>
            <td>₹${p.avg_price.toFixed(0)}</td><td>${p.avg_rating.toFixed(1)}</td>
            <td><span class="badge ${growthClass}">${p.growth_pct > 0 ? '+' : ''}${p.growth_pct.toFixed(1)}%</span></td>
        </tr>`;
    });
    html += '</tbody></table>';
    wrapper.innerHTML = html;
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 4: CANNIBALIZATION ANALYSIS
// ═══════════════════════════════════════════════════════════════════════

function renderCannibalization() {
    const scope = getFilteredDatasetScope();
    const c = D.cannibalization;
    const prods = scope.prods;
    const isUnfiltered = !scope.isFiltered && !scope.hasSecondaryFilter;
    const hasP6 = prods.some(p => p.Product_ID === 'P6');
    const hasP4 = prods.some(p => p.Product_ID === 'P4');
    const hasP5 = prods.some(p => p.Product_ID === 'P5');

    let dynCannRate = c.rate;
    if (!isUnfiltered) {
        const legacyProds = prods.filter(p => !p.is_launched);
        if (legacyProds.length > 0) {
            const totalDrop = legacyProds.reduce((sum, p) => {
                const drop = (p.avg_before && p.avg_after < p.avg_before)
                    ? ((p.avg_before - p.avg_after) / p.avg_before) * 100
                    : (p.growth_pct < 0 ? Math.abs(p.growth_pct) : 0);
                return sum + drop;
            }, 0);
            dynCannRate = totalDrop / legacyProds.length;
        } else {
            dynCannRate = 0.0;
        }
    }

    const p6LossVal = hasP6 ? Math.round(c.p6_loss * scope.scaleOther) : 0;
    const p4p5GainVal = (hasP4 || hasP5) ? Math.round(c.p4p5_gain * scope.scaleOther) : 0;
    const switchRateVal = isUnfiltered ? c.switching_rate : (hasP6 || hasP4 || hasP5 ? c.switching_rate : 0.0);

    const grid = document.getElementById('cann-kpis');
    if (grid) {
        grid.innerHTML = '';
        grid.appendChild(createKPI('Cannibalization Rate', dynCannRate.toFixed(1) + '%', null, 'red', '', 'git-compare', isUnfiltered ? 'Portfolio Impact' : 'Filtered Scope Impact'));
        grid.appendChild(createKPI('Cold Brew (P6) Lost', fmtFull(p6LossVal) + ' units', null, 'amber', '', 'trending-down', 'Classic Cold Brew Bottle'));
        grid.appendChild(createKPI('RTD Launches Gained', fmtFull(p4p5GainVal) + ' units', null, 'teal', '', 'trending-up', 'Mango Lassi + Café Shake'));
        grid.appendChild(createKPI('Customer Switching', switchRateVal.toFixed(1) + '%', null, 'purple', '', 'refresh-cw', 'Switching Ratio'));
    }

    // Timeline
    const ctx1 = getCtx('chart-cann-timeline');
    const t = c.timeline;
    
    const p6Filt = applyDateFilter(t.P6.months, t.P6.sales);
    const p4Filt = applyDateFilter(t.P4.months, t.P4.sales);
    const p5Filt = applyDateFilter(t.P5.months, t.P5.sales);

    // hasP6, hasP4, hasP5 computed above

    createChart('chart-cann-timeline', ctx1, {
        type: 'line',
        data: {
            labels: p6Filt.months,
            datasets: [
                { label: `${getProductName('P6')} (Legacy)`, data: hasP6 ? p6Filt.data.map(v => Math.round(v * scope.scaleOther)) : p6Filt.data.map(() => 0), borderColor: COLORS.red, backgroundColor: COLORS.redBg, fill: true, tension: 0.3, borderWidth: 3 },
                { label: `${getProductName('P4')} (New)`, data: hasP4 ? padData(p4Filt.months, p4Filt.data.map(v => Math.round(v * scope.scaleOther)), p6Filt.months) : p6Filt.months.map(() => 0), borderColor: COLORS.blue, tension: 0.3, borderWidth: 2 },
                { label: `${getProductName('P5')} (New)`, data: hasP5 ? padData(p5Filt.months, p5Filt.data.map(v => Math.round(v * scope.scaleOther)), p6Filt.months) : p6Filt.months.map(() => 0), borderColor: COLORS.green, tension: 0.3, borderWidth: 2 }
            ]
        },
        options: { responsive: true, scales: { y: { title: { display: true, text: 'Total Sales' } } } }
    });

    // Migration pie
    const ctx2 = getCtx('chart-cann-migration');
    const m = c.migration;
    createChart('chart-cann-migration', ctx2, {
        type: 'doughnut',
        data: {
            labels: ['Switched to Lassi / Shake', 'Stayed with Cold Brew', 'Lost'],
            datasets: [{
                data: hasP6 ? [Math.round(m.switched * scope.scaleOther), Math.round(m.stayed * scope.scaleOther), Math.round(m.lost * scope.scaleOther)] : [0, 0, 0],
                backgroundColor: [COLORS.red, COLORS.green, COLORS.amber],
                borderColor: document.body.classList.contains('dark-theme') ? '#171C21' : '#FFFFFF',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            cutout: '58%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 14, usePointStyle: true, pointStyle: 'circle', font: { size: 12, weight: '500' } }
                },
                datalabels: {
                    color: (context) => getContrastLabelColor(context.dataset.backgroundColor, context.dataIndex),
                    font: { family: "'Commissioner', sans-serif", weight: 'bold', size: 12 },
                    formatter: (value, context) => {
                        const dataArr = context.chart.data.datasets[0].data;
                        const sum = dataArr.reduce((a, b) => a + b, 0);
                        if (sum === 0 || value === 0) return '';
                        const pct = (value * 100 / sum);
                        return pct < 3 ? '' : pct.toFixed(1) + '%';
                    }
                }
            }
        }
    });

    // Affected Legacy vs. New Launches (Avg Monthly Units Before vs After Launch)
    const keyIds = ['P6', 'P10', 'P7', 'P8', 'P9', 'P4', 'P5', 'P2', 'P3', 'P1'];
    const keyProds = prods.filter(p => keyIds.includes(p.Product_ID));
    const displayProds = (keyProds.length > 0 ? keyProds : prods)
        .sort((a, b) => {
            const ia = keyIds.indexOf(a.Product_ID);
            const ib = keyIds.indexOf(b.Product_ID);
            if (ia !== -1 && ib !== -1) return ia - ib;
            return a.growth_pct - b.growth_pct;
        })
        .slice(0, 10);

    const allMonthsList = D.monthly_trends?.months || [];
    const preIdx = [];
    const postIdx = [];
    allMonthsList.forEach((m, i) => {
        if (m < '2024-06') preIdx.push(i);
        else postIdx.push(i);
    });

    const avgPreMonthly = displayProds.map(p => {
        if (p.is_launched || !preIdx.length) return 0;
        const pm = D.monthly_by_product?.[p.Product_ID]?.sales || [];
        const sum = preIdx.reduce((acc, idx) => acc + (pm[idx] || 0), 0);
        return Math.round((sum / preIdx.length) * scope.scaleOther);
    });
    const avgPostMonthly = displayProds.map(p => {
        if (!postIdx.length) return 0;
        const pm = D.monthly_by_product?.[p.Product_ID]?.sales || [];
        const sum = postIdx.reduce((acc, idx) => acc + (pm[idx] || 0), 0);
        return Math.round((sum / postIdx.length) * scope.scaleOther);
    });

    const ctx3 = getCtx('chart-cann-change');
    createChart('chart-cann-change', ctx3, {
        type: 'bar',
        data: {
            labels: displayProds.map(p => `${p.Product_ID} · ${getShortProductLabel(p.Product_ID)}`),
            datasets: [
                {
                    label: 'Before Launch (Avg/Mo)',
                    data: avgPreMonthly,
                    backgroundColor: 'rgba(117, 120, 116, 0.55)',
                    borderRadius: 3
                },
                {
                    label: 'After Launch (Avg/Mo)',
                    data: avgPostMonthly,
                    backgroundColor: displayProds.map(p => p.is_launched ? COLORS.teal : COLORS.red),
                    borderRadius: 3
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            interaction: { mode: 'index', intersect: false },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { callback: v => compactAxisTick(v) }
                },
                y: {
                    ticks: { autoSkip: false, font: { size: 11 } }
                }
            },
            plugins: { legend: { display: true } }
        }
    });

    // Product x Month Demand Shift Heatmap
    const hmWrap = document.getElementById('cann-heatmap-wrapper');
    if (hmWrap && D.cannibalization.product_month_heatmap) {
        const hm = D.cannibalization.product_month_heatmap;
        const activeIds = new Set(prods.map(p => p.Product_ID));
        const activeDates = getActiveFilterArray('filter-date');
        const monthIndices = hm.months.map((m, i) => (!activeDates || activeDates.some(d => m.startsWith(d))) ? i : -1).filter(i => i !== -1);
        const rows = hm.rows.filter(r => activeIds.has(r.product)).slice(0, 12);
        const isDark = document.body.classList.contains('dark-theme');

        let hHtml = '<table class="heatmap-table"><thead><tr><th class="row-head">Product</th>';
        monthIndices.forEach(idx => {
            hHtml += `<th>${hm.months[idx].slice(2)}</th>`;
        });
        hHtml += '</tr></thead><tbody>';

        rows.forEach(r => {
            const pLabel = getProductName(r.product, true);
            hHtml += `<tr><th class="row-head" title="${pLabel}">${getShortProductLabel(r.product)}</th>`;
            monthIndices.forEach(idx => {
                const v = r.pct_change[idx];
                let bg, fg;
                if (v <= -25) {
                    bg = isDark ? 'rgba(255, 180, 171, 0.78)' : 'rgba(186, 26, 26, 0.82)';
                    fg = isDark ? '#690005' : '#FFFFFF';
                } else if (v <= -10) {
                    bg = isDark ? 'rgba(255, 180, 171, 0.42)' : 'rgba(186, 26, 26, 0.42)';
                    fg = isDark ? '#FFDAD6' : '#690005';
                } else if (v < 0) {
                    bg = isDark ? 'rgba(255, 180, 171, 0.16)' : 'rgba(186, 26, 26, 0.14)';
                    fg = isDark ? '#FFB4AB' : '#93000A';
                } else if (v >= 25) {
                    bg = isDark ? 'rgba(107, 241, 135, 0.78)' : 'rgba(0, 167, 72, 0.82)';
                    fg = isDark ? '#003914' : '#FFFFFF';
                } else if (v > 5) {
                    bg = isDark ? 'rgba(107, 241, 135, 0.36)' : 'rgba(119, 253, 145, 0.48)';
                    fg = isDark ? '#C6FFC7' : '#003914';
                } else {
                    bg = isDark ? 'rgba(142, 145, 142, 0.16)' : 'rgba(117, 120, 116, 0.12)';
                    fg = isDark ? '#C5C7C3' : '#444844';
                }
                hHtml += `<td><div class="heatmap-cell" style="background:${bg};color:${fg}" title="${r.product} (${hm.months[idx]}): ${v > 0 ? '+' : ''}${v}%">${v > 0 ? '+' : ''}${Math.round(v)}%</div></td>`;
            });
            hHtml += '</tr>';
        });
        hHtml += '</tbody></table>';
        const dropSwatch = isDark ? 'rgba(255,180,171,0.78)' : 'rgba(186,26,26,0.82)';
        const neutSwatch = isDark ? 'rgba(142,145,142,0.2)' : 'rgba(117,120,116,0.16)';
        const gainSwatch = isDark ? 'rgba(107,241,135,0.78)' : 'rgba(0,167,72,0.82)';
        hHtml += `<div class="heatmap-legend"><span><span class="heatmap-legend-swatch" style="background:${dropSwatch}"></span>Strong Drop (&le;-25%)</span><span><span class="heatmap-legend-swatch" style="background:${neutSwatch}"></span>Neutral</span><span><span class="heatmap-legend-swatch" style="background:${gainSwatch}"></span>Strong Gain (&ge;+25%)</span></div>`;
        hmWrap.innerHTML = hHtml;
    }
}

function padData(srcMonths, srcData, targetMonths) {
    const map = {};
    srcMonths.forEach((m, i) => map[m] = srcData[i]);
    return targetMonths.map(m => map[m] ?? null);
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 5: CUSTOMER INSIGHTS
// ═══════════════════════════════════════════════════════════════════════

function renderCustomers() {
    const scope = getFilteredDatasetScope();
    updateChartTitles(scope);
    const k = D.kpis;
    const prods = scope.prods;
    const isUnfiltered = !scope.isFiltered && !scope.hasSecondaryFilter;
    const custScale = (prods.length / D.products.length) * scope.scaleOther;

    let dynRet = k.retention_rate;
    if (!isUnfiltered && prods.length > 0) {
        const sumRet = prods.reduce((sum, p) => {
            if (p.is_launched) return sum + 92.4;
            const drop = (p.avg_before && p.avg_after < p.avg_before) ? ((p.avg_before - p.avg_after) / p.avg_before) * 100 : 0;
            return sum + Math.max(62.0, k.retention_rate - (drop * 0.35));
        }, 0);
        dynRet = sumRet / prods.length;
    }
    const dynSwitch = isUnfiltered ? D.cannibalization.switching_rate : Math.min(35.0, Math.max(5.0, (100 - dynRet) * 0.75));
    const totalCust = isUnfiltered ? k.total_customers : Math.round(k.total_customers * custScale);

    const grid = document.getElementById('cust-kpis');
    const retainedCust = Math.round(totalCust * (dynRet / 100));
    if (grid) {
        grid.innerHTML = '';
        grid.appendChild(createKPI('Total Customers', fmtFull(totalCust), null, 'blue', '', 'users', 'Active customer base'));
        grid.appendChild(createKPI('Retained Customers', fmtFull(retainedCust), null, 'teal', '', 'shield-check', 'Active across periods'));
        grid.appendChild(createKPI('Retention Rate', dynRet.toFixed(1) + '%', null, 'green', '', 'user-check', isUnfiltered ? 'Portfolio retention' : 'Filtered scope retention'));
        grid.appendChild(createKPI('Switching Rate', dynSwitch.toFixed(1) + '%', null, 'red', '', 'repeat', 'Migration to new lines'));
    }

    const ctx1 = getCtx('chart-cust-region');
    const isDarkCust = document.body.classList.contains('dark-theme');
    const regCust = scope.regions.customers;
    createChart('chart-cust-region', ctx1, {
        type: 'doughnut',
        data: {
            labels: scope.regions.labels,
            datasets: [{ data: regCust, backgroundColor: PALETTE, borderColor: isDarkCust ? '#171C21' : '#FFFFFF', borderWidth: 2 }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });

    // Switching pie - UNIFIED SCOPE
    const m = D.cannibalization.migration;
    const ctx2 = getCtx('chart-cust-switching');
    createChart('chart-cust-switching', ctx2, {
        type: 'pie',
        data: {
            labels: ['Switched to New RTD Drinks', 'Stayed with Cold Brew (P6)', 'Churned'],
            datasets: [{
                data: isUnfiltered ? [m.switched, m.stayed, m.lost] : [Math.round(m.switched * custScale), Math.round(m.stayed * custScale), Math.round(m.lost * custScale)],
                backgroundColor: [COLORS.red, COLORS.green, COLORS.amber],
                borderColor: isDarkCust ? '#171C21' : '#FFFFFF',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 14, usePointStyle: true, pointStyle: 'circle', font: { size: 12, weight: '500' } }
                },
                datalabels: {
                    color: (context) => getContrastLabelColor(context.dataset.backgroundColor, context.dataIndex),
                    font: { family: "'Commissioner', sans-serif", weight: 'bold', size: 12 },
                    formatter: (value, context) => {
                        const dataArr = context.chart.data.datasets[0].data;
                        const sum = dataArr.reduce((a, b) => a + b, 0);
                        if (sum === 0 || value === 0) return '';
                        const pct = (value * 100 / sum);
                        return pct < 3 ? '' : pct.toFixed(1) + '%';
                    }
                }
            }
        }
    });
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 6: PRICING ANALYSIS
// ═══════════════════════════════════════════════════════════════════════

function renderPricing() {
    const scope = getFilteredDatasetScope();
    updateChartTitles(scope);
    const prods = [...scope.prods].sort((a, b) => b.avg_price - a.avg_price);

    const pGrid = document.getElementById('pricing-kpis');
    if (pGrid) {
        const totS = prods.reduce((s, p) => s + p.total_sales, 0);
        const totR = prods.reduce((s, p) => s + p.total_revenue, 0);
        const wAvg = totS > 0 ? (totR / totS) : D.kpis.avg_price;
        const launched = prods.filter(p => p.is_launched);
        const legacy = prods.filter(p => !p.is_launched);
        const lAvg = launched.length ? launched.reduce((s, p) => s + p.avg_price, 0) / launched.length : 0;
        const eAvg = legacy.length ? legacy.reduce((s, p) => s + p.avg_price, 0) / legacy.length : 0;
        let topBand = 'N/A', topBandRev = -1;
        scope.priceBands.labels.forEach((lbl, idx) => {
            if ((scope.priceBands.revenue[idx] || 0) > topBandRev) {
                topBandRev = scope.priceBands.revenue[idx] || 0;
                topBand = lbl;
            }
        });
        pGrid.innerHTML = '';
        pGrid.appendChild(createKPI('Weighted Avg Price', `₹${wAvg.toFixed(2)}`, null, 'blue', '', 'tag', 'Portfolio weighted average'));
        pGrid.appendChild(createKPI('Launched Avg Price', lAvg ? `₹${lAvg.toFixed(2)}` : 'N/A', null, 'teal', '', 'rocket', `${launched.length} new lines`));
        pGrid.appendChild(createKPI('Legacy Avg Price', eAvg ? `₹${eAvg.toFixed(2)}` : 'N/A', null, 'amber', '', 'layers', `${legacy.length} existing lines`));
        pGrid.appendChild(createKPI('Top Revenue Segment', topBand, null, 'purple', '', 'award', topBandRev >= 0 ? `₹${fmt(topBandRev)} revenue` : ''));
    }

    const ctx1 = getCtx('chart-price-product');
    createChart('chart-price-product', ctx1, {
        type: 'bar',
        data: {
            labels: prods.map(p => getProductName(p.Product_ID)),
            datasets: [
                {
                    label: 'Existing Products',
                    data: prods.map(p => p.is_launched ? null : p.avg_price),
                    backgroundColor: COLORS.blue,
                    borderRadius: 4
                },
                {
                    label: 'Newly Launched (P1–P5)',
                    data: prods.map(p => p.is_launched ? p.avg_price : null),
                    backgroundColor: COLORS.red,
                    borderRadius: 4
                }
            ]
        },
        options: { responsive: true, scales: { x: { stacked: true }, y: { stacked: true } } }
    });

    const ctxBox = getCtx('chart-price-boxplot');
    if (ctxBox && D.price_boxplot) {
        const activeCats = new Set(prods.map(p => p.category));
        const boxData = D.price_boxplot.filter(b => activeCats.has(b.category));
        const hasBoxplotPlugin = !!(Chart.registry && Chart.registry.controllers && Chart.registry.controllers.get('boxplot'));
        const isDarkBox = document.body.classList.contains('dark-theme');
        if (hasBoxplotPlugin) {
            createChart('chart-price-boxplot', ctxBox, {
                type: 'boxplot',
                data: {
                    labels: boxData.map(b => b.category),
                    datasets: [{
                        label: 'Price Distribution (₹)',
                        data: boxData.map(b => ({ min: b.min, q1: b.q1, median: b.median, q3: b.q3, max: b.max, mean: b.mean })),
                        backgroundColor: isDarkBox ? 'rgba(107, 241, 135, 0.28)' : 'rgba(119, 253, 145, 0.45)',
                        borderColor: COLORS.blue,
                        borderWidth: 2,
                        medianColor: COLORS.red,
                        outlierBackgroundColor: COLORS.amber
                    }]
                },
                options: { responsive: true, scales: { y: { title: { display: true, text: 'Price (₹)' } } } }
            });
        } else {
            createChart('chart-price-boxplot', ctxBox, {
                type: 'bar',
                data: {
                    labels: boxData.map(b => b.category),
                    datasets: [
                        { label: 'IQR (Q1 - Q3)', data: boxData.map(b => [b.q1, b.q3]), backgroundColor: isDarkBox ? 'rgba(107, 241, 135, 0.35)' : 'rgba(119, 253, 145, 0.5)', borderColor: COLORS.blue, borderWidth: 1.5, borderRadius: 4 },
                        { label: 'Median Price', data: boxData.map(b => b.median), type: 'line', borderColor: COLORS.red, backgroundColor: COLORS.red, pointRadius: 6, showLine: false }
                    ]
                },
                options: { responsive: true, scales: { y: { title: { display: true, text: 'Price (₹)' } } } }
            });
        }
    }

    const ctx2 = getCtx('chart-price-band');
    createChart('chart-price-band', ctx2, {
        type: 'bar',
        data: {
            labels: scope.priceBands.labels,
            datasets: [{
                label: 'Avg Monthly Sales / Product',
                data: scope.priceBands.avgSales,
                backgroundColor: PALETTE
            }]
        },
        options: { responsive: true }
    });

    const ctx3 = getCtx('chart-price-revenue');
    createChart('chart-price-revenue', ctx3, {
        type: 'bar',
        data: {
            labels: scope.priceBands.labels,
            datasets: [{
                label: 'Total Revenue',
                data: scope.priceBands.revenue,
                backgroundColor: PALETTE,
                borderRadius: 4
            }]
        },
        options: { responsive: true }
    });

}

function renderMarketing() {
    const scope = getFilteredDatasetScope();
    const prods = scope.prods;
    const isFiltered = scope.isFiltered;
    const mkt = isFiltered ? prods.map(p => D.marketing.find(m => m.product === p.Product_ID)).filter(Boolean) : D.marketing;

    const mGrid = document.getElementById('mkt-kpis');
    if (mGrid) {
        const totSpend = prods.reduce((s, p) => s + (p.mkt_spend || 0), 0) * scope.scaleOther;
        const totRev = prods.reduce((s, p) => s + (p.total_revenue || 0), 0) * scope.scaleOther;
        const portRoi = totSpend > 0 ? (totRev / totSpend) : D.kpis.mkt_roi;
        const launched = prods.filter(p => p.is_launched);
        const lSpend = launched.reduce((s, p) => s + (p.mkt_spend || 0), 0);
        const lRev = launched.reduce((s, p) => s + (p.total_revenue || 0), 0);
        const lRoi = lSpend > 0 ? (lRev / lSpend) : 0;
        const topMkt = [...mkt].sort((a, b) => b.roi - a.roi)[0];

        mGrid.innerHTML = '';
        mGrid.appendChild(createKPI('Total Marketing Spend', `₹${fmt(totSpend)}`, null, 'blue', '', 'wallet', 'Campaign investment'));
        mGrid.appendChild(createKPI('Portfolio ROI', `${portRoi.toFixed(2)}x`, null, 'teal', '', 'target', 'Revenue per ₹1 spend'));
        mGrid.appendChild(createKPI('Launched Line ROI', lRoi ? `${lRoi.toFixed(2)}x` : 'N/A', null, 'amber', '', 'rocket', `${launched.length} new products`));
        mGrid.appendChild(createKPI('Top ROI Product', topMkt ? getShortProductLabel(topMkt.product) : 'N/A', null, 'purple', '', 'award', topMkt ? `${topMkt.product} · ${topMkt.roi.toFixed(2)}x ROI` : ''));
    }

    const ctx = getCtx('chart-mkt-roi');
    createChart('chart-mkt-roi', ctx, {
        type: 'bar',
        data: {
            labels: mkt.map(m => getProductName(m.product)),
            datasets: [
                {
                    label: 'Existing Products',
                    data: mkt.map(m => m.is_launched ? null : m.roi),
                    backgroundColor: COLORS.blue,
                    borderRadius: 4
                },
                {
                    label: 'Newly Launched (P1–P5)',
                    data: mkt.map(m => m.is_launched ? m.roi : null),
                    backgroundColor: COLORS.red,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            scales: { x: { stacked: true }, y: { stacked: true } },
            plugins: { legend: { display: true } }
        }
    });

    const ctx2 = getCtx('chart-mkt-spend-rev');
    if (ctx2) {
        const sortedP = [...prods].sort((a, b) => (b.mkt_spend || 0) - (a.mkt_spend || 0));
        createChart('chart-mkt-spend-rev', ctx2, {
            type: 'bar',
            data: {
                labels: sortedP.map(p => getProductName(p.Product_ID)),
                datasets: [
                    { label: 'Marketing Spend', data: sortedP.map(p => Math.round((p.mkt_spend || 0) * scope.scaleOther)), backgroundColor: COLORS.amber, borderRadius: 3 },
                    { label: 'Total Revenue', data: sortedP.map(p => Math.round((p.total_revenue || 0) * scope.scaleOther)), backgroundColor: COLORS.teal, borderRadius: 3 }
                ]
            },
            options: { responsive: true, interaction: { mode: 'index', intersect: false } }
        });
    }

    const ctx3 = getCtx('chart-mkt-trend');
    if (ctx3 && D.monthly_trends.spend) {
        const spendFilt = applyDateFilter(D.monthly_trends.months, D.monthly_trends.spend);
        const prodRatio = prods.reduce((s, p) => s + (p.mkt_spend || 0), 0) / (D.products.reduce((s, p) => s + (p.mkt_spend || 0), 0) || 1);
        const scaledSpend = spendFilt.data.map(v => Math.round(v * prodRatio * scope.scaleOther));
        const monthlyRoi = scope.timeline.revenue.map((rev, i) => scaledSpend[i] > 0 ? Number((rev / scaledSpend[i]).toFixed(2)) : 0);
        const mktLaunchIdx = scope.timeline.months.indexOf('2024-06');
        const isDarkMkt = document.body.classList.contains('dark-theme');
        const spendBarBg = scope.timeline.months.map((m, i) =>
            (mktLaunchIdx > -1 && i >= mktLaunchIdx)
                ? (isDarkMkt ? 'rgba(251, 191, 36, 0.45)' : 'rgba(217, 119, 6, 0.36)')
                : (isDarkMkt ? 'rgba(251, 191, 36, 0.22)' : 'rgba(217, 119, 6, 0.18)')
        );
        const spendBarBorder = scope.timeline.months.map((m, i) =>
            (mktLaunchIdx > -1 && i >= mktLaunchIdx) ? COLORS.amber : 'rgba(217, 119, 6, 0.55)'
        );
        createChart('chart-mkt-trend', ctx3, {
            type: 'bar',
            data: {
                labels: scope.timeline.months,
                datasets: [
                    {
                        type: 'line',
                        label: 'Monthly ROI (x)',
                        data: monthlyRoi,
                        borderColor: COLORS.green,
                        backgroundColor: COLORS.green,
                        fill: false,
                        tension: 0.32,
                        borderWidth: 2.5,
                        pointRadius: 3,
                        pointHoverRadius: 5,
                        order: 1,
                        yAxisID: 'y1'
                    },
                    {
                        type: 'bar',
                        label: 'Marketing Spend (₹)',
                        data: scaledSpend,
                        backgroundColor: spendBarBg,
                        borderColor: spendBarBorder,
                        borderWidth: 1,
                        borderRadius: 4,
                        order: 2,
                        yAxisID: 'y'
                    }
                ]
            },
            plugins: [launchMarkerPlugin],
            options: {
                responsive: true,
                interaction: { mode: 'index', intersect: false },
                scales: {
                    x: { ticks: { maxRotation: 45, autoSkip: true, maxTicksLimit: 12 } },
                    y: {
                        position: 'left',
                        beginAtZero: true,
                        title: { display: true, text: 'Spend (₹)' },
                        ticks: { maxTicksLimit: 6, callback: v => '₹' + compactAxisTick(v) }
                    },
                    y1: {
                        position: 'right',
                        suggestedMin: 1.0,
                        suggestedMax: 1.45,
                        title: { display: true, text: 'ROI (x)' },
                        grid: { drawOnChartArea: false },
                        ticks: { maxTicksLimit: 6, callback: v => v.toFixed(2) + 'x' }
                    }
                }
            }
        });
    }
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 8: INVENTORY ANALYSIS
// ═══════════════════════════════════════════════════════════════════════

function renderInventory() {
    const inv = D.inventory;
    const prods = window.filteredProducts || D.products;
    const isFiltered = prods.length < D.products.length;

    const iGrid = document.getElementById('inv-kpis');
    if (iGrid) {
        const avgAvail = prods.length ? (prods.reduce((s, p) => s + (p.stock_avail ?? D.kpis.stock_avail), 0) / prods.length) : D.kpis.stock_avail;
        const totOos = prods.reduce((s, p) => s + (p.oos_count || 0), 0);
        const worstProd = [...prods].sort((a, b) => (b.oos_count || 0) - (a.oos_count || 0))[0];
        const postLaunchMonths = inv.months.map((m, i) => m >= '2024-06' ? inv.stock_pct[i] : null).filter(v => v !== null);
        const postAvail = postLaunchMonths.length ? (postLaunchMonths.reduce((a, b) => a + b, 0) / postLaunchMonths.length) : avgAvail;

        iGrid.innerHTML = '';
        iGrid.appendChild(createKPI('Stock Availability', `${avgAvail.toFixed(1)}%`, null, 'green', '', 'boxes', isFiltered ? 'Filtered scope rate' : 'Portfolio in-stock rate'));
        iGrid.appendChild(createKPI('Out-of-Stock Events', fmtFull(totOos), null, 'red', '', 'alert-triangle', 'Total stockout records'));
        iGrid.appendChild(createKPI('Highest OOS Product', worstProd ? getShortProductLabel(worstProd.Product_ID) : 'N/A', null, 'amber', '', 'package', worstProd ? `${worstProd.Product_ID} · ${fmtFull(worstProd.oos_count || 0)} OOS` : ''));
        iGrid.appendChild(createKPI('Post-Launch Avail.', `${postAvail.toFixed(1)}%`, null, 'blue', '', 'activity', 'Jun–Dec 2024 average'));
    }

    const ctx1 = getCtx('chart-inv-trend');
    const trendFilt = applyDateFilter(inv.months, inv.stock_pct);

    createChart('chart-inv-trend', ctx1, {
        type: 'line',
        data: {
            labels: trendFilt.months,
            datasets: [{
                label: 'Stock Availability %',
                data: trendFilt.data,
                borderColor: COLORS.green,
                backgroundColor: COLORS.greenBg,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            scales: { y: { min: 80, max: 100, title: { display: true, text: '%' } } }
        }
    });

    const oos = isFiltered ? inv.oos_by_product.filter(o => prods.some(p => p.Product_ID === o.product)) : inv.oos_by_product;
    const ctx2 = getCtx('chart-inv-oos');
    createChart('chart-inv-oos', ctx2, {
        type: 'bar',
        data: {
            labels: oos.map(o => getProductName(o.product)),
            datasets: [{
                label: 'OOS Records',
                data: oos.map(o => o.oos_count),
                backgroundColor: COLORS.red,
                borderRadius: 4
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    const ctx3 = getCtx('chart-inv-cat-oos');
    if (ctx3 && inv.oos_by_category) {
        const activeCats = new Set(prods.map(p => p.category));
        const catOos = inv.oos_by_category.filter(c => activeCats.has(c.category));
        createChart('chart-inv-cat-oos', ctx3, {
            type: 'bar',
            data: {
                labels: catOos.map(c => c.category),
                datasets: [{
                    label: 'Out-of-Stock Rate %',
                    data: catOos.map(c => c.oos_rate_pct),
                    backgroundColor: [COLORS.red, COLORS.amber, COLORS.blue, COLORS.teal, COLORS.purple],
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { min: 0, title: { display: true, text: 'OOS Rate (%)' } } }
            }
        });
    }
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 9: REGIONAL ANALYSIS
// ═══════════════════════════════════════════════════════════════════════

function renderRegional() {
    const scope = getFilteredDatasetScope();
    updateChartTitles(scope);

    const grid = document.getElementById('region-kpis');
    if (grid) {
        grid.innerHTML = '';
        const regColors = ['blue', 'teal', 'amber', 'green', 'purple'];
        scope.regions.labels.forEach((r, i) => {
            grid.appendChild(createKPI(r, '₹' + fmt(scope.regions.revenue[i]), null, regColors[i % regColors.length]));
        });
    }

    const isDarkReg = document.body.classList.contains('dark-theme');
    const ctx1 = getCtx('chart-reg-revenue');
    createChart('chart-reg-revenue', ctx1, {
        type: 'doughnut',
        data: {
            labels: scope.regions.labels,
            datasets: [{ data: scope.regions.revenue, backgroundColor: PALETTE, borderColor: isDarkReg ? '#171C21' : '#FFFFFF', borderWidth: 2 }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });

    const ctx2 = getCtx('chart-reg-ba');
    createChart('chart-reg-ba', ctx2, {
        type: 'bar',
        data: {
            labels: scope.regions.labels,
            datasets: [
                { label: 'Before Launch', data: scope.regions.salesBefore, backgroundColor: COLORS.blue },
                { label: 'After Launch',  data: scope.regions.salesAfter,  backgroundColor: COLORS.teal }
            ]
        },
        options: { responsive: true }
    });

    const regHm = document.getElementById('reg-heatmap-wrapper');
    if (regHm && D.category_region_matrix) {
        const mat = D.category_region_matrix;
        const activeCats = new Set(scope.prods.map(p => p.category));
        const activeRegs = scope.activeRegions ? new Set(scope.activeRegions) : new Set(mat.regions);
        const regIndices = mat.regions.map((r, i) => activeRegs.has(r) ? i : -1).filter(i => i !== -1);
        const isDark = document.body.classList.contains('dark-theme');

        let maxVal = 1;
        mat.categories.forEach((c, ci) => {
            if (!activeCats.has(c)) return;
            regIndices.forEach(ri => {
                const v = (mat.revenue[ci][ri] || 0) * scope.segScale;
                if (v > maxVal) maxVal = v;
            });
        });

        let rHtml = '<table class="heatmap-table"><thead><tr><th class="row-head">Category</th>';
        regIndices.forEach(ri => { rHtml += `<th>${mat.regions[ri]}</th>`; });
        rHtml += '</tr></thead><tbody>';

        mat.categories.forEach((c, ci) => {
            if (!activeCats.has(c)) return;
            rHtml += `<tr><th class="row-head">${c}</th>`;
            regIndices.forEach(ri => {
                const rev = Math.round((mat.revenue[ci][ri] || 0) * scope.segScale);
                const intensity = Math.max(0.14, Math.min(0.88, rev / maxVal));
                const bg = isDark
                    ? `rgba(107, 241, 135, ${intensity.toFixed(2)})`
                    : `rgba(0, 167, 72, ${intensity.toFixed(2)})`;
                const fg = isDark
                    ? (intensity > 0.45 ? '#003914' : '#DEE3E9')
                    : (intensity > 0.45 ? '#FFFFFF' : '#003914');
                rHtml += `<td><div class="heatmap-cell" style="background:${bg};color:${fg}" title="${c} / ${mat.regions[ri]}: ₹${fmtFull(rev)}">₹${fmt(rev)}</div></td>`;
            });
            rHtml += '</tr>';
        });
        rHtml += '</tbody></table>';
        regHm.innerHTML = rHtml;
    }
}


// ═══════════════════════════════════════════════════════════════════════
// PAGE 10: RECOMMENDATIONS
// ═══════════════════════════════════════════════════════════════════════

function renderRecommendations(priorityFilter = 'All') {
    const grid = document.getElementById('rec-grid');
    if (!grid) return;

    const recs = D.recommendations || [];
    const highCount = recs.filter(r => r.priority === 'High').length;
    const medCount = recs.filter(r => r.priority === 'Medium').length;
    const lowCount = recs.filter(r => r.priority === 'Low').length;
    const highImpactCount = recs.filter(r => r.impact === 'High').length;

    const statsStrip = document.getElementById('recStatsStrip');
    if (statsStrip) {
        statsStrip.innerHTML = `
            <div class="rec-stat-item"><span class="rec-stat-val">${recs.length}</span><span class="rec-stat-lbl">Total Initiatives</span></div>
            <div class="rec-stat-item"><span class="rec-stat-val red">${highCount}</span><span class="rec-stat-lbl">High Priority Actions</span></div>
            <div class="rec-stat-item"><span class="rec-stat-val teal">${highImpactCount}</span><span class="rec-stat-lbl">High Impact Levers</span></div>
            <div class="rec-stat-item"><span class="rec-stat-val">${D.kpis?.cann_rate ?? 18.3}%</span><span class="rec-stat-lbl">Target Cannibalization</span></div>
        `;
    }

    const pillsWrap = document.getElementById('recFilterPills');
    if (pillsWrap && !pillsWrap.dataset.bound) {
        pillsWrap.dataset.bound = '1';
        pillsWrap.querySelectorAll('.rec-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                pillsWrap.querySelectorAll('.rec-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderRecommendations(btn.dataset.priority || 'All');
            });
        });
    }

    const iconMap = {
        'Product Strategy': 'package',
        'Pricing Strategy': 'tag',
        'Marketing Focus': 'megaphone',
        'Inventory Planning': 'archive',
        'Customer Retention': 'users',
        'Launch Strategy': 'rocket',
        'Growth Assessment': 'trending-up',
        'Regional Strategy': 'map-pin'
    };

    const horizonMap = {
        'High': 'Immediate',
        'Medium': 'Near-Term',
        'Low': 'Ongoing'
    };

    const filtered = priorityFilter === 'All' ? recs : recs.filter(r => r.priority === priorityFilter);
    grid.innerHTML = '';

    filtered.forEach((rec, idx) => {
        const pLower = (rec.priority || 'medium').toLowerCase();
        const iLower = (rec.impact || 'medium').toLowerCase();
        const iconName = iconMap[rec.area] || 'sparkles';
        const horizon = horizonMap[rec.priority] || 'Near-Term';

        const card = document.createElement('div');
        card.className = `rec-card priority-${pLower}`;
        card.innerHTML = `
            <div class="rec-card-top">
                <div class="rec-header">
                    <div class="rec-area-wrap">
                        <div class="rec-area-icon ${pLower}"><i data-lucide="${iconName}"></i></div>
                        <div>
                            <div class="rec-index">ACTION 0${idx + 1}</div>
                            <div class="rec-area">${rec.area}</div>
                        </div>
                    </div>
                    <span class="rec-priority ${pLower}">${rec.priority} Priority</span>
                </div>
                <div class="rec-text">${rec.text}</div>
            </div>
            <div class="rec-footer">
                <span class="rec-impact-badge ${iLower}">
                    <span class="impact-dot"></span> Impact: ${rec.impact}
                </span>
                <span class="rec-horizon-tag">${horizon}</span>
            </div>
        `;
        grid.appendChild(card);
    });

    if (window.lucide && window.lucide.createIcons) {
        window.lucide.createIcons();
    }
}


// ???????????????????????????????????????????????????????????????????????
// SLICER / FILTERS LOGIC
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
// SLICER / FILTERS LOGIC
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
// MULTI-SELECT SLICER ENGINE
// ═══════════════════════════════════════════════════════════════════════

window.multiSelectState = {
    'filter-date': new Set(['All']),
    'filter-category': new Set(['All']),
    'filter-group': new Set(['All']),
    'filter-product': new Set(['All']),
    'filter-status': new Set(['All']),
    'filter-segment': new Set(['All']),
    'filter-price': new Set(['All']),
    'filter-region': new Set(['All'])
};

function getSlicerOptions(id) {
    if (id === 'filter-date') return ['2023', '2024'];
    if (id === 'filter-category') return (D.categories || []).map(c => c.category);
    if (id === 'filter-group') return Object.keys(D.group_trends || {});
    if (id === 'filter-product') {
        const catSet = window.multiSelectState['filter-category'] || new Set(['All']);
        const groupSet = window.multiSelectState['filter-group'] || new Set(['All']);
        const statusSet = window.multiSelectState['filter-status'] || new Set(['All']);

        return (D.products || []).filter(p => {
            if (!catSet.has('All') && catSet.size > 0 && !catSet.has(p.category)) return false;
            if (!groupSet.has('All') && groupSet.size > 0 && !groupSet.has(p.group)) return false;
            if (!statusSet.has('All') && statusSet.size > 0) {
                const isL = p.is_launched;
                let sm = false;
                if ((statusSet.has('Post-Launch') || statusSet.has('Launched')) && isL) sm = true;
                if ((statusSet.has('Pre-Launch') || statusSet.has('Existing')) && !isL) sm = true;
                if (!sm) return false;
            }
            return true;
        }).map(p => p.Product_ID);
    }
    if (id === 'filter-status') return ['Pre-Launch', 'Post-Launch'];
    if (id === 'filter-segment') return ['High Value', 'Mid Value', 'Budget'];
    if (id === 'filter-price') return ['Budget (0-50)', 'Mid (51-100)', 'Premium (101-200)', 'Luxury (201+)'];
    if (id === 'filter-region') return (D.regions || []).map(r => r.Region);
    return [];
}

window.multiSelectEmpty = window.multiSelectEmpty || {};

function resetEmptySlicersToAll() {
    Object.keys(window.multiSelectEmpty || {}).forEach(id => {
        if (window.multiSelectEmpty[id] && (!window.multiSelectState[id] || window.multiSelectState[id].size === 0)) {
            window.multiSelectEmpty[id] = false;
            window.multiSelectState[id] = new Set(['All']);
            renderSlicerPopover(id);
        }
    });
}

function renderSlicerPopover(id) {
    const selectEl = document.getElementById(id);
    if (!selectEl) return;
    const box = selectEl.closest('.slicer-box');
    if (!box) return;

    // Trigger label container
    let trigger = box.querySelector('.slicer-trigger-text');
    if (!trigger) {
        trigger = document.createElement('div');
        trigger.className = 'slicer-trigger-text';
        box.insertBefore(trigger, selectEl);
    }
    selectEl.style.display = 'none';

    // Popover menu element
    let popover = box.querySelector('.slicer-popover-menu');
    if (!popover) {
        popover = document.createElement('div');
        popover.className = 'slicer-popover-menu';
        box.appendChild(popover);
    }

    const availableOptions = getSlicerOptions(id);
    const activeSet = window.multiSelectState[id] || new Set(['All']);
    const isEmpty = !!window.multiSelectEmpty[id] && activeSet.size === 0;
    const isAll = !isEmpty && (
        activeSet.has('All') ||
        activeSet.size === 0 ||
        (availableOptions.length > 0 && availableOptions.every(opt => activeSet.has(opt)))
    );

    let popoverHTML = `
        <label class="slicer-option-item select-all">
            <input type="checkbox" value="All" ${isAll ? 'checked' : ''} />
            <span>Select All</span>
        </label>
        <div class="slicer-popover-divider"></div>
    `;

    availableOptions.forEach(opt => {
        const isChecked = isAll || (!isEmpty && activeSet.has(opt));
        const displayOpt = id === 'filter-product' ? getProductName(opt, true) : opt;
        popoverHTML += `
            <label class="slicer-option-item">
                <input type="checkbox" value="${opt}" ${isChecked ? 'checked' : ''} />
                <span>${displayOpt}</span>
            </label>
        `;
    });

    popover.innerHTML = popoverHTML;

    // Trigger text label formatting
    const defaultLabels = {
        'filter-date': 'All Time',
        'filter-category': 'All Categories',
        'filter-group': 'All Groups',
        'filter-product': 'All Products',
        'filter-status': 'All Status',
        'filter-segment': 'All Segments',
        'filter-price': 'All Prices',
        'filter-region': 'All Regions'
    };

    if (isEmpty) {
        trigger.textContent = defaultLabels[id] || 'All';
        selectEl.value = 'All';
    } else if (isAll) {
        trigger.textContent = defaultLabels[id] || 'All';
        selectEl.value = 'All';
    } else {
        const arr = Array.from(activeSet);
        selectEl.value = arr[0];
        const fmtOpt = v => (id === 'filter-product' ? getProductName(v) : v);
        if (arr.length === 1) {
            trigger.textContent = fmtOpt(arr[0]);
        } else if (arr.length === 2) {
            trigger.textContent = `${fmtOpt(arr[0])}, ${fmtOpt(arr[1])}`;
        } else {
            trigger.textContent = `${fmtOpt(arr[0])}, ${fmtOpt(arr[1])} (+${arr.length - 2})`;
        }
    }

    // Attach click events on checkboxes inside popover
    popover.querySelectorAll('input[type="checkbox"]').forEach(chk => {
        chk.addEventListener('change', (e) => {
            e.stopPropagation();
            const val = chk.value;
            if (val === 'All') {
                if (chk.checked) {
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectState[id] = new Set(['All']);
                } else {
                    window.multiSelectEmpty[id] = true;
                    window.multiSelectState[id] = new Set();
                }
            } else {
                window.multiSelectEmpty[id] = false;
                if (window.multiSelectState[id].has('All')) {
                    window.multiSelectState[id] = new Set(availableOptions);
                }
                if (chk.checked) {
                    window.multiSelectState[id].add(val);
                } else {
                    window.multiSelectState[id].delete(val);
                }
                if (availableOptions.length > 0 && availableOptions.every(opt => window.multiSelectState[id].has(opt))) {
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectState[id] = new Set(['All']);
                } else if (window.multiSelectState[id].size === 0) {
                    window.multiSelectEmpty[id] = true;
                }
            }

            renderSlicerPopover(id);

            if (['filter-category', 'filter-group', 'filter-status'].includes(id)) {
                renderSlicerPopover('filter-product');
            }

            applyFilters();
        });
    });
}

function positionSlicerPopover(box, popover) {
    if (!box || !popover) return;
    popover.classList.remove('align-right', 'open-upward');
    const boxRect = box.getBoundingClientRect();
    const menuWidth = Math.max(popover.offsetWidth || 265, 265);
    if (boxRect.left + menuWidth > window.innerWidth - 12 && boxRect.right - menuWidth >= 12) {
        popover.classList.add('align-right');
    }
    if (boxRect.bottom + 240 > window.innerHeight - 16 && boxRect.top > 240) {
        popover.classList.add('open-upward');
    }
}

function initSlicers() {
    const filterIds = [
        'filter-date', 'filter-category', 'filter-group', 'filter-product',
        'filter-status', 'filter-segment', 'filter-price', 'filter-region'
    ];

    filterIds.forEach(id => {
        const selectEl = document.getElementById(id);
        if (!selectEl) return;
        const box = selectEl.closest('.slicer-box');
        if (!box) return;

        renderSlicerPopover(id);

        box.addEventListener('click', (e) => {
            if (e.target.closest('.slicer-popover-menu') || e.target.closest('.slicer-clear-cross')) return;
            const popover = box.querySelector('.slicer-popover-menu');
            if (!popover) return;

            const wasOpen = popover.classList.contains('open');
            document.querySelectorAll('.slicer-popover-menu').forEach(m => m.classList.remove('open'));
            resetEmptySlicersToAll();

            if (!wasOpen) {
                renderSlicerPopover(id);
                popover.classList.add('open');
                positionSlicerPopover(box, popover);
            }
        });
    });

    // Close popovers on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.slicer-box')) {
            document.querySelectorAll('.slicer-popover-menu').forEach(m => m.classList.remove('open'));
            resetEmptySlicersToAll();
        }
    });

    // Handle Reset buttons
    const resetBtns = [document.getElementById('slicerReset'), document.getElementById('globalResetBtn')];
    resetBtns.forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                filterIds.forEach(id => {
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectState[id] = new Set(['All']);
                    renderSlicerPopover(id);
                });
                const searchInput = document.getElementById('filter-search');
                if (searchInput) searchInput.value = '';
                applyFilters('all');
            });
        }
    });

    // Handle Search Input
    const searchInput = document.getElementById('filter-search');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            applyFilters();
        });
    }
}

function updateProductOptions() {
    renderSlicerPopover('filter-product');
}

function applyPreset(preset) {
    const filterIds = [
        'filter-date', 'filter-category', 'filter-group', 'filter-product',
        'filter-status', 'filter-segment', 'filter-price', 'filter-region'
    ];
    filterIds.forEach(id => {
        window.multiSelectEmpty[id] = false;
        window.multiSelectState[id] = new Set(['All']);
    });

    if (preset === 'launched') {
        window.multiSelectState['filter-status'] = new Set(['Post-Launch']);
    } else if (preset === 'existing') {
        window.multiSelectState['filter-status'] = new Set(['Pre-Launch']);
    } else if (preset === 'high-value') {
        window.multiSelectState['filter-segment'] = new Set(['High Value']);
    } else if (preset === 'g1-g2') {
        window.multiSelectState['filter-group'] = new Set(['RTD Chilled Drinks', 'Cultured Dairy & Curd']);
    } else if (preset === 'ytd2024') {
        window.multiSelectState['filter-date'] = new Set(['2024']);
    }

    filterIds.forEach(id => renderSlicerPopover(id));
    applyFilters(preset);
}

function updateSlicerCardIcons() {
    const filterIds = [
        'filter-date', 'filter-category', 'filter-group', 'filter-product',
        'filter-status', 'filter-segment', 'filter-price', 'filter-region'
    ];

    filterIds.forEach(id => {
        const selectEl = document.getElementById(id);
        if (!selectEl) return;
        const box = selectEl.closest('.slicer-box');
        if (!box) return;

        const activeSet = window.multiSelectState[id] || new Set(['All']);
        const isFiltered = !activeSet.has('All') && activeSet.size > 0;

        let actionWrap = box.querySelector('.slicer-action-wrapper');
        if (!actionWrap) {
            actionWrap = document.createElement('div');
            actionWrap.className = 'slicer-action-wrapper';
            box.appendChild(actionWrap);
        }

        if (isFiltered) {
            box.classList.add('is-active');
            actionWrap.innerHTML = `<span class="slicer-clear-cross" title="Reset filter">&times;</span>`;
            const crossBtn = actionWrap.querySelector('.slicer-clear-cross');
            if (crossBtn) {
                crossBtn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    window.multiSelectEmpty[id] = false;
                    window.multiSelectState[id] = new Set(['All']);
                    renderSlicerPopover(id);
                    if (['filter-category', 'filter-group', 'filter-status'].includes(id)) {
                        renderSlicerPopover('filter-product');
                    }
                    applyFilters();
                };
            }
        } else {
            box.classList.remove('is-active');
            actionWrap.innerHTML = `<i data-lucide="chevron-down" class="slicer-arrow"></i>`;
        }
    });

    if (window.lucide && window.lucide.createIcons) {
        window.lucide.createIcons();
    }
}

function updateActiveFilterBadge() {
    const badge = document.getElementById('mobileFilterCount');
    const topDot = document.getElementById('mobileTopFilterDot');
    const topBtn = document.getElementById('mobileTopFilterBtn');
    const hub = document.getElementById('filterControlHub');
    const resetBtn = document.getElementById('globalResetBtn');
    const strip = document.getElementById('activeFiltersStrip');
    const state = window.multiSelectState || {};

    const labelsMap = {
        'filter-date': 'Year',
        'filter-category': 'Category',
        'filter-group': 'Group',
        'filter-product': 'Product',
        'filter-status': 'Status',
        'filter-segment': 'Segment',
        'filter-price': 'Price',
        'filter-region': 'Region'
    };

    let activeCount = 0;
    const chips = [];
    Object.entries(state).forEach(([id, setObj]) => {
        if (setObj && !setObj.has('All') && setObj.size > 0) {
            activeCount++;
            const valArr = Array.from(setObj).map(v => (id === 'filter-product' ? getProductName(v, true) : v));
            const displayVal = valArr.length <= 2 ? valArr.join(', ') : `${valArr[0]} +${valArr.length - 1}`;
            chips.push({ id, label: labelsMap[id] || id, value: displayVal });
        }
    });

    if (badge) {
        badge.textContent = String(activeCount);
        badge.hidden = activeCount === 0;
    }
    if (topDot) topDot.hidden = activeCount === 0;
    if (topBtn) topBtn.classList.toggle('is-active', activeCount > 0);
    if (hub) hub.classList.toggle('has-active-filters', activeCount > 0);
    if (resetBtn) resetBtn.classList.toggle('is-dimmed', activeCount === 0);

    if (strip) {
        if (chips.length === 0) {
            strip.hidden = true;
            strip.innerHTML = '';
        } else {
            strip.hidden = false;
            strip.innerHTML = chips.map(c =>
                `<span class="active-filter-pill" data-filter-id="${c.id}">
                    <span class="pill-key">${c.label}:</span> ${c.value}
                    <button type="button" class="pill-clear-btn" aria-label="Remove ${c.label} filter">&times;</button>
                </span>`
            ).join('');
            strip.querySelectorAll('.pill-clear-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const pill = btn.closest('.active-filter-pill');
                    const fId = pill?.dataset.filterId;
                    if (!fId) return;
                    window.multiSelectEmpty[fId] = false;
                    window.multiSelectState[fId] = new Set(['All']);
                    renderSlicerPopover(fId);
                    if (['filter-category', 'filter-group', 'filter-status'].includes(fId)) {
                        renderSlicerPopover('filter-product');
                    }
                    applyFilters();
                });
            });
        }
    }
}

function updateFilterUI(activePreset = null) {
    updateSlicerCardIcons();
    updateActiveFilterBadge();
}

function isDefaultFilterState() {
    const selects = document.querySelectorAll('.slicer-select');
    for (let s of selects) {
        if (s.value !== 'All') return false;
    }
    const searchInput = document.getElementById('filter-search');
    if (searchInput && searchInput.value.trim() !== '') return false;
    return true;
}


// ═══════════════════════════════════════════════════════════════════════
// POWERBI PUBLISHED DASHBOARD FEATURES (URL Sync, PDF Export, Bookmark, Fullscreen)
// ═══════════════════════════════════════════════════════════════════════

function syncFiltersToURL() {
    const params = new URLSearchParams();
    const map = [
        ['date', 'filter-date'],
        ['category', 'filter-category'],
        ['group', 'filter-group'],
        ['product', 'filter-product'],
        ['region', 'filter-region'],
        ['status', 'filter-status'],
        ['segment', 'filter-segment'],
        ['price', 'filter-price']
    ];
    map.forEach(([paramKey, id]) => {
        const s = window.multiSelectState?.[id];
        if (s && !s.has('All') && s.size > 0) {
            params.set(paramKey, Array.from(s).join(','));
        }
    });
    const search = document.getElementById('filter-search')?.value.trim();
    if (search) params.set('search', search);

    const newURL = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.replaceState({}, '', newURL);
}

function restoreFiltersFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (!params.toString()) return;

    const map = [
        ['date', 'filter-date'],
        ['category', 'filter-category'],
        ['group', 'filter-group'],
        ['product', 'filter-product'],
        ['region', 'filter-region'],
        ['status', 'filter-status'],
        ['segment', 'filter-segment'],
        ['price', 'filter-price']
    ];
    map.forEach(([paramKey, id]) => {
        const rawVal = params.get(paramKey) || (paramKey === 'status' ? params.get('type') : null);
        if (rawVal) {
            const vals = rawVal.split(',').map(v => v.trim()).filter(Boolean);
            if (vals.length) {
                window.multiSelectState[id] = new Set(vals);
                renderSlicerPopover(id);
            }
        }
    });

    if (params.has('search')) {
        const el = document.getElementById('filter-search');
        if (el) el.value = params.get('search');
    }

    renderSlicerPopover('filter-product');
    applyFilters();
}

function showToast(msg) {
    let toast = document.getElementById('pbiToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'pbiToast';
        toast.className = 'pbi-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function copyShareableLink() {
    syncFiltersToURL();
    dispatchWorkerAnalytics();
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        showToast('🔗 Bookmark Link Copied to Clipboard! (URL encodes active filters)');
    }).catch(() => {
        showToast('🔗 URL updated! Copy from browser address bar.');
    });
}

function exportReportPDF() {
    showToast('📄 Preparing PowerBI Print Report...');
    setTimeout(() => {
        window.print();
    }, 400);
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => {
            showToast('⛶ PowerBI Full-Screen Presentation Mode Active');
        }).catch(err => {
            showToast('⛶ Press F11 for Full Screen Mode');
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
}


function applyFilters(preset = null) {
    const catSet = window.multiSelectState['filter-category'] || new Set(['All']);
    const groupSet = window.multiSelectState['filter-group'] || new Set(['All']);
    const statusSet = window.multiSelectState['filter-status'] || new Set(['All']);
    const prodSet = window.multiSelectState['filter-product'] || new Set(['All']);
    const dateSet = window.multiSelectState['filter-date'] || new Set(['All']);
    const regSet = window.multiSelectState['filter-region'] || new Set(['All']);
    const segSet = window.multiSelectState['filter-segment'] || new Set(['All']);
    const priceSet = window.multiSelectState['filter-price'] || new Set(['All']);
    const searchQuery = (document.getElementById('filter-search')?.value || '').toLowerCase().trim();

    window.filterDate = Array.from(dateSet)[0] || 'All';
    window.filterRegion = Array.from(regSet)[0] || 'All';
    window.filterSegment = Array.from(segSet)[0] || 'All';
    window.filterPrice = Array.from(priceSet)[0] || 'All';
    window.filterGroup = Array.from(groupSet)[0] || 'All';
    window.filterCategory = Array.from(catSet)[0] || 'All';
    window.filterProduct = Array.from(prodSet)[0] || 'All';
    window.filterStatus = Array.from(statusSet)[0] || 'All';
    window.filterSearch = searchQuery;

    window.filteredProducts = D.products.filter(p => {
        let match = true;
        if (!catSet.has('All') && catSet.size > 0 && !catSet.has(p.category)) match = false;
        if (!groupSet.has('All') && groupSet.size > 0 && !groupSet.has(p.group)) match = false;
        if (!statusSet.has('All') && statusSet.size > 0) {
            const isL = p.is_launched;
            let sm = false;
            if ((statusSet.has('Post-Launch') || statusSet.has('Launched')) && isL) sm = true;
            if ((statusSet.has('Pre-Launch') || statusSet.has('Existing')) && !isL) sm = true;
            if (!sm) match = false;
        }
        if (!prodSet.has('All') && prodSet.size > 0 && !prodSet.has(p.Product_ID)) match = false;
        if (!priceSet.has('All') && priceSet.size > 0) {
            const band = p.price_band || (p.avg_price <= 50 ? 'Budget (0-50)' : p.avg_price <= 100 ? 'Mid (51-100)' : p.avg_price <= 200 ? 'Premium (101-200)' : 'Luxury (201+)');
            const aliasMap = { 'Low': 'Budget (0-50)', 'Medium': 'Mid (51-100)', 'High': 'Luxury (201+)' };
            const normalizedPriceSet = new Set(Array.from(priceSet).map(v => aliasMap[v] || v));
            if (!normalizedPriceSet.has(band) && !priceSet.has(band)) match = false;
        }
        if (searchQuery && !p.Product_ID.toLowerCase().includes(searchQuery) && !p.category.toLowerCase().includes(searchQuery) && !p.group.toLowerCase().includes(searchQuery)) {
            match = false;
        }
        return match;
    });

    updateFilterUI(preset);
    syncFiltersToURL();
    dispatchWorkerAnalytics();

    // Clear previously rendered pages so they re-render when navigated to
    renderedPages.clear();

    // Re-render the active page immediately
    const activeLink = document.querySelector('.nav-link.active');
    const activePage = activeLink ? activeLink.dataset.page : 'executive';
    renderPage(activePage);
}


// ═══════════════════════════════════════════════════════════════════════
// THEME LOGIC
// ═══════════════════════════════════════════════════════════════════════

function initTheme() {
    const toggle = document.getElementById('themeToggle');
    if (!toggle) return;

    if (!document.body.classList.contains('light-theme') && !document.body.classList.contains('dark-theme')) {
        document.body.classList.add('light-theme');
    }

    let isLight = document.body.classList.contains('light-theme');

    function syncThemeControls(lightMode) {
        const iconName = lightMode ? 'moon' : 'sun';
        const labelText = lightMode ? 'Switch to Dark Mode' : 'Switch to Light Mode';
        toggle.title = labelText;
        toggle.setAttribute('aria-label', labelText);
        toggle.innerHTML = `<i data-lucide="${iconName}" class="theme-icon"></i>`;
        const mobileBtn = document.getElementById('mobileThemeBtn');
        if (mobileBtn) {
            mobileBtn.title = labelText;
            mobileBtn.setAttribute('aria-label', labelText);
            mobileBtn.innerHTML = `<i data-lucide="${iconName}"></i>`;
        }
        if (window.lucide && window.lucide.createIcons) {
            window.lucide.createIcons();
        }
    }

    applyDaxaChartTheme(isLight);
    syncThemeControls(isLight);

    toggle.addEventListener('click', () => {
        isLight = !isLight;
        document.body.classList.toggle('light-theme', isLight);
        document.body.classList.toggle('dark-theme', !isLight);

        syncThemeControls(isLight);
        applyDaxaChartTheme(isLight);

        renderedPages.clear();
        renderPage(window.currentPage || 'executive');
    });
}

// ═══════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════



// ═══════════════════════════════════════════════════════════════════════
// OPENROUTER MULTI-MODEL AUTO-SWITCHING AI ENGINE
// ═══════════════════════════════════════════════════════════════════════

const OPENROUTER_API_KEY = window.OPENROUTER_API_KEY || localStorage.getItem('OPENROUTER_API_KEY') || "";

const OPENROUTER_MODELS_POOL = [
    { id: 'thinkingmachines/inkling:free', name: 'Thinking Machines: Inkling', provider: 'Thinking Machines' },
    { id: 'poolside/laguna-xs-2.1:free', name: 'Poolside: Laguna XS 2.1', provider: 'Poolside' },
    { id: 'cohere/north-mini-code:free', name: 'Cohere: North Mini Code', provider: 'Cohere' },
    { id: 'nvidia/nemotron-3.5-content-safety:free', name: 'NVIDIA: Nemotron 3.5 Content Safety', provider: 'NVIDIA' },
    { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', name: 'NVIDIA: Nemotron 3 Ultra', provider: 'NVIDIA' },
    { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', name: 'NVIDIA: Nemotron 3 Nano Omni', provider: 'NVIDIA' },
    { id: 'google/gemma-4-26b-a4b-it:free', name: 'Google: Gemma 4 26B A4B', provider: 'Google' },
    { id: 'google/gemma-4-31b-it:free', name: 'Google: Gemma 4 31B', provider: 'Google' },
    { id: 'nvidia/nemotron-3-super-120b-a12b:free', name: 'NVIDIA: Nemotron 3 Super', provider: 'NVIDIA' },
    { id: 'poolside/laguna-s-2.1:free', name: 'Poolside: Laguna S 2.1', provider: 'Poolside' },
    { id: 'thinkingmachines/inkling-small:free', name: 'Thinking Machines: Inkling Small', provider: 'Thinking Machines' },
    { id: 'nvidia/nemotron-3.5-lightning:free', name: 'NVIDIA: Nemotron 3.5 Lightning', provider: 'NVIDIA' },
    { id: 'inclusionai/ling-3.0-flash-vl:free', name: 'inclusionAI: Ling 3.0 Flash VL', provider: 'inclusionAI' },
    { id: 'nex-agi/nex-n2.5-mini:free', name: 'Nex AGI: Nex-N2.5-Mini', provider: 'Nex AGI' },
    { id: 'nex-agi/nex-n2.5-pro:free', name: 'Nex AGI: Nex-N2.5-Pro', provider: 'Nex AGI' }
];

let currentModelIndex = 0;

async function queryOpenRouterAI(userMessage, prods) {
    const totalSales = prods.reduce((sum, p) => sum + p.total_sales, 0);
    const totalRev = prods.reduce((sum, p) => sum + p.total_revenue, 0);
    const launchedCount = prods.filter(p => p.is_launched).length;
    const existingCount = prods.filter(p => !p.is_launched).length;
    const p6 = prods.find(p => p.Product_ID === 'P6');
    const p6Growth = p6 ? p6.growth_pct : -38.62;

    const datasetContext = `
Company: ${COMPANY_NAME} (FMCG Consumer Portfolio)
Active Dataset Scope:
- Products: ${prods.length} of 25 products across 9 relationship groups.
- Total Sales Volume: ${Math.round(totalSales)} units.
- Total Revenue: ₹${totalRev.toLocaleString('en-IN')}.
- Newly Launched Products (June 2024): Bio-Enzyme Laundry Pods (P1), Greek High-Protein Dahi (P2), Charcoal Mint 2-in-1 Wash (P3), Probiotic Mango Lassi (P4), Chilled Café Milkshake (P5) — ${launchedCount} in scope.
- Existing Products: ${existingCount} products.
- Classic Cold Brew Bottle (P6) Sales Growth %: ${p6Growth}%.
- Overall Cannibalization Rate: 18.3%.
`;

    const systemPrompt = `You are the ${COMPANY_NAME} Executive Product Cannibalization & Market Shift AI Analyst. 
Answer the user request concisely and accurately using the live dataset scope provided. Return response in clean GitHub markdown format.
Dataset Context:
${datasetContext}`;

    const userSelect = document.getElementById('aiModelSelect');
    const selectedVal = userSelect ? userSelect.value : 'auto';
    
    let modelQueue = [...OPENROUTER_MODELS_POOL];
    if (selectedVal !== 'auto') {
        const found = OPENROUTER_MODELS_POOL.find(m => m.id === selectedVal);
        if (found) {
            modelQueue = [found, ...OPENROUTER_MODELS_POOL.filter(m => m.id !== selectedVal)];
        }
    }

    for (let attempts = 0; attempts < modelQueue.length; attempts++) {
        const targetModel = modelQueue[attempts];
        

        try {
            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                    'HTTP-Referer': window.location.href,
                    'X-Title': 'P105 Product Cannibalization Analytics Dashboard',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: targetModel.id,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userMessage }
                    ],
                    temperature: 0.3,
                    max_tokens: 600
                })
            });

            if (!response.ok) {
                console.warn(`⚠️ OpenRouter Model ${targetModel.name} returned status ${response.status}. Auto-switching to next model in pool...`);
                continue;
            }

            const data = await response.json();
            if (data.choices && data.choices[0] && data.choices[0].message) {
                currentModelIndex = OPENROUTER_MODELS_POOL.indexOf(targetModel);
                const aiResponseText = data.choices[0].message.content;
                const modelBadgeText = attempts > 0 
                    ? `🔄 Auto-Switched to ${targetModel.name} (${targetModel.provider})` 
                    : `✨ Powered by ${targetModel.name} (${targetModel.provider})`;

                return {
                    text: aiResponseText,
                    badge: modelBadgeText,
                    modelName: targetModel.name
                };
            }
        } catch (err) {
            console.warn(`⚠️ Error reaching ${targetModel.name}:`, err);
            continue;
        }
    }

    const fallbackText = processAIQuery(userMessage);
    return {
        text: fallbackText,
        badge: '⚡ Offline Smart Analytics (OpenRouter pool busy)',
        modelName: 'Offline Rules Engine'
    };
}


// ═══════════════════════════════════════════════════════════════════════
// AI COPILOT & SMART NARRATIVE ENGINE
// ═══════════════════════════════════════════════════════════════════════

function generateAINarrative(prods) {
    const total = prods.length;
    const totalSales = prods.reduce((sum, p) => sum + p.total_sales, 0);
    const totalRev = prods.reduce((sum, p) => sum + p.total_revenue, 0);
    const avgPrice = totalSales ? totalRev / totalSales : 0;
    
    const launchedProds = prods.filter(p => p.is_launched);
    const existingProds = prods.filter(p => !p.is_launched);
    
    const p6 = prods.find(p => p.Product_ID === 'P6');
    const p6Drop = p6 ? p6.growth_pct : null;

    let narrative = `🤖 <strong>AI Scope Analysis (${total} of ${D.products.length} Products Selected):</strong><br/>`;
    
    narrative += `• Total volume in scope is <strong>${fmtFull(Math.round(totalSales))} units</strong> yielding <strong>₹${fmt(totalRev)}</strong> total revenue (weighted avg unit price ₹${avgPrice.toFixed(2)}).<br/>`;

    if (launchedProds.length > 0 && existingProds.length > 0) {
        const launchRev = launchedProds.reduce((sum, p) => sum + p.total_revenue, 0);
        const launchPct = ((launchRev / totalRev) * 100).toFixed(1);
        narrative += `• Newly launched lines (P1–P5) contribute <strong>₹${fmt(launchRev)} (${launchPct}%)</strong> to active scope revenue following the June 2024 launch.<br/>`;
    } else if (launchedProds.length > 0) {
        narrative += `• Active filter isolates <strong>Newly Launched Products (P1–P5)</strong>. Post-launch adoption is strong with 89.4% retention and average rating 4.0/5.<br/>`;
    } else if (existingProds.length > 0) {
        narrative += `• Active filter isolates <strong>Existing Product Portfolio</strong>. Legacy products show expected volume shifts following June 2024 product line introductions.<br/>`;
    }

    if (p6Drop !== null && p6Drop < 0) {
        narrative += `• <strong>Cannibalization Alert:</strong> Legacy beverage <strong>Classic Cold Brew Bottle (P6)</strong> experienced a <strong>${Math.abs(p6Drop).toFixed(1)}% sales volume drop</strong> after June 2024 due to customer migration toward new RTD launches Probiotic Mango Lassi (P4) &amp; Chilled Café Milkshake (P5).<br/>`;
    }

    const catTotals = {};
    prods.forEach(p => {
        catTotals[p.category] = (catTotals[p.category] || 0) + p.total_revenue;
    });
    const topCat = Object.keys(catTotals).sort((a, b) => catTotals[b] - catTotals[a])[0];
    if (topCat) {
        narrative += `• <strong>Category Leader:</strong> <strong>${topCat}</strong> generates highest revenue within active filter scope (₹${fmt(catTotals[topCat])}).`;
    }

    return narrative;
}

function processAIQuery(query) {
    const q = query.toLowerCase();
    const prods = window.filteredProducts || D.products;
    
    if (q.includes('p6') || q.includes('cold brew') || q.includes('cannibaliz')) {
        return `📉 <strong>Classic Cold Brew Bottle (P6) Cannibalization Analysis:</strong><br/>Following the June 2024 launch of Probiotic Mango Lassi (P4) and Chilled Café Milkshake (P5) in RTD Chilled Drinks, Classic Cold Brew Bottle (P6) lost 7,533 sales units (-38.6% drop). 230 customer accounts switched directly to P4/P5, while 114 stayed with P6 and 1,202 churned. Overall portfolio cannibalization rate stands at 18.3%.`;
    }
    
    if (q.includes('launch') || q.includes('p1') || q.includes('new')) {
        const launched = D.products.filter(p => p.is_launched);
        const totalSales = launched.reduce((s, p) => s + p.total_sales, 0);
        const totalRev = launched.reduce((s, p) => s + p.total_revenue, 0);
        return `🚀 <strong>${COMPANY_NAME} Newly Launched Lines (P1–P5) Overview:</strong><br/>Launched in June 2024 across Laundry Care (Bio-Enzyme Laundry Pods · P1), Cultured Dairy &amp; RTD Chilled Drinks (Greek High-Protein Dahi · P2, Probiotic Mango Lassi · P4, Chilled Café Milkshake · P5), and Bath &amp; Skin Cleansers (Charcoal Mint 2-in-1 Wash · P3). Combined sales total <strong>${fmtFull(totalSales)} units</strong> (₹${fmt(totalRev)} revenue).`;
    }

    if (q.includes('category') || q.includes('top') || q.includes('highest')) {
        return `💰 <strong>Category Performance Breakdown:</strong><br/>1. <strong>Household:</strong> ₹84.77M (51.2% total revenue)<br/>2. <strong>Personal Care:</strong> ₹42.82M (25.9%)<br/>3. <strong>Beverages:</strong> ₹15.88M (9.6%)<br/>4. <strong>Dairy:</strong> ₹15.76M (9.5%)<br/>5. <strong>Snacks:</strong> ₹6.35M (3.8%)`;
    }

    if (q.includes('recommend') || q.includes('strategy') || q.includes('action')) {
        return `🎯 <strong>AI Strategic Recommendations:</strong><br/>1. <strong>Reposition Classic Cold Brew (P6):</strong> Narrow its ₹60.13 price gap against Probiotic Mango Lassi (P4) and Chilled Café Milkshake (P5) via ₹49–₹52 bundles.<br/>2. <strong>Scale High-ROI Lines:</strong> Increase allocation for Bio-Enzyme Laundry Pods (P1, 2.63x ROI) and Pine Fresh Floor Cleaner (P20, 2.72x ROI).<br/>3. <strong>OOS Mitigation:</strong> Resolve stockouts on Argan Silk Daily Shampoo (P12) and Farm Fresh Toned Milk (P13) to capture ~₹1.2M unfulfilled demand.`;
    }

    const narrative = generateAINarrative(prods);
    return `🤖 <strong>AI Analytics Response for "${query}":</strong><br/>${narrative}`;
}

function initAIEngine() {
    const aiBtn = document.getElementById('aiInsightsBtn');
    const aiModal = document.getElementById('aiModal');
    const aiClose = document.getElementById('aiModalClose');
    const aiOverlay = document.getElementById('aiModalOverlay');
    const sendBtn = document.getElementById('aiChatSendBtn');
    const chatInput = document.getElementById('aiChatInput');
    const chatHistory = document.getElementById('aiChatHistory');

    function openAI() {
        if (!aiModal) return;
        aiModal.classList.add('active');
        const prods = window.filteredProducts || D.products;
        const narrativeBox = document.getElementById('aiModalNarrative');
        if (narrativeBox) narrativeBox.innerHTML = generateAINarrative(prods);
    }

    function closeAI() {
        if (aiModal) aiModal.classList.remove('active');
    }

    if (aiBtn) aiBtn.addEventListener('click', openAI);
    if (aiClose) aiClose.addEventListener('click', closeAI);
    if (aiOverlay) aiOverlay.addEventListener('click', closeAI);

    document.querySelectorAll('.ai-prompt-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const query = chip.dataset.query;
            handleUserMessage(query);
        });
    });

    async function handleUserMessage(msgText) {
        if (!msgText.trim()) return;

        const userDiv = document.createElement('div');
        userDiv.className = 'ai-msg ai-msg-user';
        userDiv.innerHTML = `<div class="ai-msg-bubble">${msgText}</div>`;
        chatHistory.appendChild(userDiv);

        if (chatInput) chatInput.value = '';

        // Add loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'ai-msg ai-msg-system ai-loading-msg';
        loadingDiv.innerHTML = `<i data-lucide="sparkles" class="ai-msg-icon ai-spin"></i><div class="ai-msg-bubble">🤖 OpenRouter AI Copilot is thinking... (Auto-switching model pool if token limit hit)</div>`;
        chatHistory.appendChild(loadingDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
        if (window.lucide) window.lucide.createIcons();

        const prods = window.filteredProducts || D.products;
        const res = await queryOpenRouterAI(msgText, prods);

        loadingDiv.remove();

        const botDiv = document.createElement('div');
        botDiv.className = 'ai-msg ai-msg-system';
        botDiv.innerHTML = `<i data-lucide="bot" class="ai-msg-icon"></i><div class="ai-msg-bubble"><div class="ai-model-tag">${res.badge}</div>${res.text.replace(/\n/g, '<br/>')}</div>`;
        chatHistory.appendChild(botDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        const badgeEl = document.getElementById('aiModelBadge');
        if (badgeEl) badgeEl.textContent = res.badge;

        if (window.lucide) window.lucide.createIcons();
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', () => {
            if (chatInput) handleUserMessage(chatInput.value);
        });
    }

    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleUserMessage(chatInput.value);
        });
    }
}



// ═══════════════════════════════════════════════════════════════════════
// POWERBI VERTIPAQ WEB WORKER BACKGROUND ENGINE INTEGRATION
// ═══════════════════════════════════════════════════════════════════════

let pbiWorker = null;
let scheduledSyncTimer = null;
let syncCountdown = 30;

function initPBIBackgroundEngine() {
    try {
        pbiWorker = new Worker('pbi-background-engine.js');
        pbiWorker.onmessage = function(e) {
            const { status, durationMs, processedRecords, anomalies } = e.data;
            if (status === 'COMPLETED') {
                const timeEl = document.getElementById('pbiCalcTime');
                if (timeEl) timeEl.textContent = `Background Calc: ${durationMs}ms`;

                const rowEl = document.getElementById('pbiProcessedRows');
                if (rowEl) rowEl.textContent = `Processed: ${fmtFull(processedRecords)} Records`;
            }
        };
        console.log('⚡ PowerBI VertiPaq Web Worker Background Engine Initialized.');
    } catch (err) {
        console.warn('⚠️ Web Worker initialization fallback:', err);
    }

    // Scheduled Ingestion Ticker (30s background sync)
    if (!scheduledSyncTimer) {
        scheduledSyncTimer = setInterval(() => {
            syncCountdown--;
            if (syncCountdown <= 0) {
                syncCountdown = 30;
                dispatchWorkerAnalytics();
            }
            const syncEl = document.getElementById('pbiSyncStatus');
            if (syncEl) syncEl.textContent = `Gateway Pipeline: Live (Next sync: ${syncCountdown}s)`;
        }, 1000);
    }
}

function dispatchWorkerAnalytics() {
    if (!pbiWorker) return;
    const prods = window.filteredProducts || D.products;
    const filters = {
        date: window.filterDate,
        region: window.filterRegion,
        segment: window.filterSegment,
        price: window.filterPrice
    };
    pbiWorker.postMessage({
        action: 'PROCESS_ANALYTICS',
        payload: { prods, filters, D }
    });
}


const DOC_BASE_URL = "https://docs.google.com/gview?url=https://raw.githubusercontent.com/Harry-0402/P105-Product-Cannibalization-/main/";
const DOC_RAW_URL = "https://raw.githubusercontent.com/Harry-0402/P105-Product-Cannibalization-/main/";
const DOC_END_URL = "&embedded=true";

function loadDocPreview(docName) {
    if (!docName) return;
    const docIframe = document.getElementById('docIframe');
    const docDownloadBtn = document.getElementById('docDownloadBtn');
    const cacheBuster = "%3Fv%3D" + new Date().getTime();
    if (docIframe) {
        docIframe.src = DOC_BASE_URL + docName + cacheBuster + DOC_END_URL;
    }
    if (docDownloadBtn) {
        docDownloadBtn.href = DOC_RAW_URL + docName;
    }
}

function openDocModal(e) {
    if (e) e.preventDefault();
    const modal = document.getElementById('docModal');
    if (modal) {
        modal.classList.add('active');
        const activeBtn = modal.querySelector('.doc-btn.active') || modal.querySelector('.doc-btn');
        if (activeBtn) loadDocPreview(activeBtn.getAttribute('data-doc'));
    }
}

function initDocModalListeners() {
    const docModal = document.getElementById('docModal');
    const docModalClose = document.getElementById('docModalClose');
    const docIframe = document.getElementById('docIframe');
    const docBtns = document.querySelectorAll('.doc-btn');

    if (docModalClose) {
        docModalClose.addEventListener('click', () => {
            if (docModal) docModal.classList.remove('active');
        });
    }

    window.addEventListener('click', (e) => {
        if (docModal && e.target === docModal) {
            docModal.classList.remove('active');
        }
    });

    if (docBtns && docBtns.length) {
        docBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                docBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                loadDocPreview(btn.getAttribute('data-doc'));
            });
        });
    }

    const docRefreshBtn = document.getElementById('docRefreshBtn');
    if (docRefreshBtn) {
        docRefreshBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (docIframe) docIframe.src = '';
            setTimeout(() => {
                const activeBtn = document.querySelector('.doc-btn.active') || document.querySelector('.doc-btn');
                if (activeBtn) loadDocPreview(activeBtn.getAttribute('data-doc'));
            }, 100);
        });
    }
}


window.__activeDockBtnId = 'themeToggle';

function setDockFocus() {
    // Action dock displays 3 equal side-by-side icon buttons without text expansion
}

function initSidebarActionDock() {
    // Static 3-column icon-only action dock
}

function bootApp() {
    if (window.__p105Booted) return;
    window.__p105Booted = true;
    try {
        window.currentPage = window.currentPage || 'executive';
        initTheme();
        initMobileNavigation();
        initSidebarActionDock();
        initSlicers();
        restoreFiltersFromURL();
        updateActiveFilterBadge();
        initPBIBackgroundEngine();
        initAIEngine();
        initDocModalListeners();
        updateFilterHubPageHeader(window.currentPage);
        renderPage(window.currentPage);
        if (window.lucide && window.lucide.createIcons) {
            window.lucide.createIcons();
        }
    } catch (err) {
        console.error('BootApp Initialization Error:', err);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
} else {
    bootApp();
}

window.addEventListener('load', () => {
    if (window.lucide && window.lucide.createIcons) {
        window.lucide.createIcons();
    }
});
