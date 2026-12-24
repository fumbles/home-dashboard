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

### Standalone dashboard

Run these commands from the repository root. Each line is a separate step.

```sh
sh setup.sh
oc apply -k .
oc -n home-dashboard get route home-dashboard
```

1. `sh setup.sh` creates missing local files from the examples and preserves existing copies.
2. `oc apply -k .` uses Kustomize to generate ConfigMaps from your site and nginx configuration, then applies them with the namespace, Deployment, Service, and Route to the current cluster.
3. `oc -n home-dashboard get route home-dashboard` prints the hostname. Open it over HTTPS.

### Optional console plugin

On OpenShift 4.22 or later, the installer deploys both the standalone site and the console plugin. Run it from the repository root. Both commands run `setup.sh` first, so either can create missing local copies of `web/` and `route.yaml`.

#### 1. Preview the manifests locally (optional)

```sh
plugin/install.sh --render
```

Kustomize combines the dashboard manifests with the plugin bundle, HTTPS Service, and Deployment changes. The script prints the resulting YAML to your terminal and exits without contacting the cluster. The output includes your launcher URLs and other site content. The installer applies the separate `ConsolePlugin` resource only during installation.

#### 2. Install or update the dashboard and plugin

Check the destination with `oc config current-context`. This step requires cluster administrator permissions and enables **Home Dashboard** cluster-wide.

```sh
plugin/install.sh
```

1. Renders the manifests again from your current files and applies them with `oc apply -f -`. You can run this command without previewing first.
2. Adds a second Service, `home-dashboard-console`, which requests a TLS certificate from OpenShift and sends HTTPS traffic to port 8443 on the existing nginx pod.
3. Waits up to 180 seconds for the dashboard Deployment to become ready. The pod needs the certificate Secret to start.
4. Applies `plugin/consoleplugin.yaml` to register the plugin and point the console at the HTTPS Service.
5. Adds `home-dashboard` to the console operator’s enabled plugin list, preserving other entries. If it’s already enabled, the script skips this change.

Reload the console after the operator finishes updating and select **Home Dashboard** in the Administrator sidebar. After editing `web/apps.js` or the root `jokes.json`, rerun `plugin/install.sh`. Changed content generates a new ConfigMap name and triggers a rollout. Older ConfigMaps remain until you remove them.

The plugin renders directly in the console with isolated styles. It uses the local `web/apps.js` and the tracked `jokes.json` and bundles the layout and behavior from `web-example/`. To rebuild after editing the plugin or its shared layout, run `npm ci` and `npm run build` inside `plugin/`. The install uses the checked-in bundle.

### Clean up old ConfigMaps

After a rollout, run `plugin/install.sh --prune` from the repository root. This requires `jq` and works with either deployment mode. It lists unused dashboard ConfigMaps in the current cluster's `home-dashboard` namespace. Press Enter to keep everything or type `yes` to delete the listed versions.

The Deployment uses `revisionHistoryLimit: 1` to retain one previous ReplicaSet for rollback. The report shows which ConfigMaps the current and previous revisions need. After OpenShift removes older ReplicaSets, run `plugin/install.sh --prune` to remove unused versions. The script warns about missing rollback ConfigMaps, rechecks candidates before deletion, and skips cluster CA certificates.

## Edit launchers

Edit `web/apps.js`. Each entry accepts `name`, `url`, `category`, `glyph`, `color`, and `description`. Supported colors are `blue`, `red`, `orange`, `yellow`, `green`, `cyan`, and `purple`.

## Edit headline jokes

Edit `jokes.json` at the repository root. Each joke has a `category`, `setup`, and `punchline`. The dashboard chooses a random joke on each page load and when the Another joke button is clicked, avoiding immediate repeats within the tab.

Both deployment modes serve the tracked file at `jokes.json`. If you customized an older `web/jokes.json`, merge your additions into the root file before deploying. The installer leaves that local copy alone. To publish changes, rerun `oc apply -k .` for the standalone dashboard or `plugin/install.sh` for the console plugin. Joke edits require no plugin rebuild.
