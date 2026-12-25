const http = require('http');
const path = require('path');
const colors = require('./colors');
const { checkDataFiles } = require('./scanner');
const { calculateWeeklyRolling } = require('../core-logic');
const fs = require('fs');

function runStatus(rootDir, defaultPort = 9351) {
    console.log(colors.cyan(colors.bold('\n🥞 Status Sistem: Kue Pancong Estu Eco')));
    console.log(colors.gray('--------------------------------------------------'));
    const dataStatus = checkDataFiles(rootDir);
    console.log(`Brand Name        : ${colors.bold(dataStatus.brandName || 'Belum diatur')}`);
    console.log(`Config File       : ${dataStatus.configExists ? colors.green('OK (data/config.json)') : colors.red('Hilang')}`);
    console.log(`Menu Items        : ${colors.yellow(dataStatus.menuCount.toString())} varian terdaftar`);
    console.log(`Sales File        : ${dataStatus.salesExists ? colors.green('OK (data/sales.json)') : colors.red('Hilang')}`);
    console.log(`Log Hari Ini      : ${colors.yellow(dataStatus.dailyLogsCount.toString())} hari tercatat di minggu aktif`);
    console.log(`Arsip Mingguan    : ${colors.yellow(dataStatus.historyWeeksCount.toString())} minggu tersimpan`);

    // Check if server is running
    const req = http.request({
        hostname: '127.0.0.1',
        port: defaultPort,
        path: '/api/summary',
        method: 'GET',
        timeout: 1000
    }, (res) => {
        if (res.statusCode === 200) {
            console.log(`Server GUI        : ${colors.green(`ONLINE di http://localhost:${defaultPort}`)}`);
        } else {
            console.log(`Server GUI        : ${colors.yellow(`Merespons kode ${res.statusCode}`)}`);
        }
    });

    req.on('error', () => {
        console.log(`Server GUI        : ${colors.gray('OFFLINE (jalankan "npm start" atau "node cli.js start")')}`);
    });

    req.end();
}

function runWeeklyReport(rootDir) {
    const configPath = path.join(rootDir, 'data', 'config.json');
    const salesPath = path.join(rootDir, 'data', 'sales.json');

    if (!fs.existsSync(configPath) || !fs.existsSync(salesPath)) {
        console.error(colors.red('Error: File config atau sales belum ditemukan.'));
        process.exit(1);
    }

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const sales = JSON.parse(fs.readFileSync(salesPath, 'utf8'));
    const currentWeek = sales.currentWeek;

    const summary = calculateWeeklyRolling(currentWeek, config);

    console.log(colors.cyan(colors.bold(`\n📊 Laporan Modal & Penjualan Bergulir: Minggu #${currentWeek.weekNumber}`)));
    console.log(colors.gray(`Periode: ${currentWeek.startDate} s/d ${currentWeek.endDate}`));
    console.log(colors.gray('=================================================='));
    console.log(`Total Porsi Terjual      : ${colors.bold(summary.totalPortions.toString())} porsi`);
    console.log(`Total Omset Mingguan     : ${colors.green('Rp ' + summary.totalRevenue.toLocaleString('id-ID'))}`);
    console.log(`  - Pembayaran Tunai     : Rp ${summary.cashRevenue.toLocaleString('id-ID')}`);
    console.log(`  - Pembayaran QRIS      : Rp ${summary.qrisRevenue.toLocaleString('id-ID')}`);
    console.log(`Pengeluaran Bahan/Harian : ${colors.red('Rp ' + summary.totalExpenses.toLocaleString('id-ID'))}`);
    console.log(`Sisa Kas Bersih Minggu   : ${colors.bold('Rp ' + summary.netWeeklyCash.toLocaleString('id-ID'))}`);
    console.log(colors.gray('--------------------------------------------------'));
    console.log(colors.yellow(colors.bold('🎯 REKOMENDASI PEMBAGIAN 3 POS KAS BERGULIR:')));
    console.log(`1. 🛒 Modal Belanja Minggu Depan (50%): ${colors.green('Rp ' + summary.allocations.rolledCapital.toLocaleString('id-ID'))}`);
    console.log(`2. 🏢 Tabungan Sewa & Gas (10%)       : ${colors.cyan('Rp ' + summary.allocations.fixedCostSaved.toLocaleString('id-ID'))}`);
    console.log(`3. 💰 Laba Bersih Siap Tarik (40%)    : ${colors.magenta('Rp ' + summary.allocations.netProfitDistributed.toLocaleString('id-ID'))}`);
    console.log(colors.gray('==================================================\n'));
}

function runStop(port = 9351) {
    console.log(colors.yellow(`Mengirim perintah shutdown ke server di port ${port}...`));
    const req = http.request({
        hostname: '127.0.0.1',
        port: port,
        path: '/api/shutdown',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeout: 2000
    }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
            console.log(colors.green('✔ Server berhasil dihentikan.'));
            process.exit(0);
        });
    });

    req.on('error', (err) => {
        console.log(colors.gray(`Tidak ada server aktif di port ${port} atau server sudah nonaktif.`));
        process.exit(0);
    });

    req.write(JSON.stringify({}));
    req.end();
}

module.exports = {
    runStatus,
    runWeeklyReport,
    runStop
};

