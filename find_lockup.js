const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const folderPath = '/mnt/d/Desktop/배분표';
const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.xlsx') && !f.startsWith('~$'));

console.log('=== 확약 기간이 있는 파일 찾기 ===\n');

files.forEach(file => {
    try {
        const workbook = XLSX.readFile(path.join(folderPath, file));
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        // 펀드 데이터에서 확약이 있는지 확인
        let hasConfirmed = false;
        for (let i = 25; i < Math.min(data.length, 100); i++) {
            const row = data[i];
            if (row && (row[0] === 53404 || row[0] === 53752 || row[0] === 54480 || row[0] === 54391)) {
                if (row[3] && row[3] !== '미확약' && row[3] !== '') {
                    hasConfirmed = true;
                    console.log(`\n파일: ${file}`);
                    console.log('21행 (기간 정보):', data[20]);
                    console.log(`펀드 데이터 (행 ${i+1}):`, row);
                    console.log('  -> 펀드코드:', row[0]);
                    console.log('  -> 3번 인덱스:', row[3]);
                    break;
                }
            }
        }
    } catch (error) {
        // 무시
    }
});
