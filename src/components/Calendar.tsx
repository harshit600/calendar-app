import { useMemo, useRef, useState, useEffect } from 'react'
import type React from 'react'
import { getMonthGrid, clampDateToOrder, toDateOnlyIso, fromDateOnlyIso, getMonthLabel, isInMonth, moveRangeKeepDuration, taskDurationDays } from '../utils/date'
import { useTasks } from '../context/TasksContext'
import { TaskModal } from './TaskModal'
import type { TaskItem } from '../types'
import './Calendar.css'
import { addMonths, format } from 'date-fns'

interface CalendarProps {
  referenceDate: Date
}

function categoryToClass(category: TaskItem['category']) {
  switch (category) {
    case 'To Do':
      return 'task-color-todo'
    case 'In Progress':
      return 'task-color-inprogress'
    case 'Review':
      return 'task-color-review'
    case 'Completed':
      return 'task-color-completed'
  }
}

export function Calendar({ referenceDate }: CalendarProps) {
  const { filteredTasks, addTask, updateTask } = useTasks()
  const [currentRefDate, setCurrentRefDate] = useState(referenceDate)
  useEffect(() => setCurrentRefDate(referenceDate), [referenceDate])
  const { days } = useMemo(() => getMonthGrid(currentRefDate), [currentRefDate])
  const monthLabel = useMemo(() => getMonthLabel(currentRefDate), [currentRefDate])

  // Drag-select state
  const [selectStartIdx, setSelectStartIdx] = useState<number | null>(null)
  const [selectEndIdx, setSelectEndIdx] = useState<number | null>(null)
  const [isSelecting, setIsSelecting] = useState(false)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [pendingRange, setPendingRange] = useState<{ start: string; end: string } | null>(null)

  // Edit modal
  const [editTask, setEditTask] = useState<TaskItem | null>(null)

  // Drag to move task
  // handled via native HTML5 DnD

  // Resize state
  const [resizing, setResizing] = useState<{ taskId: string; side: 'left' | 'right' } | null>(null)

  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  function onMouseDownCell(index: number) {
    setIsSelecting(true)
    setSelectStartIdx(index)
    setSelectEndIdx(index)
  }
  function onMouseEnterCell(index: number) {
    if (!isSelecting || selectStartIdx === null) return
    setSelectEndIdx(index)
  }
  function onMouseUpGrid() {
    if (isSelecting && selectStartIdx !== null && selectEndIdx !== null) {
      const { start, end } = clampDateToOrder(days[Math.min(selectStartIdx, selectEndIdx)], days[Math.max(selectStartIdx, selectEndIdx)])
      const startIso = toDateOnlyIso(start)
      const endIso = toDateOnlyIso(end)
      setPendingRange({ start: startIso, end: endIso })
      setModalOpen(true)
    }
    setIsSelecting(false)
    setSelectStartIdx(null)
    setSelectEndIdx(null)
  }

  function createTask(name: string, category: TaskItem['category']) {
    if (!pendingRange) return
    const task: TaskItem = {
      id: Math.random().toString(36).slice(2),
      name,
      category,
      startDate: pendingRange.start,
      endDate: pendingRange.end,
    }
    addTask(task)
    setPendingRange(null)
    setModalOpen(false)
  }

  function handleDropOnDay(e: React.DragEvent<HTMLDivElement>, dayIndex: number) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/task-id')
    if (!id) return
    const task = filteredTasks.find((t) => t.id === id)
    if (!task) return
    const duration = taskDurationDays(task.startDate, task.endDate)
    const { start, end } = moveRangeKeepDuration(days[dayIndex], duration)
    updateTask({ ...task, startDate: toDateOnlyIso(start), endDate: toDateOnlyIso(end) })
  }

  function beginResize(taskId: string, side: 'left' | 'right', e: React.MouseEvent) {
    e.stopPropagation()
    e.preventDefault()
    setResizing({ taskId, side })
  }

  function onMouseMoveGrid(e: React.MouseEvent) {
    if (!resizing) return
    const { taskId, side } = resizing
    const task = filteredTasks.find((t) => t.id === taskId)
    if (!task) return
    // Find hovered day index using element positions
    const grid = gridRef.current
    if (!grid) return
    const rect = grid.getBoundingClientRect()
    const x = e.clientX - rect.left
    const cellWidth = rect.width / 7
    const rowHeight = rect.height / 6
    const col = Math.min(6, Math.max(0, Math.floor(x / cellWidth)))
    // use clientY to compute row
    const y = e.clientY - rect.top
    const row = Math.min(5, Math.max(0, Math.floor(y / rowHeight)))
    const idx = row * 7 + col
    const hoveredDate = days[idx]
    if (!hoveredDate) return
    const start = fromDateOnlyIso(task.startDate)
    const end = fromDateOnlyIso(task.endDate)
    if (side === 'left') {
      const { start: s } = clampDateToOrder(hoveredDate, end)
      updateTask({ ...task, startDate: toDateOnlyIso(s) })
    } else {
      const { end: e2 } = clampDateToOrder(start, hoveredDate)
      updateTask({ ...task, endDate: toDateOnlyIso(e2) })
    }
  }

  function onMouseUpWindow() {
    if (resizing) setResizing(null)
  }

  const gridRef = useRef<HTMLDivElement | null>(null)

  return (
    <div onMouseUp={onMouseUpWindow} onMouseMove={onMouseMoveGrid}>
      <div className="month-header">
        <div className="month-title">
          <button className="btn nav-btn" onClick={() => setCurrentRefDate(addMonths(currentRefDate, -1))} aria-label="Previous month">‹</button>
          <h2>{monthLabel}</h2>
          <button className="btn nav-btn" onClick={() => setCurrentRefDate(addMonths(currentRefDate, 1))} aria-label="Next month">›</button>
        </div>
        <div className="header-actions">
          <button className="btn today-btn" onClick={() => setCurrentRefDate(new Date())}>Today</button>
          <input
            type="month"
            className="month-picker"
            value={format(currentRefDate, 'yyyy-MM')}
            onChange={(e) => {
              const [y, m] = e.target.value.split('-').map(Number)
              if (!y || !m) return
              setCurrentRefDate(new Date(y, m - 1, 1))
            }}
          />
        </div>
      </div>
      <div className="month-grid" onMouseLeave={() => isSelecting && setIsSelecting(false)}>
        <div className="weekday-row">
          {weekdayLabels.map((d) => (
            <div key={d} className="weekday-cell">
              {d}
            </div>
          ))}
        </div>
        <div className="days-grid" ref={gridRef} onMouseUp={onMouseUpGrid}>
          {days.map((date, idx) => {
            const isActiveMonth = isInMonth(date, currentRefDate)
            const isWeekend = date.getDay() === 0 || date.getDay() === 6
            const isToday = toDateOnlyIso(new Date()) === toDateOnlyIso(date)
            const selected =
              isSelecting && selectStartIdx !== null && selectEndIdx !== null &&
              idx >= Math.min(selectStartIdx, selectEndIdx) && idx <= Math.max(selectStartIdx, selectEndIdx)

            const dayIso = toDateOnlyIso(date)
            const dayTasks = filteredTasks.filter((t) => !(fromDateOnlyIso(t.endDate) < date || fromDateOnlyIso(t.startDate) > date))

            return (
              <div
                key={idx}
                className={`day-cell ${isActiveMonth ? '' : 'inactive'} ${isWeekend ? 'weekend' : ''} ${isToday ? 'today' : ''} ${selected ? 'selected' : ''}`}
                onMouseDown={() => onMouseDownCell(idx)}
                onMouseEnter={() => onMouseEnterCell(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropOnDay(e, idx)}
              >
                <div className="date-label">{date.getDate()}</div>
                {dayTasks.map((t, i) => {
                  const isStart = t.startDate === dayIso
                  const isEnd = t.endDate === dayIso
                  const colorClass = categoryToClass(t.category)
                  return (
                    <div
                      key={`${t.id}-${i}`}
                      className={`task-bar ${colorClass} ${isStart ? 'is-start' : ''} ${isEnd ? 'is-end' : ''}`}
                      style={{ top: 28 + i * 22, left: isStart ? 4 : -1, right: isEnd ? 4 : -1 }}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/task-id', t.id)
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onDoubleClick={() => setEditTask(t)}
                    >
                      {isStart && (
                        <div className="resize-handle resize-left" onMouseDown={(e) => beginResize(t.id, 'left', e)} />
                      )}
                      <span className="task-title">{isStart ? t.name : ''}</span>
                      {isEnd && (
                        <div className="resize-handle resize-right" onMouseDown={(e) => beginResize(t.id, 'right', e)} />
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      <TaskModal
        open={modalOpen}
        title="Create task"
        onCancel={() => {
          setPendingRange(null)
          setModalOpen(false)
        }}
        onConfirm={createTask}
      />

      <TaskModal
        open={!!editTask}
        title="Edit task"
        defaultName={editTask?.name}
        defaultCategory={editTask?.category}
        onCancel={() => setEditTask(null)}
        onConfirm={(name, category) => {
          if (!editTask) return
          updateTask({ ...editTask, name, category })
          setEditTask(null)
        }}
      />
    </div>
  )
}


