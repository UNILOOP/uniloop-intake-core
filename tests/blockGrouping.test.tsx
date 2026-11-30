import { expect, mock, test } from "bun:test";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createBlockDefinitionScope } from "../src/blocks";
import { FlowV2Sidebar } from "../src/builder/flowv3/FlowV2Sidebar";
import { SectionNode } from "../src/builder/survey/nodes/SectionNode";
import { BlockLibrary } from "../src/builder/survey/panels/BlockLibrary";
import { SurveyBuilderProvider } from "../src/context/SurveyBuilderContext";
import type { BlockDefinition, NodeData } from "../src/types";

const section: NodeData = { type: "section", uuid: "test-section", items: [] };

function renderWithBlocks(content: ReactNode) {
  const generateDefaultData = mock(() => ({ type: "merchantBlock", fieldName: "uniqueField" }));
  const definitions: Record<string, BlockDefinition> = {
    systemBlock: {
      type: "systemBlock",
      name: "System example",
      description: "",
      defaultData: { type: "systemBlock" },
    },
    merchantBlock: {
      type: "merchantBlock",
      name: "Custom example",
      description: "",
      defaultData: { type: "merchantBlock", isCustom: true },
      generateDefaultData,
    },
  };
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(
    <SurveyBuilderProvider mode="pageless" blockDefinitionScope={createBlockDefinitionScope(definitions)}>
      {content}
    </SurveyBuilderProvider>,
  );
  expect(generateDefaultData).not.toHaveBeenCalled();
  return container;
}

test.each([
  ["Flow Builder", <FlowV2Sidebar key="flow" />],
  ["Survey Builder", <SectionNode key="survey" data={section} onUpdate={() => {}} onRemove={() => {}} />],
] as const)("%s keeps generated custom blocks out of the Default tab", (_name, sidebar) => {
  const container = renderWithBlocks(sidebar);
  const defaultTab = Array.from(container.querySelectorAll('[role="tab"]'))
    .find((tab) => tab.textContent?.trim() === "Default");
  const tabs = Array.from(defaultTab?.closest('[role="tablist"]')?.querySelectorAll('[role="tab"]') ?? [],
    (tab) => tab.textContent?.trim());
  const defaultPanel = container.querySelector(`[id="${defaultTab?.getAttribute("aria-controls")}"]`);

  expect(tabs).toEqual(["Default", "Custom"]);
  expect(defaultPanel?.textContent).toContain("System example");
  expect(defaultPanel?.textContent).not.toContain("Custom example");
});

test("the Block Library shows system and custom blocks in separate groups", () => {
  const container = renderWithBlocks(<BlockLibrary />);
  const groups = Array.from(container.querySelectorAll("section"));

  expect(groups.map((group) => group.querySelector("h4")?.textContent)).toEqual(["System Blocks", "Custom Blocks"]);
  expect(groups[0].textContent).toContain("System example");
  expect(groups[0].textContent).not.toContain("Custom example");
  expect(groups[1].textContent).toContain("Custom example");
  expect(groups[1].textContent).not.toContain("System example");
});
