# Real-Time AI Email Onebox - TODO List

## Phase 0: Project Setup

- [x] Initialize npm project and TypeScript
- [x] Install core dependencies (express, node-imap, @elastic/elasticsearch, dotenv, etc.)
- [x] Create docker-compose.yml for Elasticsearch and Qdrant
- [x] Set up basic project structure (src/, config/, etc.)

## Phase 1: Real-Time Email Synchronization

- [x] Implement IMAP IDLE connections for at least 2 accounts
- [x] Fetch last 30 days emails initially
- [x] Define EmailDocument interface

## Phase 2: Searchable Storage with Elasticsearch

- [x] Set up ES client and index mapping
- [x] Implement indexing logic for emails
- [x] Create search/filter API endpoints

## Phase 3: AI-Based Email Categorization

- [x] Integrate Gemini API for categorization
- [x] Update ES documents with categories

## Phase 4: Slack & Webhook Integration

- [x] Implement notifications for 'Interested' emails

## Phase 5: Frontend Interface

- [x] Build simple React UI for email display, filtering, search

## Phase 6: AI-Powered Suggested Replies

- [ ] Set up vector DB with product data
- [ ] Implement RAG pipeline with Gemini
