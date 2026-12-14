'use strict';
const Ledger = (() => {
  const sample = [
    'invoice,expected,received',
    'INV-1041,1200.00,1200.00',
    'INV-1042,980.00,740.00',
    'INV-1043,1640.00,1640.00',
    'INV-1044,2100.00,2100.00',
    'INV-1045,1320.00,1560.00',
    'INV-1046,2250.00,2250.00',
    'INV-1047,1950.00,1950.00',
    'INV-1048,1400.00,1400.00'
  ].join('\n');

  function fields(s, line) {
    const result = [];
    let i = 0;
    while (i < s.length) {
      const m = s.slice(i).match(/^\s*(?:"((?:[^"]|"")*)"|([^",]*?))\s*(,|$)/);
      if (!m) throw Error('Check quotes on line ' + line + '.');
      result.push((m[1] ?? m[2]).replace(/""/g,'"').trim());
      i += m[0].length;
      if (!m[3]) break;
      if (i === s.length) result.push('');
    }
    if (result.length !== 3) throw Error('Line ' + line + ' needs three fields.');
    return result;
  }
  function cents(s, line) {
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(s))
      throw Error('Line ' + line + ' needs positive amounts or zero, with up to two decimal places.');
    const [a,b=''] = s.split('.');
    return Number(a)*100 + Number(b.padEnd(2,'0'));
  }
  function parse(raw) {
    if (raw.length > 100000) throw Error('Keep the file below 100,000 characters.');
    const rows = raw.replace(/^\uFEFF/,'').trim().split(/\r\n?|\n/);
    if (fields(rows.shift() || '',1).join(',').toLowerCase() !== 'invoice,expected,received')
      throw Error('Use the header invoice,expected,received.');
    if (!rows.length || rows.length > 1000) throw Error('Include 1 to 1,000 invoice rows.');
    const ids = new Set();
    return rows.map((row,i) => {
      const [invoice,x,y] = fields(row,i+2);
      if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,31}$/.test(invoice))
        throw Error('Line ' + (i+2) + ' needs an ID such as INV-101. Use letters, digits, dots, underscores or hyphens.');
      if (ids.has(invoice)) throw Error('Duplicate ID on line ' + (i+2) + '. Use one row per invoice.');
      ids.add(invoice);
      return {invoice,expected:cents(x,i+2),received:cents(y,i+2)};
    });
  }
  function match(rows,tolerance=0) {
    const exceptions = [];
    let expected=0,received=0,gross=0;
    for (const r of rows) {
      expected+=r.expected; received+=r.received;
      const delta=r.received-r.expected;
      if (Math.abs(delta)>tolerance) {
        gross+=Math.abs(delta);
        exceptions.push({...r,delta});
      }
    }
    return {expected,received,net:received-expected,gross,exceptions,count:rows.length,tolerance};
  }
  function csv(r) {
    return ['invoice,expected,received,delta,flag', ...r.exceptions.map(x=>
      [x.invoice,...[x.expected,x.received,x.delta].map(n=>(n/100).toFixed(2)),x.delta>0?'over':'short'].join(',')
    )].join('\r\n')+'\r\n';
  }
  return {sample,parse,match,csv};
})();
if (typeof module!=='undefined') module.exports=Ledger;
