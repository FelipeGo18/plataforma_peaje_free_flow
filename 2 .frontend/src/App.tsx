import { RouterProvider } from 'react-router'
import { ThemeProvider } from '@/providers/theme-provider'
import { SessionExpirationGate } from '@/components/auth/SessionExpirationGate'
import { Toaster } from '@/components/ui/sonner'
import { router } from '@/router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <SessionExpirationGate />
        <RouterProvider router={router} />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
