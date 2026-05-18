'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/Toast';

interface Card {
  id: string;
  title: string;
  description: string;
  column_id: string;
  order: number;
  assignee_id: string;
  labels: { name: string; color: string }[];
  due_date: string | null;
}

interface Column {
  id: string;
  name: string;
  order: number;
}

interface Board {
  id: string;
  name: string;
  owner_id: string;
  columns: Column[];
  cards: Card[];
}

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

export default function BoardPage() {
  const { success, error, info } = useToast();
  const [boards, setBoards] = useState<Board[]>([]);
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [newBoardName, setNewBoardName] = useState('');
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardColumn, setNewCardColumn] = useState('');
  const [showCreateBoard, setShowCreateBoard] = useState(false);
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBoards();
  }, []);

  const fetchBoards = async () => {
    try {
      const res = await fetch('/api/boards');
      const data = await res.json();
      if (data.success) {
        setBoards(data.data || []);
        if (data.data?.length > 0) {
          setCurrentBoard(data.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch boards:', err);
    } finally {
      setLoading(false);
    }
  };

  const createBoard = async () => {
    if (!newBoardName.trim()) return;

    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newBoardName }),
      });
      const data = await res.json();
      if (data.success) {
        setNewBoardName('');
        setShowCreateBoard(false);
        fetchBoards();
        setCurrentBoard(data.data);
        success('Board created successfully');
      } else {
        error('Failed to create board');
      }
    } catch (err) {
      console.error('Failed to create board:', err);
      error('Failed to create board');
    }
  };

  const createCard = async () => {
    if (!newCardTitle.trim() || !currentBoard || !newCardColumn) return;

    try {
      const res = await fetch(`/api/boards/${currentBoard.id}/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newCardTitle,
          column_id: newCardColumn,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewCardTitle('');
        setShowCreateCard(false);
        fetchBoards();
        success('Card added');
      } else {
        error('Failed to add card');
      }
    } catch (err) {
      console.error('Failed to create card:', err);
      error('Failed to add card');
    }
  };

  const moveCard = async (cardId: string, targetColumnId: string, targetOrder: number) => {
    if (!currentBoard) return;

    try {
      const res = await fetch(`/api/boards/${currentBoard.id}/cards/${cardId}/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_column_id: targetColumnId,
          target_order: targetOrder,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchBoards();
        success('Card moved');
      } else {
        error('Failed to move card');
      }
    } catch (err) {
      console.error('Failed to move card:', err);
      error('Failed to move card');
    }
  };

  const deleteCard = async (cardId: string) => {
    if (!currentBoard) return;

    try {
      const res = await fetch(`/api/boards/${currentBoard.id}/cards/${cardId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        fetchBoards();
        success('Card deleted');
      } else {
        error('Failed to delete card');
      }
    } catch (err) {
      console.error('Failed to delete card:', err);
      error('Failed to delete card');
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        color: '#94a3b8',
      }}>
        Loading...
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h2 style={{ color: '#f8fafc', margin: 0, fontSize: '1.5rem' }}>
            {currentBoard?.name || 'Select a Board'}
          </h2>
          {boards.length > 1 && (
            <select
              value={currentBoard?.id || ''}
              onChange={(e) => {
                const board = boards.find((b) => b.id === e.target.value);
                setCurrentBoard(board || null);
              }}
              style={{
                padding: '0.5rem 0.75rem',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#cbd5e1',
                fontSize: '0.875rem',
              }}
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setShowCreateCard(!showCreateCard)}
            disabled={!currentBoard}
            style={{
              padding: '0.5rem 1rem',
              background: '#3b82f6',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              cursor: currentBoard ? 'pointer' : 'not-allowed',
              opacity: currentBoard ? 1 : 0.5,
            }}
          >
            + Add Card
          </button>
          <button
            onClick={() => setShowCreateBoard(!showCreateBoard)}
            style={{
              padding: '0.5rem 1rem',
              background: '#475569',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            + New Board
          </button>
        </div>
      </div>

      {/* Create Board Form */}
      {showCreateBoard && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          background: '#1e293b',
          borderRadius: '8px',
          display: 'flex',
          gap: '0.75rem',
        }}>
          <input
            type="text"
            value={newBoardName}
            onChange={(e) => setNewBoardName(e.target.value)}
            placeholder="Board name..."
            onKeyDown={(e) => e.key === 'Enter' && createBoard()}
            style={{
              flex: 1,
              padding: '0.5rem 0.75rem',
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
          <button
            onClick={createBoard}
            style={{
              padding: '0.5rem 1rem',
              background: '#22c55e',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Create
          </button>
          <button
            onClick={() => setShowCreateBoard(false)}
            style={{
              padding: '0.5rem 1rem',
              background: 'transparent',
              border: '1px solid #475569',
              borderRadius: '8px',
              color: '#94a3b8',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Create Card Form */}
      {showCreateCard && currentBoard && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          background: '#1e293b',
          borderRadius: '8px',
          display: 'flex',
          gap: '0.75rem',
        }}>
          <input
            type="text"
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            placeholder="Card title..."
            onKeyDown={(e) => e.key === 'Enter' && createCard()}
            style={{
              flex: 1,
              padding: '0.5rem 0.75rem',
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
          <select
            value={newCardColumn}
            onChange={(e) => setNewCardColumn(e.target.value)}
            style={{
              padding: '0.5rem 0.75rem',
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '0.875rem',
            }}
          >
            <option value="">Select column...</option>
            {currentBoard.columns.map((col) => (
              <option key={col.id} value={col.id}>{col.name}</option>
            ))}
          </select>
          <button
            onClick={createCard}
            style={{
              padding: '0.5rem 1rem',
              background: '#22c55e',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Add
          </button>
          <button
            onClick={() => setShowCreateCard(false)}
            style={{
              padding: '0.5rem 1rem',
              background: 'transparent',
              border: '1px solid #475569',
              borderRadius: '8px',
              color: '#94a3b8',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Board */}
      {currentBoard ? (
        <div style={{
          display: 'flex',
          gap: '1rem',
          overflowX: 'auto',
          paddingBottom: '1rem',
        }}>
          {currentBoard.columns.map((column) => {
            const columnCards = currentBoard.cards.filter(
              (card) => card.column_id === column.id
            );

            return (
              <div
                key={column.id}
                style={{
                  minWidth: '280px',
                  maxWidth: '280px',
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '1rem',
                }}
              >
                <h3 style={{
                  color: '#f8fafc',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  margin: '0 0 0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  {column.name}
                  <span style={{
                    background: '#334155',
                    padding: '0.125rem 0.5rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    color: '#94a3b8',
                  }}>
                    {columnCards.length}
                  </span>
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {columnCards.map((card) => (
                    <div
                      key={card.id}
                      style={{
                        background: '#0f172a',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        border: '1px solid #334155',
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                      }}>
                        <p style={{
                          color: '#f8fafc',
                          fontSize: '0.875rem',
                          margin: 0,
                          fontWeight: 500,
                        }}>
                          {card.title}
                        </p>
                        <button
                          onClick={() => deleteCard(card.id)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#64748b',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            padding: '0.25rem',
                          }}
                        >
                          ✕
                        </button>
                      </div>

                      {card.labels.length > 0 && (
                        <div style={{
                          display: 'flex',
                          gap: '0.25rem',
                          marginTop: '0.5rem',
                          flexWrap: 'wrap',
                        }}>
                          {card.labels.map((label, i) => (
                            <span
                              key={i}
                              style={{
                                background: label.color,
                                color: '#fff',
                                padding: '0.125rem 0.375rem',
                                borderRadius: '4px',
                                fontSize: '0.625rem',
                                fontWeight: 600,
                              }}
                            >
                              {label.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Move buttons */}
                      <div style={{
                        display: 'flex',
                        gap: '0.25rem',
                        marginTop: '0.5rem',
                      }}>
                        {currentBoard.columns
                          .filter((c) => c.id !== column.id)
                          .map((targetCol) => (
                            <button
                              key={targetCol.id}
                              onClick={() => moveCard(card.id, targetCol.id, 0)}
                              style={{
                                padding: '0.25rem 0.5rem',
                                background: '#334155',
                                border: 'none',
                                borderRadius: '4px',
                                color: '#94a3b8',
                                fontSize: '0.625rem',
                                cursor: 'pointer',
                              }}
                            >
                              → {targetCol.name}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          padding: '3rem',
          color: '#64748b',
        }}>
          <p style={{ fontSize: '1.125rem' }}>No boards yet</p>
          <p style={{ fontSize: '0.875rem' }}>Create a board to get started</p>
        </div>
      )}
    </div>
  );
}
