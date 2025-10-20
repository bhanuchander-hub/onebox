import axios from 'axios';
export class SlackWebhookService {
    slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
    webhookSiteUrl = process.env.WEBHOOK_SITE_URL;
    async sendNotification(email) {
        try {
            // Slack notification
            await axios.post(this.slackWebhookUrl, {
                text: `New Interested Email: ${email.subject} from ${email.from}`,
                attachments: [{
                        fields: [
                            { title: 'From', value: email.from, short: true },
                            { title: 'Subject', value: email.subject, short: true },
                            { title: 'Account', value: email.accountId, short: true },
                        ]
                    }]
            });
            // Webhook.site trigger
            await axios.post(this.webhookSiteUrl, {
                event: 'InterestedLead',
                email: {
                    id: email.id,
                    subject: email.subject,
                    from: email.from,
                    body: email.body,
                    category: email.aiCategory,
                }
            });
            console.log('Notifications sent for interested email');
        }
        catch (error) {
            console.error('Notification error:', error);
        }
    }
}
export const slackWebhookService = new SlackWebhookService();
//# sourceMappingURL=slackWebhookService.js.map