import { useEffect, useState } from 'react'
import type { TaskCategory } from '../types'

interface TaskModalProps {
  open: boolean
  title: string
  defaultName?: string
  defaultCategory?: TaskCategory
  onCancel: () => void
  onConfirm: (name: string, category: TaskCategory) => void
}

const categories: TaskCategory[] = ['To Do', 'In Progress', 'Review', 'Completed']

export function TaskModal({ open, title, defaultName = '', defaultCategory = 'To Do', onCancel, onConfirm }: TaskModalProps) {
  const [name, setName] = useState(defaultName)
  const [category, setCategory] = useState<TaskCategory>(defaultCategory)

  useEffect(() => {
    setName(defaultName)
    setCategory(defaultCategory)
  }, [defaultName, defaultCategory, open])

  if (!open) return null

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h3>{title}</h3>
        </div>
        <div className="modal-body">
          <label className="modal-field">
            <span>Task name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter task name" />
          </label>
          <label className="modal-field">
            <span>Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)}>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (name.trim().length === 0) return
              onConfirm(name.trim(), category)
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}


