#!/bin/sh
set -eu
cd "$(dirname "$0")"

if [ ! -e web ]; then
  mkdir web
  cp -R web-example/. web/
fi

if [ ! -e route.yaml ]; then
  cp -n route-example.yaml route.yaml
fi
