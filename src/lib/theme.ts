/**
 * Colour theme: light, dark or whatever the system says. The choice is kept in localStorage and the
 * `dark` class on <html> drives Tailwind's `dark:` variant. app.html runs the same logic inline before
 * the first paint, so a reload never flashes the wrong theme; keep both in sync.
 */
export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'theme';

/** Browser bar colour for each theme: the page background (stone-50 / stone-950). */
export const THEME_COLORS = { light: '#fafaf9', dark: '#0c0a09' } as const;

export const THEME_CHOICES: { value: ThemeChoice; label: string }[] = [
	{ value: 'light', label: 'Claro' },
	{ value: 'dark', label: 'Oscuro' },
	{ value: 'system', label: 'Sistema' }
];

export function parseThemeChoice(value: unknown): ThemeChoice {
	return value === 'light' || value === 'dark' ? value : 'system';
}

/** Whether a choice ends up dark, given the system preference. */
export function isDark(choice: ThemeChoice, systemPrefersDark: boolean) {
	return choice === 'dark' || (choice === 'system' && systemPrefersDark);
}

export function readThemeChoice(): ThemeChoice {
	try {
		return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY));
	} catch {
		// Storage can be blocked (private mode, strict cookie settings): fall back to the system.
		return 'system';
	}
}

export function saveThemeChoice(choice: ThemeChoice) {
	try {
		if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
		else localStorage.setItem(THEME_STORAGE_KEY, choice);
	} catch {
		// Not persisted, but still applied for this page.
	}
}

/**
 * Applies a choice to the document: the `dark` class and the browser bar colour. With an explicit
 * choice both theme-color metas take that theme's colour, so their media queries can't contradict it.
 */
export function applyTheme(choice: ThemeChoice) {
	const systemDark = matchMedia('(prefers-color-scheme: dark)').matches;
	document.documentElement.classList.toggle('dark', isDark(choice, systemDark));
	for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
		const metaTheme = meta.media.includes('dark') ? 'dark' : 'light';
		meta.content = THEME_COLORS[choice === 'system' ? metaTheme : choice];
	}
}
