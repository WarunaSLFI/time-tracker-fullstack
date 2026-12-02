import * as tasks from '../services/tasks.js';
import { parseId, notFoundError } from '../utils/http.js';

export async function list(req, res) {
  res.json(await tasks.listTasks());
}

export async function getOne(req, res) {
  const task = await tasks.getTask(parseId(req.params.id));
  if (!task) throw notFoundError();
  res.json(task);
}

export async function create(req, res) {
  const id = await tasks.createTask(req.body);
  res.status(201).json({ id });
}

export async function replace(req, res) {
  const id = await tasks.replaceTask(parseId(req.params.id), req.body);
  res.json({ id });
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!(await tasks.updateTask(id, req.body))) throw notFoundError();
  res.json({ id });
}

export async function remove(req, res) {
  if (!(await tasks.deleteTask(parseId(req.params.id)))) throw notFoundError();
  res.json({ message: 'Item deleted' });
}
