import * as options from '../services/options.js';
import { parseId, notFoundError } from '../utils/http.js';

export async function getOne(req, res) {
  const record = await options.getOptions(parseId(req.params.id));
  if (!record) throw notFoundError();
  res.json(record);
}

export async function replace(req, res) {
  const id = await options.replaceOptions(parseId(req.params.id), req.body);
  res.json({ id });
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!(await options.updateOptions(id, req.body))) throw notFoundError();
  res.json({ id });
}
