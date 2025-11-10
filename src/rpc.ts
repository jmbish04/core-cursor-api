import { cursorRpc } from './cursor/rpc';

const rpcRegistry = {
    ...cursorRpc
};

export async function handleRpc(request, env) {
    const { method, params } = await request.json();
    if (rpcRegistry[method]) {
        return new Response(JSON.stringify(await rpcRegistry[method](env, ...params)), {
            headers: { 'Content-Type': 'application/json' }
        });
    } else {
        return new Response(JSON.stringify({ error: 'Method not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
