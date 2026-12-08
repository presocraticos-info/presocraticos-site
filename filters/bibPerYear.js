const Cite = require('citation-js');
const Autolinker = require('autolinker');
const fs =require('fs');

const emojis = { 
    book: "📚", 
//    chapter: "📖", 
//    "article-journal": "📄" 
};

function getFirstAuthor(entry) {
    const author = entry.author?.[0];
    if (!author) return '';
    return (author.family || author.literal || '').toLowerCase();
}

function getYear(entry) {
    // In CSL-JSON, the year is stored at issued['date-parts'][0][0]
    const year = entry.issued?.['date-parts']?.[0]?.[0];
    return Number(year) || 0; // entries without a year go to the end
}


/**
 * Load BibTeX references as objects
 *
 * @param {*} file BibTeX file
 * @returns
 */
module.exports = async function(file, minyear, maxyear) {

    let relativeFilePath = `.${file}`;
    let content = fs.readFileSync(relativeFilePath, 'utf8', function(err, cont) {
        if (err) {
            throw new Error(err);
        }
        return cont;
    });

    let bibtexCounter = 1;

    // Parse bibtex string
    const input = await Cite.inputAsync(content);

    input.forEach(e => e.id = String(bibtexCounter++));

    sortedInput = input.sort((a, b) => {
        // 1. Primary sort: author (A -> Z)
        const authorComparison = getFirstAuthor(a).localeCompare(getFirstAuthor(b));
        if (authorComparison !== 0) {
            return authorComparison;
        }

        // 2. Secondary sort: year (newest -> oldest)
        return getYear(b) - getYear(a);
    });

    const selection = sortedInput.filter(function(e) {
        if (!('issued' in e && 'date-parts' in e.issued)) {
            throw new Error(`${e.title || 'Item sem título'} não possui data.`);
        }
        let y = e.issued['date-parts'][0][0];
        return (maxyear === undefined && y >= minyear) || (maxyear !== undefined && y >= minyear && y <= maxyear);
    });

    const itemsHtml = selection.map(item => {
        const singleCite = new Cite(item);
        let htmlBib = singleCite.format('bibliography', {
            format: 'html',
            template: 'apa',
            lang: 'pt-BR' // Se 'pt-BR' falhar no legado, volte para 'pt' ou 'en-US'
        });

        htmlBib = Autolinker.link(htmlBib, {
            newWindow: true,
            email: false,
            phone: false,
            stripPrefix: false,
            stripTrailingSlash: false,
            className: "no-underline",
            replaceFn: function(match) {
                const tag = match.buildTag();
                tag.setInnerHtml("↗️");
                return tag;
            }
        });

        const emoji = emojis[item.type] ?? "";

        const html = `
            <div class="relative">
              ${emoji ? `<span class="absolute top-0 select-none" style="left: -2rem;">${emoji}</span>` : ""}
              <div>${htmlBib}</div>
            </div>
`;


        return html;
    });

    return itemsHtml.join('\n');
};
