export class SalesModel {
    constructor() {
        this.currentWeek = {
            weekNumber: 1,
            startDate: '',
            endDate: '',
            initialWorkingCapital: 1800000,
            status: 'active',
            dailyLogs: []
        };
        this.historyWeeks = [];
    }

    setData(data) {
        if (!data) return;
        this.currentWeek = data.currentWeek || this.currentWeek;
        this.historyWeeks = data.historyWeeks || [];
    }

    addOrUpdateDailyLog(log) {
        if (!this.currentWeek.dailyLogs) {
            this.currentWeek.dailyLogs = [];
        }
        const idx = this.currentWeek.dailyLogs.findIndex(l => l.id === log.id || l.date === log.date);
        if (idx !== -1) {
            this.currentWeek.dailyLogs[idx] = { ...this.currentWeek.dailyLogs[idx], ...log };
        } else {
            log.id = log.id || `log-${Date.now()}`;
            this.currentWeek.dailyLogs.push(log);
        }
    }

    removeDailyLog(id) {
        if (this.currentWeek && this.currentWeek.dailyLogs) {
            this.currentWeek.dailyLogs = this.currentWeek.dailyLogs.filter(l => l.id !== id);
        }
    }

    get weeklyStats() {
        const logs = (this.currentWeek && this.currentWeek.dailyLogs) ? this.currentWeek.dailyLogs : [];
        const totalRevenue = logs.reduce((sum, l) => sum + (l.totalRevenue || 0), 0);
        const cashRevenue = logs.reduce((sum, l) => sum + (l.cashRevenue || 0), 0);
        const qrisRevenue = logs.reduce((sum, l) => sum + (l.qrisRevenue || 0), 0);
        const totalExpenses = logs.reduce((sum, l) => sum + (l.dailyExpense || 0), 0);
        const totalPortions = logs.reduce((sum, l) => sum + (l.totalPortions || 0), 0);
        const netCash = totalRevenue - totalExpenses;

        return {
            totalRevenue,
            cashRevenue,
            qrisRevenue,
            totalExpenses,
            totalPortions,
            netCash,
            activeDaysCount: logs.length
        };
    }
}

