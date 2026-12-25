import { apiClient } from '../../lib/api-client.js';
import { DashboardView } from './views/DashboardView.js';
import { OrdersView } from './views/OrdersView.js';
import { MenuView } from './views/MenuView.js';
import { SalesView } from './views/SalesView.js';
import { CapitalView } from './views/CapitalView.js';
import { SimulationView } from './views/SimulationView.js';

import { DashboardPresenter } from './presenters/DashboardPresenter.js';
import { OrdersPresenter } from './presenters/OrdersPresenter.js';
import { MenuPresenter } from './presenters/MenuPresenter.js';
import { SalesPresenter } from './presenters/SalesPresenter.js';
import { CapitalPresenter } from './presenters/CapitalPresenter.js';
import { SimulationPresenter } from './presenters/SimulationPresenter.js';

export class AdminPresenter {
    constructor(model) {
        this.model = model;

        // Initialize Views
        this.dashView = new DashboardView();
        this.ordersView = new OrdersView();
        this.menuView = new MenuView();
        this.salesView = new SalesView();
        this.capView = new CapitalView();
        this.simView = new SimulationView();

        // Initialize Sub-Presenters
        this.dashPresenter = new DashboardPresenter(this.model, this.dashView, this);
        this.ordersPresenter = new OrdersPresenter(this.model, this.ordersView, this);
        this.menuPresenter = new MenuPresenter(this.model, this.menuView, this);
        this.salesPresenter = new SalesPresenter(this.model, this.salesView, this);
        this.capPresenter = new CapitalPresenter(this.model, this.capView, this);
        this.simPresenter = new SimulationPresenter(this.model, this.simView, this);

        this.initTabs();
        this.initHeartbeat();
    }

    async init() {
        await this.refreshData();
        this.simPresenter.init();
        this.renderAll();
    }

    initTabs() {
        const tabs = document.querySelectorAll('.tab-btn');
        const panels = document.querySelectorAll('.tab-panel');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.target;
                tabs.forEach(t => t.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));

                tab.classList.add('active');
                const activePanel = document.getElementById(target);
                if (activePanel) activePanel.classList.add('active');

                // Trigger render when switching tabs
                if (target === 'view-simulation') this.simPresenter.render();
                if (target === 'view-dashboard') this.dashPresenter.render();
                if (target === 'view-orders') this.ordersPresenter.render();
            });
        });
    }

    async refreshData() {
        try {
            const [config, sales] = await Promise.all([
                apiClient.getConfig(),
                apiClient.getSales()
            ]);

            this.model.setInitialData({ config, sales });
            this.renderAll();
        } catch (e) {
            console.error('Failed to load initial data:', e);
            this.showToast('Gagal memuat data dari server', 'danger');
        }
    }

    async persistConfig() {
        try {
            const dataToSave = {
                brandName: this.model.config.brandName,
                tagline: this.model.config.tagline,
                settings: this.model.config.settings,
                menu: this.model.config.menu,
                capex: this.model.config.capex,
                fixedCosts: this.model.config.fixedCosts,
                ingredients: this.model.config.ingredients
            };
            return await apiClient.saveConfig(dataToSave);
        } catch (e) {
            console.error('Error saving config:', e);
            return { success: false };
        }
    }

    notify(event, data) {
        if (event === 'menuUpdated' || event === 'capitalUpdated') {
            this.dashPresenter.render();
            this.simPresenter.render();
        }
        if (event === 'salesUpdated') {
            this.dashPresenter.render();
        }
    }

    renderAll() {
        this.dashPresenter.render();
        this.ordersPresenter.render();
        this.menuPresenter.render();
        this.salesPresenter.render();
        this.capPresenter.render();
        this.simPresenter.render();
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        if (type === 'success') toast.style.borderColor = 'var(--success)';
        if (type === 'warning') toast.style.borderColor = 'var(--warning)';
        if (type === 'danger') toast.style.borderColor = 'var(--danger)';

        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    initHeartbeat() {
        // Send heartbeat every 1.5 seconds to keep local server alive
        setInterval(() => apiClient.sendHeartbeat(), 1500);
    }
}

