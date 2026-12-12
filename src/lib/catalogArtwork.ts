import prePlanArtwork from "@/assets/catalog-3d/pre-plan.webp.asset.json";
import planningArtwork from "@/assets/catalog-3d/planning.webp.asset.json";
import sitePrepArtwork from "@/assets/catalog-3d/site-prep.webp.asset.json";
import foundationArtwork from "@/assets/catalog-3d/foundation.webp.asset.json";
import envelopeArtwork from "@/assets/catalog-3d/envelope.webp.asset.json";
import systemsArtwork from "@/assets/catalog-3d/systems.webp.asset.json";
import finishesArtwork from "@/assets/catalog-3d/finishes.webp.asset.json";
import outdoorArtwork from "@/assets/catalog-3d/outdoor.webp.asset.json";
import handoverArtwork from "@/assets/catalog-3d/handover.webp.asset.json";
import turnkeyArtwork from "@/assets/catalog-3d/turnkey.webp.asset.json";

export const NEW_BUILD_ARTWORK: Readonly<Record<string, string>> = {
  "pre-plan": prePlanArtwork.url,
  planning: planningArtwork.url,
  "site-prep": sitePrepArtwork.url,
  foundation: foundationArtwork.url,
  envelope: envelopeArtwork.url,
  systems: systemsArtwork.url,
  finishes: finishesArtwork.url,
  outdoor: outdoorArtwork.url,
  handover: handoverArtwork.url,
  turnkey: turnkeyArtwork.url,
};
