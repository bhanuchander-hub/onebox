import type { EmailDocument } from './interfaces.js';
export declare class ElasticsearchService {
    private client;
    constructor();
    initialize(): Promise<void>;
    indexEmail(email: EmailDocument): Promise<void>;
    updateEmailCategory(id: string, category: string): Promise<void>;
    searchEmails({ query, accountId, folder }: {
        query?: string;
        accountId?: string;
        folder?: string;
    }): Promise<unknown[]>;
}
export declare const elasticsearchService: ElasticsearchService;
//# sourceMappingURL=elasticsearchService.d.ts.map