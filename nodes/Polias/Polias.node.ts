import {
	NodeConnectionTypes,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type INodeType,
	type INodeTypeDescription,
} from 'n8n-workflow';

const COUNT_PARAM: Record<string, string> = { recht: 'recht_count', news: 'news_count' };

/**
 * Shares the results between web and the other areas. Without explicit shares, the API adds news and
 * legal results to a web search only when they match the query well. Each other area gets
 * count / number of areas (rounded down), web gets the rest.
 */
async function shareResults(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const areas = this.getNodeParameter('resultFilter', []) as string[];
	const others = areas.filter((area) => area in COUNT_PARAM);
	if (!areas.includes('web') || others.length === 0) return requestOptions;
	const count = this.getNodeParameter('options.count', 10) as number;
	const share = Math.floor(count / areas.length);
	if (share < 1) return requestOptions;
	const qs = { ...(requestOptions.qs ?? {}) };
	for (const area of others) qs[COUNT_PARAM[area]] = share;
	return { ...requestOptions, qs };
}

/**
 * Sends the chosen country as `country`. For Germany, Austria and Switzerland, pages from the
 * chosen country are preferred.
 */
async function selectCountry(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const read = (name: string) => String(this.getNodeParameter(name, '') ?? '').trim().toLowerCase();
	const code = read('options.countryCode') || read('options.land');
	if (!code) return requestOptions;
	const qs = { ...(requestOptions.qs ?? {}), country: code.toUpperCase() } as IDataObject;
	return { ...requestOptions, qs };
}

