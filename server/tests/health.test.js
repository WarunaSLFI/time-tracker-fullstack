import { api, closeDb } from './helpers.js';

afterAll(closeDb);

describe('health and unknown routes', () => {
  test('GET /health says ok', async () => {
    const res = await api.get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('unknown route returns a JSON 404', async () => {
    const res = await api.get('/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/Route not found/);
  });

  test('invalid JSON body returns 400', async () => {
    const res = await api.post('/tasks').set('Content-Type', 'application/json').send('{name:');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('The request body is not valid JSON');
  });
});
