import { Client } from '@elastic/elasticsearch';
export class ElasticsearchService {
    client;
    constructor() {
        this.client = new Client({ node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200' });
    }
    async initialize() {
        try {
            await this.client.indices.create({
                index: 'emails',
                mappings: {
                    properties: {
                        accountId: { type: 'keyword' },
                        folder: { type: 'keyword' },
                        subject: { type: 'text' },
                        body: { type: 'text' },
                        from: { type: 'keyword' },
                        to: { type: 'keyword' },
                        date: { type: 'date' },
                        aiCategory: { type: 'keyword' },
                        indexedAt: { type: 'date' },
                    },
                },
            });
            console.log('Elasticsearch index created');
        }
        catch (error) {
            if (error.meta?.body?.error?.type === 'resource_already_exists_exception') {
                console.log('Index already exists');
            }
            else {
                throw error;
            }
        }
    }
    async indexEmail(email) {
        await this.client.index({
            index: 'emails',
            id: email.id,
            document: email,
        });
    }
    async updateEmailCategory(id, category) {
        await this.client.update({
            index: 'emails',
            id,
            doc: { aiCategory: category },
        });
    }
    async searchEmails({ query, accountId, folder }) {
        const must = [];
        const filter = [];
        if (query) {
            must.push({
                multi_match: {
                    query,
                    fields: ['subject', 'body'],
                },
            });
        }
        if (accountId) {
            filter.push({ term: { accountId } });
        }
        if (folder) {
            filter.push({ term: { folder } });
        }
        const result = await this.client.search({
            index: 'emails',
            query: {
                bool: {
                    must,
                    filter,
                },
            },
        });
        return result.hits.hits.map(hit => hit._source);
    }
}
export const elasticsearchService = new ElasticsearchService();
//# sourceMappingURL=elasticsearchService.js.map