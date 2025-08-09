import { useTasks } from '../context/TasksContext'
import type { TaskCategory } from '../types'

const categories: TaskCategory[] = ['To Do', 'In Progress', 'Review', 'Completed']

export function FiltersPanel() {
  const { filters, setQuery, toggleCategory, setWeeks } = useTasks()
  return (
    <div className="filters-panel">
      <input
        className="search-input"
        placeholder="Search tasks..."
        value={filters.searchQuery}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="filter-section">
        <div className="filter-title">Categories</div>
        <div className="filter-group">
          {categories.map((c) => (
            <label key={c} className="checkbox">
              <input
                type="checkbox"
                checked={filters.selectedCategories.has(c)}
                onChange={() => toggleCategory(c)}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-title">Time Range</div>
        <div className="filter-group">
          {[0, 1, 2, 3].map((w) => (
            <label key={w} className="radio">
              <input
                type="radio"
                name="weeks"
                checked={filters.weeksHorizon === (w as 0 | 1 | 2 | 3)}
                onChange={() => setWeeks(w as 0 | 1 | 2 | 3)}
              />
              <span>{w === 0 ? 'All tasks' : `Within ${w} week${w > 1 ? 's' : ''}`}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}


