import { Outlet, useLocation } from 'react-router'
import { TopNavBar } from '@/components/layout/top-nav-bar'
import { motion, AnimatePresence } from 'framer-motion'
import { SmoothScroll } from '@/components/layout/smooth-scroll'

export function AuthenticatedLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <SmoothScroll />
      <TopNavBar />
      <main className="pt-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
