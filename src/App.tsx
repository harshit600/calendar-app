import './App.css'
import { TasksProvider } from './context/TasksContext'
import { FiltersPanel } from './components/FiltersPanel'
import { Calendar } from './components/Calendar'

function App() {
  return (
    <TasksProvider>
      <div className="calendar-container">
        <FiltersPanel />
        <Calendar referenceDate={new Date()} />
      </div>
    </TasksProvider>
  )
}

export default App
