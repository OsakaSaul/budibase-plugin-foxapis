# budibase-plugin-foxapis

Budibase datasource for [FoxAPIs](https://foxapis.com/docs?ref=gh-budibase). Two queries:

| Query | What it does |
| --- | --- |
| Find a work email | The best email for a person at a company website, with its verification status. Charged only when an email is found. |
| List Form D raises | SEC Form D private-placement raises, filtered by state, industry, amount and date, one row each. |

## Install

1. Download `budibase-plugin-foxapis-<version>.tar.gz` from the [latest release](https://github.com/OsakaSaul/budibase-plugin-foxapis/releases/latest).
2. In Budibase, open Plugins, upload the file, then add a datasource named FoxAPIs.
3. Paste your FoxAPIs key in the datasource settings. A key with free starting credits: https://foxapis.com/trial?ref=gh-budibase

Each query spends credits from the account of the key; prices are at https://foxapis.com/pricing?ref=gh-budibase. The key stays in your Budibase datasource settings.

## Build and test

```
npm ci
npm test
npm run build
```

`npm run build` validates `schema.json` and writes the bundle to `dist/`.

MIT licence.

---

Part of the Fox family, made by one developer: [FoxAPIs](https://foxapis.com), [FoxPlug](https://foxplug.com), [GetFoxChat](https://getfoxchat.com) and [MentionFox](https://mentionfox.com). Every product is listed at https://github.com/OsakaSaul/OsakaSaul .
