import fs from 'fs';
import path from 'path';

const DIR = './src';
const INDEX_HTML = './index.html';

const replacements = [
    { from: /emerald/g, to: 'primary' },
    { from: /teal/g, to: 'secondary' },
    { from: /cyan/g, to: 'accent' }
];

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    replacements.forEach(({ from, to }) => {
        if (from.test(content)) {
            content = content.replace(from, to);
            changed = true;
        }
    });

    if (changed) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Refactored: ${filePath}`);
    }
}

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walkDir(fullPath);
        } else if (/\.(tsx|ts|html)$/.test(fullPath)) {
            processFile(fullPath);
        }
    });
}

if (fs.existsSync(INDEX_HTML)) processFile(INDEX_HTML);
if (fs.existsSync(DIR)) walkDir(DIR);

console.log('Successfully migrated to semantic theme classes!');