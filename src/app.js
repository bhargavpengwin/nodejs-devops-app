const express = require('express');
const client = require('prom-client');

const app = express();

const PORT = process.env.PORT || 3000;
const APP_ENV = process.env.APP_ENV || 'development';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';

// Middleware
app.use(express.json());

// Prometheus metrics registry
const register = new client.Registry();

client.collectDefaultMetrics({
    register
});

// HTTP request counter
const httpRequests = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register]
});

// HTTP request duration
const httpDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    registers: [register]
});

// Monitoring middleware
app.use((req, res, next) => {
    const end = httpDuration.startTimer();

    res.on('finish', () => {
        const labels = {
            method: req.method,
            route: req.route?.path || 'unmatched',
            status_code: String(res.statusCode)
        };

        httpRequests.inc(labels);
        end(labels);
    });

    next();
});

// Welcome endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to the DevOps MVP Project',
        application: 'Node.js REST API',
        status: 'running',
        version: APP_VERSION
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

// Application information endpoint
app.get('/api/info', (req, res) => {
    res.json({
        application: 'nodejs-devops-app',
        version: APP_VERSION,
        environment: APP_ENV,
        runtime: process.version
    });
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
    try {
        res.set('Content-Type', register.contentType);
        res.end(await register.metrics());
    } catch (error) {
        res.status(500).end('Unable to collect metrics');
    }
});

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found'
    });
});

// Start application
const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Application running on port ${PORT}`);
    console.log(`Environment: ${APP_ENV}`);
    console.log(`Version: ${APP_VERSION}`);
});

// Graceful shutdown
function shutdown(signal) {
    console.log(`${signal} received. Shutting down...`);

    server.close(() => {
        console.log('Application stopped successfully');
        process.exit(0);
    });

    setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

