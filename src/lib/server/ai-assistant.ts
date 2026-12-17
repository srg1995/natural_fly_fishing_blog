import Anthropic from '@anthropic-ai/sdk';

// Writing assistant for the admin: proposes an excerpt for an entry and an alt text for a photo.
// Suggestions are only returned to the form; nothing is saved until the author accepts and saves.

export const AI_MODEL = 'claude-opus-5-5';
const EXCERPT_MAX_LENGTH = 220;
const ALT_MAX_LENGTH = 160;
/** Enough of the body to understand the entry without sending very long texts. */
const BODY_CONTEXT_CHARS = 8000;

const SYSTEM = `Ayudas al autor de un blog personal de pesca a mosca (montaje de moscas, entrenamientos de lance, campeonatos y jornadas de pesca en río). Escribes en español de España, con tono cercano y preciso, sin emojis, sin comillas alrededor de la respuesta y sin preámbulos: responde solo con el texto pedido.`;

export type SuggestionResult = { ok: true; text: string } | { ok: false; error: string };

/** Cleans the model's answer: one paragraph, no wrapping quotes, within the length limit. */
export function cleanSuggestion(text: string, maxLength: number): string {
	let clean = text.replace(/\s+/g, ' ').trim();
	clean = clean.replace(/^["'«“]+|["'»”]+$/g, '').trim();
	if (clean.length <= maxLength) return clean;
	const cut = clean.slice(0, maxLength - 1);
	const lastSpace = cut.lastIndexOf(' ');
	return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

export function excerptPrompt(input: { title: string; type: string; body: string }) {
	const body = input.body.slice(0, BODY_CONTEXT_CHARS);
	return `Escribe la entradilla de esta entrada: una o dos frases (máximo ${EXCERPT_MAX_LENGTH} caracteres) que inviten a leerla y sirvan también como descripción para buscadores. No repitas el título tal cual.

Tipo: ${input.type}
Título: ${input.title}

Cuerpo (Markdown):
${body || '(sin cuerpo todavía)'}`;
}

export function altTextPrompt(entryTitle: string) {
	return `Escribe el texto alternativo de esta foto para lectores de pantalla (máximo ${ALT_MAX_LENGTH} caracteres): describe lo que se ve y lo relevante para la pesca (mosca, pez, río, material). No empieces con «Imagen de» ni «Foto de». La foto pertenece a la entrada «${entryTitle}».`;
}

/** Small per-user limit per server instance, so a stuck button can't run up the bill. */
export class RateLimiter {
	private hits = new Map<string, number[]>();
	constructor(
		private readonly max: number,
		private readonly windowMs: number
	) {}

	take(key: string, now = Date.now()): boolean {
		const recent = (this.hits.get(key) ?? []).filter((at) => now - at < this.windowMs);
		if (recent.length >= this.max) {
			this.hits.set(key, recent);
			return false;
		}
		recent.push(now);
		this.hits.set(key, recent);
		return true;
	}
}

export const assistantLimiter = new RateLimiter(20, 10 * 60 * 1000);

type Content = Anthropic.Beta.BetaContentBlockParam[];

async function ask(
	apiKey: string | undefined,
	content: Content,
	maxLength: number
): Promise<SuggestionResult> {
	if (!apiKey)
		return { ok: false, error: 'El asistente no está configurado (falta ANTHROPIC_API_KEY).' };

	const client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
	try {
		const response = await client.beta.messages.create({
			model: AI_MODEL,
			max_tokens: 2000,
			// Short, simple writing: low effort keeps it quick and cheap.
			output_config: { effort: 'low' },
			// If a safety classifier declines, the API retries on a fallback model in the same call.
			betas: ['server-side-fallback-2026-07-01'],
			fallbacks: 'default',
			system: SYSTEM,
			messages: [{ role: 'user', content }]
		});

		if (response.stop_reason === 'refusal') {
			return { ok: false, error: 'El asistente no ha querido responder a esta petición.' };
		}
		const text = response.content
			.flatMap((block) => (block.type === 'text' ? [block.text] : []))
			.join(' ');
		const clean = cleanSuggestion(text, maxLength);
		return clean
			? { ok: true, text: clean }
			: { ok: false, error: 'El asistente no ha devuelto nada.' };
	} catch (error) {
		if (error instanceof Anthropic.RateLimitError) {
			return { ok: false, error: 'El asistente está saturado. Prueba en un momento.' };
		}
		if (error instanceof Anthropic.AuthenticationError) {
			console.error('[ai-assistant] invalid API key');
			return { ok: false, error: 'La clave del asistente no es válida.' };
		}
		if (error instanceof Anthropic.APIError) {
			console.error('[ai-assistant]', error.status, error.message);
			return { ok: false, error: 'El asistente ha fallado. Inténtalo de nuevo.' };
		}
		console.error('[ai-assistant]', error);
		return { ok: false, error: 'No se ha podido contactar con el asistente.' };
	}
}

export function suggestExcerpt(
	apiKey: string | undefined,
	input: { title: string; type: string; body: string }
) {
	return ask(apiKey, [{ type: 'text', text: excerptPrompt(input) }], EXCERPT_MAX_LENGTH);
}

export function suggestAltText(
	apiKey: string | undefined,
	image: { base64: string; mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' },
	entryTitle: string
) {
	return ask(
		apiKey,
		[
			{
				type: 'image',
				source: { type: 'base64', media_type: image.mediaType, data: image.base64 }
			},
			{ type: 'text', text: altTextPrompt(entryTitle) }
		],
		ALT_MAX_LENGTH
	);
}
