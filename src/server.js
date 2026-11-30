const app = require('./app');

const PORT = process.env.PORT || 3000;
const APP_ENV = process.env.APP_ENV || 'development';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';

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

// Handle termination signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

