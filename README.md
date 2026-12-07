# Keja Direct

A mobile-first rental marketplace with GPS-stamped proof videos, Appwrite email/password accounts, private listing moderation, and M-Pesa services.

## Development

```sh
bun install
bun run dev
```

The app uses Appwrite Cloud in Frankfurt. Public client configuration is included in [`.env.example`](./.env.example); no Appwrite API key belongs in frontend environment variables. See [APPWRITE_SETUP.md](./APPWRITE_SETUP.md) for collection attributes, access rules, required function configuration, and GitHub Pages setup.

## Deployment

Push to `main` to build and deploy the static Vite app to GitHub Pages. The repository base path is `/proof-and-place-listings/`. Configure GitHub Pages to use **GitHub Actions**, and add `bree802.github.io` as a Web platform in the Appwrite project.
