import { Navigate, Route, Routes } from 'react-router-dom'
import AgentDetailsPage from './AgentDetailsPage'
import AgentsDashboardPage from './AgentsDashboardPage'
import LoginPage from './LoginPage'

function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/" />
      <Route element={<LoginPage />} path="/login" />
      <Route element={<AgentsDashboardPage />} path="/dashboard" />
      <Route element={<AgentDetailsPage />} path="/agents/:agentId" />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

export default App
