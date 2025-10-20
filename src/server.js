import express from 'express';
import dotenv from 'dotenv';
import { imapSync } from './imapSync.js';
import { elasticsearchService } from './elasticsearchService.js';
import { aiCategorizationService } from './aiCategorizationService.js';
import { slackWebhookService } from './slackWebhookService.js';
dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
// API Endpoints
app.get('/api/accounts', (req, res) => {
    // Return configured accounts
    res.json({ accounts: ['account1', 'account2'] });
});
app.get('/api/emails', async (req, res) => {
    try {
        const result = await elasticsearchService.searchEmails({});
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch emails' });
    }
});
app.get('/api/emails/search', async (req, res) => {
    try {
        const { q, account, folder } = req.query;
        const result = await elasticsearchService.searchEmails({
            query: q,
            accountId: account,
            folder: folder,
        });
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to search emails' });
    }
});
app.post('/api/emails/:id/suggest-reply', async (req, res) => {
    try {
        const { id } = req.params;
        const { emailText } = req.body;
        const suggestion = await aiCategorizationService.suggestReply(emailText);
        res.json({ suggestion });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to suggest reply' });
    }
});
// Start services
async function startServices() {
    try {
        await elasticsearchService.initialize();
        await imapSync.startSync();
        console.log('Services started successfully');
    }
    catch (error) {
        console.error('Failed to start services:', error);
    }
}
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startServices();
});
//# sourceMappingURL=server.js.map