const assert = require('node:assert/strict');
const Excel = require('./extension/exceljs.min.js');
const {scan,plan} = require('./extension/mapping');
const wb = new Excel.Workbook();
const s = wb.addWorksheet('Different');
s.getCell('D18').value = 'ID';
s.getCell('AA18').value = 'Score';
for (const [i,id,v] of [[19,12345678,0],[20,'1000000001',23.5],[21,22222222,1],[22,22222222,2],[23,33333333,101]]) {
  s.getCell('D'+i).value=id;s.getCell('AA'+i).value=v;
}
const students = ['1000000001','12345678','22222222','33333333','44444444'].map(id=>({id,limit:5}));
const d = scan(s,new Set(students.map(r=>r.id)));
assert.equal(d.start,19);assert.equal(d.id,4);
const p = () => plan(d.rows,students,4,27,19,100,false);
assert.deepEqual(p().map(x=>x.reason||x.score),['23.5','0','Duplicate ID','Above maximum','No Excel match']);
students[0].old='9';students[1].blocked='Absent';
assert.deepEqual(p().slice(0,2).map(x=>x.reason),['Already filled','Absent']);
const rounded=(v,old='')=>plan([{n:1,data:new Map([[1,'12345678'],[2,v]])}],
 [{id:'12345678',limit:5,old}],1,2,1,100,false)[0];
for(const [raw,expected] of [['1.005','1.01'],['85.7566666667','85.76'],['85.754','85.75'],['99.995','100.0'],['100.00','100.0'],['0.004','0']]){
 const item=rounded(raw);
 assert.equal(item.reason,'');
 assert.equal(item.score,expected);
}
assert.equal(rounded('100.001').reason,'Above maximum');
assert.equal(rounded('85.755','85.76').reason,'Unchanged');
console.log('Mapping and rounding tests passed');
for (const grades of [false,true]) {
 const student={id:'99000001',status:'Present',canComment:true};
 const check=flag=>plan([{n:1,data:new Map([[1,student.id],[2,grades?'P':'85'],[3,flag]])}],
   [student],1,2,1,100,true,3,grades)[0];
 for (const flag of ['A','a','Abs.','ABS.','abs.','abs','Abs','ABS','AB','ab','Ab','AB.','ab.','Ab.',' aBs. ','Absent']) {
   const item=check(flag);
   assert.deepEqual([item.absent,item.reason,item.nextComment],[true,'','Absent from final exam'],flag);
 }
 for (const flag of ['A+','ABC','ABS..','Not absent','0','']) assert.equal(check(flag).absent,false,flag);
}
console.log('Absence abbreviations passed in both modes');
{
 const sheet = new Excel.Workbook().addWorksheet('Gradesheet');
 const values = ['Pass','FAIL','p','F',' PASS ','Fail','Fail','A','99','P','P','P'];
 const roster = values.map((v,i)=>({id:String(1000000000+i),status:'Present',canComment:true}));
 sheet.addRow(['Report']);
 sheet.addRow(['Student ID','Total','Final marks','Grades']);
 values.forEach((v,i)=>sheet.addRow([roster[i].id,90,[6,10].includes(i)?'aBsEnT':25,v]));
 roster[6].comment='Existing';
 roster[9].old='F';
 roster[10].status=roster[11].status='Pending';
 roster[10].comment='Absent from final exam';
 const ids = new Set(roster.map(r=>r.id));
 for (const label of ['Grades','GRADE','Final Grade']) {
   sheet.getCell('D2').value=label;
   const d=scan(sheet,ids);
   assert.deepEqual([d.id,d.total,d.final,d.grade,d.start],[1,2,3,4,3]);
   const run=overwrite=>plan(d.rows,roster,d.id,d.grade,d.start,100,overwrite,d.final,true);
   const result=run(false);
   assert.deepEqual(result.slice(0,6).map(x=>x.reason||x.score),['P','F','P','F','P','F']);
   assert.deepEqual([result[6].reason,result[6].score,result[6].nextComment],['','','Existing · Absent from final exam']);
   assert.ok(result[7].reason && result[8].reason);
   assert.equal(result[9].reason,'Already filled');
   assert.equal(run(true)[9].reason,'');
   assert.equal(result[10].reason,'Unchanged');
   assert.ok(result[11].reason);
 }
 console.log('Grade and pending tests passed');
}
if(process.argv[2]) wb.xlsx.load(require('fs').readFileSync(process.argv[2])).then(book=>{
 const sheet=book.worksheets[0];
 const roster=[...new Set(sheet.getColumn(2).values.slice(11))].reverse().map(id=>({id,limit:5}));
 const data=scan(sheet,new Set(roster.map(r=>r.id)));
 assert.equal(data.total,9);assert.equal(data.final,8);assert.equal(data.start,11);assert.equal(data.id,2);assert.equal(data.score,42);
 const ready=plan(data.rows,roster,2,10,11,100,false).filter(r=>!r.reason);
 assert.equal(ready.length,39);
 const totals=plan(data.rows,roster.map(r=>({...r,canComment:true,status:'Present'})),2,9,11,100,false,8);
 const entered=totals.filter(r=>!r.absent && !r.reason);
 assert.equal(entered.length,39);
 assert.equal(totals.filter(r=>r.absent && !r.reason).length,3);
 assert.equal(entered.filter(r=>String(sheet.getCell('I'+r.n).result).length>5).length,12);
 assert.ok(entered.every(r=>r.score.length<=5 && /^\d+(\.\d{1,2})?$/.test(r.score)));
 const withStatus=plan(data.rows,roster.map(r=>({...r,canComment:true,status:'Present'})),2,10,11,100,false,8);
 assert.equal(withStatus.filter(r=>r.absent && !r.reason).length,3);
 assert.equal(withStatus.filter(r=>!r.reason).length,42);
 for(const r of ready)assert.equal(sheet.getCell('B'+r.n).value,r.id);
 console.log('Sample workbook passed');
});
const check=(final,extra={})=>plan([{n:3,data:new Map([[1,'12345678'],[2,'0'],[3,final]])}],
 [{id:'12345678',status:'Present',canComment:true,...extra}],1,2,3,100,false,3)[0];
