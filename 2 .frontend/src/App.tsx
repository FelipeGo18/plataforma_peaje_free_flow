import { RouterProvider } from 'react-router'
import { ThemeProvider } from '@/providers/theme-provider'
import { SessionExpirationGate } from '@/components/auth/SessionExpirationGate'
import { router } from '@/router'

function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <SessionExpirationGate />
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}

export default App
