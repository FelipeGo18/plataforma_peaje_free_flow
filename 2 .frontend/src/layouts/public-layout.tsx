import { Outlet, useLocation } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { SmoothScroll } from '@/components/layout/smooth-scroll'

export function PublicLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <SmoothScroll />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
