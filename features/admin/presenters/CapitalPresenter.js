export class CapitalPresenter {
    constructor(model, view, mediator) {
        this.model = model;
        this.view = view;
        this.mediator = mediator;

        // Capex actions
        this.view.bindCapexActions(
            (item) => this.handleSaveCapex(item),
            (id) => this.handleEditCapex(id),
            (id) => this.handleDeleteCapex(id)
        );

        // Fixed cost actions
        this.view.bindFixedActions(
            (item) => this.handleSaveFixed(item),
            (id) => this.handleEditFixed(id),
            (id) => this.handleDeleteFixed(id)
        );

        // Raw Ingredients actions
        this.view.bindIngActions(
            (item) => this.handleSaveIng(item),
            (id) => this.handleEditIng(id),
            (id) => this.handleDeleteIng(id)
        );
    }

    // CAPEX Handlers
    async handleSaveCapex(item) {
        this.model.config.updateCapexItem(item);
        await this.mediator.persistConfig();
        this.mediator.showToast(`Item modal "${item.name}" berhasil disimpan.`, 'success');
        this.render();
        this.mediator.notify('capitalUpdated');
    }

    handleEditCapex(id) {
        const item = this.model.config.capex.find(c => c.id === id);
        if (item) {
            this.view.openCapexModal(item);
        }
    }

    async handleDeleteCapex(id) {
        const item = this.model.config.capex.find(c => c.id === id);
        if (item && confirm(`Hapus item modal "${item.name}"?`)) {
            this.model.config.deleteCapexItem(id);
            await this.mediator.persistConfig();
            this.mediator.showToast('Item modal berhasil dihapus.', 'warning');
            this.render();
            this.mediator.notify('capitalUpdated');
        }
    }

    // Fixed Costs Handlers
    async handleSaveFixed(item) {
        this.model.config.updateFixedCostItem(item);
        await this.mediator.persistConfig();
        this.mediator.showToast(`Biaya tetap "${item.name}" berhasil disimpan.`, 'success');
        this.render();
        this.mediator.notify('capitalUpdated');
    }

    handleEditFixed(id) {
        const item = this.model.config.fixedCosts.find(f => f.id === id);
        if (item) {
            this.view.openFixedModal(item);
        }
    }

    async handleDeleteFixed(id) {
        const item = this.model.config.fixedCosts.find(f => f.id === id);
        if (item && confirm(`Hapus biaya tetap "${item.name}"?`)) {
            this.model.config.deleteFixedCostItem(id);
            await this.mediator.persistConfig();
            this.mediator.showToast('Biaya tetap berhasil dihapus.', 'warning');
            this.render();
            this.mediator.notify('capitalUpdated');
        }
    }

    // Raw Ingredients Handlers
    async handleSaveIng(item) {
        this.model.config.updateIngredientItem(item);
        await this.mediator.persistConfig();
        this.mediator.showToast(`Bahan baku "${item.name}" berhasil disimpan.`, 'success');
        this.render();
        this.mediator.notify('capitalUpdated');
    }

    handleEditIng(id) {
        const item = this.model.config.ingredients.find(i => i.id === id);
        if (item) {
            this.view.openIngModal(item);
        }
    }

    async handleDeleteIng(id) {
        const item = this.model.config.ingredients.find(i => i.id === id);
        if (item && confirm(`Hapus bahan baku "${item.name}"?`)) {
            this.model.config.deleteIngredientItem(id);
            await this.mediator.persistConfig();
            this.mediator.showToast('Bahan baku berhasil dihapus.', 'warning');
            this.render();
            this.mediator.notify('capitalUpdated');
        }
    }

    render() {
        const capex = this.model.config.capex;
        const fixed = this.model.config.fixedCosts;
        const ing = this.model.config.ingredients;
        this.view.render(capex, fixed, ing);
    }
}
