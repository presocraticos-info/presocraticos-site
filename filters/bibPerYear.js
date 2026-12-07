const Cite = require('citation-js');
const Autolinker = require('autolinker');
const fs =require('fs');

const emojis = { 
    book: "📚", 
//    chapter: "📖", 
//    "article-journal": "📄" 
};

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

    const selection = input.filter(function(e) {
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
