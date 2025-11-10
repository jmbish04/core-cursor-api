import { getAiFixSuggestion } from "../utils/ai";
import { Env } from "../types";

export const cursorRpc = {
    async issueInstruction(env: Env, sessionId: string, instruction: string) {
        // This would find the correct CursorRoomDO and send a message to it
        // For now, we'll just log it
        console.log(`Issuing instruction to session ${sessionId}: ${instruction}`);
        return { status: 'ok' };
    },

    async requestFix(env: Env, sessionId: string, error: string) {
        const suggestion = await getAiFixSuggestion(env, error);
        await this.issueInstruction(env, sessionId, suggestion);
        return { suggestion };
    },

    async suggestUpgrade(env: Env, sessionId: string, feature: string) {
        const instruction = `Consider upgrading your project to use the latest version of ${feature} for improved performance and new features.`;
        await this.issueInstruction(env, sessionId, instruction);
        return { instruction };
    }
};
