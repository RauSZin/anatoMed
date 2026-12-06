import { useEffect, useState } from 'react';
import { getContentRepository } from '@/data';
import { parseImportText } from '@/import/importer';
import { HOME, type Route } from '@/ui/navigation';
import { HomeView } from '@/ui/HomeView';
import { BlockView } from '@/ui/BlockView';
// Em dev, semeia o conteúdo de exemplo no primeiro carregamento (upsert por id,
// então reabrir não duplica). Será substituído pela tela de importação (tarefa 10).
import exemploJejuno from '../content/exemplo-jejuno.json?raw';

export default function App() {
  const [route, setRoute] = useState<Route>(HOME);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function seed() {
      try {
        const content = getContentRepository();
        const blocks = await content.listBlocks();
        if (blocks.length === 0) {
          await content.upsertContent(parseImportText(exemploJejuno));
        }
      } catch (e) {
        console.error('Falha ao semear conteúdo de exemplo:', e);
      } finally {
        if (!cancelled) setBooted(true);
      }
    }
    void seed();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <button className="text-left" onClick={() => setRoute(HOME)}>
          <h1 className="text-2xl font-bold">anatoMed</h1>
          <p className="text-sm text-gray-500">
            Estudo anatômico-clínico com repetição espaçada
          </p>
        </button>
        {route.name !== 'home' && (
          <button
            className="text-sm text-sky-700 hover:underline"
            onClick={() => setRoute(HOME)}
          >
            ← Início
          </button>
        )}
      </header>

      {!booted ? (
        <p className="text-gray-500">Carregando…</p>
      ) : (
        <Screen route={route} navigate={setRoute} />
      )}
    </div>
  );
}

function Screen({
  route,
  navigate,
}: {
  route: Route;
  navigate: (r: Route) => void;
}) {
  switch (route.name) {
    case 'home':
      return <HomeView navigate={navigate} />;
    case 'block':
      return <BlockView blockId={route.blockId} navigate={navigate} />;
    case 'study':
      return (
        <Placeholder
          title="Sessão de estudo"
          detail="A tela de flashcards com FSRS entra na tarefa 7."
          navigate={navigate}
        />
      );
    case 'structure':
      return (
        <Placeholder
          title="Painel clínico da estrutura"
          detail="A lista de síndromes associadas entra na tarefa 8."
          navigate={navigate}
        />
      );
    case 'condition':
      return (
        <Placeholder
          title="Leitor de síndrome"
          detail="O conteúdo em markdown entra na tarefa 9."
          navigate={navigate}
        />
      );
    case 'import':
      return (
        <Placeholder
          title="Importar conteúdo"
          detail="A tela de importação de JSON + imagens entra na tarefa 10."
          navigate={navigate}
        />
      );
    default:
      return null;
  }
}

function Placeholder({
  title,
  detail,
  navigate,
}: {
  title: string;
  detail: string;
  navigate: (r: Route) => void;
}) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 p-6">
      <h2 className="mb-1 text-lg font-semibold">{title}</h2>
      <p className="mb-4 text-sm text-gray-500">{detail}</p>
      <button
        className="text-sm text-sky-700 hover:underline"
        onClick={() => navigate(HOME)}
      >
        ← Voltar ao início
      </button>
    </div>
  );
}
