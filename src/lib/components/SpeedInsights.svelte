<script lang="ts">
	// Vercel Speed Insights: real visitors' Core Web Vitals (LCP, CLS, INP…) per route.
	// It sets no cookies and stores nothing on the device, so no consent banner is needed.
	// The package's SvelteKit helper still uses $app/stores, which Kit 3 removed, so the generic
	// script is injected here and told about route changes through $app/state.
	import { injectSpeedInsights } from '@vercel/speed-insights';
	import { page } from '$app/state';

	let insights: ReturnType<typeof injectSpeedInsights> = null;

	$effect(() => {
		const route = page.route.id;
		if (insights) insights.setRoute(route);
		else insights = injectSpeedInsights({ route, framework: 'sveltekit' });
	});
</script>
