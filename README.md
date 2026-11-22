# n8n-nodes-polias

This is an n8n community node for [Polias](https://api.polias.eu/), a search engine with its own index, hosted in the EU.
Use it in workflows or as a tool for an AI Agent.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.
Search for `n8n-nodes-polias`.

## Operations

- **Search** – results with title, URL and a short snippet. Choose one or more areas:
  - **Web**
  - **News** from the last 30 days
  - **Law** – court decisions and legislation from the EU and European countries, with court, case number, date and source
  - **Official sources** – websites of public authorities in Germany, Austria, Switzerland and the EU

  With *Web* and other areas, the results are shared: each other area gets the count divided by the number of areas (rounded down), web gets the rest. Count 5 with *Web* and *Law* gives 3 web and 2 legal results.

  Options: count (1–10), offset, language (German, or English with a focus on technical topics), country, town, safe search, linked sub-pages.
- **AI Search** – results for AI applications, with licence details per result and, where the licence allows, a longer excerpt. With the area *Law*, the full text is included where the licence allows it.
- **Get Usage** – searches today and this month and the remaining credit. This does not count as a search.

The node can be used as a tool by the n8n AI Agent.

## Credentials

You need a Polias API key:

1. Create an account at [api.polias.eu/account](https://api.polias.eu/account), as a company or as a private person (private accounts: residents of Germany, Austria or Switzerland, 18 or older, non-commercial use only).
2. For **n8n Cloud**, choose the *confirmed email* route to the free allowance. n8n Cloud sends requests from changing addresses.
3. Copy the key (it starts with `pol_`) into the credential **Polias API** in n8n.

Each month, 1,000 searches are free for companies and 100 for private persons. More is available as packages, see [pricing](https://api.polias.eu/pricing).

## Compatibility

Tested with n8n 2.48.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Polias API documentation](https://api.polias.eu/)
- [Polias Legal](https://api.polias.eu/legal)
- Questions: hallo@polias.eu

## License

[MIT](LICENSE.md)
