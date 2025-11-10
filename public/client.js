// Core WebSocket and REST helpers
let ws;

function connectWebSocket(url) {
    ws = new WebSocket(url);

    ws.onopen = () => {
        console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
        console.log('WebSocket message received:', event.data);
        // This is where we'll handle incoming messages for different pages
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected, attempting to reconnect...');
        setTimeout(() => connectWebSocket(url), 3000); // Reconnect after 3 seconds
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

async function fetchApi(path, options = {}) {
    const response = await fetch(`/api${path}`, options);
    if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
    }
    return response.json();
}

// Health page logic
async function runHealthTests() {
    const resultsContainer = document.getElementById('health-results');
    resultsContainer.innerHTML = '<p>Running tests...</p>';
    try {
        const data = await fetchApi('/tests/run', { method: 'POST' });
        displayHealthResults(data);
    } catch (error) {
        resultsContainer.innerHTML = `<p class="text-red-500">${error.message}</p>`;
    }
}

function displayHealthResults(data) {
    const resultsContainer = document.getElementById('health-results');
    resultsContainer.innerHTML = `<h3>Test Session: ${data.sessionUuid}</h3>`;
    data.results.forEach(result => {
        const resultEl = document.createElement('div');
        resultEl.className = `p-2 my-2 rounded ${result.status === 'pass' ? 'bg-green-700' : 'bg-red-700'}`;
        resultEl.innerHTML = `<strong>${result.test_fk}</strong>: ${result.status}`;
        if (result.status === 'fail') {
            resultEl.innerHTML += `<p class="text-sm">${result.raw}</p>`;
            if(result.ai_prompt_to_fix_error) {
                resultEl.innerHTML += `<p class="text-sm"><strong>AI Suggestion:</strong> ${result.ai_prompt_to_fix_error}</p>`;
            }
        }
        resultsContainer.appendChild(resultEl);
    });
}

// Operations page logic
async function loadOperationsDashboard() {
    const sessionsTable = document.getElementById('sessions-table');
    try {
        const sessions = await fetchApi('/cursor/sessions');
        sessionsTable.innerHTML = `
            <thead class="bg-gray-700">
                <tr>
                    <th class="p-2">Session ID</th>
                    <th class="p-2">Project</th>
                    <th class="p-2">Status</th>
                    <th class="p-2">Last Seen</th>
                </tr>
            </thead>
            <tbody>
                ${sessions.map(session => `
                    <tr class="hover:bg-gray-600 cursor-pointer" onclick="window.location.href='/session.html?id=${session.id}'">
                        <td class="p-2">${session.id}</td>
                        <td class="p-2">${session.project}</td>
                        <td class="p-2">${session.status}</td>
                        <td class="p-2">${new Date(session.last_seen_at).toLocaleString()}</td>
                    </tr>
                `).join('')}
            </tbody>
        `;
    } catch (error) {
        sessionsTable.innerHTML = `<p class="text-red-500">${error.message}</p>`;
    }
}

// Session page logic
function initSessionTerminal(sessionId) {
    const term = new Terminal();
    const fitAddon = new FitAddon.FitAddon();
    term.loadAddon(fitAddon);
    term.open(document.getElementById('terminal'));
    fitAddon.fit();

    const wsUrl = `wss://${window.location.host}/cursor/ws?sessionId=${sessionId}`;
    connectWebSocket(wsUrl);

    ws.onmessage = (event) => {
        term.write(event.data + '\r\n');
    };

    const commandInput = document.getElementById('command-input');
    commandInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const command = commandInput.value;
            ws.send(JSON.stringify({ type: 'command', payload: command }));
            commandInput.value = '';
        }
    });
}


document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('run-health-tests-btn')) {
        document.getElementById('run-health-tests-btn').addEventListener('click', runHealthTests);
    }
    if (document.getElementById('sessions-table')) {
        loadOperationsDashboard();
    }
    if (document.getElementById('terminal')) {
        const urlParams = new URLSearchParams(window.location.search);
        const sessionId = urlParams.get('id');
        if (sessionId) {
            initSessionTerminal(sessionId);
        }
    }
});
