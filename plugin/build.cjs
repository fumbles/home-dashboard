const webpack = require("webpack");
const fs = require("node:fs");
const { ConsoleRemotePlugin } = require("@openshift-console/dynamic-plugin-sdk-webpack");

process.env.NODE_ENV = "production";
webpack({
  mode: "production",
  entry: {},
  module: { rules: [{ test: /\.(html|css)$/, type: "asset/source" }] },
  output: { clean: true },
  plugins: [new ConsoleRemotePlugin()],
}, (error, stats) => {
  if (error) throw error;
  console.log(stats.toString({ preset: "errors-warnings" }));
  if (stats.hasErrors()) {
    process.exitCode = 1;
    return;
  }

  // The SDK changes the entry filename when the bundle changes.
  const manifest = require("./dist/plugin-manifest.json");
  const config = fs.readFileSync("kustomization.yaml", "utf8");
  fs.writeFileSync("kustomization.yaml", config.replace(
    /dist\/plugin-entry\.[\w.]+\.js/,
    "dist/" + manifest.loadScripts[0],
  ));
});
