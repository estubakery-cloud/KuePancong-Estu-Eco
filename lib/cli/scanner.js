const fs = require('fs');
const path = require('path');

function checkDataFiles(rootDir) {
    const configPath = path.join(rootDir, 'data', 'config.json');
    const salesPath = path.join(rootDir, 'data', 'sales.json');

    const status = {
        configExists: fs.existsSync(configPath),
        salesExists: fs.existsSync(salesPath),
        menuCount: 0,
        dailyLogsCount: 0,
        historyWeeksCount: 0
    };

    if (status.configExists) {
        try {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            status.menuCount = config.menu ? config.menu.length : 0;
            status.brandName = config.brandName;
        } catch (e) {
            status.configError = e.message;
        }
    }

    if (status.salesExists) {
        try {
            const sales = JSON.parse(fs.readFileSync(salesPath, 'utf8'));
            status.dailyLogsCount = (sales.currentWeek && sales.currentWeek.dailyLogs) ? sales.currentWeek.dailyLogs.length : 0;
            status.historyWeeksCount = sales.historyWeeks ? sales.historyWeeks.length : 0;
        } catch (e) {
            status.salesError = e.message;
        }
    }

    return status;
}

module.exports = {
    checkDataFiles
};

