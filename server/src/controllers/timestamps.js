import * as timestamps from '../services/timestamps.js';
import { HttpError, parseId, notFoundError } from '../utils/http.js';

export async function list(req, res) {
  res.json(await timestamps.listTimestamps());
}

export async function getOne(req, res) {
  const item = await timestamps.getTimestamp(parseId(req.params.id));
  if (!item) throw notFoundError();
  res.json(item);
}

export async function listForTask(req, res) {
  const taskId = parseId(req.params.task, 'task ID');
  let type;
  if (req.params.type !== undefined) {
    if (req.params.type !== '0' && req.params.type !== '1') {
      throw new HttpError(400, `The type (${req.params.type}) must be 0 or 1.`);
    }
    type = Number(req.params.type);
  }
  res.json(await timestamps.listForTask(taskId, type));
}

export async function create(req, res) {
  const id = await timestamps.createTimestamp(req.body);
  res.status(201).json({ id });
}

export async function replace(req, res) {
  const id = await timestamps.replaceTimestamp(parseId(req.params.id), req.body);
  res.json({ id });
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!(await timestamps.updateTimestamp(id, req.body))) throw notFoundError();
  res.json({ id });
}

export async function remove(req, res) {
  if (!(await timestamps.deleteTimestamp(parseId(req.params.id)))) throw notFoundError();
  res.json({ message: 'Item deleted' });
}
