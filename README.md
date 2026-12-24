# Home Dashboard

A dependency-free, Carbon-inspired launcher. The deployed version is mounted from generated ConfigMaps, so changing `web/apps.js` does not require building an image.

## Set up your local files

Run `sh setup.sh` from the repository root. It copies `web-example/` to `web/` and `route-example.yaml` to `route.yaml` only when each destination is missing. Both local paths are ignored by Git. Edit `web/apps.js` for your launchers and `route.yaml` for an optional custom hostname.

**Upgrading from a version that tracked these files?** Back up `web/` and `route.yaml` outside the checkout before pulling this change. Git can remove tracked files when switching to the new version. Restore your copies afterward. Future updates to the examples leave your local files alone.

## Preview locally

```sh
podman build -t home-dashboard .
podman run --rm -p 8080:8080 home-dashboard
```

Open <http://localhost:8080>.

## Deploy on OpenShift

The dashboard and console plugin both serve the same launchers. Keep the files in `web/` under trusted administrator control because their JavaScript runs on the console origin when the plugin is enabled.

For the standalone dashboard, run from the repository root:

```sh
sh setup.sh
oc apply -k .
oc -n home-dashboard get route home-dashboard
```

### Optional console plugin

For OpenShift 4.22 or later, use the plugin installer instead of the standalone command. It requires cluster administrator permissions and enables **Home Dashboard** in the Administrator navigation for the cluster. Reload the console after the console operator finishes updating.

```sh
sh plugin/install.sh --render
sh plugin/install.sh
```

Both commands run `setup.sh` first. The first previews the dashboard manifests locally. The second applies them, waits for the pod and its service-serving certificate, registers the ConsolePlugin, and adds it to the enabled plugins list. Use the same installer for subsequent updates. The plugin uses the existing nginx pod and a separate HTTPS service.

To rebuild the bundled console code after editing `plugin/Dashboard.js` or `plugin/console-extensions.json`, run `npm ci` and `npm run build` inside `plugin/`. The install uses the checked-in bundle.

## Edit launchers

Edit `web/apps.js`. Each entry accepts `name`, `url`, `category`, `glyph`, `color`, and `description`. Supported colors are `blue`, `red`, `orange`, `yellow`, `green`, `cyan`, and `purple`.

## Edit headline jokes

Edit `web/jokes.json`. Each joke has a `category`, `setup`, and `punchline`. The dashboard chooses a random joke on each page load and when the Another joke button is clicked, avoiding immediate repeats within the tab.
