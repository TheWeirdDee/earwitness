const DEMOS = ["demo-long", "demo-pause", "demo-phone"] as const;
export type DemoId = (typeof DEMOS)[number];
export const isDemo = (id: string): id is DemoId => (DEMOS as readonly string[]).includes(id);

/** The examples are plain files served with the site, so they need no server and no key. */
export const demoFolder = (id: DemoId) => `/demo/${id.slice("demo-".length)}`;
export const demoFile = (id: DemoId) => `${demoFolder(id)}/session.json`;
