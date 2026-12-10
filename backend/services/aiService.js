import 'dotenv/config';
import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: 'https://api.groq.com/openai/v1',
});

export async function evaluateDecision(prompt, input) {

    if (!prompt || !prompt.trim()) {
        throw new Error('Decision prompt cannot be empty');
    }

    if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is missing');
    }

    const response = await client.chat.completions.create({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',

        messages: [{
                role: 'system',
                content: 'You are an AI decision engine. Return exactly one word: YES or NO. Do not explain.'
            },
            {
                role: 'user',
                content: 'Decision: ' + prompt + '\nInput: ' + input
            }
        ],

        include_reasoning: false,
        max_completion_tokens: 128
    });

    console.log('Groq API response:', response);

    let result = '';

    if (
        response.choices &&
        response.choices.length > 0 &&
        response.choices[0].message
    ) {
        const content = response.choices[0].message.content;

        if (content) {
            result = content.trim().toUpperCase();
        }
    }

    if (result !== 'YES' && result !== 'NO') {
        throw new Error('Invalid AI response: ' + (result || 'empty response'));
    }

    return result;
}