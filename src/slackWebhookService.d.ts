import type { EmailDocument } from './interfaces.js';
export declare class SlackWebhookService {
    private slackWebhookUrl;
    private webhookSiteUrl;
    sendNotification(email: EmailDocument): Promise<void>;
}
export declare const slackWebhookService: SlackWebhookService;
//# sourceMappingURL=slackWebhookService.d.ts.map