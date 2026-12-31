import { describe, expect, it } from "vitest";
import { parseGuideContent } from "../scripts/lib/guide-builder";

describe("guide-builder checklist extraction", () => {
  it("extracts checklist items from bullet lists", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n- [ ] First step\n- [x] Second step\n- Third step\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });

    expect(guide.checklist).toHaveLength(3);
    expect(guide.checklist[0]).toMatchObject({ text: "First step", checked: false });
    expect(guide.checklist[1]).toMatchObject({ text: "Second step", checked: true });
    expect(guide.checklist[2]).toMatchObject({ text: "Third step", checked: false });
  });

  it("extracts checklist items from Markdown checklist tables", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Done | Step | Verified |\n|------|------|----------|\n| [x] | Review the spec | 2024-03-10 |\n| [ ] | Write the code | |\n| [x] | Deploy to staging | 2024-03-12 |\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });

    expect(guide.checklist).toHaveLength(3);
    expect(guide.checklist[0]).toMatchObject({
      text: "Review the spec",
      checked: true,
      checkedAt: "2024-03-10",
    });
    expect(guide.checklist[1]).toMatchObject({
      text: "Write the code",
      checked: false,
      checkedAt: null,
    });
    expect(guide.checklist[2]).toMatchObject({
      text: "Deploy to staging",
      checked: true,
      checkedAt: "2024-03-12",
    });
  });

  it("does not treat header or separator rows as steps", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Done | Step |\n|------|------|\n| [x] | Only one real step |\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });
    expect(guide.checklist).toHaveLength(1);
    expect(guide.checklist[0].text).toBe("Only one real step");
  });

  it("ignores unrelated tables", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Feature | Status |\n|---------|--------|\n| Dark mode | shipped |\n\n- [ ] Real checklist item\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });
    expect(guide.checklist).toHaveLength(1);
    expect(guide.checklist[0].text).toBe("Real checklist item");
  });

  it("returns empty checklist when no checklist exists", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n# Just a heading\nSome text.\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });

    expect(guide.checklist).toEqual([]);
    expect(guide.isChecked).toBe(false);
    expect(guide.lastChecked).toBeNull();
  });

  it("uses explicit checked date only and ignores published/updated", () => {
    const md = `---\nhub: web\nslug: dated-guide\ntitle: Dated\npublished: 2024-01-01\nupdated: 2024-02-01\nlastChecked: 2024-05-05\n---\n- [ ] Step\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "dated-guide" });

    expect(guide.lastChecked).toBe("2024-05-05");
    expect(guide.isChecked).toBe(true);
    expect(guide.published).toBe("2024-01-01");
    expect(guide.updated).toBe("2024-02-01");
  });

  it("leaves lastChecked unknown when only published or updated exist", () => {
    const md = `---\nhub: web\nslug: no-check\ntitle: No Check\npublished: 2024-01-01\nupdated: 2024-02-01\n---\n- [ ] Step\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "no-check" });

    expect(guide.lastChecked).toBeNull();
    expect(guide.isChecked).toBe(false);
  });

  it("preserves hub, slug, url, reading progress, and quiz progress", () => {
    const md = `---\nhub: web\nslug: progress-guide\ntitle: Progress\nreadingProgress: 42\nquizProgress: 80\n---\n- [x] Done\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "progress-guide" });

    expect(guide.hub).toBe("web");
    expect(guide.slug).toBe("progress-guide");
    expect(guide.url).toBe("/guides/web/progress-guide");
    expect(guide.readingProgress).toBe(42);
    expect(guide.quizProgress).toBe(80);
  });
});