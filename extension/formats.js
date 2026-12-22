const MarksFormats = (() => {
  const supports = name => /\.(xlsx|xls|xlsm|xlsb|ods|csv|tsv|txt)$/i.test(name);

  async function read(name, buffer, Excel, XLSX) {
    if (!supports(name)) throw Error('Unsupported file');
    const book = new Excel.Workbook();
    if (/\.xlsx$/i.test(name)) return book.xlsx.load(buffer);
    const text = /\.(csv|tsv|txt)$/i.test(name);
    let input = new Uint8Array(buffer);
    if (text) {
      const encoding = input[0]===255 && input[1]===254 ? 'utf-16le' :
        input[0]===254 && input[1]===255 ? 'utf-16be' : 'utf-8';
      input = new TextDecoder(encoding,{fatal:true}).decode(input);
    }
    // Preserve text IDs. Read cached spreadsheet values only, never execute formulas or macros.
    const parsed = XLSX.read(input, {
      type:text?'string':'array', raw:true, cellFormula:false, cellHTML:false,
      ...(/\.tsv$/i.test(name) ? {FS:'\t'} : {})
    });
    for (const title of parsed.SheetNames) {
      const sheet = book.addWorksheet(title);
      const source = parsed.Sheets[title];
      for (const key of Object.keys(source)) {
        if (key.startsWith('!')) continue;
        const cell = source[key];
        if (cell.t==='e' || cell.v==null || cell.v==='') continue;
        const {r,c} = XLSX.utils.decode_cell(key);
        sheet.getCell(r+1,c+1).value = cell.v;
      }
    }
    return book;
  }
  return {supports,read};
})();
if (typeof module !== 'undefined') module.exports = MarksFormats;
