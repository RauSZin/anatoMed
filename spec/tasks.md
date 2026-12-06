# Plano de implementação — Anatomia SRS

Cada tarefa é incremental e verificável. A ordem entrega cedo um fluxo visível
(estudar + ver síndromes) no modo web, deixando o empacotamento desktop para o fim.

- [ ] 1. Esqueleto do projeto (Vite + React + TypeScript)
  - Criar o app em app/ com Vite, React, TypeScript e a estrutura de pastas do design.
  - Configurar lint/format e um comando de dev.

- [ ] 2. Tipos e esquema de conteúdo
  - Definir os tipos TS (Block, Structure, Condition, Source, StructureImage).
  - Escrever o esquema Zod que valida o JSON de importação (design §5).

- [ ] 3. Conteúdo de exemplo (jejuno)
  - Criar content/exemplo-jejuno.json com o bloco Gastro, intestino delgado →
    jejuno, e as síndromes doença celíaca e síndrome de má absorção.
  - Adicionar 1–2 imagens placeholder referenciadas.

- [ ] 4. Camada de repositório + persistência (modo web)
  - Definir ContentRepository e ReviewRepository.
  - Implementar a versão web (sql.js/IndexedDB atrás da interface).
  - Implementar o importador: validar (Zod) → upsert por id → preservar ReviewState.

- [ ] 5. Navegação Bloco → Estrutura
  - Home com lista de blocos e contagem de cards due.
  - Visão de bloco com a árvore hierárquica de estruturas.

- [ ] 6. Motor de SRS (FSRS)
  - Wrapper sobre ts-fsrs: aplicar nota a um ReviewState e devolver novo estado.
  - Seleção de cards due por bloco + cards novos.

- [ ] 7. Sessão de estudo (flashcards de imagem)
  - Tela de card: frente (imagem) → revelar verso (nome) → notas Again/Hard/Good/Easy.
  - Persistir o reagendamento; avançar para o próximo card.
  - Incluir todas as peças do roteiro, com ou sem síndromes.

- [ ] 8. Painel clínico (anatomia → síndromes)
  - Ao abrir/terminar uma estrutura, listar as síndromes associadas (nome + fonte).
  - Estrutura sem síndromes: apenas reconhecimento, sem painel clínico.

- [ ] 9. Leitor de síndrome (markdown, somente leitura)
  - Renderizar content_markdown com react-markdown; exibir a fonte no rodapé.

- [ ] 10. Tela de importação / cadastro (JSON + imagens + formulário)
  - UI para selecionar o JSON e as imagens; mostrar resultado/erros de validação.
  - Formulário para cadastrar peça → síndromes → conteúdo.
  - Importação incremental sem apagar progresso.

- [ ] 11. Empacotamento desktop (Tauri) + persistência nativa
  - Adicionar Tauri; implementar o repositório desktop (SQLite nativo via Rust) e a
    pasta de dados do app para imagens.
  - Documentar o comando de build para o usuário rodar no PC.

- [ ] 12. Documentação (README)
  - Como rodar em dev (web), como importar conteúdo, como gerar o executável.
  - Guia do formato JSON para o usuário (ou sua IA local) preencher.
