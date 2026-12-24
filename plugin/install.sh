#!/bin/sh
set -eu
cd "$(dirname "$0")"

if [ "${1:-}" = "--prune" ]; then
  exec sh prune.sh
fi

sh ../setup.sh

render() {
  workdir=$(mktemp -d)
  trap 'rm -rf "$workdir"' EXIT
  cp kustomization.yaml deployment-patch.yaml service.yaml console.conf "$workdir/" || return 1
  cp -R dist "$workdir/" || return 1
  oc kustomize .. > "$workdir/dashboard.yaml" || return 1
  oc kustomize "$workdir"
}

if [ "${1:-}" = "--render" ]; then
  render
  exit
fi

manifest=$(render)
printf '%s\n' "$manifest" | oc apply -f -
oc -n home-dashboard rollout status deployment/home-dashboard --timeout=180s
oc apply -f consoleplugin.yaml

# Preserve other plugins and reject concurrent changes to this list.
plugins=$(oc get console.operator.openshift.io cluster -o jsonpath='{.spec.plugins}')
case "$plugins" in
  *'"home-dashboard"'*) echo "Home Dashboard is already enabled." ;;
  ''|null)
    oc patch console.operator.openshift.io cluster --type=merge \
      -p '{"spec":{"plugins":["home-dashboard"]}}'
    ;;
  *)
    oc patch console.operator.openshift.io cluster --type=json \
      -p "[{\"op\":\"test\",\"path\":\"/spec/plugins\",\"value\":$plugins},{\"op\":\"add\",\"path\":\"/spec/plugins/-\",\"value\":\"home-dashboard\"}]"
    ;;
esac
