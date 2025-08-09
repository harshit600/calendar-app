export type TaskCategory = 'To Do' | 'In Progress' | 'Review' | 'Completed'

export interface TaskItem {
  id: string
  name: string
  category: TaskCategory
  startDate: string // ISO date at 00:00:00 local (YYYY-MM-DD)
  endDate: string   // ISO date at 00:00:00 local (YYYY-MM-DD)
}

export interface FiltersState {
  searchQuery: string
  selectedCategories: Set<TaskCategory>
  weeksHorizon: 0 | 1 | 2 | 3 // 0 means no time filter
}

export interface SelectionState {
  isSelecting: boolean
  startIndex: number | null
  endIndex: number | null
}

export interface ResizeState {
  isResizing: boolean
  taskId: string | null
  side: 'left' | 'right' | null
}


