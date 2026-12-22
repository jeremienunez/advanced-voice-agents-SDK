# Security Policy

## Supported versions

Only the latest `0.1.0-alpha.x` line receives fixes.

## Reporting a vulnerability

Please do not describe a vulnerability in a public issue.

Use **Security → Report a vulnerability** on the GitHub repository. If that
button is not offered, open an issue that only asks for a private contact,
without any detail.

Useful in a report: the affected entry point or route, the version or commit,
and the smallest steps that show the problem. Never include real API keys,
recordings, or personal data.

## What is in scope

- the published SDK (`src/`): voice sessions, tool execution policy,
  confirmations, prompt policy, adapters;
- the VOIP RTC starter in `production` mode.

The starter's `local` mode accepts identities from the URL and keeps state in
memory on purpose. It must not be exposed to a network. Authentication, tenants,
storage and secret management belong to the application that embeds the SDK; see
`APP_OWNED_INTEGRATION.md`.
