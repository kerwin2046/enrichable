import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyModelEndpoint, endpointIdFor } from '../src/lib/model-endpoints';
import { DEFAULT_MODEL } from '../src/lib/types';

test('an empty base URL is official OpenAI and an unknown URL is custom', () => {
	assert.equal(endpointIdFor(''), 'openai');
	assert.equal(endpointIdFor('https://api.deepseek.com/v1/'), 'deepseek');
	assert.equal(endpointIdFor('https://models.example/v1'), 'custom');
});

test('choosing a preset fills its Chat Completions URL and replaces an official model', () => {
	assert.deepEqual(applyModelEndpoint({ model: DEFAULT_MODEL, openaiBaseUrl: '' }, 'deepseek'), { model: 'deepseek-chat', openaiBaseUrl: 'https://api.deepseek.com/v1' });
	assert.deepEqual(applyModelEndpoint({ model: 'my-finetune', openaiBaseUrl: '' }, 'groq'), { openaiBaseUrl: 'https://api.groq.com/openai/v1' });
	assert.deepEqual(applyModelEndpoint({ model: 'deepseek-chat', openaiBaseUrl: 'https://api.deepseek.com/v1' }, 'openai'), { model: DEFAULT_MODEL, openaiBaseUrl: '' });
});

test('custom keeps the URL the user already typed', () => {
	assert.deepEqual(applyModelEndpoint({ model: 'llama', openaiBaseUrl: 'https://models.example/v1' }, 'custom'), { openaiBaseUrl: 'https://models.example/v1' });
});
