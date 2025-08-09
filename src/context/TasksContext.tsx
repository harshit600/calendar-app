import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'
import type { TaskItem, TaskCategory, FiltersState } from '../types'
import { isWithinWeeksFromToday } from '../utils/date'

type TasksAction =
  | { type: 'add'; payload: TaskItem }
  | { type: 'update'; payload: TaskItem }
  | { type: 'remove'; id: string }
  | { type: 'bulk'; payload: TaskItem[] }

function tasksReducer(state: TaskItem[], action: TasksAction): TaskItem[] {
  switch (action.type) {
    case 'add':
      return [...state, action.payload]
    case 'update':
      return state.map((t) => (t.id === action.payload.id ? action.payload : t))
    case 'remove':
      return state.filter((t) => t.id !== action.id)
    case 'bulk':
      return [...action.payload]
    default:
      return state
  }
}

const defaultFilters: FiltersState = {
  searchQuery: '',
  selectedCategories: new Set<TaskCategory>(),
  weeksHorizon: 0,
}

type FiltersAction =
  | { type: 'setQuery'; query: string }
  | { type: 'toggleCategory'; category: TaskCategory }
  | { type: 'setWeeks'; weeks: 0 | 1 | 2 | 3 }
  | { type: 'clearAll' }

function filtersReducer(state: FiltersState, action: FiltersAction): FiltersState {
  switch (action.type) {
    case 'setQuery':
      return { ...state, searchQuery: action.query }
    case 'toggleCategory': {
      const next = new Set(state.selectedCategories)
      if (next.has(action.category)) next.delete(action.category)
      else next.add(action.category)
      return { ...state, selectedCategories: next }
    }
    case 'setWeeks':
      return { ...state, weeksHorizon: action.weeks }
    case 'clearAll':
      return defaultFilters
    default:
      return state
  }
}

interface TasksContextValue {
  tasks: TaskItem[]
  addTask: (task: TaskItem) => void
  updateTask: (task: TaskItem) => void
  removeTask: (id: string) => void
  filters: FiltersState
  setQuery: (q: string) => void
  toggleCategory: (c: TaskCategory) => void
  setWeeks: (w: 0 | 1 | 2 | 3) => void
  filteredTasks: TaskItem[]
}

const TasksContext = createContext<TasksContextValue | undefined>(undefined)

export function TasksProvider({ children }: { children: ReactNode }) {
  const TASKS_STORAGE_KEY = 'calendar.tasks.v1'
  const FILTERS_STORAGE_KEY = 'calendar.filters.v1'

  // Lazy init from localStorage
  const [tasks, dispatch] = useReducer(
    tasksReducer,
    [] as TaskItem[],
    () => {
      try {
        const raw = localStorage.getItem(TASKS_STORAGE_KEY)
        if (!raw) return []
        const parsed = JSON.parse(raw) as unknown
        if (!Array.isArray(parsed)) return []
        // Basic shape validation
        return parsed.filter((t) =>
          t && typeof t.id === 'string' && typeof t.name === 'string' && typeof t.category === 'string' && typeof t.startDate === 'string' && typeof t.endDate === 'string'
        ) as TaskItem[]
      } catch {
        return []
      }
    }
  )

  const [filters, dispatchFilters] = useReducer(
    filtersReducer,
    defaultFilters,
    () => {
      try {
        const raw = localStorage.getItem(FILTERS_STORAGE_KEY)
        if (!raw) return defaultFilters
        const parsed = JSON.parse(raw) as Partial<FiltersState> & { selectedCategories?: TaskCategory[] }
        return {
          searchQuery: parsed.searchQuery ?? '',
          selectedCategories: new Set(parsed.selectedCategories ?? []),
          weeksHorizon: (parsed.weeksHorizon as 0 | 1 | 2 | 3) ?? 0,
        }
      } catch {
        return defaultFilters
      }
    }
  )

  const addTask = (task: TaskItem) => dispatch({ type: 'add', payload: task })
  const updateTask = (task: TaskItem) => dispatch({ type: 'update', payload: task })
  const removeTask = (id: string) => dispatch({ type: 'remove', id })

  const setQuery = (q: string) => dispatchFilters({ type: 'setQuery', query: q })
  const toggleCategory = (c: TaskCategory) => dispatchFilters({ type: 'toggleCategory', category: c })
  const setWeeks = (w: 0 | 1 | 2 | 3) => dispatchFilters({ type: 'setWeeks', weeks: w })

  // Persist tasks
  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks))
    } catch {}
  }, [tasks])

  // Persist filters (convert Set to Array)
  useEffect(() => {
    try {
      const toStore = {
        ...filters,
        selectedCategories: Array.from(filters.selectedCategories),
      }
      localStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(toStore))
    } catch {}
  }, [filters])

  const filteredTasks = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase()
    const hasCategoryFilter = filters.selectedCategories.size > 0
    return tasks.filter((t) => {
      if (q && !t.name.toLowerCase().includes(q)) return false
      if (hasCategoryFilter && !filters.selectedCategories.has(t.category)) return false
      if (!isWithinWeeksFromToday(t.startDate, t.endDate, filters.weeksHorizon)) return false
      return true
    })
  }, [tasks, filters])

  const value: TasksContextValue = {
    tasks,
    addTask,
    updateTask,
    removeTask,
    filters,
    setQuery,
    toggleCategory,
    setWeeks,
    filteredTasks,
  }

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks() {
  const ctx = useContext(TasksContext)
  if (!ctx) throw new Error('useTasks must be used within TasksProvider')
  return ctx
}


