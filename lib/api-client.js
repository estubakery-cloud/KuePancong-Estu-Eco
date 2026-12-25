import { SHEETS_CONFIG } from './sheets-config.js';

function isSheetsEnabled() {
    return Boolean(SHEETS_CONFIG.webAppUrl && SHEETS_CONFIG.webAppUrl.trim());
}

function getWebAppUrl() {
    return SHEETS_CONFIG.webAppUrl.trim();
}

function getLocalDateString(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

async function gsGet(action, params = {}) {
    const url = new URL(getWebAppUrl());
    url.searchParams.set('action', action);
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
            url.searchParams.set(k, v);
        }
    });
    const res = await fetch(url.toString(), { method: 'GET' });
    return res.json();
}

async function gsPost(bodyObj) {
    // Gunakan text/plain agar browser tidak mengirim OPTIONS preflight CORS ke Google Apps Script
    const res = await fetch(getWebAppUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyObj)
    });
    return res.json();
}

async function gsGetState(key, fallbackJsonPath) {
    const res = await gsGet(key === 'config' ? 'getConfig' : 'getSales');
    if (res && res.data) {
        return res.data;
    }
    if (fallbackJsonPath) {
        try {
            const seedRes = await fetch(fallbackJsonPath);
            if (seedRes.ok) {
                const seedData = await seedRes.json();
                await gsPost({ action: 'saveState', key, value: seedData });
                return seedData;
            }
        } catch (e) {
            // ignore fallback error
        }
    }
    return {};
}

