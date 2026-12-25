export class ConfigModel {
    constructor() {
        this.brandName = 'Kue Pancong Estu Eco';
        this.tagline = 'Lumer di Lidah, Pas di Kantong';
        this.settings = {
            targetPortionsPerDay: 40,
            daysActivePerWeek: 7,
            weeklyWorkingCapitalAllocation: 0.50,
            weeklyFixedCostAllocation: 0.10,
            weeklyProfitAllocation: 0.40
        };
        this.menu = [];
        this.capex = [];
        this.fixedCosts = [];
        this.ingredients = [];
    }

    setData(data) {
        if (!data) return;
        this.brandName = data.brandName || this.brandName;
        this.tagline = data.tagline || this.tagline;
        this.settings = { ...this.settings, ...(data.settings || {}) };
        this.menu = data.menu || [];
        this.capex = data.capex || [];
        this.fixedCosts = data.fixedCosts || [];
        this.ingredients = data.ingredients || [];
    }

    updateMenuItem(updatedItem) {
        const idx = this.menu.findIndex(m => m.id === updatedItem.id);
        if (idx !== -1) {
            this.menu[idx] = { ...this.menu[idx], ...updatedItem };
        } else {
            updatedItem.id = updatedItem.id || `menu-${Date.now()}`;
            this.menu.push(updatedItem);
        }
    }

    deleteMenuItem(id) {
        this.menu = this.menu.filter(m => m.id !== id);
    }

    updateCapexItem(item) {
        const idx = this.capex.findIndex(c => c.id === item.id);
        if (idx !== -1) {
            this.capex[idx] = { ...this.capex[idx], ...item };
        } else {
            item.id = item.id || `cap-${Date.now()}`;
            this.capex.push(item);
        }
    }

    deleteCapexItem(id) {
        this.capex = this.capex.filter(c => c.id !== id);
    }

    updateFixedCostItem(item) {
        const idx = this.fixedCosts.findIndex(f => f.id === item.id);
        if (idx !== -1) {
            this.fixedCosts[idx] = { ...this.fixedCosts[idx], ...item };
        } else {
            item.id = item.id || `fix-${Date.now()}`;
            this.fixedCosts.push(item);
        }
    }

    deleteFixedCostItem(id) {
        this.fixedCosts = this.fixedCosts.filter(f => f.id !== id);
    }

    updateIngredientItem(item) {
        const idx = this.ingredients.findIndex(i => i.id === item.id);
        if (idx !== -1) {
            this.ingredients[idx] = { ...this.ingredients[idx], ...item };
        } else {
            item.id = item.id || `ing-${Date.now()}`;
            this.ingredients.push(item);
        }
    }

    deleteIngredientItem(id) {
        this.ingredients = this.ingredients.filter(i => i.id !== id);
    }

    get averagePrice() {
        if (!this.menu.length) return 14000;
        return Math.round(this.menu.reduce((acc, m) => acc + (m.price || 0), 0) / this.menu.length);
    }

    get averageHpp() {
        if (!this.menu.length) return 6500;
        return Math.round(this.menu.reduce((acc, m) => acc + (m.hpp || 0), 0) / this.menu.length);
    }

    get totalCapex() {
        return this.capex.reduce((acc, item) => acc + (item.cost * (item.qty || 1)), 0);
    }

    get totalMonthlyFixedCosts() {
        return this.fixedCosts.reduce((acc, item) => acc + (item.monthlyCost || 0), 0);
    }
}

