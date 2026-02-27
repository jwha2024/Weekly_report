const XLSX = require('xlsx');

const workbook = XLSX.readFile('/mnt/d/Desktop/배분표_덕양에너젠.xlsx');

workbook.SheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

    console.log('수요예측 관련 행 찾기:');
    data.forEach((row, idx) => {
        const rowStr = JSON.stringify(row);
        if (rowStr.includes('수요') || rowStr.includes('예측') || rowStr.includes('청약')) {
            console.log(idx + 1 + ':', row);
        }
    });
});
