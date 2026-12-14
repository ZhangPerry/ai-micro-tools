'use strict';
const $=id=>document.getElementById(id);
let rows,result,isSample;
const money=(c,sign=false)=>(c<0?'−':sign&&c>0?'+':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
function step(n){
  ['one','two','three'].forEach((id,i)=>$(id).hidden=i+1!==n);
  document.querySelectorAll('#steps li').forEach((li,i)=>{
    li.classList.toggle('done',i+1<n);
    li.querySelector('b').innerHTML=i+1<n?'<svg><use href="#tick"/></svg>':String(i+1);
    if(i+1===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  });
  $('feedback').textContent='';
  $('counter').textContent='0'+n+' / 03';
  const mainButton=$(['load','compare','save'][n-1]);
  if(document.activeElement!==document.body)mainButton.focus({preventScroll:true});
  if(n!==1&&innerWidth<931&&mainButton.getBoundingClientRect().bottom>innerHeight-10)$('play').scrollIntoView({block:'center'});
}
function prepare(data,sample){
  const next=Ledger.parse(data);
  rows=next;isSample=sample;
  const r=Ledger.match(next);
  $('loaded').textContent=next.length+(next.length===1?' invoice':' invoices')+' · '+(sample?'Sample data':'Local data');
  $('expected').textContent=money(r.expected);
  $('received').textContent=money(r.received);
  $('tol').value='0';
  step(2);
}
function compare(){
  result=Ledger.match(rows,Number($('tol').value));
  const issues=result.exceptions.length;
  $('outTitle').textContent=issues===0?'All within tolerance':issues+(issues===1?' mismatch':' mismatches');
  const tbl=$('entries');tbl.replaceChildren();
  tbl.closest('table').hidden=!issues;
  for(const r of result.exceptions){
    const row=tbl.insertRow();
    [r.invoice,money(r.expected),money(r.received),money(r.delta,true)].forEach((v,i)=>{
      const td=row.insertCell();td.textContent=v;if(i===3)td.className=r.delta<0?'short':'over';
    });
  }
  const equal=result.net===0;
  $('insight').textContent=(equal?'Net difference is $0. ':'Net difference is '+money(result.net,true)+'. ')+(issues?'Flagged differences total '+money(result.gross)+' in absolute value.':rows.length+' checked. No differences exceed '+money(result.tolerance)+'.');
  $('save').firstChild.textContent=issues?'Export flagged rows ':'Review threshold ';
  $('bookFile').hidden=!result.exceptions.some(r=>/^\d/.test(r.invoice));
  if(!$('bookFile').hidden){
    $('save').firstChild.textContent='Export CSV ';
    $('insight').textContent+=' For IDs starting with a digit, use Excel export to preserve leading zeros.';
  }
  step(3);
}
$('load').onclick=()=>prepare(Ledger.sample,true);
$('compare').onclick=compare;
$('reset').onclick=()=>{rows=result=null;$('source').value='';$('upload').value='';$('entries').replaceChildren();for(const id of ['expected','received','loaded','insight','outTitle'])$(id).textContent='';step(1)};
$('back').onclick=()=>step(2);
function exportRows(asWorkbook){
  if(!result.exceptions.length){step(2);return}
  const link=document.createElement('a');
  const url=URL.createObjectURL(asWorkbook?workbook(result):new Blob([Ledger.csv(result)],{type:'text/csv;charset=utf-8'}));
  link.href=url;link.download=(isSample?'PerryZ-sample-exceptions':'PerryZ-exceptions')+(asWorkbook?'.xlsx':'.csv');link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  $('feedback').textContent=(asWorkbook?'Excel':'CSV')+' prepared · '+result.exceptions.length+(result.exceptions.length===1?' flagged invoice.':' flagged invoices.');
}
$('save').onclick=()=>exportRows(false);
$('bookFile').onclick=()=>exportRows(true);
$('explain').onclick=()=>$('how').showModal();
$('custom').onclick=()=>{
 $('error').textContent='';$('source').value=Ledger.sample;$('pasteBox').showModal();
};
$('sample').onclick=()=>{$('source').value=Ledger.sample;$('error').textContent=''};
$('choose').onclick=()=>{$('upload').value='';$('upload').click()};
$('upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 if(file.size>100000||!file.name.toLowerCase().endsWith('.csv')){
  $('source').value='';$('error').textContent='Choose a .csv file up to 100 KB.';return;
 }
 try{$('source').value=await file.text();$('error').textContent=''}catch{$('error').textContent='Could not read this file. Paste its contents instead.'}
};
$('apply').onclick=()=>{
 try{const s=$('source').value;Ledger.parse(s);$('pasteBox').close();prepare(s,s===Ledger.sample);$('compare').focus({preventScroll:true})}
 catch(e){$('error').textContent=e.message}
};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
