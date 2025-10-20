import Imap from 'imap';
import { simpleParser } from 'mailparser';
import type { EmailDocument, ImapAccount } from './interfaces.js';
import { elasticsearchService } from './elasticsearchService.js';
import { aiCategorizationService } from './aiCategorizationService.js';
import { slackWebhookService } from './slackWebhookService.js';

const accounts: ImapAccount[] = [
  {
    host: process.env.IMAP_ACCOUNT_1_HOST || 'imap.gmail.com',
    port: parseInt(process.env.IMAP_ACCOUNT_1_PORT || '993'),
    user: process.env.IMAP_ACCOUNT_1_USER!,
    password: process.env.IMAP_ACCOUNT_1_PASS!,
    tls: true,
  },
  {
    host: process.env.IMAP_ACCOUNT_2_HOST || 'imap.gmail.com',
    port: parseInt(process.env.IMAP_ACCOUNT_2_PORT || '993'),
    user: process.env.IMAP_ACCOUNT_2_USER!,
    password: process.env.IMAP_ACCOUNT_2_PASS!,
    tls: true,
  },
];

export class ImapSync {
  private connections: Imap[] = [];

  async startSync() {
    console.log('Starting IMAP sync for accounts:', accounts.map(a => a.user));
    for (const account of accounts) {
      if (account.user && account.password) {
        await this.connectAndSync(account);
      } else {
        console.error(`Missing credentials for account: ${account.user}`);
      }
    }
  }

  private async connectAndSync(account: ImapAccount) {
    console.log(`Connecting to ${account.host}:${account.port} for ${account.user}`);
    
    const imap = new Imap({
      user: account.user,
      password: account.password,
      host: account.host,
      port: account.port,
      tls: account.tls,
      tlsOptions: { rejectUnauthorized: false },
      connTimeout: 10000,
      authTimeout: 5000,
    });

    imap.once('ready', () => {
      console.log(`✅ Connected to ${account.user}`);
      this.openInbox(imap, account);
    });

    imap.once('error', (err: any) => {
      console.error(`❌ IMAP error for ${account.user}:`, err.message);
      // Attempt reconnection after 5 seconds
      setTimeout(() => {
        console.log(`Reconnecting to ${account.user}...`);
        this.connectAndSync(account);
      }, 5000);
    });

    imap.once('end', () => {
      console.log(`Connection ended for ${account.user}`);
    });

    imap.connect();
    this.connections.push(imap);
  }

  private openInbox(imap: Imap, account: ImapAccount) {
    imap.openBox('INBOX', false, (err, box) => {
      if (err) {
        console.error(`Failed to open inbox for ${account.user}:`, err);
        return;
      }
      console.log(`📬 Opened INBOX for ${account.user} (${box.messages.total} total messages)`);

      // Fetch last 30 days
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const dateStr = since.toISOString().split('T')[0].replace(/-/g, '-');
      const searchCriteria = [['SINCE', dateStr]];

      imap.search(searchCriteria, (err, results) => {
        if (err) {
          console.error('Search error:', err);
          return;
        }
        console.log(`Found ${results.length} emails in last 30 days for ${account.user}`);
        
        if (results.length > 0) {
          this.fetchEmails(imap, results, account);
        }
        
        // Start IDLE mode after initial fetch
        setTimeout(() => {
          this.startIdle(imap, account);
        }, 1000);
      });
    });
  }

  private startIdle(imap: any, account: ImapAccount) {
    console.log(`🔄 Starting IDLE mode for ${account.user}`);
    
    try {
      imap.on('mail', (numNewMsgs: number) => {
        console.log(`📨 ${numNewMsgs} new message(s) for ${account.user}`);
        
        // Stop IDLE to fetch new messages
        if (imap.state === 'authenticated') {
          const searchCriteria = [['UNSEEN']];
          imap.search(searchCriteria, (err: any, results: number[]) => {
            if (err) {
              console.error('Search error:', err);
              return;
            }
            if (results.length > 0) {
              console.log(`Fetching ${results.length} new email(s)...`);
              this.fetchEmails(imap, results, account);
            }
          });
        }
      });

      // Keep IDLE alive by restarting every 29 minutes
      const keepAlive = setInterval(() => {
        if (imap.state === 'authenticated') {
          console.log(`🔄 Refreshing IDLE for ${account.user}`);
          try {
            imap.idle();
            setTimeout(() => {
              if (imap.state === 'authenticated') {
                imap.idle();
              }
            }, 100);
          } catch (e) {
            console.error('IDLE refresh error:', e);
          }
        } else {
          clearInterval(keepAlive);
        }
      }, 29 * 60 * 1000); // 29 minutes

      // Start IDLE
      imap.idle();
    } catch (error) {
      console.error(`Failed to start IDLE for ${account.user}:`, error);
    }
  }

  private fetchEmails(imap: Imap, uids: number[], account: ImapAccount) {
    if (uids.length === 0) return;

    const f = imap.fetch(uids, {
      bodies: '',
      struct: true,
    });

    f.on('message', (msg, seqno) => {
      let buffer = '';

      msg.on('body', (stream, info) => {
        stream.on('data', (chunk) => {
          buffer += chunk.toString('utf8');
        });
      });

      msg.once('end', async () => {
        try {
          const parsed = await simpleParser(buffer);
          
          const email: EmailDocument = {
            id: `${account.user}-${seqno}`,
            accountId: account.user,
            folder: 'INBOX',
            subject: parsed.subject || '(No Subject)',
            body: parsed.text || parsed.html || '',
            from: parsed.from?.value[0]?.address || '',
            to: parsed.to?.value.map(t => t.address || '') || [],
            date: parsed.date || new Date(),
            indexedAt: new Date(),
            aiCategory: 'Uncategorized',
          };

          await this.processEmail(email);
        } catch (error) {
          console.error('Error parsing email:', error);
        }
      });
    });

    f.once('error', (err) => {
      console.error('Fetch error:', err);
    });

    f.once('end', () => {
      console.log(`✅ Finished fetching ${uids.length} email(s) for ${account.user}`);
    });
  }

  private async processEmail(email: EmailDocument) {
    try {
      // Check if already indexed
      const existing = await elasticsearchService.getEmailById(email.id);
      if (existing) {
        console.log(`Email already indexed: ${email.id}`);
        return;
      }

      // Index in ES
      await elasticsearchService.indexEmail(email);
      console.log(`📥 Indexed: ${email.subject}`);

      // Categorize with AI
      const category = await aiCategorizationService.categorizeEmail(email.body);
      email.aiCategory = category;

      // Update ES with category
      await elasticsearchService.updateEmailCategory(email.id, category);
      console.log(`🏷️  Categorized as: ${category}`);

      // If Interested, send notifications
      if (category === 'Interested') {
        await slackWebhookService.sendNotification(email);
        console.log(`🔔 Sent Slack notification for: ${email.subject}`);
      }
    } catch (error) {
      console.error('Error processing email:', error);
    }
  }

  disconnect() {
    this.connections.forEach(imap => {
      try {
        imap.end();
      } catch (e) {
        console.error('Error disconnecting:', e);
      }
    });
  }
}

export const imapSync = new ImapSync();