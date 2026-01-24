const pdf = require('pdf-parse');
console.log('Type of pdf:', typeof pdf);
console.log('pdf export:', pdf);
try {
    const fs = require('fs');
    const buffer = Buffer.from('test');
    pdf(buffer).then(data => console.log('Success')).catch(e => console.log('Error calling pdf():', e.message));
} catch (e) {
    console.log('Crash calling pdf():', e.message);
}
