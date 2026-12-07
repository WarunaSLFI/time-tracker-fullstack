# API contract

The REST API that the React client uses. The server must follow this contract
so the client works without changes.

- Base URL (local): `http://localhost:3010`
- All requests and responses use JSON.
- Errors always look like: `{ "error": "Short description" }`

## Resources

### Task

| Field             | Type    | Notes                                    |
| ----------------- | ------- | ---------------------------------------- |
| `id`              | integer | Set by the server                        |
| `name`            | string  | Required, 1–100 characters               |
| `tags`            | string  | Comma-separated tag ids, e.g. `"1,4"`. See below. |
| `additional_data` | string  | Optional, defaults to `""`               |

Each id in `tags` must be an existing tag, otherwise the request fails with
`400 { "error": "Unknown tag id: 9" }` and nothing is saved. Repeated ids are
dropped and the order is kept, so `"3,1,3"` is saved as `"3,1"`. When a tag is
deleted, it is also removed from every task.

### Tag

| Field             | Type    | Notes                        |
| ----------------- | ------- | ---------------------------- |
| `id`              | integer | Set by the server            |
| `name`            | string  | Required, 1–40 characters    |
| `additional_data` | string  | Optional, defaults to `""`   |

### Timestamp

One row is written every time a task is started or stopped.

| Field       | Type    | Notes                                              |
| ----------- | ------- | -------------------------------------------------- |
| `id`        | integer | Set by the server                                  |
| `timestamp` | string  | Local time, format `YYYY-MM-DD HH:mm:ss.SSS`       |
| `task`      | integer | Id of the task                                     |
| `type`      | integer | `0` = start (activation), `1` = stop (deactivation) |

### Options

A single settings record (id `1`) for the whole app.

| Field              | Type    | Notes                                   |
| ------------------ | ------- | --------------------------------------- |
| `id`               | integer | Always `1` in this app                  |
| `theme`            | string  | `default`, `dark` or `contrast`         |
| `alternative`      | integer | `0` = default mode, `1` = alternative   |
| `own_textual_data` | string  | Free text, optional                     |

## Endpoints

### Tasks, tags and timestamps

These three work the same way. `:resource` is `tasks`, `tags` or `timestamps`.

| Method   | Path               | Body             | Success response                     |
| -------- | ------------------ | ---------------- | ------------------------------------ |
| `GET`    | `/:resource`       | –                | `200` array of items                 |
| `GET`    | `/:resource/:id`   | –                | `200` one item                       |
| `POST`   | `/:resource`       | new item         | `201` `{ "id": 7 }`                  |
| `PUT`    | `/:resource/:id`   | full item        | `200` `{ "id": 7 }` (create or replace) |
| `PATCH`  | `/:resource/:id`   | some fields      | `200` `{ "id": 7 }`                  |
| `DELETE` | `/:resource/:id`   | –                | `200` `{ "message": "Item deleted" }` |

### Options

| Method  | Path           | Body         | Success response      |
| ------- | -------------- | ------------ | --------------------- |
| `GET`   | `/options/:id` | –            | `200` the options     |
| `PUT`   | `/options/:id` | full options | `200` `{ "id": 1 }`   |
| `PATCH` | `/options/:id` | some fields  | `200` `{ "id": 1 }`   |

### Timestamps of one task

| Method | Path                         | Success response                                   |
| ------ | ---------------------------- | -------------------------------------------------- |
| `GET`  | `/timesfortask/:task`        | `200` all timestamps of the task, oldest first     |
| `GET`  | `/timesfortask/:task/:type`  | `200` only starts (`0`) or only stops (`1`)        |

### Health check

| Method | Path      | Success response      |
| ------ | --------- | --------------------- |
| `GET`  | `/health` | `200` `{ "status": "ok" }` |

## Error responses

| Status | When                                         | Example body                              |
| ------ | -------------------------------------------- | ----------------------------------------- |
| `400`  | Invalid id or invalid body                   | `{ "error": "name is required" }`         |
| `404`  | Item or route not found                      | `{ "error": "Item not found" }`           |
| `500`  | Unexpected server error                      | `{ "error": "Internal server error" }`    |

The client looks for the exact text `Item not found` when the options record
does not exist yet, so that message must stay the same.
