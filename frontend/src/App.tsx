import { Navigate, Route, Routes } from 'react-router-dom'
import BookingPage from './BookingPage'
import LoginPage from './LoginPage'

function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/" />
      <Route element={<LoginPage />} path="/login" />
      <Route element={<BookingPage />} path="/booking" />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  )
}

export default App
