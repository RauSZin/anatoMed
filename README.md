# anatoMed

App de estudo anatômico-clínico com repetição espaçada (FSRS), de uso pessoal e
offline. Veja a especificação em [`spec/`](./spec) (requisitos, design e plano de
tarefas).

## Estado atual

Base do app (fase web) — tarefas 1 a 4 do plano:

- Esqueleto Vite + React + TypeScript em [`app/`](./app).
- Tipos de domínio e esquema Zod de importação.
- Conteúdo de exemplo (jejuno) + imagens placeholder.
- Camada de repositório (`ContentRepository` / `ReviewRepository`) com
  implementação web sobre IndexedDB, e importador incremental (upsert por id,
  preservando o progresso de SRS).

Ainda por fazer (tarefas 5–12): navegação bloco→estrutura, motor FSRS, sessão de
estudo, painel clínico, leitor de síndrome, tela de importação, empacotamento
Tauri. O `App.tsx` atual é um smoke test que importa o exemplo e lista a árvore
de estruturas.

## Estrutura

```
app/
  src/
    data/     # interface de repositório + implementação web (IndexedDB)
    import/   # schema Zod + importador (JSON -> modelo de domínio)
    types/    # tipos de domínio
    ui/       # (a preencher nas próximas tarefas)
    srs/      # (a preencher — wrapper ts-fsrs)
  content/
    exemplo-jejuno.json
    images/
```

## Rodar em desenvolvimento (web)

> Requer acesso ao registro npm para instalar as dependências. O ambiente de
> sandbox onde o código foi gerado é offline (sem npm), então a instalação e o
> `dev`/`build` devem ser executados na sua máquina.

```bash
cd app
npm install
npm run dev
```

Scripts disponíveis: `dev`, `build`, `preview`, `lint`, `format`, `typecheck`.

## Formato de conteúdo (JSON)

O conteúdo é importável via um único arquivo JSON (blocos, fontes, estruturas e
síndromes), validado por esquema antes de persistir. Veja o exemplo em
[`app/content/exemplo-jejuno.json`](./app/content/exemplo-jejuno.json) e a
especificação do formato no design (`spec/design.md`, §5).
