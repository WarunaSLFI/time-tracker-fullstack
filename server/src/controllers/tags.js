import * as tags from '../services/tags.js';
import { parseId, notFoundError } from '../utils/http.js';

export async function list(req, res) {
  res.json(await tags.listTags());
}

export async function getOne(req, res) {
  const tag = await tags.getTag(parseId(req.params.id));
  if (!tag) throw notFoundError();
  res.json(tag);
}

export async function create(req, res) {
  const id = await tags.createTag(req.body);
  res.status(201).json({ id });
}

export async function replace(req, res) {
  const id = await tags.replaceTag(parseId(req.params.id), req.body);
  res.json({ id });
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!(await tags.updateTag(id, req.body))) throw notFoundError();
  res.json({ id });
}

export async function remove(req, res) {
  if (!(await tags.deleteTag(parseId(req.params.id)))) throw notFoundError();
  res.json({ message: 'Item deleted' });
}
