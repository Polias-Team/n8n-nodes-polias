import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PoliasApi implements ICredentialType {
	name = 'poliasApi';

	displayName = 'Polias API';

	icon: Icon = { light: 'file:../icons/polias.svg', dark: 'file:../icons/polias.svg' };

	documentationUrl = 'https://api.polias.eu/access';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your key from api.polias.eu/account (starts with "pol_"). For n8n Cloud choose the "confirmed email" route, since requests come from changing addresses.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.polias.eu/v1',
			url: '/usage',
		},
	};
}
