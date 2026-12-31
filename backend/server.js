import 'dotenv/config';
import express from 'express';
import chatRoutes from './routes/chatRoutes.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.disable('x-powered-by');
app.use((req, res, next) => {
    const allowedOrigin = process.env.FRONTEND_URL || '*';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'Customer Support Chatbot API' });
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'healthy' });
});

app.use('/api', chatRoutes);

app.use((err, req, res, next) => {
    console.error('Unhandled API error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server started on port ${PORT}`);
});
