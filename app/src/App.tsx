import { useEffect, useState } from 'react';
import { getContentRepository } from '@/data';
import { parseImportText } from '@/import/importer';
import type { Block, Structure } from '@/types/domain';
// Vite: importa o JSON de exemplo como texto cru para passar pelo importador
// (mesmo caminho de validação que um upload de arquivo seguiria).
import exemploJejuno from '../content/exemplo-jejuno.json?raw';

interface BlockView {
  block: Block;
  structures: Structure[];
}

/**
 * Tela de smoke test da base (Tarefas 1–4): importa o conteúdo de exemplo e
 * lista blocos + a árvore de estruturas. Será substituída pela navegação real
 * (Tarefa 5) e pela sessão de estudo (Tarefa 7).
 */
export default function App() {
  const [views, setViews] = useState<BlockView[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const repo = getContentRepository();
        const content = parseImportText(exemploJejuno);
        await repo.upsertContent(content);

        const blocks = await repo.listBlocks();
        const result: BlockView[] = [];
        for (const block of blocks) {
          const structures = await repo.listStructures(block.id);
          result.push({ block, structures });
        }
        if (!cancelled) {
          setViews(result);
          setStatus('ready');
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setStatus('error');
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">anatoMed</h1>
        <p className="text-sm text-gray-500">
          Estudo anatômico-clínico com repetição espaçada
        </p>
      </header>

      {status === 'loading' && <p>Carregando conteúdo de exemplo…</p>}

      {status === 'error' && (
        <pre className="whitespace-pre-wrap rounded bg-red-50 p-4 text-sm text-red-700">
          {error}
        </pre>
      )}

      {status === 'ready' &&
        views.map(({ block, structures }) => (
          <section key={block.id} className="mb-6">
            <h2 className="mb-2 text-lg font-semibold">{block.name}</h2>
            <StructureTree structures={structures} />
          </section>
        ))}
    </div>
  );
}

/** Renderiza a árvore hierárquica de estruturas (pai → filhos). */
function StructureTree({ structures }: { structures: Structure[] }) {
  const roots = structures.filter((s) => s.parentId === undefined);
  const childrenOf = (id: string) =>
    structures.filter((s) => s.parentId === id);

  const renderNode = (node: Structure) => (
    <li key={node.id}>
      <span className="font-medium">{node.name}</span>
      {node.latinName && (
        <span className="ml-2 text-sm italic text-gray-500">
          {node.latinName}
        </span>
      )}
      {childrenOf(node.id).length > 0 && (
        <ul className="ml-5 list-disc">
          {childrenOf(node.id).map(renderNode)}
        </ul>
      )}
    </li>
  );

  return <ul className="ml-5 list-disc">{roots.map(renderNode)}</ul>;
}
