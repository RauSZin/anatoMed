# Design — Anatomia SRS

## 1. Arquitetura geral

App desktop local, offline, construído como web app e empacotável como executável.

Camadas:
- UI: React + TypeScript (navegação Bloco → Estrutura, sessão de estudo com
  flashcards + FSRS, painel clínico com lista de síndromes, leitor de síndrome em
  markdown, importador de JSON + imagens).
- Camada de dados (repositório): SQLite local (progresso + conteúdo) e imagens em
  pasta local do app.

Estratégia de construção em duas fases:
- Fase web (testável): o app roda no navegador; persistência atrás de uma interface
  de repositório estável (sql.js/IndexedDB em dev).
- Fase desktop (build no PC do usuário): o mesmo front-end empacotado com Tauri;
  o repositório passa a usar SQLite nativo via backend Rust e a pasta de dados do
  app para imagens.

A camada de dados é acessada por uma interface única (ContentRepository /
ReviewRepository). Só a implementação muda entre web e desktop; a UI não muda.

## 2. Modelo de dados

Entidades (enxuto, sem pesos):

- Block (bloco): id, name, order
- Structure (estrutura/peça), hierárquica: id, block_id, parent_id?, name,
  latin_name?, order
- StructureImage (imagem da peça): id, structure_id, file_ref, caption?, order
- Condition (síndrome/doença), página única reutilizável: id, name,
  content_markdown, source_id?
- Source (fonte/referência): id, name, type ('diretriz'|'protocolo'|'roteiro'|
  'manual'|'atlas'), reference?
- StructureCondition (vínculo N:N): structure_id, condition_id
- ReviewState (estado de SRS por flashcard): id, structure_id, image_id?, due,
  stability, difficulty, reps, lapses, state, last_review

Relações:
- Block 1—N Structure
- Structure 0—N Structure (pai/filho)
- Structure 0—N StructureImage
- Structure N—N Condition (via StructureCondition)
- Condition N—1 Source (opcional)
- Structure 1—1 ReviewState por flashcard

Flashcard no MVP: 1 card por estrutura (frente = imagem / verso = nome). O modelo
já prevê image_id em ReviewState para evoluir a "um card por imagem" sem migração
destrutiva.

## 3. Algoritmo SRS (FSRS)

- Biblioteca ts-fsrs (implementação TypeScript do FSRS, mesmo algoritmo do Anki).
- Quatro notas: Again, Hard, Good, Easy.
- A cada revisão: ts-fsrs recebe o ReviewState atual + a nota + a data e retorna
  novo due, stability, difficulty, state. Persistir em SQLite.
- Sessão de estudo de um bloco = estruturas com due <= agora, mais cards novos,
  embaralhadas.

## 4. Fluxos de UI principais

### 4.1 Estudo
1. Home lista blocos (com contagem de cards due).
2. Selecionar bloco → "Estudar" inicia a sessão.
3. Card mostra a imagem (frente). Usuário tenta lembrar → revela o verso (nome).
4. Usuário avalia (Again/Hard/Good/Easy) → FSRS reagenda → próximo card.
5. Ao terminar os cards due, ou ao abrir uma estrutura específica, o app mostra o
   painel clínico da estrutura: lista de síndromes associadas.

### 4.2 Leitura clínica
1. Painel clínico da estrutura lista as síndromes (nome + fonte).
2. Clicar numa síndrome → abre a página de conteúdo (markdown renderizado).
3. Rodapé mostra a fonte de referência.

### 4.3 Importação / cadastro
1. Tela de importação aceita um arquivo JSON (ver §5) e imagens.
2. Validação do esquema (Zod). Erros legíveis se inválido.
3. Importação incremental: upsert por id; nunca apaga ReviewState.
4. Alternativa: formulário no app para cadastrar peça → síndromes → conteúdo,
   gerando o mesmo modelo internamente.

## 5. Formato de conteúdo (JSON importável)

Um único arquivo descreve blocos, estruturas, fontes e síndromes. IDs são strings
estáveis definidas pelo autor (para permitir reimportação incremental).

Exemplo:

{
  "version": 1,
  "blocks": [
    { "id": "gastro", "name": "Gastroenterologia", "order": 1 }
  ],
  "sources": [
    {
      "id": "fbg-2023",
      "name": "Diretrizes da Federação Brasileira de Gastroenterologia (2023)",
      "type": "diretriz",
      "reference": "FBG, 2023"
    }
  ],
  "structures": [
    {
      "id": "jejuno",
      "block": "gastro",
      "parent": "intestino-delgado",
      "name": "Jejuno",
      "latin_name": "Jejunum",
      "order": 2,
      "images": [
        { "file": "images/jejuno-01.jpg", "caption": "Jejuno — alças proximais" }
      ],
      "conditions": ["doenca-celiaca", "sindrome-ma-absorcao"]
    },
    {
      "id": "intestino-delgado",
      "block": "gastro",
      "name": "Intestino delgado",
      "order": 1
    }
  ],
  "conditions": [
    {
      "id": "doenca-celiaca",
      "name": "Doença celíaca",
      "source": "fbg-2023",
      "content_markdown": "## Doença celíaca

Enteropatia autoimune ...

### Quadro clínico
...

### Diagnóstico
...

### Tratamento
...
"
    },
    {
      "id": "sindrome-ma-absorcao",
      "name": "Síndrome de má absorção",
      "source": "fbg-2023",
      "content_markdown": "## Síndrome de má absorção

..."
    }
  ]
}

Notas:
- structures[].conditions liga estrutura→síndrome por id; a síndrome é definida
  uma vez em conditions[] e pode ser referenciada por várias estruturas.
- images[].file é um caminho relativo que o importador casa com os arquivos de
  imagem selecionados.
- Campos opcionais: parent, latin_name, source, caption.
- Validação por esquema Zod antes de persistir.

## 6. Stack técnica

- UI: React + TypeScript + Vite
- SRS: ts-fsrs
- Validação: Zod
- Markdown: react-markdown
- Banco (desktop): SQLite via Tauri (Rust)
- Banco (dev web): sql.js (SQLite WASM) ou IndexedDB atrás da interface de repositório
- Empacotamento: Tauri

## 7. Organização de pastas (proposta)

app/
  src/
    data/      # interface de repositório + implementações (web/desktop)
    srs/       # wrapper do ts-fsrs
    import/    # parser + validação Zod do JSON
    ui/        # componentes React (blocos, estudo, clínica, import)
    types/     # tipos compartilhados
  src-tauri/   # backend Rust (fase desktop)
  content/
    exemplo-jejuno.json
    images/
  package.json

## 8. Decisões de design e alternativas consideradas

- Tauri vs Electron: Tauri — binário menor, sem empacotar Chromium inteiro, backend
  Rust para SQLite nativo. Trade-off: exige toolchain Rust no PC para o build final.
- FSRS vs SM-2: FSRS — mais moderno e preciso, é o que o Anki adotou.
- Síndrome como markdown único vs seções estruturadas: markdown único (decisão do
  usuário); simplifica modelo e UI. Seções podem virar flashcards no futuro sem
  migração destrutiva.
- Peso clínico: removido por decisão do usuário. A profundidade é a contagem de
  síndromes por estrutura, sem métrica.

## 9. Riscos e limitações honestas

- O executável final não é gerado na sandbox; o usuário roda o build no próprio PC.
- SQLite em WASM no modo web tem limitações de persistência no navegador; a
  persistência "de verdade" é a desktop. O modo web serve para dev e demonstração.
- Imagens de peças e PDFs de livros são conteúdo do usuário; o app apenas referencia
  arquivos locais e não os redistribui.
