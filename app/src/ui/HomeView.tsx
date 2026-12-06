import { useEffect, useState } from 'react';
import { getContentRepository, getReviewRepository } from '@/data';
import type { Block } from '@/types/domain';
import type { Route } from '@/ui/navigation';

interface BlockRow {
  block: Block;
  dueCount: number;
  structureCount: number;
}

/** Home: lista os blocos com a contagem de cards vencidos (design §4.1). */
export function HomeView({ navigate }: { navigate: (r: Route) => void }) {
  const [rows, setRows] = useState<BlockRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const content = getContentRepository();
      const review = getReviewRepository();
      const now = new Date();
      const blocks = await content.listBlocks();
      const result: BlockRow[] = [];
      for (const block of blocks) {
        const structures = await content.listStructures(block.id);
        const dueCount = await review.countDue(block.id, now);
        const newCount = (await review.listNew(block.id)).length;
        result.push({
          block,
          dueCount: dueCount + newCount,
          structureCount: structures.length,
        });
      }
      if (!cancelled) {
        setRows(result);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="p-6 text-gray-500">Carregando…</p>;

  if (rows.length === 0) {
    return (
      <div className="p-6">
        <p className="mb-4 text-gray-600">
          Nenhum bloco ainda. Importe conteúdo para começar.
        </p>
        <button
          className="rounded bg-sky-600 px-4 py-2 text-white hover:bg-sky-700"
          onClick={() => navigate({ name: 'import' })}
        >
          Importar conteúdo
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map(({ block, dueCount, structureCount }) => (
        <div
          key={block.id}
          className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
        >
          <div>
            <button
              className="text-lg font-semibold text-sky-700 hover:underline"
              onClick={() => navigate({ name: 'block', blockId: block.id })}
            >
              {block.name}
            </button>
            <p className="text-sm text-gray-500">
              {structureCount} estrutura(s)
              {dueCount > 0 && (
                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  {dueCount} para revisar
                </span>
              )}
            </p>
          </div>
          <button
            className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-gray-300"
            disabled={dueCount === 0}
            onClick={() => navigate({ name: 'study', blockId: block.id })}
          >
            Estudar
          </button>
        </div>
      ))}
    </div>
  );
}
