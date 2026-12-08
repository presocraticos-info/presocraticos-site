fs = require('fs');
path = require('path');

module.exports = async function (bibliofile, field = "mtime") {
        if (!bibliofile) return null;

        // Ajuste o caminho base se o seu diretório input não for a raiz do projeto
        const fullPath = path.join(process.cwd(), "content/bib", bibliofile);
        if (!fs.existsSync(fullPath)) return null;

        const stats = fs.statSync(fullPath);
        return stats[field]; // "mtime" (última modificação) ou "birthtime" (criação)
};

