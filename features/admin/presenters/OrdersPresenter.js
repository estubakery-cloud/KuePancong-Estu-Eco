import { apiClient } from '../../../lib/api-client.js';

export class OrdersPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        this.view.bindDateChange((date) => this.loadOrders(date));
        this.view.bindSyncDaily((date) => this.handleSyncDaily(date));
        this.view.bindDeleteOrder((id) => this.handleDeleteOrder(id));
    }

    async loadOrders(date = this.view.getSelectedDate()) {
        try {
            const data = await apiClient.getOrders(date);
            this.view.render(data.orders || []);
        } catch (e) {
            console.error('Error loading booth orders:', e);
            this.mediator.showToast('Gagal memuat orderan booth', 'danger');
        }
    }

    async handleSyncDaily(date) {
        try {
            const data = await apiClient.syncDailyOrders(date);
            if (data.success) {
                this.model.sales.addOrUpdateDailyLog(data.log);
                this.mediator.showToast(`Berhasil sinkronkan ${data.orderCount} orderan ke Log Harian!`, 'success');
                this.mediator.salesPresenter.render();
                this.mediator.notify('salesUpdated');
            } else {
                this.mediator.showToast(data.message || 'Gagal sinkronisasi', 'warning');
            }
        } catch (e) {
            console.error('Error syncing daily orders:', e);
            this.mediator.showToast('Koneksi server gagal', 'danger');
        }
    }

    async handleDeleteOrder(id) {
        try {
            const data = await apiClient.deleteOrder(id);
            if (data.success) {
                this.mediator.showToast('Orderan booth dihapus.', 'warning');
                await this.loadOrders();
            }
        } catch (e) {
            console.error('Error deleting order:', e);
        }
    }

    render() {
        this.loadOrders();
    }
}

