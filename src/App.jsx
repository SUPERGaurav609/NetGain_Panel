import { BrowserRouter } from 'react-router-dom'
import { AppDataProvider } from './context/AppDataContext'
import AppRoutes from './routes/AppRoutes'

function App() {
  return (
    <AppDataProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppDataProvider>
  )
}

export default App
