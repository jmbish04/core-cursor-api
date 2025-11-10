export interface AiEnv {
    AI: any;
}

export async function getAiSummary(env: AiEnv, text: string): Promise<string> {
    if (!env.AI) {
        return "AI binding not available.";
    }
    const response = await env.AI.run('@cf/meta/llama-2-7b-chat-int8', {
        prompt: `Summarize the following text: ${text}`
    });
    return response.response;
}

export async function getAiFixSuggestion(env: AiEnv, error: string): Promise<string> {
    if (!env.AI) {
        return "AI binding not available.";
    }
    const response = await env.AI.run('@cf/meta/llama-2-7b-chat-int8', {
        prompt: `Suggest a fix for the following error: ${error}`
    });
    return response.response;
}
