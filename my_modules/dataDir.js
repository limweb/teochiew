'use strict';

// .env next to the binary (or in cwd) can pin TEO_DATA_DIR to any folder.
const fs = require('fs');
const path = require('path');

const envFile = [path.dirname(process.execPath), process.cwd()]
    .map(d => path.join(d, '.env'))
    .find(fs.existsSync);
if (envFile) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/);
        if (m && !(m[1] in process.env)) {
            process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
        }
    }
}

// priority: TEO_DATA_DIR > data/ next to the running binary > repo's data/
const besideExe = path.join(path.dirname(process.execPath), 'data');
const repoDir = path.join(__dirname, '..', 'data');
module.exports = (process.env.TEO_DATA_DIR && fs.existsSync(process.env.TEO_DATA_DIR))
    ? process.env.TEO_DATA_DIR
    : (fs.existsSync(besideExe) ? besideExe : repoDir);
