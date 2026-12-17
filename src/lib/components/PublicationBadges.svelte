<script lang="ts">
	import { ENTRY_STATUSES, ENTRY_VISIBILITIES, type Entry } from '#lib/entries.ts';
	import { isScheduled } from '#lib/scheduling.ts';

	let {
		entry
	}: { entry: Pick<Entry, 'status' | 'visibility'> & Partial<Pick<Entry, 'published_at'>> } =
		$props();

	let scheduled = $derived(isScheduled({ ...entry, published_at: entry.published_at ?? null }));
	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });

	const badge = 'rounded-full px-2.5 py-0.5 text-xs font-medium';
</script>

{#if entry.status === 'draft'}
	<span class={[badge, 'bg-amber-50 text-amber-700']}>{ENTRY_STATUSES.draft}</span>
{:else}
	{#if scheduled}
		<!-- Readers can't see it until this date (RLS). -->
		<span class={[badge, 'bg-violet-50 text-violet-700']}>
			Programada · {dateFormat.format(new Date(entry.published_at!))}
		</span>
	{/if}
	<span
		class={[
			badge,
			entry.visibility === 'public' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'
		]}
	>
		{ENTRY_VISIBILITIES[entry.visibility]}
	</span>
{/if}
