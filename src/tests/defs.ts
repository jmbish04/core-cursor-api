export const defaultTestDefs = [
    {
        id: 'api_liveness',
        name: 'API Liveness',
        description: 'Checks if the main API endpoint is responsive and returns a 200 OK status.',
        category: 'core',
        severity: 'critical',
    },
    {
        id: 'openapi_spec_validity',
        name: 'OpenAPI Spec Validity',
        description: 'Ensures the /openapi.json endpoint returns a valid OpenAPI 3.1.0 specification.',
        category: 'core',
        severity: 'high',
    },
    {
        id: 'd1_connectivity',
        name: 'D1 Database Connectivity',
        description: 'Verifies that the worker can connect to the D1 database and perform a simple query.',
        category: 'core',
        severity: 'critical',
    },
    {
        id: 'cursor_session_start',
        name: 'Cursor Session Start API',
        description: 'Tests the POST /api/cursor/session/start endpoint to ensure sessions can be created.',
        category: 'cursor',
        severity: 'high',
    }
];
