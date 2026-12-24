#!/bin/sh
set -eu

namespace=home-dashboard
context=$(oc config current-context)
oc_cluster() {
  oc --context "$context" -n "$namespace" "$@"
}

inventory() {
  # Include scaled-down ReplicaSets so retained revisions can still roll back.
  resources=$(oc_cluster get configmaps,deployments,replicasets,pods,statefulsets,daemonsets,jobs,cronjobs,replicationcontrollers -o json) || return 1
  printf '%s\n' "$resources" | jq -r '
    def dashboard_map: test("^home-dashboard-(assets|console|nginx)-[a-z0-9]{10}$");
    .items as $items
    | [$items[] | select(.kind == "Deployment" and .metadata.name == "home-dashboard")] as $dashboard
    | if ($dashboard | length) != 1 or
         $dashboard[0].status.observedGeneration != $dashboard[0].metadata.generation or
         $dashboard[0].status.availableReplicas != $dashboard[0].spec.replicas or
         $dashboard[0].status.updatedReplicas != $dashboard[0].spec.replicas or
         $dashboard[0].status.replicas != $dashboard[0].spec.replicas
      then error("Wait for the home-dashboard rollout to finish before pruning.")
      else . end
    | [$items[] | select(.kind == "ConfigMap") | .metadata.name] as $existing
    | [$items[] | select(.kind == "ReplicaSet" and .spec.replicas == 0)
        | select(any(.metadata.ownerReferences[]?; .kind == "Deployment" and .name == "home-dashboard"))
        | . as $rs
        | .spec.template.spec.volumes[]? | .configMap.name // empty | select(dashboard_map)
        | {name: ., revision: $rs.metadata.annotations["deployment.kubernetes.io/revision"]}] as $rollback
    | [$items[] | .spec? | .. | strings] as $references
    | {
        missing: [$rollback[] | select(.name as $name | $existing | index($name) | not)],
        kept: [$items[] | select(.kind == "ConfigMap") | .metadata.name | select(dashboard_map)
          | . as $name | select($references | index($name))
          | {name: $name, active: ($dashboard[0].spec.template.spec.volumes | any(.configMap.name == $name)),
             revisions: [$rollback[] | select(.name == $name) | .revision] | sort}],
        unused: [$items[] | select(.kind == "ConfigMap") | select(.metadata.name | dashboard_map)
          | select(.data["index.html"] or .data["plugin-manifest.json"] or .data["nginx.conf"])
          | .metadata.name as $name | select($references | index($name) | not) | $name] | sort
      }
  '
}

command -v jq >/dev/null || { echo "Pruning requires jq." >&2; exit 1; }
report=$(inventory)
printf '%s\n' "$report" | jq -r '
  .kept[] | "Keeping \(.name): " +
    (if .active then "current deployment"
     elif (.revisions | length) > 0 then "rollback revisions " + (.revisions | join(", "))
     else "referenced by another workload or pod" end)
'
printf '%s\n' "$report" | jq -r '
  .missing[] | "Warning: rollback revision \(.revision) references missing ConfigMap \(.name)."
' >&2
maps=$(printf '%s\n' "$report" | jq -r '.unused[]')
if [ -z "$maps" ]; then
  echo "No unused dashboard ConfigMaps found."
  exit 0
fi

printf 'Unused ConfigMaps in %s (%s):\n%s\n' "$namespace" "$context" "$maps"
printf 'Delete only these ConfigMaps? Type yes to continue: '
read -r answer || exit 0
[ "$answer" = yes ] || exit 0

current=$(inventory)
current=$(printf '%s\n' "$current" | jq -r '.unused[]')
if [ "$current" != "$maps" ]; then
  echo "The candidate list changed. Run --prune again." >&2
  exit 1
fi
for name in $maps; do
  oc_cluster delete configmap "$name"
done