export const apiClient = {
    isSheetsEnabled,

    async sendHeartbeat() {
        const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        if (!isLocalHost || isSheetsEnabled()) return;
        try {
            await fetch('/api/heartbeat', { method: 'POST' });
        } catch (e) {
            // ignore
        }
    },

    async getConfig() {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/config');
            return res.json();
        }
        return gsGetState('config', './data/config.json');
    },

    async saveConfig(configData) {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(configData)
            });
            return res.json();
        }
        const res = await gsPost({ action: 'saveState', key: 'config', value: configData });
        return {
            success: Boolean(res && res.success),
            message: res && res.success ? 'Konfigurasi tersimpan di Google Sheets' : 'Gagal menyimpan ke Google Sheets'
        };
    },

    async getSales() {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/sales');
            return res.json();
        }
        return gsGetState('sales', './data/sales.json');
    },

    async saveDailyLog(logData) {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/sales/daily', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(logData)
            });
            return res.json();
        }

        const sales = await gsGetState('sales', './data/sales.json');
        if (!sales.currentWeek) sales.currentWeek = { weekNumber: 1, dailyLogs: [] };
        if (!Array.isArray(sales.currentWeek.dailyLogs)) sales.currentWeek.dailyLogs = [];

        const idx = sales.currentWeek.dailyLogs.findIndex(l => l.id === logData.id || l.date === logData.date);
        const savedLog = { ...logData, id: logData.id || `log-${Date.now()}` };
        if (idx !== -1) {
            sales.currentWeek.dailyLogs[idx] = { ...sales.currentWeek.dailyLogs[idx], ...savedLog };
        } else {
            sales.currentWeek.dailyLogs.push(savedLog);
        }

        const res = await gsPost({ action: 'saveState', key: 'sales', value: sales });
        return { success: Boolean(res && res.success), log: savedLog };
    },

    async deleteDailyLog(id) {
        if (!isSheetsEnabled()) {
            const res = await fetch(`/api/sales/daily/${id}`, { method: 'DELETE' });
            return res.json();
        }

        const sales = await gsGetState('sales', './data/sales.json');
        if (sales.currentWeek && Array.isArray(sales.currentWeek.dailyLogs)) {
            sales.currentWeek.dailyLogs = sales.currentWeek.dailyLogs.filter(l => l.id !== id);
            const res = await gsPost({ action: 'saveState', key: 'sales', value: sales });
            return { success: Boolean(res && res.success) };
        }
        return { success: false };
    },

    async closeWeek(rollingAllocations = {}) {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/sales/close-week', { method: 'POST' });
            return res.json();
        }

        const sales = await gsGetState('sales', './data/sales.json');
        const current = sales.currentWeek;
        if (!current) return { success: false, message: 'Tidak ada minggu berjalan' };

        const logs = current.dailyLogs || [];
        const totalPortions = logs.reduce((s, l) => s + (l.totalPortions || 0), 0);
        const totalRevenue = logs.reduce((s, l) => s + (l.totalRevenue || 0), 0);
        const totalExpenses = logs.reduce((s, l) => s + (l.dailyExpense || 0), 0);

        if (!Array.isArray(sales.historyWeeks)) sales.historyWeeks = [];
        sales.historyWeeks.unshift({
            weekNumber: current.weekNumber || 1,
            startDate: current.startDate || '',
            endDate: current.endDate || '',
            totalPortions,
            totalRevenue,
            totalExpenses,
            rolledCapitalToNextWeek: rollingAllocations.rolledCapital || 0,
            fixedCostSaved: rollingAllocations.fixedCostSaved || 0,
            netProfitDistributed: rollingAllocations.netProfitDistributed || 0,
            closedAt: new Date().toISOString()
        });

        const nextWeekNumber = (current.weekNumber || 1) + 1;
        const today = new Date();
        const nextEnd = new Date(today);
        nextEnd.setDate(nextEnd.getDate() + 6);

        sales.currentWeek = {
            weekNumber: nextWeekNumber,
            startDate: getLocalDateString(today),
            endDate: getLocalDateString(nextEnd),
            initialWorkingCapital: rollingAllocations.rolledCapital || 1500000,
            status: 'active',
            dailyLogs: []
        };

        const res = await gsPost({ action: 'saveState', key: 'sales', value: sales });
        const ok = Boolean(res && res.success);
        return {
            success: ok,
            message: ok
                ? `Minggu #${current.weekNumber} ditutup! Modal Rp ${(rollingAllocations.rolledCapital || 0).toLocaleString('id-ID')} diputar ke Minggu #${nextWeekNumber}.`
                : 'Gagal menutup buku mingguan'
        };
    },

    async getOrders(date) {
        if (!isSheetsEnabled()) {
            const url = date ? `/api/orders?date=${encodeURIComponent(date)}` : '/api/orders';
            const res = await fetch(url);
            return res.json();
        }
        return gsGet('getOrders', { date });
    },

    async createOrder(payload) {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return res.json();
        }
        return gsPost({ action: 'createOrder', payload });
    },

    async deleteOrder(id) {
        if (!isSheetsEnabled()) {
            const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
            return res.json();
        }
        return gsPost({ action: 'deleteOrder', id });
    },

    async syncDailyOrders(date) {
        if (!isSheetsEnabled()) {
            const res = await fetch('/api/orders/sync-daily', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date })
            });
            return res.json();
        }

        const targetDate = date || getLocalDateString();
        const { orders } = await this.getOrders(targetDate);
        if (!orders || orders.length === 0) {
            return { success: false, message: `Belum ada orderan booth pada tanggal ${targetDate}` };
        }

        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const dayName = days[new Date(`${targetDate}T12:00:00`).getDay()] || 'Hari';

        let cashRevenue = 0;
        let qrisRevenue = 0;
        let totalPortions = 0;
        const itemMap = {};

        orders.forEach(ord => {
            totalPortions += ord.totalQty || 0;
            if (ord.paymentMethod === 'QRIS') qrisRevenue += ord.totalAmount || 0;
            else cashRevenue += ord.totalAmount || 0;
            (ord.items || []).forEach(it => {
                const key = it.menuId || it.name;
                if (!itemMap[key]) itemMap[key] = { menuId: it.menuId, name: it.name, qty: 0, price: it.price };
                itemMap[key].qty += it.qty || 0;
            });
        });

        const sales = await gsGetState('sales', './data/sales.json');
        const existingLog = ((sales.currentWeek && sales.currentWeek.dailyLogs) || []).find(l => l.date === targetDate) || {};
        const syncedLog = {
            ...existingLog,
            id: existingLog.id || `log-${Date.now()}`,
            date: targetDate,
            dayName,
            totalPortions,
            cashRevenue,
            qrisRevenue,
            totalRevenue: cashRevenue + qrisRevenue,
            dailyExpense: existingLog.dailyExpense || 0,
            notes: existingLog.notes || `Rekap otomatis ${orders.length} orderan booth`,
            itemsSold: Object.values(itemMap)
        };

        await gsPost({ action: 'syncDaily', date: targetDate });
        const result = await this.saveDailyLog(syncedLog);
        return { success: result.success, log: result.log, orderCount: orders.length };
    }
};
