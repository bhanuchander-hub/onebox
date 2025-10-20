import Imap from 'node-imap';
import { elasticsearchService } from './elasticsearchService.js';
import { aiCategorizationService } from './aiCategorizationService.js';
import { slackWebhookService } from './slackWebhookService.js';
const accounts = [
    {
        host: process.env.IMAP_ACCOUNT_1_HOST,
        port: parseInt(process.env.IMAP_ACCOUNT_1_PORT),
        user: process.env.IMAP_ACCOUNT_1_USER,
        password: process.env.IMAP_ACCOUNT_1_PASS,
        tls: true,
    },
    {
        host: process.env.IMAP_ACCOUNT_2_HOST,
        port: parseInt(process.env.IMAP_ACCOUNT_2_PORT),
        user: process.env.IMAP_ACCOUNT_2_USER,
        password: process.env.IMAP_ACCOUNT_2_PASS,
        tls: true,
    },
];
export class ImapSync {
    connections = [];
    async startSync() {
        for (const account of accounts) {
            await this.connectAndSync(account);
        }
    }
    async connectAndSync(account) {
        const imap = new Imap({
            user: account.user,
            password: account.password,
            host: account.host,
            port: account.port,
            tls: account.tls,
        });
        imap.once('ready', () => {
            console.log(`Connected to ${account.user}`);
            this.openInbox(imap, account);
        });
        imap.once('error', (err) => {
            console.error('IMAP error:', err);
        });
        imap.once('end', () => {
            console.log('IMAP connection ended');
        });
        imap.connect();
        this.connections.push(imap);
    }
    openInbox(imap, account) {
        imap.openBox('INBOX', false, (err, box) => {
            if (err)
                throw err;
            console.log(`Opened INBOX for ${account.user}`);
            // Fetch last 30 days
            const since = new Date();
            since.setDate(since.getDate() - 30);
            const searchCriteria = ['SINCE', since.toISOString().split('T')[0]];
            imap.search(searchCriteria, (err, results) => {
                if (err)
                    throw err;
                if (results.length > 0) {
                    this.fetchEmails(imap, results, account);
                }
                // Start IDLE
                this.startIdle(imap, account);
            });
        });
    }
    startIdle(imap, account) {
        imap.idle.start();
        imap.on('mail', (numNewMsgs) => {
            console.log(`${numNewMsgs} new messages for ${account.user}`);
            // Fetch new messages
            const searchCriteria = ['UNSEEN'];
            imap.search(searchCriteria, (err, results) => {
                if (err)
                    throw err;
                if (results.length > 0) {
                    this.fetchEmails(imap, results, account);
                }
            });
        });
    }
    fetchEmails(imap, uids, account) {
        const f = imap.fetch(uids, {
            bodies: ['HEADER.FIELDS (FROM TO SUBJECT DATE)', 'TEXT'],
            struct: true,
        });
        f.on('message', (msg, seqno) => {
            let email = {
                accountId: account.user,
                folder: 'INBOX',
                to: [],
            };
            msg.on('body', (stream, info) => {
                let buffer = '';
                stream.on('data', (chunk) => {
                    buffer += chunk.toString('utf8');
                });
                stream.once('end', () => {
                    if (info.which === 'HEADER.FIELDS (FROM TO SUBJECT DATE)') {
                        // Parse headers
                        const headers = Imap.parseHeader(buffer);
                        email.subject = headers.subject?.[0] || '';
                        email.from = headers.from?.[0] || '';
                        email.to = headers.to || [];
                        email.date = new Date(headers.date?.[0] || '');
                    }
                    else if (info.which === 'TEXT') {
                        email.body = buffer;
                        email.id = seqno.toString();
                        email.indexedAt = new Date();
                        email.aiCategory = 'Uncategorized';
                    }
                });
            });
            msg.once('end', async () => {
                if (email.id) {
                    await this.processEmail(email);
                }
            });
        });
        f.once('error', (err) => {
            console.error('Fetch error:', err);
        });
    }
    async processEmail(email) {
        // Index in ES
        await elasticsearchService.indexEmail(email);
        // Categorize
        const category = await aiCategorizationService.categorizeEmail(email.body);
        email.aiCategory = category;
        // Update ES
        await elasticsearchService.updateEmailCategory(email.id, category);
        // If Interested, send Slack and webhook
        if (category === 'Interested') {
            await slackWebhookService.sendNotification(email);
        }
    }
}
export const imapSync = new ImapSync();
//# sourceMappingURL=imapSync.js.map