import { useEffect, useState } from 'react';
import { getContentRepository, getReviewRepository } from '@/data';
import { buildStudySession, type StudyItem } from '@/srs/session';
import { applyRating, type ReviewRating } from '@/srs/fsrs';
import { StructureImageView } from '@/ui/StructureImageView';
import type { Route } from '@/ui/navigation';

type Phase = 'loading' | 'front' | 'back' | 'done';

const RATINGS: { value: ReviewRating; label: string; cls: string }[] = [
  { value: 'again', label: 'Errei', cls: 'bg-red-600 hover:bg-red-700' },
  { value: 'hard', label: 'Difícil', cls: 'bg-amber-600 hover:bg-amber-700' },
  { value: 'good', label: 'Bom', cls: 'bg-sky-600 hover:bg-sky-700' },
  { value: 'easy', label: 'Fácil', cls: 'bg-emerald-600 hover:bg-emerald-700' },
];

/** Sessão de estudo com flashcards de imagem + FSRS (design §4.1, R2). */
export function StudyView({
  blockId,
  navigate,
}: {
  blockId: string;
  navigate: (r: Route) => void;
}) {
  const [queue, setQueue] = useState<StudyItem[]>([]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [studied, setStudied] = useState<StudyItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const items = await buildStudySession(
        getContentRepository(),
        getReviewRepository(),
        blockId,
      );
      if (!cancelled) {
        setQueue(items);
        setIndex(0);
        setStudied([]);
        setPhase(items.length === 0 ? 'done' : 'front');
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [blockId]);

  const current = queue[index];

  async function grade(rating: ReviewRating) {
    if (!current) return;
    const updated = applyRating(current.review, rating);
    await getReviewRepository().save(updated);
    setStudied((prev) => [...prev, current]);

    const next = index + 1;
    if (next >= queue.length) {
      setPhase('done');
    } else {
      setIndex(next);
      setPhase('front');
    }
  }

  if (phase === 'loading') {
    return <p className="text-gray-500">Preparando a sessão…</p>;
  }

  if (phase === 'done') {
    return <SessionSummary studied={studied} navigate={navigate} />;
  }

  if (!current) return null;

  const frontImage = current.images[0];

  return (
    <div>
      <p className="mb-4 text-sm text-gray-500">
        Card {index + 1} de {queue.length}
      </p>

      <div className="rounded-lg border border-gray-200 p-4">
        {frontImage ? (
          <StructureImageView image={frontImage} />
        ) : (
          <div className="flex h-48 items-center justify-center rounded bg-gray-50 text-gray-400">
            (estrutura sem imagem)
          </div>
        )}

        {phase === 'back' && (
          <div className="mt-4 border-t border-gray-100 pt-4 text-center">
            <p className="text-xl font-semibold">{current.structure.name}</p>
            {current.structure.latinName && (
              <p className="italic text-gray-500">
                {current.structure.latinName}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        {phase === 'front' ? (
          <button
            className="w-full rounded bg-gray-800 py-3 font-medium text-white hover:bg-gray-900"
            onClick={() => setPhase('back')}
          >
            Mostrar resposta
          </button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button
                key={r.value}
                className={`rounded py-3 text-sm font-medium text-white ${r.cls}`}
                onClick={() => void grade(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Resumo ao terminar a sessão: lista as estruturas estudadas para abrir a
 *  camada clínica de cada uma (design §4.1, passo 5). */
function SessionSummary({
  studied,
  navigate,
}: {
  studied: StudyItem[];
  navigate: (r: Route) => void;
}) {
  // Deduplica por estrutura (caso a mesma apareça mais de uma vez).
  const unique = Array.from(
    new Map(studied.map((s) => [s.structure.id, s])).values(),
  );

  return (
    <div>
      <h2 className="mb-2 text-xl font-semibold">Sessão concluída</h2>
      {unique.length === 0 ? (
        <p className="text-gray-500">
          Nenhum card para revisar agora. Volte mais tarde.
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-600">
            Estruturas revisadas — abra para ver as síndromes associadas:
          </p>
          <ul className="space-y-1">
            {unique.map((item) => (
              <li key={item.structure.id}>
                <button
                  className="text-sky-700 hover:underline"
                  onClick={() =>
                    navigate({
                      name: 'structure',
                      structureId: item.structure.id,
                    })
                  }
                >
                  {item.structure.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        className="mt-5 text-sm text-sky-700 hover:underline"
        onClick={() => navigate({ name: 'home' })}
      >
        ← Voltar ao início
      </button>
    </div>
  );
}
