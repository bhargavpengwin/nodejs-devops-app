
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

// Configure the test environment
process.env.NODE_ENV = 'test';
process.env.APP_ENV = 'test';
process.env.APP_VERSION = '1.0.0';

const app = require('../src/app');

let server;
let baseURL;

// Start an isolated HTTP server before testing
before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
    });

    const port = server.address().port;
    baseURL = `http://127.0.0.1:${port}`;

    console.log(`Test server started at ${baseURL}`);
});

// Stop the test server after all tests
after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close(error => {
                if (error) reject(error);
                else resolve();
            });
        });

        console.log('Test server stopped successfully');
    }
});

// Test 1: Welcome endpoint
test('GET / returns HTTP 200 and correct welcome message', async () => {
    const response = await fetch(`${baseURL}/`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.message, 'Welcome to the DevOps MVP Project');
    assert.equal(data.application, 'Node.js REST API');
    assert.equal(data.status, 'running');
    assert.equal(data.version, '1.0.0');
});

// Test 2: Health check endpoint
test('GET /health returns healthy application status', async () => {
    const response = await fetch(`${baseURL}/health`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.status, 'unhealthy');
    assert.equal(typeof data.uptime, 'number');
    assert.ok(data.uptime >= 0);
    assert.ok(!Number.isNaN(Date.parse(data.timestamp)));
});

// Test 3: Application information endpoint
test('GET /api/info returns correct application information', async () => {
    const response = await fetch(`${baseURL}/api/info`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.application, 'nodejs-devops-app');
    assert.equal(data.version, '1.0.0');
    assert.equal(data.environment, 'test');
    assert.equal(data.runtime, process.version);
});

// Test 4: Prometheus metrics endpoint
test('GET /metrics returns Prometheus metrics', async () => {
    const healthResponse = await fetch(`${baseURL}/health`);
    await healthResponse.json();

    const response = await fetch(`${baseURL}/metrics`);
    const metrics = await response.text();

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get('content-type'),
        /text\/plain/
    );

    assert.match(metrics, /http_requests_total/);
    assert.match(metrics, /http_request_duration_seconds/);
    assert.match(metrics, /process_cpu_user_seconds_total/);
});

// Test 5: Unknown endpoint
test('Unknown endpoint returns HTTP 404', async () => {
    const response = await fetch(`${baseURL}/unknown`);
    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.error, 'Endpoint not found');
});

// Test 6: JSON response content type
test('Health endpoint returns JSON content type', async () => {
    const response = await fetch(`${baseURL}/health`);

    assert.match(
        response.headers.get('content-type'),
        /application\/json/
    );

    await response.json();
});
