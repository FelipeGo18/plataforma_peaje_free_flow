import { RouterProvider } from 'react-router'
import { ThemeProvider } from '@/providers/theme-provider'
import { router } from '@/router'

function App() {
  return (
    <ThemeProvider defaultTheme="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}

export default App