for(const v of ['','0','Not absent','ABC','45']) assert.equal(check(v).absent,false);
assert.equal(check(' AbSeNt ').nextComment,'Absent from final exam');
assert.equal(check('Absent',{status:'Absent',locked:true,comment:'Absent from final exam'}).reason,'Already absent');
assert.equal(check('Absent',{blocked:'On-Hold'}).reason,'On-Hold');
assert.equal(check('Absent',{old:'12'}).reason,'Already filled');
assert.equal(check('Absent',{comment:'Previous'}).nextComment,'Previous · Absent from final exam');
const {pickSheet}=require('./extension/mapping');
const other=wb.addWorksheet('Marks variation');
other.getCell('B7').value='Student_ID #';
other.getCell('E7').value='Final Exam Status';
other.getCell('G7').value='Total Marks / 100';
other.getCell('H7').value='TOTAL';
other.getCell('B10').value='12345678';
const variant=scan(other,new Set());
assert.deepEqual([variant.id,variant.start,variant.final,variant.total],[2,10,5,7]);
assert.equal(pickSheet(wb.worksheets,new Set()),1);
const tabs = new Excel.Workbook();
for (const title of ['Export','FINAL marks','Grade report','Fall_Grade Sheet','Final_Gradesheet']) {
 const tab=tabs.addWorksheet(title);
 tab.getCell('A1').value='ID';
 tab.getCell('A2').value=title==='Final_Gradesheet'?'12345678':'87654321';
}
const selectTab = count=>pickSheet(tabs.worksheets.slice(0,count),new Set(['12345678']));
assert.deepEqual([2,3,4,5].map(selectTab),[1,2,3,4]);
if(process.argv[3]) new Excel.Workbook().xlsx.load(require('fs').readFileSync(process.argv[3])).then(book=>{
 const layout=scan(book.worksheets[0],new Set());
 assert.deepEqual([layout.id,layout.start,layout.final,layout.total],[1,2,18,19]);
 const roster=layout.rows.filter(r=>r.n>=layout.start).map(r=>({id:r.data.get(layout.id),limit:5,canComment:true,status:'Present'}));
 const results=plan(layout.rows,roster,layout.id,layout.total,layout.start,100,false,layout.final);
 assert.equal(results.filter(r=>!r.reason && !r.absent).length,36);
 assert.equal(results.filter(r=>!r.reason && r.absent).length,4);
 console.log('MAT215 detection passed: 36 marks and 4 absences');
});

const formats=require('./extension/formats');
const XLSX=require('./extension/xlsx.full.min');
(async()=>{
 const matrix=[['Fall 2026'],[],['Student ID','Name','Exam Status','Total'],['00123456','Last, First','Present',78.555],['1234567890','Test','Absent','']];
 const source=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(source,XLSX.utils.aoa_to_sheet(matrix),'Grade Sheet');
 for(const ext of ['csv','tsv','txt','xls','xlsx','xlsm','xlsb','ods','semicolon.csv']){
   const content=['csv','tsv','txt','semicolon.csv'].includes(ext)
    ? Buffer.from('\uFEFF'+XLSX.utils.sheet_to_csv(source.Sheets['Grade Sheet'],{FS:ext==='csv'?',':ext==='semicolon.csv'?';':'\t'}))
    : XLSX.write(source,{type:'buffer',bookType:ext});
   const loaded=await formats.read('test.'+ext,content,Excel,XLSX);
   const ids=['00123456','1234567890'];
   const layout=scan(loaded.worksheets[0],new Set(ids));
   assert.deepEqual([layout.id,layout.start,layout.final,layout.total],[1,4,3,4],ext);
   const result=plan(layout.rows,ids.map(id=>({id,status:'Present',canComment:true,limit:5})),1,4,4,100,false,3);
   assert.equal(result[0].score,'78.56');assert.ok(result[1].absent);
   assert.ok(result.every(r=>!r.reason));
   console.log(ext,'passed');
 }
})();
(async()=>{
 const w=new Excel.Workbook(), sh=w.addWorksheet('Grades');
 sh.addRow(['ID','Total','Final']);
 const cases=[
  [{formula:'5-5',result:0},'Present'],
  [{formula:'SUM(10,2.345)',result:12.345},'Present'],
  [{formula:'SUM(1,2)'},'Present'],
  [{formula:'1/0',result:{error:'#DIV/0!'}},'Present'],
  [55,{formula:'"Absent"',result:'Absent'}],
  ['=1+2','Present'],
  [50,{formula:'IF(A1=1,"Present","Absent")'}]
 ];
 const roster=cases.map(([score,status],index)=>{
  const id=String(12345678+index);
  sh.addRow([id,score,status]);
  return {id,limit:5,status:'Present',canComment:true};
 });
 const loaded=await formats.read('grade.xlsx',await w.xlsx.writeBuffer(),Excel,XLSX);
 const layout=scan(loaded.worksheets[0],new Set(roster.map(r=>r.id)));
 const results=plan(layout.rows,roster,1,2,2,100,false,3);
 assert.deepEqual(results.map(r=>r.reason||(r.absent?'Absent':r.score)),['0','12.35','Recalculate and save in Excel','Formula error','Absent','Invalid mark','Final exam: Recalculate and save in Excel']);
 console.log('Formula workbook round-trip passed');
})();
