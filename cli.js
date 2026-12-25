#!/usr/bin/env node

const path = require('path');
const { runStatus, runWeeklyReport, runStop } = require('./lib/cli/runner');
const colors = require('./lib/cli/colors');

const args = process.argv.slice(2);
const command = args[0] || 'start';

let port = 9351;
const portIdx = args.indexOf('--port');
if (portIdx !== -1 && args[portIdx + 1]) {
    port = parseInt(args[portIdx + 1], 10) || 9351;
}

const rootDir = __dirname;

switch (command) {
    case 'status':
        runStatus(rootDir, port);
        break;

    case 'report':
        runWeeklyReport(rootDir);
        break;

    case 'stop':
        runStop(port);
        break;

    case 'start':
    default:
        if (command !== 'start' && !command.startsWith('--')) {
            console.log(colors.yellow(`Perintah "${command}" tidak dikenal.`));
            console.log(colors.cyan('Perintah yang tersedia:'));
            console.log('  node cli.js start [--port 9351]  : Jalankan web admin GUI');
            console.log('  node cli.js stop [--port 9351]   : Hentikan server web admin');
            console.log('  node cli.js report               : Lihat ringkasan modal & omset mingguan di terminal');
            console.log('  node cli.js status               : Cek kelengkapan data & status server');
            process.exit(1);
        }
        // Start server.js
        require('./server');
        break;
}

