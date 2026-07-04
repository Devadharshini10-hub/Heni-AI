const axios = require('axios');

const PY_API_URL = process.env.PY_API_URL || 'http://backend-py:8000';
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY;

/**
 * Calls backend-py's internal, non-streaming Groq completion endpoint.
 * Used for one-shot AI tasks triggered from Node routes (e.g. summarizing
 * meeting notes) where we don't want to stream over SSE.
 *
 * Throws on any failure — callers should catch and turn it into a clean
 * HTTP error response, same as every other route in this service.
 */
async function getAiCompletion(messages, model = 'llama-3.1-8b-instant') {
  if (!INTERNAL_API_KEY) {
    throw new Error('INTERNAL_API_KEY is not set in backend-node environment');
  }

  const response = await axios.post(
    `${PY_API_URL}/api/internal/complete`,
    { messages, model },
    {
      headers: { 'X-Internal-Api-Key': INTERNAL_API_KEY },
      timeout: 30000,
    }
  );

  return response.data.content;
}

module.exports = { getAiCompletion };
