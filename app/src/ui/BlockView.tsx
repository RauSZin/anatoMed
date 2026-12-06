import { useEffect, useMemo, useState } from 'react';
import { getContentRepository } from '@/data';
import type { Block, Structure } from '@/types/domain';
import type { Route } from '@/ui/navigation';

/** Nó da árvore de estruturas. */
interface TreeNode {
  structure: Structure;
  children: TreeNode[];
}

/** Monta a árvore (pai→filhos) a partir da lista plana, ordenando por `order`. */
function buildTree(structures: Structure[]): TreeNode[] {
  const byParent = new Map<string | undefined, Structure[]>();
  for (const s of structures) {
    const key = s.parentId;
    const list = byParent.get(key) ?? [];
    list.push(s);
    byParent.set(key, list);
  }

  const build = (parentId: string | undefined): TreeNode[] =>
    (byParent.get(parentId) ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((structure) => ({
        structure,
        children: build(structure.id),
      }));

  return build(undefined);
}

/** Visão de um bloco: árvore hierárquica de estruturas (design §4.1, R1). */
export function BlockView({
  blockId,
  navigate,
}: {
  blockId: string;
  navigate: (r: Route) => void;
}) {
  const [block, setBlock] = useState<Block | undefined>();
  const [structures, setStructures] = useState<Structure[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const content = getContentRepository();
      const blocks = await content.listBlocks();
      const list = await content.listStructures(blockId);
      if (!cancelled) {
        setBlock(blocks.find((b) => b.id === blockId));
        setStructures(list);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [blockId]);

  const tree = useMemo(() => buildTree(structures), [structures]);

  if (loading) return <p className="p-6 text-gray-500">Carregando…</p>;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{block?.name ?? blockId}</h2>
        <button
          className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:bg-gray-300"
          disabled={structures.length === 0}
          onClick={() => navigate({ name: 'study', blockId })}
        >
          Estudar bloco
        </button>
      </div>
      {tree.length === 0 ? (
        <p className="text-gray-500">Este bloco não tem estruturas.</p>
      ) : (
        <ul className="space-y-1">
          {tree.map((node) => (
            <TreeItem key={node.structure.id} node={node} navigate={navigate} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TreeItem({
  node,
  navigate,
  depth = 0,
}: {
  node: TreeNode;
  navigate: (r: Route) => void;
  depth?: number;
}) {
  return (
    <li>
      <div
        className="flex items-baseline gap-2 rounded px-2 py-1 hover:bg-gray-50"
        style={{ paddingLeft: `${depth * 1.25 + 0.5}rem` }}
      >
        <button
          className="font-medium text-sky-700 hover:underline"
          onClick={() =>
            navigate({ name: 'structure', structureId: node.structure.id })
          }
        >
          {node.structure.name}
        </button>
        {node.structure.latinName && (
          <span className="text-sm italic text-gray-400">
            {node.structure.latinName}
          </span>
        )}
      </div>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <TreeItem
              key={child.structure.id}
              node={child}
              navigate={navigate}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
