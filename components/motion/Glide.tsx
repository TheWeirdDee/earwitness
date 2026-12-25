"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HEADER = 72;

/**
 * Motion for the pages you read, never for the review workspace. One loop drives both the smooth wheel and GSAP.
 * Touch, the keyboard and anyone who asked for less motion keep the browser's own scrolling, and every page is complete without this.
 */
export function Glide() {
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const below = gsap.utils.toArray<HTMLElement>("[data-rise]").filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
      gsap.set(below, { y: 30, opacity: 0 });
      ScrollTrigger.batch(below, { start: "top 94%", once: true, onEnter: (seen) => gsap.to(seen, { y: 0, opacity: 1, duration: 0.65, ease: "power3.out", stagger: 0.07, overwrite: true, clearProps: "transform,opacity" }) });
      for (const field of gsap.utils.toArray<HTMLElement>("[data-drift]")) {
        gsap.fromTo(field, { yPercent: 0 }, { yPercent: 14, ease: "none", scrollTrigger: { trigger: field.parentElement, start: "top top", end: "bottom top", scrub: true } });
      }
    });
    media.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
      const lenis = new Lenis({ autoRaf: false, lerp: 0.13, anchors: { offset: -HEADER } }), tick = (seconds: number) => lenis.raf(seconds * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      };
    });
    // Fonts and pictures settle after the first measure.
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
  });
  return null;
}
