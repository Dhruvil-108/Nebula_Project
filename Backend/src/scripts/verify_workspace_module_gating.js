const mongoose = require('mongoose');
const path = require('path');
const http = require('http');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const Organization = require('../models/Organization');
const { hashPassword } = require('../utils/password');
const { signAccessToken } = require('../utils/jwt');
const app = require('../app');

async function testGating() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nebula_hub';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for gating test.');

  const testOrgName = 'Test Gating Ltd ' + Date.now();
  const org = await Organization.create({
    name: testOrgName,
    primaryFocus: ['crm', 'expenses', 'inventory'],
    industry: 'Technology',
  });

  const passwordHash = await hashPassword('TestPassword123!');
  const user = await User.create({
    organizationId: org._id,
    fullName: 'Test Super Admin',
    email: `gating_admin_${Date.now()}@test.com`,
    passwordHash,
    role: 'super_admin',
    status: 'active',
  });

  const token = signAccessToken({
    userId: user._id.toString(),
    orgId: org._id.toString(),
    role: user.role,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  console.log(`Test server running on port ${port}`);

  async function request(method, path) {
    return new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            let parsed = null;
            try {
              parsed = JSON.parse(data);
            } catch (e) {
              parsed = data;
            }
            resolve({ status: res.statusCode, body: parsed });
          });
        }
      );
      req.on('error', reject);
      req.end();
    });
  }

  const results = [];

  // Enabled modules (CRM, Expenses, Inventory)
  const crmRes = await request('GET', '/api/v1/crm/leads');
  results.push({
    test: 'CRM (enabled)',
    expectedStatus: 200,
    actualStatus: crmRes.status,
    pass: crmRes.status === 200,
  });

  const expRes = await request('GET', '/api/v1/expenses/claims');
  results.push({
    test: 'Expenses (enabled)',
    expectedStatus: 200,
    actualStatus: expRes.status,
    pass: expRes.status === 200,
  });

  const invRes = await request('GET', '/api/v1/inventory/items');
  results.push({
    test: 'Inventory (enabled)',
    expectedStatus: 200,
    actualStatus: invRes.status,
    pass: invRes.status === 200,
  });

  // Disabled modules (HRMS, Recruitment, Analytics)
  const hrRes = await request('GET', '/api/v1/hr/summary');
  results.push({
    test: 'HRMS (disabled)',
    expectedStatus: 403,
    actualStatus: hrRes.status,
    code: hrRes.body?.code,
    pass: hrRes.status === 403 && hrRes.body?.code === 'MODULE_NOT_ENABLED',
  });

  const recRes = await request('GET', '/api/v1/recruitment/jobs');
  results.push({
    test: 'Recruitment (disabled)',
    expectedStatus: 403,
    actualStatus: recRes.status,
    code: recRes.body?.code,
    pass: recRes.status === 403 && recRes.body?.code === 'MODULE_NOT_ENABLED',
  });

  const anaRes = await request('GET', '/api/v1/analytics/overview');
  results.push({
    test: 'Analytics (disabled)',
    expectedStatus: 403,
    actualStatus: anaRes.status,
    code: anaRes.body?.code,
    pass: anaRes.status === 403 && anaRes.body?.code === 'MODULE_NOT_ENABLED',
  });

  console.table(results);

  // Cleanup
  await User.deleteMany({ organizationId: org._id });
  await Organization.deleteOne({ _id: org._id });
  server.close();
  await mongoose.disconnect();

  const allPassed = results.every((r) => r.pass);
  console.log(allPassed ? 'ALL TESTS PASSED!' : 'SOME TESTS FAILED!');
  process.exit(allPassed ? 0 : 1);
}

testGating().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
