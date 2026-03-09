const fs = require('fs');
const path = require('path');
const ignoreDirs = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.svelte-kit']);
function walk(dir) {
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat && stat.isDirectory()) {
            if (!ignoreDirs.has(file)) walk(filePath);
        } else {
            if (filePath.endsWith('.png') || filePath.endsWith('.ico') || filePath.endsWith('.jpg') || filePath.endsWith('.db') || filePath.endsWith('.wasm')) return;
            try {
                const content = fs.readFileSync(filePath, 'utf8');
                if (/wisely/i.test(content)) {
                    let newContent = content
                        .replace(/Wisely/g, 'Wisely')
                        .replace(/wisely/g, 'wisely')
                        .replace(/WISELY/g, 'WISELY');
                    if (content !== newContent) {
                        fs.writeFileSync(filePath, newContent, 'utf8');
                        console.log('Updated: ' + filePath);
                    }
                }
            } catch (e) { }
        }
    });
}
walk('.');
