import type { BlockDefinition } from "../types";

type BlockDefinitionEntry = [string, BlockDefinition];

export function groupBlockDefinitions(entries: BlockDefinitionEntry[]) {
  const defaultBlocks: BlockDefinitionEntry[] = [];
  const customBlocks: BlockDefinitionEntry[] = [];

  for (const entry of entries) {
    const [, definition] = entry;
    const group = definition.defaultData.isCustom === true ? customBlocks : defaultBlocks;
    group.push(entry);
  }

  return { defaultBlocks, customBlocks };
}
