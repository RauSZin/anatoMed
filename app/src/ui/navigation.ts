/**
 * Estado de navegação do app (roteamento leve, sem dependência externa).
 *
 * Telas da fase web: Home (blocos) → Bloco (árvore de estruturas) → Estudo
 * (sessão de flashcards) e Estrutura (painel clínico / leitor de síndrome).
 * As telas de estudo e clínica são preenchidas nas tarefas 7–9.
 */

export type Route =
  | { name: 'home' }
  | { name: 'block'; blockId: string }
  | { name: 'study'; blockId: string }
  | { name: 'structure'; structureId: string }
  | { name: 'condition'; conditionId: string; fromStructureId?: string }
  | { name: 'import' };

export const HOME: Route = { name: 'home' };
