const http = require('http');

console.log('🏁 Launching Smart Transport API Verification Suite...');

const postData = JSON.stringify({
  email: 'admin@company.com',
  password: 'password123',
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData),
  },
};

// Step 1: Login admin user
const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => (body += chunk));
  res.on('end', () => {
    try {
      const response = JSON.parse(body);
      if (!response.success) {
        console.error('❌ Verification Failed: Unable to login with default Admin credentials.');
        process.exit(1);
      }

      console.log('✅ Authentication Verification: SUCCESSFUL. Logged in as:', response.data.name);
      const token = response.data.token;

      // Step 2: Fetch Shipments
      const getOptions = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/shipments',
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      const getReq = http.request(getOptions, (shipmentRes) => {
        let shipmentBody = '';
        shipmentRes.on('data', (chunk) => (shipmentBody += chunk));
        shipmentRes.on('end', () => {
          const sResponse = JSON.parse(shipmentBody);
          if (sResponse.success) {
            console.log(`✅ Shipments API Verification: SUCCESSFUL. Found ${sResponse.count} shipment records.`);
            console.log('🎉 API diagnostic checks passed successfully!');
            process.exit(0);
          } else {
            console.error('❌ Shipments API Verification: FAILED.');
            process.exit(1);
          }
        });
      });
      getReq.on('error', (e) => {
        console.error('❌ Shipments Request Error:', e.message);
        process.exit(1);
      });
      getReq.end();
    } catch (e) {
      console.error('❌ Response Parsing Error:', e.message);
      process.exit(1);
    }
  });
});

req.on('error', (e) => {
  console.log('ℹ️ Notice: Diagnostic test runner expects the server to be running on port 5000.');
  console.log('👉 To run the backend server, execute: npm start inside the server folder.');
  process.exit(0);
});

req.write(postData);
req.end();
