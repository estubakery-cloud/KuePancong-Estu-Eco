import { ConfigModel } from './models/ConfigModel.js';
import { SalesModel } from './models/SalesModel.js';
import { SimulationModel } from './models/SimulationModel.js';

export class AdminModel {
    constructor() {
        this.config = new ConfigModel();
        this.sales = new SalesModel();
        this.simulation = new SimulationModel();
    }

    setInitialData({ config, sales }) {
        if (config) this.config.setData(config);
        if (sales) this.sales.setData(sales);
    }

    getWeeklyRollingAllocation() {
        const stats = this.sales.weeklyStats;
        const rollPct = this.config.settings.weeklyWorkingCapitalAllocation || 0.50;
        const fixPct = this.config.settings.weeklyFixedCostAllocation || 0.10;
        const profitPct = this.config.settings.weeklyProfitAllocation || 0.40;

        const rolledCapital = Math.round(stats.netCash * rollPct);
        const fixedCostSaved = Math.round(stats.netCash * fixPct);
        const netProfit = Math.round(stats.netCash * profitPct);

        return {
            rolledCapital: rolledCapital > 0 ? rolledCapital : 0,
            fixedCostSaved: fixedCostSaved > 0 ? fixedCostSaved : 0,
            netProfit: netProfit > 0 ? netProfit : 0,
            rollPct,
            fixPct,
            profitPct
        };
    }
}

