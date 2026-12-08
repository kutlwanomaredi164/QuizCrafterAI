import React, { useMemo, useState } from 'react';
import {
  ConceptMasteryItem,
  ConceptNode,
  ConceptRelationship,
} from '../types/quizcraft.ts';

interface KnowledgeGraphViewProps {
  concepts: ConceptNode[];
  relationships: ConceptRelationship[];
  mastery?: ConceptMasteryItem[];
  onPracticeConcept?: (conceptName: string) => void;
}

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  concepts,
  relationships,
  mastery = [],
  onPracticeConcept,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(
    concepts[0]?.id || null
  );

  const masteryByName = useMemo(() => {
    const map = new Map<string, ConceptMasteryItem>();
    for (const m of mastery) {
      map.set(m.conceptName.toLowerCase(), m);
    }
    return map;
  }, [mastery]);

  const { roots, childrenByParent, orphans } = useMemo(() => {
    const idSet = new Set(concepts.map((c) => c.id));
    const rootList: ConceptNode[] = [];
    const childMap = new Map<string, ConceptNode[]>();
    const orphanList: ConceptNode[] = [];

    for (const c of concepts) {
      if (!c.parentId) {
        rootList.push(c);
      } else if (idSet.has(c.parentId)) {
        const list = childMap.get(c.parentId) || [];
        list.push(c);
        childMap.set(c.parentId, list);
      } else {
        orphanList.push(c);
      }
    }

    if (rootList.length === 0 && concepts.length > 0) {
      rootList.push(concepts[0]);
    }

    return { roots: rootList, childrenByParent: childMap, orphans: orphanList };
  }, [concepts]);

  const selectedConcept = useMemo(
    () => concepts.find((c) => c.id === selectedId) || concepts[0] || null,
    [concepts, selectedId]
  );

  const selectedMastery = selectedConcept
    ? masteryByName.get(selectedConcept.name.toLowerCase())
    : undefined;

  const relatedEdges = useMemo(() => {
    if (!selectedConcept) return [];
    return relationships.filter(
      (r) =>
        r.source.toLowerCase() === selectedConcept.name.toLowerCase() ||
        r.target.toLowerCase() === selectedConcept.name.toLowerCase()
    );
  }, [relationships, selectedConcept]);

  const getMasteryStatus = (conceptName: string) => {
    const m = masteryByName.get(conceptName.toLowerCase());
    if (!m || (m.correctCount === 0 && m.incorrectCount === 0)) {
      return { score: null, label: 'Unassessed', barClass: 'bg-slate-300', textClass: 'text-slate-600' };
    }
    if (m.masteryScore >= 80) {
      return { score: m.masteryScore, label: 'Mastered', barClass: 'bg-emerald-600', textClass: 'text-emerald-700' };
    }
    if (m.masteryScore >= 55) {
      return { score: m.masteryScore, label: 'Developing', barClass: 'bg-indigo-600', textClass: 'text-indigo-700' };
    }
    return { score: m.masteryScore, label: 'Needs Review', barClass: 'bg-amber-600', textClass: 'text-amber-700' };
  };

  if (concepts.length === 0) {
    return (
      <div className="border border-slate-200 rounded-xl p-8 text-center text-slate-500">
        No concepts extracted yet. Ingest study notes to construct your Knowledge Graph.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Hierarchical Concept Tree Canvas */}
      <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-slate-50/60 p-6">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-200">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Concept Hierarchy Map
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {concepts.length} concepts · {relationships.length} semantic links
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Select a node to inspect
          </span>
        </div>

        <div className="space-y-6">
          {roots.map((root) => {
            const rootStatus = getMasteryStatus(root.name);
            const children = childrenByParent.get(root.id) || [];
            const isSelected = selectedConcept?.id === root.id;

            return (
              <div key={root.id} className="space-y-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(root.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-500'
                      : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        Root Domain · {root.category}
                      </div>
                      <div className="text-base font-semibold text-slate-900 mt-0.5 truncate">
                        {root.name}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs font-medium ${rootStatus.textClass}`}>
                        {rootStatus.label}
                      </div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums">
                        {rootStatus.score !== null ? `${rootStatus.score}%` : '—'}
                      </div>
                    </div>
                  </div>
                </button>

                {children.length > 0 && (
                  <div className="ml-5 pl-5 border-l border-slate-300 space-y-2.5">
                    {children.map((child) => {
                      const childStatus = getMasteryStatus(child.name);
                      const childSelected = selectedConcept?.id === child.id;
                      const grandChildren = childrenByParent.get(child.id) || [];

                      return (
                        <div key={child.id} className="space-y-2">
                          <button
                            type="button"
                            onClick={() => setSelectedId(child.id)}
                            className={`w-full text-left px-4 py-3 rounded-lg border transition-colors relative ${
                              childSelected
                                ? 'bg-indigo-50/80 border-indigo-500'
                                : 'bg-white border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-slate-900 truncate">
                                  {child.name}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {child.category} · {child.importance} priority
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className={`text-xs font-medium ${childStatus.textClass}`}>
                                  {childStatus.label}
                                </div>
                                <div className="text-xs font-mono text-slate-500 tabular-nums">
                                  {childStatus.score !== null ? `${childStatus.score}%` : '—'}
                                </div>
                              </div>
                            </div>
                          </button>

                          {grandChildren.length > 0 && (
                            <div className="ml-4 pl-4 border-l border-slate-200 space-y-1.5">
                              {grandChildren.map((gc) => {
                                const gcSelected = selectedConcept?.id === gc.id;
                                return (
                                  <button
                                    key={gc.id}
                                    type="button"
                                    onClick={() => setSelectedId(gc.id)}
                                    className={`w-full text-left px-3 py-2 rounded-md border text-xs transition-colors ${
                                      gcSelected
                                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-medium'
                                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                                    }`}
                                  >
                                    {gc.name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {orphans.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <div className="text-xs font-medium text-slate-500">
                Supporting Concepts
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {orphans.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                      selectedConcept?.id === node.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    {node.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected Concept Inspector */}
      <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6 space-y-5">
        {selectedConcept && (
          <>
            <div>
              <div className="text-xs text-indigo-600 font-medium">
                {selectedConcept.category} · {selectedConcept.importance} importance
              </div>
              <h4 className="text-lg font-semibold text-slate-900 mt-1">
                {selectedConcept.name}
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">
                {selectedConcept.description}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                <span>Mastery Telemetry</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {selectedMastery
                    ? `${selectedMastery.masteryScore}% (${selectedMastery.correctCount} correct / ${selectedMastery.incorrectCount} missed)`
                    : 'Not yet assessed'}
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${selectedMastery?.masteryScore ?? 0}%` }}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h5 className="text-xs font-semibold text-slate-700 mb-3">
                Semantic Relationships ({relatedEdges.length})
              </h5>
              {relatedEdges.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No direct cross-links recorded for this node.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {relatedEdges.map((edge, idx) => (
                    <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="text-xs font-medium text-slate-900">
                        {edge.source}{' '}
                        <span className="text-purple-700 font-mono">
                          [{edge.relationType}]
                        </span>{' '}
                        {edge.target}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {edge.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {onPracticeConcept && (
              <div className="pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onPracticeConcept(selectedConcept.name)}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
                >
                  Drill {selectedConcept.name}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
