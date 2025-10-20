import type { EmailDocument } from './interfaces.js';
export declare class AiCategorizationService {
    private apiKey;
    private baseUrl;
    categorizeEmail(body: string): Promise<EmailDocument['aiCategory']>;
    suggestReply(emailText: string): Promise<string>;
}
export declare const aiCategorizationService: AiCategorizationService;
//# sourceMappingURL=aiCategorizationService.d.ts.map