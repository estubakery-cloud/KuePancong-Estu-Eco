export class MenuPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        this.view.bindSaveMenu((item) => this.handleSaveMenu(item));
        this.view.bindTableActions(
            (id) => this.handleEditMenu(id),
            (id) => this.handleDeleteMenu(id)
        );
    }

    async handleSaveMenu(item) {
        this.model.config.updateMenuItem(item);
        await this.mediator.persistConfig();
        this.mediator.showToast(`Menu "${item.name}" berhasil disimpan!`, 'success');
        this.render();
        this.mediator.notify('menuUpdated');
    }

    handleEditMenu(id) {
        const item = this.model.config.menu.find(m => m.id === id);
        if (item) {
            this.view.openModal(item);
        }
    }

    async handleDeleteMenu(id) {
        const item = this.model.config.menu.find(m => m.id === id);
        if (item && confirm(`Hapus menu "${item.name}"?`)) {
            this.model.config.deleteMenuItem(id);
            await this.mediator.persistConfig();
            this.mediator.showToast(`Menu berhasil dihapus.`, 'warning');
            this.render();
            this.mediator.notify('menuUpdated');
        }
    }

    render() {
        const menuList = this.model.config.menu;
        const avgPrice = this.model.config.averagePrice;
        const avgHpp = this.model.config.averageHpp;
        this.view.render(menuList, avgPrice, avgHpp);
    }
}

