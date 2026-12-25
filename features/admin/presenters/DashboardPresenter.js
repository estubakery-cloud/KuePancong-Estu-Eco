import { apiClient } from '../../../lib/api-client.js';

export class DashboardPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        this.view.bindCloseWeek(() => this.handleCloseWeek());
    }

    async handleCloseWeek() {
        try {
            const rollingAllocation = this.model.getWeeklyRollingAllocation();
            const data = await apiClient.closeWeek(rollingAllocation);
            if (data.success) {
                this.mediator.showToast(data.message, 'success');
                await this.mediator.refreshData();
            } else {
                this.mediator.showToast(data.message || 'Gagal menutup minggu', 'danger');
            }
        } catch (e) {
            console.error('Error closing week:', e);
            this.mediator.showToast('Koneksi server gagal', 'danger');
        }
    }

    render() {
        const currentWeek = this.model.sales.currentWeek;
        const weeklyStats = this.model.sales.weeklyStats;
        const rollingAllocation = this.model.getWeeklyRollingAllocation();
        const historyWeeks = this.model.sales.historyWeeks;
        const targetPerDay = this.model.config.settings.targetPortionsPerDay;

        this.view.render({
            currentWeek,
            weeklyStats,
            rollingAllocation,
            historyWeeks,
            targetPerDay
        });
    }
}

