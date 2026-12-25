import { apiClient } from '../../../lib/api-client.js';

export class SalesPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        this.view.bindSubmitLog((log) => this.handleSubmitLog(log));
        this.view.bindDeleteLog((id) => this.handleDeleteLog(id));
    }

    async handleSubmitLog(log) {
        try {
            const data = await apiClient.saveDailyLog(log);
            if (data.success) {
                this.model.sales.addOrUpdateDailyLog(data.log);
                this.mediator.showToast(`Penjualan hari ${log.dayName} (${log.date}) berhasil dicatat!`, 'success');
                this.render();
                this.mediator.notify('salesUpdated');
            } else {
                this.mediator.showToast(data.message || 'Gagal menyimpan', 'danger');
            }
        } catch (e) {
            console.error('Error saving sales:', e);
            this.mediator.showToast('Koneksi server gagal', 'danger');
        }
    }

    async handleDeleteLog(id) {
        try {
            const data = await apiClient.deleteDailyLog(id);
            if (data.success) {
                this.model.sales.removeDailyLog(id);
                this.mediator.showToast('Log penjualan dihapus.', 'warning');
                this.render();
                this.mediator.notify('salesUpdated');
            }
        } catch (e) {
            console.error('Error deleting sales log:', e);
        }
    }

    render() {
        const logs = (this.model.sales.currentWeek && this.model.sales.currentWeek.dailyLogs)
            ? this.model.sales.currentWeek.dailyLogs
            : [];
        this.view.render(logs);
    }
}

