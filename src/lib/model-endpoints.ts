import { DEFAULT_MODEL, SUGGESTED_MODELS } from './types';

export type ModelEndpoint = {
	id: string;
	label: string;
	/** Empty keeps the official OpenAI Responses API. Any other value uses Chat Completions at that base URL. */
	baseUrl: string;
	/** Applied when the current model is an official OpenAI ID or another preset's model. */
	model?: string;
};

/** OpenAI-compatible Chat Completions endpoints. The key stays in the OpenAI connection and is sent as a Bearer token. */
export const MODEL_ENDPOINTS: readonly ModelEndpoint[] = [
	{ id: 'openai', label: 'OpenAI', baseUrl: '' },
	{ id: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
	{ id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1' },
	{ id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1' },
	{ id: 'together', label: 'Together', baseUrl: 'https://api.together.xyz/v1' },
	{ id: 'moonshot', label: 'Moonshot', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
	{ id: 'ark', label: 'Volcengine Ark', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
	{ id: 'dashscope', label: 'Alibaba DashScope', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
	{ id: 'siliconflow', label: 'SiliconFlow', baseUrl: 'https://api.siliconflow.cn/v1' },
] as const satisfies readonly ModelEndpoint[];

export const CUSTOM_ENDPOINT: ModelEndpoint = { id: 'custom', label: 'Custom endpoint', baseUrl: '' };
export const MODEL_ENDPOINT_CHOICES = [...MODEL_ENDPOINTS, CUSTOM_ENDPOINT];

const presetModels = new Set(MODEL_ENDPOINTS.flatMap((endpoint) => endpoint.model ? [endpoint.model] : []));
const officialModels = new Set<string>(SUGGESTED_MODELS);

function normalize(url: string) {
	return url.trim().replace(/\/+$/, '');
}

/** Preset whose base URL matches, official OpenAI when the URL is empty, otherwise a custom endpoint. */
export function endpointIdFor(baseUrl: string): string {
	const url = normalize(baseUrl);
	if (!url) return 'openai';
	return MODEL_ENDPOINTS.find((endpoint) => endpoint.baseUrl === url)?.id ?? 'custom';
}

/** Models offered for this endpoint. A custom endpoint offers only what the user types. */
export function modelSuggestions(endpointId: string): readonly string[] {
	if (endpointId === 'openai') return SUGGESTED_MODELS;
	const model = MODEL_ENDPOINTS.find((endpoint) => endpoint.id === endpointId)?.model;
	return model ? [model] : [];
}

/** Base URL and, when the current model belongs to another endpoint, the preset's model ID. */
export function applyModelEndpoint(current: { model: string; openaiBaseUrl: string }, endpointId: string): { model?: string; openaiBaseUrl: string } {
	if (endpointId === 'custom') return { openaiBaseUrl: current.openaiBaseUrl };
	const endpoint = MODEL_ENDPOINTS.find((item) => item.id === endpointId);
	if (!endpoint) return { openaiBaseUrl: current.openaiBaseUrl };
	const patch: { model?: string; openaiBaseUrl: string } = { openaiBaseUrl: endpoint.baseUrl };
	const replaceable = officialModels.has(current.model) || presetModels.has(current.model);
	if (endpoint.id === 'openai') {
		if (presetModels.has(current.model)) patch.model = DEFAULT_MODEL;
		return patch;
	}
	if (endpoint.model && replaceable) patch.model = endpoint.model;
	return patch;
}
