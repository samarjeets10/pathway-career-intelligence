require('dotenv').config();

const app = require('./src/app');
const connectDB = require('./src/config/database');

const PORT = process.env.SERVER_PORT || 8000;

async function startServer() {
    try {

        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`Server is running on Port : ${PORT}`)
        });

        server.on('error', (err) => {
            console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} already in use.` : err);
            process.exit(1);
        });

        process.on('uncaughtException', (err) => {
            console.error('Uncaught Exception:', err);
            process.exit(1);
        });

    } catch (error) {
        console.error("Application startup faild: ", error);
        process.exit(1);
    }
}

startServer();