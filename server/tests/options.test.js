import { api, resetDb, closeDb } from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('options', () => {
  test('reads the settings record', async () => {
    const res = await api.get('/options/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, theme: 'default', alternative: 0, own_textual_data: '' });
  });

  test('saves a new theme', async () => {
    await api.patch('/options/1').send({ theme: 'dark' });
    expect((await api.get('/options/1')).body.theme).toBe('dark');
  });

  test('rejects an unknown theme', async () => {
    const res = await api.patch('/options/1').send({ theme: 'pink' });
    expect(res.status).toBe(400);
  });

  test('returns "Item not found" when the record is missing, then PUT creates it', async () => {
    const missing = await api.get('/options/2');
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe('Item not found');

    await api.put('/options/2').send({ theme: 'contrast', alternative: 1, own_textual_data: '' });
    expect((await api.get('/options/2')).body.theme).toBe('contrast');
  });
});
