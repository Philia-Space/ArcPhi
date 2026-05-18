'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useToast } from '@/components/Toast';

interface TimelineItem {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  color: string;
  progress: number;
}

interface Timeline {
  id: string;
  name: string;
  owner_id: string;
  items: TimelineItem[];
}

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ROW_HEIGHT = 44;
const BAR_HEIGHT = 34;
const HEADER_HEIGHT = 64;

function parseLocalDate(dateStr: string): Date {
  const datePart = dateStr.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(a: Date, b: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

function packItems(items: TimelineItem[], startObj: Date | null, endObj: Date | null): Map<string, number> {
  const rows: { start: number; end: number }[][] = [];
  const assignment = new Map<string, number>();
  const dated = items
    .filter((i) => i.start_date && i.end_date)
    .sort((a, b) => a.start_date!.localeCompare(b.start_date!));

  for (const item of dated) {
    const s = parseLocalDate(item.start_date!);
    const e = parseLocalDate(item.end_date!);
    const startDay = startObj ? daysBetween(startObj, s) : 0;
    const endDay = startObj ? daysBetween(startObj, e) : 0;
    let placed = false;
    for (let r = 0; r < rows.length; r++) {
      const overlaps = rows[r].some((range) => startDay <= range.end && endDay >= range.start);
      if (!overlaps) {
        rows[r].push({ start: startDay, end: endDay });
        assignment.set(item.id, r);
        placed = true;
        break;
      }
    }
    if (!placed) {
      rows.push([{ start: startDay, end: endDay }]);
      assignment.set(item.id, rows.length - 1);
    }
  }
  return assignment;
}

export default function TimelinePage() {
  const { success, error: showError } = useToast();
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [currentTimeline, setCurrentTimeline] = useState<Timeline | null>(null);
  const [newTimelineName, setNewTimelineName] = useState('');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemStart, setNewItemStart] = useState('');
  const [newItemEnd, setNewItemEnd] = useState('');
  const [newItemColor, setNewItemColor] = useState(COLORS[3]);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dayWidth, setDayWidth] = useState(50);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [showDateRange, setShowDateRange] = useState(false);
  const [dateRangePreset, setDateRangePreset] = useState('1m');

  const scrollRef = useRef<HTMLDivElement>(null);
  const headerScrollRef = useRef<HTMLDivElement>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchTimelines();
    applyDateRangePreset('1m');
  }, []);

  const applyDateRangePreset = (preset: string) => {
    setDateRangePreset(preset);
    const today = new Date();
    let start = new Date(today);
    let end = new Date(today);

    switch (preset) {
      case '1w':
        start.setDate(start.getDate() - 7);
        end.setDate(end.getDate() + 7);
        break;
      case '1m':
        start.setDate(start.getDate() - 30);
        end.setDate(end.getDate() + 30);
        break;
      case '3m':
        start.setDate(start.getDate() - 90);
        end.setDate(end.getDate() + 90);
        break;
    }

    setStartDate(toLocalDateStr(start));
    setEndDate(toLocalDateStr(end));
  };

  const fetchTimelines = useCallback(async () => {
    try {
      const res = await fetch('/api/timeline');
      const data = await res.json();
      if (data.success) {
        const list = data.data || [];
        setTimelines(list);
        setCurrentTimeline(list.length > 0 ? list[0] : null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const createTimeline = async () => {
    if (!newTimelineName.trim()) return;
    try {
      const res = await fetch('/api/timeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTimelineName }),
      });
      const data = await res.json();
      if (data.success) {
        setNewTimelineName('');
        setShowCreate(false);
        fetchTimelines();
        setCurrentTimeline(data.data);
        success('Timeline created');
      } else {
        showError('Failed to create timeline');
      }
    } catch {
      showError('Failed to create timeline');
    }
  };

  const addItem = async () => {
    if (!newItemTitle.trim() || !currentTimeline) return;
    try {
      const body: Record<string, string> = { title: newItemTitle, color: newItemColor };
      if (newItemStart) body.start_date = newItemStart;
      if (newItemEnd) body.end_date = newItemEnd;

      const res = await fetch(`/api/timeline/${currentTimeline.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setNewItemTitle('');
        setNewItemStart('');
        setNewItemEnd('');
        setShowAddItem(false);
        fetchTimelines();
        success('Item added');
      } else {
        showError('Failed to add item');
      }
    } catch {
      showError('Failed to add item');
    }
  };

  const syncScroll = () => {
    if (scrollRef.current && headerScrollRef.current) {
      headerScrollRef.current.scrollLeft = scrollRef.current.scrollLeft;
    }
  };

  const scrollToToday = () => {
    if (!scrollRef.current || !startDate) return;
    const today = new Date();
    const start = parseLocalDate(startDate);
    const offset = daysBetween(start, today);
    if (offset >= 0) {
      scrollRef.current.scrollTo({
        left: offset * dayWidth,
        behavior: 'smooth',
      });
    }
  };

  const startObj = startDate ? parseLocalDate(startDate) : null;
  const endObj = endDate ? parseLocalDate(endDate) : null;
  const totalDays = startObj && endObj ? daysBetween(startObj, endObj) + 1 : 0;

  const todayOffset = (() => {
    if (!startObj) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = daysBetween(startObj, today);
    return diff >= 0 && diff < totalDays ? diff * dayWidth + dayWidth / 2 : null;
  })();

  const getBarRange = (itemStart: string | null, itemEnd: string | null) => {
    if (!itemStart || !itemEnd || !startObj || !endObj) return null;
    const s = parseLocalDate(itemStart);
    const e = parseLocalDate(itemEnd);
    if (e < startObj || s > endObj) return null;
    const clampedStart = s < startObj ? startObj : s;
    const clampedEnd = e > endObj ? endObj : e;
    const left = daysBetween(startObj, clampedStart) * dayWidth;
    const width = (daysBetween(clampedStart, clampedEnd) + 1) * dayWidth;
    return { left, width };
  };

  // Build month groups for the header
  const monthGroups = (() => {
    if (!startObj || totalDays === 0) return [];
    const groups: { label: string; startDay: number; span: number }[] = [];
    let currentMonth = -1;
    let span = 0;
    let groupStart = 0;
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startObj);
      d.setDate(d.getDate() + i);
      if (d.getMonth() !== currentMonth) {
        if (currentMonth !== -1) {
          groups.push({ label: `${MONTHS[currentMonth]} ${startObj.getFullYear() + (currentMonth < (startObj.getMonth()) ? 1 : 0)}`, startDay: groupStart, span });
        }
        currentMonth = d.getMonth();
        span = 1;
        groupStart = i;
      } else {
        span++;
      }
    }
    if (span > 0) {
      const lastDate = new Date(startObj);
      lastDate.setDate(lastDate.getDate() + totalDays - 1);
      groups.push({ label: `${MONTHS[currentMonth]} ${lastDate.getFullYear()}`, startDay: groupStart, span });
    }
    return groups;
  })();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        color: '#94a3b8',
        background: '#0f172a',
      }}>
        Loading...
      </div>
    );
  }

  if (!currentTimeline) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        color: '#64748b',
        gap: '1rem',
      }}>
        <p style={{ fontSize: '1.25rem', margin: 0 }}>No timelines yet</p>
        <button
          onClick={() => setShowCreate(true)}
          style={{
            padding: '0.625rem 1.25rem',
            background: '#3b82f6',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          + Create Timeline
        </button>
        {showCreate && (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <input
              type="text"
              value={newTimelineName}
              onChange={(e) => setNewTimelineName(e.target.value)}
              placeholder="Timeline name..."
              onKeyDown={(e) => e.key === 'Enter' && createTimeline()}
              autoFocus
              style={{
                padding: '0.5rem 0.75rem',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '0.875rem',
                outline: 'none',
              }}
            />
            <button onClick={createTimeline} style={{
              padding: '0.5rem 1rem', background: '#22c55e', color: '#fff',
              border: 'none', borderRadius: '8px', fontSize: '0.875rem', cursor: 'pointer',
            }}>Create</button>
            <button onClick={() => setShowCreate(false)} style={{
              padding: '0.5rem 1rem', background: 'transparent', border: '1px solid #475569',
              borderRadius: '8px', color: '#94a3b8', fontSize: '0.875rem', cursor: 'pointer',
            }}>Cancel</button>
          </div>
        )}
      </div>
    );
  }

  const items = currentTimeline.items || [];
  const rowAssignment = startObj && endObj ? packItems(items, startObj, endObj) : new Map<string, number>();
  const totalRows = Math.max(rowAssignment.size > 0 ? Math.max(...Array.from(rowAssignment.values())) + 1 : 1, items.length > 0 ? 1 : 0);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        padding: '0.5rem 1rem', background: '#1e293b', borderBottom: '1px solid #334155',
        flexShrink: 0, flexWrap: 'wrap',
      }}>
        <h2 style={{ color: '#f8fafc', margin: 0, fontSize: '1rem', fontWeight: 600 }}>
          {currentTimeline.name}
        </h2>
        {timelines.length > 1 && (
          <select
            value={currentTimeline.id}
            onChange={(e) => {
              const t = timelines.find((t) => t.id === e.target.value);
              setCurrentTimeline(t || null);
            }}
            style={{
              padding: '0.375rem 0.5rem', background: '#0f172a', border: '1px solid #334155',
              borderRadius: '6px', color: '#cbd5e1', fontSize: '0.8125rem',
            }}
          >
            {timelines.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}
        <div style={{ flex: 1 }} />
        {/* Zoom controls */}
        <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', marginRight: '0.5rem' }}>
          <span style={{ color: '#64748b', fontSize: '0.6875rem' }}>Zoom</span>
          {[30, 50, 80].map((w) => (
            <button
              key={w}
              onClick={() => setDayWidth(w)}
              style={{
                padding: '0.25rem 0.5rem',
                background: dayWidth === w ? '#3b82f6' : '#334155',
                color: dayWidth === w ? '#fff' : '#94a3b8',
                border: 'none', borderRadius: '4px', fontSize: '0.6875rem', cursor: 'pointer',
              }}
            >
              {w === 30 ? 'S' : w === 50 ? 'M' : 'L'}
            </button>
          ))}
        </div>
        {todayOffset !== null && (
          <button onClick={scrollToToday} style={{
            padding: '0.375rem 0.75rem', background: '#ef444430', color: '#f87171',
            border: '1px solid #ef444450', borderRadius: '6px', fontSize: '0.75rem',
            cursor: 'pointer', marginRight: '0.25rem',
          }}>
            Today
          </button>
        )}
        <button onClick={() => setShowDateRange(!showDateRange)} style={{
          padding: '0.375rem 0.75rem', background: '#475569', color: '#fff',
          border: 'none', borderRadius: '6px', fontSize: '0.8125rem', cursor: 'pointer',
          marginRight: '0.25rem',
        }}>
          Range
        </button>
        <button onClick={() => setShowAddItem(!showAddItem)} style={{
          padding: '0.375rem 0.75rem', background: '#3b82f6', color: '#fff',
          border: 'none', borderRadius: '6px', fontSize: '0.8125rem', cursor: 'pointer',
        }}>
          + Add Item
        </button>
        <button onClick={() => setShowCreate(!showCreate)} style={{
          padding: '0.375rem 0.75rem', background: '#475569', color: '#fff',
          border: 'none', borderRadius: '6px', fontSize: '0.8125rem', cursor: 'pointer',
        }}>
          + New
        </button>
      </div>

      {/* Add item form */}
      {showAddItem && (
        <div style={{
          display: 'flex', gap: '0.5rem', padding: '0.5rem 1rem',
          background: '#1e293b', borderBottom: '1px solid #334155',
          flexShrink: 0, alignItems: 'center', flexWrap: 'wrap',
        }}>
          <input type="text" value={newItemTitle} onChange={(e) => setNewItemTitle(e.target.value)}
            placeholder="Item title..." onKeyDown={(e) => e.key === 'Enter' && addItem()} autoFocus
            style={{
              padding: '0.375rem 0.5rem', background: '#0f172a', border: '1px solid #334155',
              borderRadius: '6px', color: '#f8fafc', fontSize: '0.8125rem', outline: 'none', minWidth: '150px',
            }} />
          <input type="date" value={newItemStart} onChange={(e) => setNewItemStart(e.target.value)} required
            style={{
              padding: '0.375rem 0.5rem', background: '#0f172a', border: '1px solid #334155',
              borderRadius: '6px', color: '#f8fafc', fontSize: '0.8125rem',
            }} />
          <input type="date" value={newItemEnd} onChange={(e) => setNewItemEnd(e.target.value)}
            style={{
              padding: '0.375rem 0.5rem', background: '#0f172a', border: '1px solid #334155',
              borderRadius: '6px', color: '#f8fafc', fontSize: '0.8125rem',
            }} />
          <span style={{ color: '#64748b', fontSize: '0.6875rem' }}>end optional</span>
          <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
            {COLORS.map((c) => (
              <button key={c} onClick={() => setNewItemColor(c)} style={{
                width: '20px', height: '20px', borderRadius: '50%', background: c,
                border: newItemColor === c ? '2px solid #fff' : '2px solid transparent',
                cursor: 'pointer', padding: 0,
              }} />
            ))}
          </div>
          <button onClick={addItem} disabled={!newItemStart.trim()} style={{
            padding: '0.375rem 0.75rem', background: newItemStart.trim() ? '#22c55e' : '#475569', color: '#fff',
            border: 'none', borderRadius: '6px', fontSize: '0.8125rem', cursor: newItemStart.trim() ? 'pointer' : 'not-allowed',
          }}>Add</button>
          <button onClick={() => setShowAddItem(false)} style={{
            padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid #475569',
            borderRadius: '6px', color: '#94a3b8', fontSize: '0.8125rem', cursor: 'pointer',
          }}>Cancel</button>
        </div>
      )}

      {/* Create timeline form */}
      {showCreate && (
        <div style={{
          display: 'flex', gap: '0.5rem', padding: '0.5rem 1rem',
          background: '#1e293b', borderBottom: '1px solid #334155',
          flexShrink: 0, alignItems: 'center',
        }}>
          <input type="text" value={newTimelineName} onChange={(e) => setNewTimelineName(e.target.value)}
            placeholder="Timeline name..." onKeyDown={(e) => e.key === 'Enter' && createTimeline()} autoFocus
            style={{
              padding: '0.375rem 0.5rem', background: '#0f172a', border: '1px solid #334155',
              borderRadius: '6px', color: '#f8fafc', fontSize: '0.8125rem', outline: 'none', minWidth: '200px',
            }} />
          <button onClick={createTimeline} style={{
            padding: '0.375rem 0.75rem', background: '#22c55e', color: '#fff',
            border: 'none', borderRadius: '6px', fontSize: '0.8125rem', cursor: 'pointer',
          }}>Create</button>
          <button onClick={() => setShowCreate(false)} style={{
            padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid #475569',
            borderRadius: '6px', color: '#94a3b8', fontSize: '0.8125rem', cursor: 'pointer',
          }}>Cancel</button>
        </div>
      )}

      {/* Date range modal */}
      {showDateRange && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 100,
        }} onClick={() => setShowDateRange(false)}>
          <div style={{
            background: '#1e293b', borderRadius: '12px', padding: '1.5rem',
            minWidth: '300px', border: '1px solid #334155',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: '#f8fafc', margin: '0 0 1rem', fontSize: '1rem' }}>Date Range</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                { label: '1 Week', value: '1w' },
                { label: '1 Month', value: '1m' },
                { label: '3 Months', value: '3m' },
              ].map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => { applyDateRangePreset(preset.value); setShowDateRange(false); }}
                  style={{
                    padding: '0.625rem 1rem',
                    background: dateRangePreset === preset.value ? '#3b82f6' : '#334155',
                    color: dateRangePreset === preset.value ? '#fff' : '#cbd5e1',
                    border: 'none', borderRadius: '8px', fontSize: '0.875rem',
                    cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button onClick={() => setShowDateRange(false)} style={{
              marginTop: '1rem', padding: '0.5rem 1rem', background: 'transparent',
              border: '1px solid #475569', borderRadius: '6px', color: '#94a3b8',
              fontSize: '0.8125rem', cursor: 'pointer', width: '100%',
            }}>Close</button>
          </div>
        </div>
      )}

      {/* Timeline area */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Sticky header */}
        <div style={{
          display: 'flex', borderBottom: '1px solid #334155', flexShrink: 0,
          background: '#1e293b', height: `${HEADER_HEIGHT}px`,
        }}>
          {/* Scrollable date header */}
          <div ref={headerScrollRef} style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ width: `${totalDays * dayWidth}px`, position: 'relative' }}>
              {/* Month labels */}
              {monthGroups.map((g, i) => (
                <div key={i} style={{
                  position: 'absolute', left: `${g.startDay * dayWidth}px`,
                  width: `${g.span * dayWidth}px`, padding: '0.25rem 0',
                  textAlign: 'center', fontSize: '0.75rem', color: '#94a3b8',
                  fontWeight: 600, borderBottom: '1px solid #1e293b',
                }}>
                  {g.label}
                </div>
              ))}
              {/* Day ticks */}
              {Array.from({ length: totalDays }, (_, i) => {
                const d = new Date(startObj!);
                d.setDate(d.getDate() + i);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                const isToday = d.toDateString() === new Date().toDateString();
                return (
                  <div key={i} style={{
                    position: 'absolute', left: `${i * dayWidth}px`,
                    width: `${dayWidth}px`, top: '28px',
                    textAlign: 'center', fontSize: '0.625rem',
                    color: isToday ? '#f87171' : isWeekend ? '#475569' : '#64748b',
                    fontWeight: isToday ? 700 : 400,
                  }}>
                    {d.getDate()}
                  </div>
                );
              })}
              {/* Today marker in header */}
              {todayOffset !== null && (
                <div style={{
                  position: 'absolute', left: `${todayOffset}px`, top: 0,
                  width: '2px', height: '100%', background: '#ef4444',
                  opacity: 0.8, zIndex: 10,
                }} />
              )}
            </div>
          </div>
        </div>

        {/* Scrollable timeline body */}
        <div ref={scrollRef} onScroll={syncScroll} style={{ flex: 1, overflow: 'auto' }}>
          {items.length === 0 ? (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              height: '100%', color: '#64748b', fontSize: '0.875rem',
            }}>
              No items yet — click &quot;+ Add Item&quot; to get started
            </div>
          ) : (
            <div style={{ position: 'relative', width: `${totalDays * dayWidth}px`, height: `${totalRows * ROW_HEIGHT}px` }}>
              {/* Weekend shading */}
              {Array.from({ length: totalDays }, (_, i) => {
                const d = new Date(startObj!);
                d.setDate(d.getDate() + i);
                if (d.getDay() !== 0 && d.getDay() !== 6) return null;
                return (
                  <div key={i} style={{
                    position: 'absolute', left: `${i * dayWidth}px`,
                    width: `${dayWidth}px`, top: 0, bottom: 0,
                    background: '#ffffff05',
                  }} />
                );
              })}
              {/* Vertical grid lines */}
              {Array.from({ length: totalDays }, (_, i) => (
                <div key={`grid-${i}`} style={{
                  position: 'absolute', left: `${i * dayWidth}px`,
                  width: '1px', top: 0, bottom: 0,
                  background: '#1e293b',
                }} />
              ))}
              {/* Today marker */}
              {todayOffset !== null && (
                <div style={{
                  position: 'absolute', left: `${todayOffset}px`,
                  top: 0, bottom: 0, width: '2px', background: '#ef4444',
                  opacity: 0.6, zIndex: 1,
                }} />
              )}
              {/* Bars */}
              {items.map((item) => {
                const bar = getBarRange(item.start_date, item.end_date);
                const rowIndex = rowAssignment.get(item.id) ?? 0;
                const isHovered = hoveredRow === item.id;
                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredRow(item.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{
                      position: 'absolute',
                      top: `${rowIndex * ROW_HEIGHT + 5}px`,
                      left: bar ? `${bar.left + 2}px` : '50%',
                      width: bar ? `${Math.max(bar.width - 4, 20)}px` : 'auto',
                      height: `${BAR_HEIGHT}px`,
                      background: item.color,
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      padding: bar ? '0 0.5rem' : '0 0.75rem',
                      fontSize: '0.75rem',
                      color: '#fff',
                      fontWeight: 600,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      textAlign: 'left',
                      zIndex: 2,
                      boxShadow: `0 2px 12px ${item.color}50`,
                      cursor: 'pointer',
                      transition: 'transform 0.15s, box-shadow 0.15s',
                      transform: isHovered ? 'scaleY(1.1)' : 'none',
                    }}
                  >
                    <div style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0,
                      width: `${item.progress}%`,
                      background: 'rgba(255,255,255,0.2)',
                      borderRadius: '6px 0 0 6px',
                    }} />
                    <span style={{ position: 'relative', zIndex: 1 }}>
                      {bar ? item.title : 'No dates'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
