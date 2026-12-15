<script lang="ts">
	import logo from '#lib/assets/logo.webp';

	// Brand mark: the blog's round badge (leaping trout and angler). Decorative: the site name is
	// always written next to it, so the image itself is hidden from screen readers.
	let { class: className = 'size-8' }: { class?: string } = $props();
</script>

<img src={logo} alt="" width="256" height="256" class={['object-contain', className]} />
