import axios from 'axios';
export class AiCategorizationService {
    apiKey = process.env.GEMINI_API_KEY;
    baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
    async categorizeEmail(body) {
        const systemInstruction = "You are an expert email classifier. Your task is to analyze the provided email text and categorize it into one of the following labels: Interested, Meeting Booked, Not Interested, Spam, or Out of Office.";
        const responseSchema = {
            type: "OBJECT",
            properties: {
                category: {
                    type: "STRING",
                    enum: ["Interested", "Meeting Booked", "Not Interested", "Spam", "Out of Office"]
                }
            }
        };
        try {
            const response = await axios.post(`${this.baseUrl}?key=${this.apiKey}`, {
                systemInstruction: {
                    parts: [{ text: systemInstruction }]
                },
                generationConfig: {
                    responseMimeType: "application/json",
                    responseSchema
                },
                contents: [{
                        parts: [{ text: `Email content: ${body}` }]
                    }]
            });
            const result = response.data.candidates[0].content.parts[0].text;
            const parsed = JSON.parse(result);
            return parsed.category;
        }
        catch (error) {
            console.error('AI categorization error:', error);
            return 'Uncategorized';
        }
    }
    async suggestReply(emailText) {
        // For RAG, we would retrieve from vector DB here
        // For now, simple implementation
        const systemInstruction = "You are a helpful assistant that writes professional, relevant email replies. Based on the provided email, draft a professional and helpful reply.";
        try {
            const response = await axios.post(`${this.baseUrl}?key=${this.apiKey}`, {
                systemInstruction: {
                    parts: [{ text: systemInstruction }]
                },
                contents: [{
                        parts: [{ text: `Email received: ${emailText}` }]
                    }]
            });
            return response.data.candidates[0].content.parts[0].text;
        }
        catch (error) {
            console.error('AI reply suggestion error:', error);
            return 'Unable to generate reply suggestion.';
        }
    }
}
export const aiCategorizationService = new AiCategorizationService();
//# sourceMappingURL=aiCategorizationService.js.map