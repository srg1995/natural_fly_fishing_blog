<script lang="ts">
	import {
		THEME_CHOICES,
		applyTheme,
		readThemeChoice,
		saveThemeChoice,
		type ThemeChoice
	} from '#lib/theme.ts';

	// Light / dark / system switch. The server can't know the saved choice, so it renders "system"
	// and the real value is read once the component mounts (the page itself was already themed by app.html).
	let choice: ThemeChoice = $state('system');
	const name = $props.id();

	$effect(() => {
		choice = readThemeChoice();
		// While following the system, react when it changes (e.g. the OS switches at sunset).
		const media = matchMedia('(prefers-color-scheme: dark)');
		const onChange = () => applyTheme(readThemeChoice());
		media.addEventListener('change', onChange);
		return () => media.removeEventListener('change', onChange);
	});

	function select(value: ThemeChoice) {
		choice = value;
		saveThemeChoice(value);
		applyTheme(value);
	}

	const icons: Record<ThemeChoice, string> = {
		light:
			'M12 3v1.5M12 19.5V21M4.6 4.6l1.1 1.1M18.3 18.3l1.1 1.1M3 12h1.5M19.5 12H21M4.6 19.4l1.1-1.1M18.3 5.7l1.1-1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
		dark: 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z',
		system:
			'M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 14.5v-9ZM9 20h6M12 16v4'
	};
</script>

<fieldset
	class="flex items-center gap-0.5 rounded-full border border-stone-200 bg-white/70 p-0.5 dark:border-stone-800 dark:bg-stone-900/70"
>
	<legend class="sr-only">Tema</legend>
	{#each THEME_CHOICES as option (option.value)}
		<label
			title={option.label}
			class={[
				'flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-river-600 dark:has-[:focus-visible]:outline-river-400',
				choice === option.value
					? 'bg-stone-200 text-stone-900 dark:bg-stone-700 dark:text-stone-50'
					: 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-50'
			]}
		>
			<input
				type="radio"
				{name}
				value={option.value}
				checked={choice === option.value}
				onchange={() => select(option.value)}
				class="sr-only"
			/>
			<svg
				viewBox="0 0 24 24"
				class="size-4"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
				aria-hidden="true"
			>
				<path d={icons[option.value]} stroke-linecap="round" stroke-linejoin="round" />
			</svg>
			<span class="sr-only">{option.label}</span>
		</label>
	{/each}
</fieldset>
