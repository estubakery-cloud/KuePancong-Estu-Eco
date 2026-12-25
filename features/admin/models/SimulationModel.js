export class SimulationModel {
    constructor() {
        this.targetDailyPortions = 40;
        this.overrideAvgPrice = null;
        this.overrideAvgHpp = null;
        this.overrideFixedCost = null;
    }

    setParams({ targetDailyPortions, avgPrice, avgHpp, fixedCost }) {
        if (targetDailyPortions !== undefined) this.targetDailyPortions = Number(targetDailyPortions);
        if (avgPrice !== undefined) this.overrideAvgPrice = Number(avgPrice);
        if (avgHpp !== undefined) this.overrideAvgHpp = Number(avgHpp);
        if (fixedCost !== undefined) this.overrideFixedCost = Number(fixedCost);
    }

    calculate(defaultPrice, defaultHpp, defaultFixedMonthly, totalCapex) {
        const price = this.overrideAvgPrice !== null ? this.overrideAvgPrice : defaultPrice;
        const hpp = this.overrideAvgHpp !== null ? this.overrideAvgHpp : defaultHpp;
        const fixedMonthly = this.overrideFixedCost !== null ? this.overrideFixedCost : defaultFixedMonthly;
        const dailyPortions = this.targetDailyPortions;

        const marginPerPortion = price - hpp;
        const marginPct = price > 0 ? (marginPerPortion / price) * 100 : 0;

        // Weekly (7 days)
        const weeklyPortions = dailyPortions * 7;
        const weeklyRevenue = weeklyPortions * price;
        const weeklyHpp = weeklyPortions * hpp;
        const weeklyGross = weeklyRevenue - weeklyHpp;
        const weeklyFixed = Math.round(fixedMonthly / 4);
        const weeklyNet = weeklyGross - weeklyFixed;

        // Monthly (30 days)
        const monthlyPortions = dailyPortions * 30;
        const monthlyRevenue = monthlyPortions * price;
        const monthlyHpp = monthlyPortions * hpp;
        const monthlyGross = monthlyRevenue - monthlyHpp;
        const monthlyNet = monthlyGross - fixedMonthly;

        // BEP Logic (Handling 0 fixed cost or negative margins)
        let bepMonthlyPortions = 0;
        let bepDailyPortions = 0;
        let bepMonthlyRevenue = 0;

        if (fixedMonthly === 0) {
            bepMonthlyPortions = 0;
            bepDailyPortions = 0;
            bepMonthlyRevenue = 0;
        } else if (marginPerPortion > 0) {
            bepMonthlyPortions = Math.ceil(fixedMonthly / marginPerPortion);
            bepDailyPortions = Math.ceil(bepMonthlyPortions / 30);
            bepMonthlyRevenue = bepMonthlyPortions * price;
        } else {
            // Margin is negative or zero, BEP cannot be reached
            bepMonthlyPortions = -1;
            bepDailyPortions = -1;
            bepMonthlyRevenue = -1;
        }

        // Payback Period (in months)
        let paybackMonths = '∞';
        if (totalCapex === 0) {
            paybackMonths = monthlyNet >= 0 ? '0.0 (Tanpa Modal Alat)' : '∞';
        } else if (monthlyNet > 0) {
            paybackMonths = (totalCapex / monthlyNet).toFixed(1);
        }

        return {
            price,
            hpp,
            marginPerPortion,
            marginPct: Math.round(marginPct * 10) / 10,
            dailyPortions,
            weeklyPortions,
            weeklyRevenue,
            weeklyHpp,
            weeklyGross,
            weeklyFixed,
            weeklyNet,
            monthlyPortions,
            monthlyRevenue,
            monthlyHpp,
            monthlyGross,
            monthlyNet,
            bepDailyPortions,
            bepMonthlyPortions,
            bepMonthlyRevenue,
            paybackMonths
        };
    }
}

