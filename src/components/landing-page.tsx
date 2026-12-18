"use client";

import { useEffect } from "react";
import { landingMarkup } from "@/components/landing-markup";

export default function LandingPage() {
  useEffect(() => {
    if (document.querySelector("script[data-landing-interactions]")) return;

    const interactions = document.createElement("script");
    interactions.src = "/landing/interactions.js";
    interactions.dataset.landingInteractions = "true";
    document.body.appendChild(interactions);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const planet = document.createElement("script");
    planet.type = "module";
    planet.src = "/landing/planet.js";
    planet.dataset.planet = "true";
    document.body.appendChild(planet);
  }, []);

  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: landingMarkup }} />;
}
