import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Check, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { FlashcardItem, StudyMaterialItem } from '../types/quizcraft.ts';

export const FlashcardsPage: React.FC = () => {
  const { apiFetch, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const navState = (location.state as { materialId?: number } | null) || {};

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    navState.materialId ? String(navState.materialId) : ''
  );
  const [filterMaterialId, setFilterMaterialId] = useState<string>('all');
  const [cardCount, setCardCount] = useState(8);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [mats, fcs] = await Promise.all([
        apiFetch<StudyMaterialItem[]>('/api/materials'),
        apiFetch<FlashcardItem[]>('/api/flashcards'),
      ]);
      setMaterials(mats);
      setCards(fcs);
      if (!selectedMaterialId && mats.length > 0) {
        setSelectedMaterialId(String(mats[0].id));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load flashcards.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, selectedMaterialId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredCards =
    filterMaterialId === 'all'
      ? cards
      : cards.filter((c) => String(c.studyMaterialId) === filterMaterialId);

  const safeIndex = Math.min(activeIndex, Math.max(0, filteredCards.length - 1));
  const activeCard = filteredCards[safeIndex] || null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterialId) return;
    setGenerating(true);
    setError(null);
    try {
      const created = await apiFetch<FlashcardItem[]>('/api/flashcards/generate', {
        method: 'POST',
        body: JSON.stringify({
          studyMaterialId: Number(selectedMaterialId),
          count: cardCount,
        }),
      });
      setCards((prev) => [...created, ...prev]);
      setFilterMaterialId(selectedMaterialId);
      setActiveIndex(0);
      setFlipped(false);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate flashcards.');
    } finally {
      setGenerating(false);
    }
  };

  const handleReview = async (cardId: number, delta: number) => {
    try {
      const updated = await apiFetch<FlashcardItem>(
        `/api/flashcards/${cardId}/review`,
        {
          method: 'PATCH',
          body: JSON.stringify({ confidenceDelta: delta }),
        }
      );
      setCards((prev) => prev.map((c) => (c.id === cardId ? updated : c)));
      setFlipped(false);
      if (safeIndex < filteredCards.length - 1) {
        setActiveIndex(safeIndex + 1);
      } else {
        setActiveIndex(0);
      }
      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || 'Failed to save review.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Flashcard Active-Recall Studio
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Spaced-repetition decks synthesized from extracted definitions, formulas, and concept nodes.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
            Generate Flashcard Deck
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Study Material
            </label>
            {materials.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                No materials available.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/notes')}
                  className="text-indigo-600 font-semibold underline"
                >
                  Upload notes first
                </button>
              </div>
            ) : (
              <select
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Deck Size
            </label>
            <select
              value={cardCount}
              onChange={(e) => setCardCount(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono tabular-nums"
            >
              <option value={6}>6 cards</option>
              <option value={8}>8 cards</option>
              <option value={12}>12 cards</option>
              <option value={16}>16 cards</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={generating || materials.length === 0}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {generating ? 'Generating Deck...' : 'Generate Flashcards'}
          </button>

          <div className="pt-4 border-t border-slate-200">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Filter Active Deck
            </label>
            <select
              value={filterMaterialId}
              onChange={(e) => {
                setFilterMaterialId(e.target.value);
                setActiveIndex(0);
                setFlipped(false);
              }}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Materials ({cards.length})</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </form>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : !activeCard ? (
            <div className="border border-slate-200 rounded-xl bg-white p-12 text-center">
              <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">
                No flashcards in this deck yet
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Select a study material on the left to generate active-recall cards.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono tabular-nums">
                  Card {safeIndex + 1} of {filteredCards.length}
                </span>
                <span>
                  {activeCard.conceptName} · Confidence Level {activeCard.confidenceLevel}/5
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="w-full min-h-[290px] border border-slate-200 rounded-xl bg-white hover:border-indigo-300 p-8 sm:p-10 text-left flex flex-col justify-between transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-indigo-600">
                    {flipped ? 'Answer Back' : 'Question Front'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <RotateCw className="w-3.5 h-3.5" />
                    Click to flip
                  </span>
                </div>

                <div className="my-6 text-lg sm:text-xl font-medium text-slate-900 leading-relaxed">
                  {flipped ? activeCard.back : activeCard.front}
                </div>

                <div className="text-xs text-slate-400">
                  {activeCard.conceptName}
                </div>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setActiveIndex((i) =>
                        i > 0 ? i - 1 : filteredCards.length - 1
                      );
                    }}
                    className="p-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                    aria-label="Previous card"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setActiveIndex((i) =>
                        i < filteredCards.length - 1 ? i + 1 : 0
                      );
                    }}
                    className="p-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                    aria-label="Next card"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleReview(activeCard.id, -1)}
                    className="px-4 py-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Needs Review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(activeCard.id, 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mastered (+5 XP)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
