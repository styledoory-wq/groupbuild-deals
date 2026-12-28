import { describe, expect, it } from "vitest";
import { GUIDE_META, guideForCategory, guideForProject, guideForStage } from "./guideCatalog";
import index from "./index.json";
import articles from "./articles.json";
import type { ProjectSummary } from "@/lib/projectStore";

describe("guide catalog", () => {
  it("maps every approved catalog entry to an existing guide and anchor", () => {
    expect(Object.keys(articles)).toHaveLength(93);
    expect(Object.keys(index.categories)).toHaveLength(301);
    for (const [id, mapping] of Object.entries(index.categories)) {
      const result = guideForCategory(id);
      expect(result?.guideId).toBe(mapping.guideId);
      if (mapping.guideId === "index") {
        expect(Object.prototype.hasOwnProperty.call(index.taxonomy, mapping.anchor ?? "")).toBe(true);
      } else {
        const article = articles[mapping.guideId as keyof typeof articles];
        expect(article).toBeDefined();
        if (mapping.anchor) expect(article.subtopics.some(s => s.id === mapping.anchor)).toBe(true);
      }
    }
    expect(guideForCategory("nonexistent")).toBeNull();
    expect(guideForCategory("__proto__")).toBeNull();
  });
  it("selects the actual current stage and specific single-service guidance", () => {
    const project = (projectType: string, stageIdx: number, name = "") => ({ hasProject: true, info: { projectType, name }, stageIdx }) as ProjectSummary;
    expect(guideForProject(project("new_build", 1))?.guideId).toBe("foundation");
    expect(guideForProject(project("point_service", 0, "צביעת חדר"))?.guideId).toBe(guideForCategory("sc-paint")?.guideId);
    expect(guideForProject(project("point_service", 0, "צביעת חדר ומטבח"))?.guideId).toBe("extras");
    expect(guideForProject({hasProject: false} as ProjectSummary)).toBeNull();
    expect(guideForStage("paint-gypsum")?.guideId).toBe("paint-gypsum");
    expect(guideForStage("doors-windows")?.guideId).toBe("flooring");
    expect(guideForStage("unknown")).toBeNull();
    expect(Object.keys(GUIDE_META)).toHaveLength(93);
  });
});
