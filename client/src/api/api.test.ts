import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '../config.ts';
import { createTask, fetchOptions, fetchTags } from './api.ts';

/** Replaces fetch() with a mock that answers with the given body and status. */
function mockFetch(body: string, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(body, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api', () => {
  it('sends new items as JSON and resolves with the id of the created item', async () => {
    const fetchMock = mockFetch('{"id":"7"}', 201);
    await expect(createTask('Write report', '1,4')).resolves.toBe(7);
    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Write report', tags: '1,4', additional_data: '' }),
    });
  });

  it('rejects with the server error message, even when the status is 200', async () => {
    mockFetch('{"error":"Database is busy"}', 200);
    await expect(fetchTags()).rejects.toThrow('The server could not handle the request (GET /tags): Database is busy');

    mockFetch('', 500);
    await expect(fetchTags()).rejects.toThrow('(GET /tags): HTTP status 500');

    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(fetchTags()).rejects.toThrow('Could not connect to the server');
  });

  it('resolves with null when the options record does not exist yet', async () => {
    mockFetch('{"error":"Item not found"}', 404);
    await expect(fetchOptions()).resolves.toBeNull();

    mockFetch('{"error":"Internal server error"}', 500);
    await expect(fetchOptions()).rejects.toThrow('Internal server error');
  });
});
