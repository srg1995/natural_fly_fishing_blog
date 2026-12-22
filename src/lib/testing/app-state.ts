// Stand-in for $app/state in component tests, where no SvelteKit app is running.
export function fakeAppState(pathname: string) {
	return {
		page: {
			url: new URL(pathname, 'http://localhost'),
			params: {},
			data: {},
			form: null,
			status: 200
		}
	};
}
