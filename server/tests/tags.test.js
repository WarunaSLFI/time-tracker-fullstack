import { api, resetDb, closeDb } from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('tags', () => {
  test('lists the sample tags', async () => {
    const res = await api.get('/tags');
    expect(res.status).toBe(200);
    expect(res.body.map((tag) => tag.name)).toEqual(['school', 'work', 'coding', 'health']);
  });

  test('creates, renames and deletes a tag', async () => {
    const created = await api.post('/tags').send({ name: 'fitness' });
    expect(created.status).toBe(201);
    const { id } = created.body;

    await api.patch(`/tags/${id}`).send({ name: 'sport' });
    expect((await api.get(`/tags/${id}`)).body.name).toBe('sport');

    expect((await api.delete(`/tags/${id}`)).status).toBe(200);
    expect((await api.get(`/tags/${id}`)).status).toBe(404);
  });

  test('rejects a tag name longer than 40 characters', async () => {
    const res = await api.post('/tags').send({ name: 'x'.repeat(41) });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('name can be at most 40 characters');
  });
});
