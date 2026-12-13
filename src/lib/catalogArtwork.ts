/** Checked-in, offline-capable artwork; independent of the hosting provider. */
const artwork = (name: string) => `/assets/catalog-realistic/${name}.webp`;
export const NEW_BUILD_ARTWORK: Readonly<Record<string, string>> = {
  "pre-plan": artwork("pre-plan"), planning: artwork("planning"),
  "site-prep": artwork("excavation"), foundation: artwork("foundation"),
  envelope: artwork("envelope"), systems: artwork("systems"),
  finishes: artwork("finishes"), outdoor: artwork("outdoor"),
  handover: artwork("handover"), turnkey: artwork("house"),
};
export const PROJECT_ARTWORK = {
  new: artwork("house"), reno: artwork("renovation"), building: artwork("building"),
} as const;
