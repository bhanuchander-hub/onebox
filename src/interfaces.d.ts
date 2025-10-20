export interface EmailDocument {
    id: string;
    accountId: string;
    folder: string;
    subject: string;
    body: string;
    from: string;
    to: string[];
    date: Date;
    aiCategory: 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office' | 'Uncategorized';
    indexedAt: Date;
}
export interface ImapAccount {
    host: string;
    port: number;
    user: string;
    password: string;
    tls: boolean;
}
//# sourceMappingURL=interfaces.d.ts.map