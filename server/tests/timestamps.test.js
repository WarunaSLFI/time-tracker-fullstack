import { api, resetDb, closeDb } from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('timestamps', () => {
  test('returns times in the client format', async () => {
    const res = await api.get('/timestamps/1');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, task: 1, type: 0 });
    expect(res.body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}$/);
  });

  test('records a start and keeps the milliseconds', async () => {
    const res = await api.post('/timestamps').send({ timestamp: '2026-12-02 20:30:00.123', task: 1, type: 0 });
    expect(res.status).toBe(201);
    const saved = await api.get(`/timestamps/${res.body.id}`);
    expect(saved.body.timestamp).toBe('2026-12-02 20:30:00.123');
  });

  test('lists the times of one task, oldest first', async () => {
    const res = await api.get('/timesfortask/1');
    expect(res.status).toBe(200);
    expect(res.body.map((t) => t.type)).toEqual([0, 1, 0, 1]);
    const times = res.body.map((t) => t.timestamp);
    expect([...times].sort()).toEqual(times);
  });

  test('filters the times of one task by type', async () => {
    const res = await api.get('/timesfortask/1/1');
    expect(res.body).toHaveLength(2);
    expect(res.body[0].type).toBe(1);
  });

  test('rejects an invalid type in the URL', async () => {
    const res = await api.get('/timesfortask/1/5');
    expect(res.status).toBe(400);
  });

  test.each([
    [{ timestamp: 'yesterday', task: 1, type: 0 }, 400],
    [{ timestamp: '2026-12-02 10:00:00.000', task: 1, type: 3 }, 400],
    [{ timestamp: '2026-02-30 10:00:00.000', task: 1, type: 0 }, 400],
    [{ timestamp: '2026-12-02 10:00:00.000', task: 999, type: 0 }, 400],
  ])('rejects invalid timestamp %j', async (body, status) => {
    const res = await api.post('/timestamps').send(body);
    expect(res.status).toBe(status);
  });
});
