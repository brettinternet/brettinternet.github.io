---
type: post
title: acred
publishDate: 2027-01-01
description: Autofill for coding agents
hide_title: true
hide_date: true
hide_image: true
comments: false
card_image: demo.gif
resources:
    - src: app-icon.png
      params:
          alt: acred app icon
    - src: demo.gif
      params:
          alt:
              acred signing in with a password and code, then refusing a
              look-alike site
---

{{< raw >}}

<div class="flex justify-center">
  <img width="128" height="128" loading="lazy" decoding="async" src="./app-icon.png" alt="acred app icon" class="my-3 rounded-xl" />
</div>

<h1 align="center">acred</h1>
{{< /raw >}}

[`acred`](https://github.com/brettinternet/acred) is autofill for coding agents.
The agent asks, acred fills the login from your OS secret store or another
password manager, and the agent gets back "signed in" instead of your password.

![acred signing in with a password and code, then refusing a look-alike site](demo.gif)

## Features

- Usernames, passwords, and TOTP codes in one `fill`, across pages
- macOS Keychain, Linux keyring, or encrypted files for CI
- Values from 1Password, Bitwarden, or any command
- MCP server that works alongside Chrome DevTools or Playwright MCP
- TUI for managing accounts

## In development

Create a test user with a generated password nobody sees, on any local port:

```sh
acred account add dev-user \
  --site 'http://localhost:*' --generate-password

# on the sign-up page
acred fill dev-user --only username,new-password --submit

# on the sign-in page
acred fill dev-user
```

Give your agent a browser and acred, sharing one profile per worktree:

```json
{
    "mcpServers": {
        "chrome-devtools": {
            "command": "bunx",
            "args": [
                "chrome-devtools-mcp@latest",
                "--userDataDir=.acred/profile",
                "--chromeArg=--remote-debugging-port=0"
            ]
        },
        "acred": { "command": "acred", "args": ["mcp"] }
    }
}
```

The agent calls `fill` and learns what happened, not what was typed:

```json
{
    "alias": "dev-user",
    "origin": "http://localhost:3000",
    "filled": ["username", "password"],
    "submitted": true
}
```

An agent with a shell or page scripting can still get at a password, so use
[dedicated test accounts](https://github.com/brettinternet/acred/blob/main/docs/design.md#trust-boundaries).

## Install

```sh
brew install brettinternet/tap/acred
# or
mise use -g github:brettinternet/acred
```

{{< card
title="brettinternet/acred"
description="Go CLI, TUI, and MCP server"
href="https://github.com/brettinternet/acred" >}}
