# Homelab Home — Demo

This is a standalone, shareable sample of the dashboard. All launchers point to placeholder URLs on example.com.

## Run locally

From this directory:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. A static web server is required to load the JSON joke library.

## Customize

- Edit `apps.js` to change launchers and categories.
- Edit `../jokes.json` to add or remove jokes. The demo links to that shared file.
- To share the demo, copy the directory with `cp -RL web-example demo` from the repository root. This includes a regular copy of the joke library. Upload the contents of `demo/` to your static web host.

The Private tab is a visibility filter for example entries.
