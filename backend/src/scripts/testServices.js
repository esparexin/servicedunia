const http = require('http');

http.get('http://localhost:5000/api/public/services', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            console.log('Services API Response Status:', json.status);
            console.log('Services Count:', json.data ? json.data.length : 0);
        } catch (_e) {
            console.log('Response was not JSON:', data);
        }
    });
}).on('error', (err) => {
    console.error('API Error:', err.message);
});
