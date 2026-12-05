# Colorful Usernames

![BetterDiscord plugin](https://img.shields.io/badge/BetterDiscord-plugin-2563eb?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-no_build-1e40af?style=flat-square)

**A BetterDiscord plugin for consistent username colors.** Colorful Usernames gives each user a recognizable color on supported Discord screens. The change is visible only in your client.

## What it does

- Applies a consistent color in DM and server chats, reply previews, member lists, friend lists, voice lists, and supported profile views.
- Saves assignments locally per Discord account. When a one-to-one DM contact’s color is too close to yours, it picks a more distinct hue without changing your own color.
- Uses a 24-color palette with separate light and dark swatches. DM sidebar names use half saturation, and Windows high-contrast mode keeps native colors.
- Overrides role colors where it colors names without changing roles, permissions, or what anyone else sees.

## Install

1. Install [BetterDiscord](https://betterdiscord.app/) for the Discord desktop client.
2. Download [`ColorfulUsernames.plugin.js`](https://github.com/Havkz/colorful-usernames/releases/latest/download/ColorfulUsernames.plugin.js). For release notes or older versions, see [GitHub Releases](https://github.com/Havkz/colorful-usernames/releases).
3. In Discord, open **User Settings → BetterDiscord → Plugins → Open Plugins Folder**. Copy the file there and enable **Colorful Usernames**.

**Upgrading from HavkzNameColors or DMNameColors?** Disable the old plugin first. Keep its `.config.json` file in the plugins folder so Colorful Usernames can import existing color assignments when first enabled. Do not run both versions together.

## Development and compatibility

The plugin is a single JavaScript file with injected CSS and no build step or additional plugin dependencies. Run `node --check ColorfulUsernames.plugin.js` for a syntax check. Open [`tests/index.html`](tests/index.html) in a Chromium browser to run the UI fixture with mocked Discord stores.

This is an unofficial client plugin. It relies on Discord’s internal markup and stores, so client updates can affect which name surfaces are covered. The fixture does not test against a live Discord session.
