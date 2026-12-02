import { api, resetDb, closeDb } from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('GET /tasks', () => {
  test('lists all sample tasks', async () => {
    const res = await api.get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    expect(res.body[0]).toEqual({ id: 1, name: 'Study React', tags: '1,3', additional_data: '' });
  });

  test('gets one task by id', async () => {
    const res = await api.get('/tasks/3');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Delivery shift');
  });

  test('returns 404 for a missing task', async () => {
    const res = await api.get('/tasks/999');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Item not found');
  });

  test('returns 400 for an id that is not a number', async () => {
    const res = await api.get('/tasks/abc');
    expect(res.status).toBe(400);
  });
});

describe('POST /tasks', () => {
  test('creates a task and returns its id', async () => {
    const res = await api.post('/tasks').send({ name: "Waruna's task", tags: '1' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 5 });

    const saved = await api.get('/tasks/5');
    expect(saved.body).toEqual({ id: 5, name: "Waruna's task", tags: '1', additional_data: '' });
  });

  test('trims the name', async () => {
    await api.post('/tasks').send({ name: '   Read docs   ' });
    const saved = await api.get('/tasks/5');
    expect(saved.body.name).toBe('Read docs');
  });

  test.each([
    [{}, 'name is required'],
    [{ name: '   ' }, 'name cannot be empty'],
    [{ name: 'a'.repeat(101) }, 'name can be at most 100 characters'],
    [{ name: 'x', tags: 'a,b' }, 'tags must be comma-separated ids, e.g. "1,4"'],
  ])('rejects invalid body %j', async (body, message) => {
    const res = await api.post('/tasks').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });
});

describe('PUT /tasks/:id', () => {
  test('replaces an existing task', async () => {
    const res = await api.put('/tasks/2').send({ name: 'Portfolio app', tags: '3' });
    expect(res.status).toBe(200);
    const saved = await api.get('/tasks/2');
    expect(saved.body).toEqual({ id: 2, name: 'Portfolio app', tags: '3', additional_data: '' });
  });

  test('creates a task with a chosen id, and later inserts do not clash', async () => {
    await api.put('/tasks/20').send({ name: 'Chosen id' });
    const next = await api.post('/tasks').send({ name: 'After put' });
    expect(next.status).toBe(201);
    expect(next.body.id).toBe(21);
  });
});

describe('PATCH /tasks/:id', () => {
  test('changes only the fields that were sent', async () => {
    const res = await api.patch('/tasks/1').send({ name: 'Study React hooks' });
    expect(res.status).toBe(200);
    const saved = await api.get('/tasks/1');
    expect(saved.body).toEqual({ id: 1, name: 'Study React hooks', tags: '1,3', additional_data: '' });
  });

  test('rejects an empty body', async () => {
    const res = await api.patch('/tasks/1').send({});
    expect(res.status).toBe(400);
  });

  test('returns 404 for a missing task', async () => {
    const res = await api.patch('/tasks/999').send({ name: 'Ghost' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /tasks/:id', () => {
  test('deletes the task and its timestamps', async () => {
    const res = await api.delete('/tasks/1');
    expect(res.status).toBe(200);
    expect((await api.get('/tasks/1')).status).toBe(404);
    expect((await api.get('/timesfortask/1')).body).toEqual([]);
  });

  test('returns 404 for a missing task', async () => {
    const res = await api.delete('/tasks/999');
    expect(res.status).toBe(404);
  });
});
