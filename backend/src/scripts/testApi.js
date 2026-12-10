const http = require('http');

http.get('http://localhost:5000/api/public/categories', (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            console.log('Categories API Response:', JSON.stringify(JSON.parse(data), null, 2));
        } catch (_e) {
            console.log('Response was not JSON:', data);
        }
    });
}).on('error', (err) => {
    console.error('API Error:', err.message);
});
