import { api, resetDb, closeDb } from './helpers.js';
import { pool } from '../src/db/pool.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('task tags', () => {
  test('keeps tags in the order they were given and drops repeats', async () => {
    const res = await api.post('/tasks').send({ name: 'Thesis', tags: '3,1,3' });
    expect(res.status).toBe(201);
    expect((await api.get(`/tasks/${res.body.id}`)).body.tags).toBe('3,1');
  });

  test('rejects tag ids that do not exist and saves nothing', async () => {
    const res = await api.post('/tasks').send({ name: 'Ghost tags', tags: '1,98,99' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Unknown tag ids: 98, 99');
    expect((await api.get('/tasks')).body).toHaveLength(4);
  });

  test('treats an id too big for the database as unknown', async () => {
    const res = await api.post('/tasks').send({ name: 'Huge id', tags: '99999999999' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Unknown tag id: 99999999999');
  });

  test('PATCH with tags replaces them and keeps the name', async () => {
    const res = await api.patch('/tasks/1').send({ tags: '4' });
    expect(res.status).toBe(200);
    expect((await api.get('/tasks/1')).body).toEqual({
      id: 1,
      name: 'Study React',
      tags: '4',
      additional_data: '',
    });
  });

  test('PATCH with an unknown tag leaves the task as it was', async () => {
    const res = await api.patch('/tasks/1').send({ name: 'Renamed', tags: '42' });
    expect(res.status).toBe(400);
    expect((await api.get('/tasks/1')).body).toMatchObject({ name: 'Study React', tags: '1,3' });
  });

  test('an empty tags string removes all tags', async () => {
    await api.put('/tasks/1').send({ name: 'Study React', tags: '' });
    expect((await api.get('/tasks/1')).body.tags).toBe('');
  });

  test('deleting a tag removes it from every task', async () => {
    expect((await api.delete('/tags/3')).status).toBe(200);
    const tasks = (await api.get('/tasks')).body;
    expect(tasks.find((task) => task.id === 1).tags).toBe('1');
    expect(tasks.find((task) => task.id === 2).tags).toBe('');
  });

  test('deleting a task removes its tag links', async () => {
    await api.delete('/tasks/1');
    const { rows } = await pool.query('SELECT * FROM task_tags WHERE task_id = 1');
    expect(rows).toEqual([]);
  });
});
