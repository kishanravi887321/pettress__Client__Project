import { Navigate, Route, Routes } from 'react-router-dom'
import AgentDetailsPage from './AgentDetailsPage'
import AgentsDashboardPage from './AgentsDashboardPage'
import ProtectedRoute from './components/ProtectedRoute'
import ExpensesPage from './ExpensesPage'
import FilesPage from './FilesPage'
import FintechDashboardPage from './FintechDashboardPage'
import LoginPage from './LoginPage'
import SalesPage from './SalesPage'

function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/" />
      <Route element={<LoginPage />} path="/login" />
      <Route element={<ProtectedRoute />}>
        <Route element={<FintechDashboardPage />} path="/dashboard" />
        <Route element={<AgentsDashboardPage />} path="/agents" />
        <Route element={<AgentDetailsPage />} path="/agents/:agentId" />
        <Route element={<ExpensesPage />} path="/expenses/:category" />
        <Route element={<SalesPage />} path="/sales/:category" />
        <Route element={<FilesPage />} path="/files" />
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

export default App