export class Polias implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Polias',
		name: 'polias',
		icon: { light: 'file:polias.svg', dark: 'file:polias.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{ {"search": "Search", "ki": "AI Search", "usage": "Get Usage"}[$parameter["operation"]] }}',
		description: 'Search the web, news, official sources and law with Polias',
		defaults: { name: 'Polias' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'poliasApi', required: true }],
		requestDefaults: {
			baseURL: 'https://api.polias.eu/v1',
			headers: { Accept: 'application/json' },
		},
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				default: 'search',
				options: [
					{
						name: 'Search',
						value: 'search',
						action: 'Search the web news official sources or law',
						description: 'Results with title, URL and a short snippet',
						routing: { request: { method: 'GET', url: '/search' } },
					},
					{
						name: 'AI Search',
						value: 'ki',
						action: 'Search with excerpts and licence details for AI',
						description:
							'Results for AI applications: licence details per result and, where the licence allows, a longer excerpt',
						routing: { request: { method: 'GET', url: '/ki' } },
					},
					{
						name: 'Get Usage',
						value: 'usage',
						action: 'Get searches today this month and remaining credit',
						description: 'Free, does not count as a search',
						routing: { request: { method: 'GET', url: '/usage' } },
					},
				],
			},

			// ── Search and AI Search ─────────────────────────────────────────────
			{
				displayName: 'Query',
				name: 'q',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'e.g. renewable energy subsidies Germany',
				description: 'Search query, up to 200 characters. Case numbers, ECLI and citations work too.',
				displayOptions: { show: { operation: ['search', 'ki'] } },
				routing: { send: { type: 'query', property: 'q' } },
			},
			{
				displayName: 'Areas',
				name: 'resultFilter',
				type: 'multiOptions',
				default: [],
				description:
					'What the search returns. Empty means web search, with matching legal results mixed in. Each area comes as its own block. At most 10 results per request, however many areas you choose: with Web and other areas, each other area gets Count divided by the number of areas (rounded down) and Web gets the rest, e.g. Count 5 with Web and Law gives 3 web and 2 legal results.',
				displayOptions: { show: { operation: ['search'] } },
				options: [
					{ name: 'Web', value: 'web' },
					{ name: 'News (Last 30 Days)', value: 'news' },
					{ name: 'Law', value: 'recht' },
					{ name: 'Official Sources', value: 'amtlich', description: 'Not together with Web' },
				],
				routing: {
					send: {
						type: 'query',
						property: 'result_filter',
						value: '={{ $value.length ? $value.join(",") : undefined }}',
						preSend: [shareResults],
					},
				},
			},
			{
				displayName: 'Areas',
				name: 'scope',
				type: 'multiOptions',
				default: [],
				description: 'Which blocks the AI search returns. Empty means web and news.',
				displayOptions: { show: { operation: ['ki'] } },
				options: [
					{ name: 'Web', value: 'web' },
					{ name: 'News', value: 'news' },
					{ name: 'Law (With Full Text Where the Licence Allows)', value: 'legal' },
				],
				routing: {
					send: {
						type: 'query',
						property: 'scope',
						value: '={{ $value.length ? $value.join(",") : undefined }}',
					},
				},
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { operation: ['search', 'ki'] } },
				options: [
					{
						displayName: 'Count',
						name: 'count',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 10 },
						default: 10,
						description: 'Results per request (1–10)',
						routing: { send: { type: 'query', property: 'count' } },
					},
					{
						displayName: 'Country',
						name: 'land',
						type: 'options',
						default: 'de',
						displayOptions: { show: { '/operation': ['search'] } },
						description:
							'Search in this country. For Germany, Austria and Switzerland, pages from the chosen country are preferred. Choose Ireland for searches in English. The countries for News and Official Sources are listed at https://api.polias.eu/search.',
						options: [
							{ name: 'Austria', value: 'at' },
							{ name: 'Belgium (News Only)', value: 'be' },
							{ name: 'Bulgaria', value: 'bg' },
							{ name: 'Denmark', value: 'dk' },
							{ name: 'Estonia', value: 'ee' },
							{ name: 'Finland', value: 'fi' },
							{ name: 'Germany', value: 'de' },
							{ name: 'Ireland', value: 'ie' },
							{ name: 'Italy (News Only)', value: 'it' },
							{ name: 'Latvia', value: 'lv' },
							{ name: 'Liechtenstein', value: 'li' },
							{ name: 'Lithuania', value: 'lt' },
							{ name: 'Netherlands', value: 'nl' },
							{ name: 'Norway', value: 'no' },
							{ name: 'Poland', value: 'pl' },
							{ name: 'Sweden', value: 'se' },
							{ name: 'Switzerland', value: 'ch' },
							{ name: 'United States (News Only)', value: 'us' },
						],
						routing: { send: { preSend: [selectCountry] } },
					},
					{
						displayName: 'Country',
						name: 'land',
						type: 'options',
						default: 'de',
						displayOptions: { show: { '/operation': ['ki'] } },
						description:
							'Search in this country. For Germany, Austria and Switzerland, pages from the chosen country are preferred. Choose Ireland for searches in English.',
						options: [
							{ name: 'Austria', value: 'at' },
							{ name: 'Bulgaria', value: 'bg' },
							{ name: 'Denmark', value: 'dk' },
							{ name: 'Estonia', value: 'ee' },
							{ name: 'Finland', value: 'fi' },
							{ name: 'Germany', value: 'de' },
							{ name: 'Ireland', value: 'ie' },
							{ name: 'Latvia', value: 'lv' },
							{ name: 'Liechtenstein', value: 'li' },
							{ name: 'Lithuania', value: 'lt' },
							{ name: 'Netherlands', value: 'nl' },
							{ name: 'Norway', value: 'no' },
							{ name: 'Poland', value: 'pl' },
							{ name: 'Sweden', value: 'se' },
							{ name: 'Switzerland', value: 'ch' },
						],
						routing: { send: { preSend: [selectCountry] } },
					},
					{
						displayName: 'Country Code',
						name: 'countryCode',
						type: 'string',
						default: '',
						placeholder: 'e.g. NL',
						displayOptions: { show: { '/operation': ['search', 'ki'] } },
						description:
							'Two-letter code of a country that is not in the Country list yet. If both are set, Country Code is used.',
						routing: { send: { preSend: [selectCountry] } },
					},
					{
						displayName: 'Include Linked Sub-Pages',
						name: 'links',
						type: 'boolean',
						default: false,
						description: 'Whether to also return the sub-pages each result links to (Search only)',
						routing: {
							send: { type: 'query', property: 'links', value: '={{ $value ? 1 : undefined }}' },
						},
					},
					{
						displayName: 'Language',
						name: 'lang',
						type: 'options',
						default: 'de',
						description:
							'Older option that still works. Use Country instead: if both are set, Country is used.',
						options: [
							{ name: 'German', value: 'de' },
							{ name: 'English', value: 'en' },
						],
						routing: { send: { type: 'query', property: 'lang' } },
					},
					{
						displayName: 'Offset',
						name: 'offset',
						type: 'number',
						typeOptions: { minValue: 0, maxValue: 90 },
						default: 0,
						description: 'Start at this result (page 2 = 10)',
						routing: { send: { type: 'query', property: 'offset' } },
					},
					{
						displayName: 'Safe Search',
						name: 'safe',
						type: 'boolean',
						default: true,
						description: 'Whether the safe search filter is on',
						routing: {
							send: { type: 'query', property: 'safe', value: '={{ $value ? undefined : 0 }}' },
						},
					},
					{
						displayName: 'Town',
						name: 'ort',
						type: 'string',
						default: '',
						placeholder: 'e.g. Freiburg im Breisgau',
						description:
							'A municipality in Germany, Austria or Switzerland; works as if it were in the query (German only)',
						routing: { send: { type: 'query', property: 'ort' } },
					},
				],
			},
		],
	};
}
