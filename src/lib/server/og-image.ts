// Share image of an entry (Open Graph, 1200×630): its cover photo, title and type.
// Drawn with satori (layout → SVG) and resvg (SVG → PNG), both on the server.
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import loraSemibold from '@fontsource/lora/files/lora-latin-600-normal.woff?inline';
import { ENTRY_TYPES, type EntryType } from '#lib/entries.ts';
import { SITE_NAME } from '#lib/seo.ts';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Satori takes React-like nodes; plain objects are enough, no React needed.
interface OgNode {
	type: string;
	props: { style?: Record<string, string | number>; children?: OgChild | OgChild[]; src?: string };
}
type OgChild = OgNode | string | null;

const h = (
	type: string,
	style: Record<string, string | number>,
	children?: OgChild | OgChild[],
	extra?: { src?: string }
): OgNode => ({ type, props: { style, children, ...extra } });

export interface OgContent {
	title: string;
	type: EntryType;
	/** Cover photo as a data URL; without it a plain river-green background is used. */
	photo: string | null;
}

/** Long titles get a smaller size so they still fit in three lines. */
export function titleFontSize(title: string): number {
	if (title.length > 70) return 54;
	if (title.length > 40) return 64;
	return 76;
}

/** The layout of the image, as satori nodes. */
export function ogMarkup({ title, type, photo }: OgContent): OgNode {
	return h(
		'div',
		{
			display: 'flex',
			position: 'relative',
			width: '100%',
			height: '100%',
			fontFamily: 'Lora',
			// Same deep river green as the site's accent; shows through when there is no photo.
			backgroundImage: 'linear-gradient(135deg, #0f4a44 0%, #0a2f2c 100%)'
		},
		[
			photo
				? h(
						'img',
						{
							position: 'absolute',
							top: 0,
							left: 0,
							width: OG_WIDTH,
							height: OG_HEIGHT,
							objectFit: 'cover'
						},
						undefined,
						{ src: photo }
					)
				: null,
			// Darker towards the bottom so white text stays readable on any photo.
			h('div', {
				position: 'absolute',
				top: 0,
				left: 0,
				width: '100%',
				height: '100%',
				backgroundImage:
					'linear-gradient(180deg, rgba(10,25,24,0.05) 0%, rgba(10,25,24,0.35) 45%, rgba(10,25,24,0.88) 100%)'
			}),
			h(
				'div',
				{
					display: 'flex',
					flexDirection: 'column',
					position: 'absolute',
					left: 64,
					right: 64,
					bottom: 56
				},
				[
					h(
						'div',
						{
							display: 'flex',
							alignSelf: 'flex-start',
							padding: '8px 20px',
							borderRadius: 999,
							backgroundColor: 'rgba(255,255,255,0.92)',
							color: '#0f4a44',
							fontSize: 26
						},
						ENTRY_TYPES[type].label
					),
					h(
						'div',
						{
							display: 'block',
							marginTop: 22,
							color: '#ffffff',
							fontSize: titleFontSize(title),
							lineHeight: 1.12,
							lineClamp: 3
						},
						title
					),
					h(
						'div',
						{ display: 'flex', marginTop: 26, color: 'rgba(255,255,255,0.85)', fontSize: 26 },
						SITE_NAME
					)
				]
			)
		]
	);
}

function fontData(): Buffer {
	return Buffer.from(loraSemibold.slice(loraSemibold.indexOf(',') + 1), 'base64');
}

/** Renders the share image as PNG bytes. */
export async function renderOgImage(content: OgContent): Promise<Uint8Array> {
	const svg = await satori(ogMarkup(content), {
		width: OG_WIDTH,
		height: OG_HEIGHT,
		fonts: [{ name: 'Lora', data: fontData(), weight: 600, style: 'normal' }]
	});
	return new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
}

/** Downloads a photo and turns it into a data URL satori can embed; null if it fails. */
export async function photoDataUrl(url: string, fetcher: typeof fetch = fetch) {
	try {
		const response = await fetcher(url);
		if (!response.ok) return null;
		const type = response.headers.get('content-type') ?? 'image/jpeg';
		// satori can't decode WebP; the originals are always JPEG.
		if (!/^image\/(jpeg|png)/.test(type)) return null;
		const bytes = Buffer.from(await response.arrayBuffer());
		return `data:${type};base64,${bytes.toString('base64')}`;
	} catch {
		return null;
	}
}
