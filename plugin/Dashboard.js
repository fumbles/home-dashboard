import React from "react";

export function Dashboard() {
  return React.createElement("iframe", {
    title: "Home Dashboard",
    src: "/api/plugins/home-dashboard/dashboard/index.html",
    style: { display: "block", border: 0, width: "100%", height: "100%" },
  });
}
