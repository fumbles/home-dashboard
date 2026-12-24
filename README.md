# feddy home dashboard

A dependency-free, Carbon-inspired launcher. The deployed version is mounted from generated ConfigMaps, so changing `web/apps.js` does not require building an image.

## Preview locally

```sh
podman build -t home-dashboard applications/home-dashboard
podman run --rm -p 8080:8080 home-dashboard
```

Open <http://localhost:8080>.

## Deploy

```sh
oc apply -f argocd/projects/home-dashboard.yaml
oc apply -f argocd/applications/home-dashboard.yaml
```

The preview route is `https://dashboard.apps.FQDN`. The existing Dashy route keeps `home.apps.FQDN` until the replacement is accepted. Then remove the Dashy resources from `applications/lab/kustomization.yaml` and change the route host here to `home.apps.FQDN`.

## Edit launchers

Edit `web/apps.js`. Each entry accepts `name`, `url`, `category`, `glyph`, `color`, and `description`. Supported colors are `blue`, `red`, `orange`, `yellow`, `green`, `cyan`, and `purple`.

## Edit headline jokes

Edit `web/jokes.json`. Each joke has a `category`, `setup`, and `punchline`. The dashboard chooses a random joke on each page load and when the Another joke button is clicked, avoiding immediate repeats within the tab.
