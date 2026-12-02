import { z } from 'zod';
import { HttpError } from '../utils/http.js';

// Checks req.body against a zod schema before the controller runs.
// mode 'full'    -> every required field must be there (POST, PUT)
// mode 'partial' -> only the fields that were sent are checked (PATCH)
export function validateBody(schema, mode = 'full') {
  const finalSchema = mode === 'partial' ? partialWithoutDefaults(schema) : schema;

  return (req, res, next) => {
    const result = finalSchema.safeParse(req.body ?? {});

    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.') || 'body';
      return next(new HttpError(400, `${field} ${friendlyMessage(issue)}`));
    }
    if (mode === 'partial' && Object.keys(result.data).length === 0) {
      return next(new HttpError(400, 'No valid fields to update'));
    }
    req.body = result.data;
    next();
  };
}

// For PATCH we must not fill in defaults, or we would overwrite fields
// the user did not send. So we drop defaults and make every field optional.
function partialWithoutDefaults(schema) {
  const shape = {};
  for (const [key, field] of Object.entries(schema.shape)) {
    const inner = field instanceof z.ZodDefault ? field.unwrap() : field;
    shape[key] = inner.optional();
  }
  return z.object(shape);
}

// Turns zod's default type messages into short, readable ones.
function friendlyMessage(issue) {
  if (issue.code === 'invalid_type') {
    return issue.message.includes('undefined') ? 'is required' : `must be a ${issue.expected}`;
  }
  return issue.message;
}
