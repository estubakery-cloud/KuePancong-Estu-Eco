/**
 * Core business calculation engine for Kue Pancong Estu Eco
 */

function calculateMenuMargin(price, hpp) {
    const profit = price - hpp;
    const marginPct = price > 0 ? (profit / price) * 100 : 0;
    return {
        profit,
        marginPct: Math.round(marginPct * 10) / 10
    };
}

function calculateCapexTotal(capexList = []) {
    return capexList.reduce((acc, item) => acc + (item.cost * (item.qty || 1)), 0);
}

function calculateFixedCostsTotal(fixedCosts = []) {
    const monthlyTotal = fixedCosts.reduce((acc, item) => acc + (item.monthlyCost || 0), 0);
    const weeklyEquivalent = Math.round(monthlyTotal / 4);
    const dailyEquivalent = Math.round(monthlyTotal / 30);
    return {
        monthlyTotal,
        weeklyEquivalent,
        dailyEquivalent
    };
}

function calculateSimulation({ targetPerDay, avgPrice, avgHpp, fixedCostMonthly }) {
    const daysPerMonth = 30;
    const daysPerWeek = 7;
    const portionsPerMonth = targetPerDay * daysPerMonth;
    const portionsPerWeek = targetPerDay * daysPerWeek;

    const marginPerPortion = avgPrice - avgHpp;
    const marginPct = avgPrice > 0 ? (marginPerPortion / avgPrice) * 100 : 0;

    const monthlyRevenue = portionsPerMonth * avgPrice;
    const monthlyCogs = portionsPerMonth * avgHpp;
    const monthlyGrossProfit = monthlyRevenue - monthlyCogs;
    const monthlyNetProfit = monthlyGrossProfit - fixedCostMonthly;

    const weeklyRevenue = portionsPerWeek * avgPrice;
    const weeklyCogs = portionsPerWeek * avgHpp;
    const weeklyGrossProfit = weeklyRevenue - weeklyCogs;
    const weeklyFixedCost = Math.round(fixedCostMonthly / 4);
    const weeklyNetProfit = weeklyGrossProfit - weeklyFixedCost;

    // Break Even Point
    const bepMonthlyPortions = marginPerPortion > 0 ? Math.ceil(fixedCostMonthly / marginPerPortion) : 0;
    const bepDailyPortions = Math.ceil(bepMonthlyPortions / daysPerMonth);
    const bepMonthlyRevenue = bepMonthlyPortions * avgPrice;

    return {
        marginPerPortion,
        marginPct: Math.round(marginPct * 10) / 10,
        portionsPerWeek,
        portionsPerMonth,
        weeklyRevenue,
        weeklyCogs,
        weeklyGrossProfit,
        weeklyFixedCost,
        weeklyNetProfit,
        monthlyRevenue,
        monthlyCogs,
        monthlyGrossProfit,
        monthlyNetProfit,
        bepDailyPortions,
        bepMonthlyPortions,
        bepMonthlyRevenue
    };
}

function calculateWeeklyRolling(currentWeek, config) {
    const logs = currentWeek.dailyLogs || [];
    const totalRevenue = logs.reduce((sum, log) => sum + (log.totalRevenue || 0), 0);
    const cashRevenue = logs.reduce((sum, log) => sum + (log.cashRevenue || 0), 0);
    const qrisRevenue = logs.reduce((sum, log) => sum + (log.qrisRevenue || 0), 0);
    const totalExpenses = logs.reduce((sum, log) => sum + (log.dailyExpense || 0), 0);
    const totalPortions = logs.reduce((sum, log) => sum + (log.totalPortions || 0), 0);

    const netWeeklyCash = totalRevenue - totalExpenses;

    const rollPct = config.settings.weeklyWorkingCapitalAllocation || 0.50;
    const fixPct = config.settings.weeklyFixedCostAllocation || 0.10;
    const profitPct = config.settings.weeklyProfitAllocation || 0.40;

    const rolledCapital = Math.round(netWeeklyCash * rollPct);
    const fixedCostSaved = Math.round(netWeeklyCash * fixPct);
    const netProfitDistributed = Math.round(netWeeklyCash * profitPct);

    return {
        totalRevenue,
        cashRevenue,
        qrisRevenue,
        totalExpenses,
        totalPortions,
        netWeeklyCash,
        allocations: {
            rolledCapital: rolledCapital > 0 ? rolledCapital : 0,
            fixedCostSaved: fixedCostSaved > 0 ? fixedCostSaved : 0,
            netProfitDistributed: netProfitDistributed > 0 ? netProfitDistributed : 0
        }
    };
}

module.exports = {
    calculateMenuMargin,
    calculateCapexTotal,
    calculateFixedCostsTotal,
    calculateSimulation,
    calculateWeeklyRolling
};

