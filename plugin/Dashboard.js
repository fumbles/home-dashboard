import React, { useEffect, useRef, useState } from "react";
import mountDashboard from "../web-example/app.js";
import page from "../web-example/index.html";
import styles from "../web-example/styles.css";
import consoleStyles from "./console.css";

const assets = "/api/plugins/home-dashboard/dashboard/";
let launcherRequest;

function loadLaunchers() {
  if (!launcherRequest) {
    launcherRequest = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = assets + "apps.js";
      script.onload = () => {
        script.remove();
        if (Array.isArray(window.DASHBOARD_APPS)) resolve(window.DASHBOARD_APPS);
        else reject(new Error("Invalid launcher list"));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Failed to load launchers"));
      };
      document.head.append(script);
    }).catch((error) => {
      launcherRequest = undefined;
      throw error;
    });
  }
  return launcherRequest;
}

export function Dashboard() {
  const host = useRef(null);
  const [status, setStatus] = useState("Loading dashboard…");

  useEffect(() => {
    const shadow = host.current.shadowRoot || host.current.attachShadow({ mode: "open" });
    let active = true;
    let dispose;
    loadLaunchers().then((apps) => {
      if (!active) return;
      const template = new DOMParser().parseFromString(page, "text/html");
      const root = document.createElement("div");
      root.className = "dashboard";
      root.append(template.querySelector("header"), template.querySelector("main"));
      root.querySelector(".brand").removeAttribute("href");
      root.querySelector(".brand").textContent = "Home Dashboard";
      root.querySelector(".topbar-link")?.remove();
      const sheet = new CSSStyleSheet();
      const baseStyles = styles.replaceAll(":root", ".dashboard").replace("body {", ".dashboard {");
      sheet.replaceSync(baseStyles + "\n" + consoleStyles);
      shadow.adoptedStyleSheets = [sheet];
      shadow.replaceChildren(root);
      dispose = mountDashboard(root, apps, assets);
      setStatus("");
    }).catch(() => {
      if (active) setStatus("Unable to load Home Dashboard. Refresh to try again.");
    });
    return () => {
      active = false;
      dispose?.();
      shadow.replaceChildren();
    };
  }, []);

  return React.createElement("div", {
    ref: host,
    role: "region",
    "aria-label": "Home Dashboard",
    style: { height: "100%", overflow: "auto" },
  }, status);
}
