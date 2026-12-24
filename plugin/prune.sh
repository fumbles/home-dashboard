#!/bin/sh
set -eu

namespace=home-dashboard
context=$(oc config current-context)
oc_cluster() {
  oc --context "$context" -n "$namespace" "$@"
}

unused_maps() {
  # Include scaled-down ReplicaSets so retained revisions can still roll back.
  resources=$(oc_cluster get configmaps,deployments,replicasets,pods,statefulsets,daemonsets,jobs,cronjobs,replicationcontrollers -o json) || return 1
  printf '%s\n' "$resources" | jq -r '
    .items as $items
    | [$items[] | select(.kind == "Deployment" and .metadata.name == "home-dashboard")] as $dashboard
    | if ($dashboard | length) != 1 or
         $dashboard[0].status.observedGeneration != $dashboard[0].metadata.generation or
         $dashboard[0].status.availableReplicas != $dashboard[0].spec.replicas or
         $dashboard[0].status.updatedReplicas != $dashboard[0].spec.replicas or
         $dashboard[0].status.replicas != $dashboard[0].spec.replicas
      then error("Wait for the home-dashboard rollout to finish before pruning.")
      else . end
    | [$items[] | .spec? | .. | strings] as $references
    | $items | sort_by(.metadata.name) | .[]
    | select(.kind == "ConfigMap")
    | select(.metadata.name | test("^home-dashboard-(assets|console|nginx)-[a-z0-9]{10}$"))
    | select(.data["index.html"] or .data["plugin-manifest.json"] or .data["nginx.conf"])
    | .metadata.name as $name
    | select($references | index($name) | not)
    | $name
  '
}

command -v jq >/dev/null || { echo "Pruning requires jq." >&2; exit 1; }
maps=$(unused_maps)
if [ -z "$maps" ]; then
  echo "No unused dashboard ConfigMaps found."
  exit 0
fi

printf 'Unused ConfigMaps in %s (%s):\n%s\n' "$namespace" "$context" "$maps"
printf 'Delete only these ConfigMaps? Type yes to continue: '
read -r answer || exit 0
[ "$answer" = yes ] || exit 0

current=$(unused_maps)
if [ "$current" != "$maps" ]; then
  echo "The candidate list changed. Run --prune again." >&2
  exit 1
fi
for name in $maps; do
  oc_cluster delete configmap "$name"
done
