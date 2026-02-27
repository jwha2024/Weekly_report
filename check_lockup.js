const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표/배분표_한라캐스트.xlsx');
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

console.log('=== 확약/의무보유 기간 확인 ===\n');

console.log('19행 (헤더):', data[18]);
console.log('20행 (미확약/확약):', data[19]);
console.log('21행 (기간):', data[20]);

console.log('\n=== 펀드 데이터에서 의무보유기간 확인 ===');
console.log('행 29 (53752):', data[28]);
console.log('  -> 펀드코드:', data[28][0]);
console.log('  -> 펀드명:', data[28][1]);
console.log('  -> 3번 인덱스:', data[28][3]);
console.log('  -> 4번 인덱스:', data[28][4]);

console.log('\n행 30 (54480):', data[29]);
console.log('  -> 3번 인덱스:', data[29][3]);

// 확약 기간이 있는 파일 확인
console.log('\n\n=== 다른 파일에서 확약 확인 ===');
const workbook2 = XLSX.readFile('/mnt/d/Desktop/배분표/배분표_덕양에너젠.xlsx');
const sheetName2 = workbook2.SheetNames[0];
const worksheet2 = workbook2.Sheets[sheetName2];
const data2 = XLSX.utils.sheet_to_json(worksheet2, { header: 1, defval: '' });

console.log('19행:', data2[18]);
console.log('20행:', data2[19]);
console.log('21행:', data2[20]);

console.log('\n행 29:', data2[28]);
console.log('  -> 3번 인덱스:', data2[28][3]);
