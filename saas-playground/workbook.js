'use strict';
// A small uncompressed OOXML workbook. No scripts, external links, macros or formulas.
const workbook = (function () {
  const enc = new TextEncoder();
  function crc32(bytes) {
    let c=0xffffffff;
    for (const byte of bytes) {
      c ^= byte;
      for (let i=0;i<8;i++) c=(c>>>1)^((c&1)?0xedb88320:0);
    }
    return (c^0xffffffff)>>>0;
  }
  function pack(...fields) {
    const buf=new Uint8Array(fields.reduce((n,v)=>n+v[0],0)),view=new DataView(buf.buffer);
    let pos=0;
    for (const [len,v] of fields) {
      if (len===4) view.setUint32(pos,v,true);
      else view.setUint16(pos,v,true);
      pos+=len;
    }
    return buf;
  }
  function zip(parts) {
    const local=[],central=[];
    let offset=0,length=0;
    for (const [key,value] of Object.entries(parts)) {
      const name=enc.encode(key),data=enc.encode(value),crc=crc32(data);
      const fields=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,crc],[4,data.length],[4,data.length],[2,name.length],[2,0]];
      const entry=pack([4,0x04034b50],...fields);
      const index=pack([4,0x02014b50],[2,20],...fields,[2,0],[2,0],[2,0],[4,0],[4,offset]);
      local.push(entry,name,data);central.push(index,name);
      offset+=entry.length+name.length+data.length;
      length+=index.length+name.length;
    }
    const count=Object.keys(parts).length;
    const end=pack([4,0x06054b50],[2,0],[2,0],[2,count],[2,count],[4,length],[4,offset],[2,0]);
    return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  const ns='http://schemas.openxmlformats.org/';
  const kind='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const refs=ns+'officeDocument/2006/relationships';
  const sheet=ns+'spreadsheetml/2006/main';
  const esc=s=>String(s).replace(/_x([0-9a-f]{4})_/gi,'_x005F_x$1_').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function relationship(what,to) {
    return '<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+refs+'/'+what+'" Target="'+to+'"/></Relationships>';
  }
  return function exportBook(report) {
    const rows=[['Invoice','Expected USD','Received USD','Delta USD','Flag'],...report.exceptions.map(r=>[
      r.invoice,r.expected/100,r.received/100,r.delta/100,r.delta>0?'over':'short'
    ])];
    const xml=rows.map((cells,i)=>'<row r="'+(i+1)+'">'+cells.map((cell,j)=>{
      const ref=String.fromCharCode(65+j)+(i+1);
      return '<c r="'+ref+'" '+(typeof cell==='number'?'t="n"><v>'+cell.toFixed(2)+'</v>':
        't="inlineStr"><is><t>'+esc(cell)+'</t></is>')+'</c>';
    }).join('')+'</row>').join('');
    return zip({
      '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+kind+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+kind+'worksheet+xml"/></Types>',
      '_rels/.rels':relationship('officeDocument','xl/workbook.xml'),
      'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+refs+'"><sheets><sheet name="Flags" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':relationship('worksheet','worksheets/sheet1.xml'),
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="5" width="18" customWidth="1"/></cols><sheetData>'+xml+'</sheetData><autoFilter ref="A1:E'+rows.length+'"/></worksheet>'
    });
  };
})();
