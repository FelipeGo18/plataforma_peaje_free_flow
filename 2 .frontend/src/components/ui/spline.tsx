'use client'

import React, { Suspense, lazy } from 'react'
const Spline = lazy(() => import('@splinetool/react-spline'))

interface SplineSceneProps {
  scene: string
  className?: string
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode, fallback: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode, fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Spline load error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function SplineScene({ scene, className }: SplineSceneProps) {
  return (
    <ErrorBoundary 
      fallback={
        <div className="w-full h-full flex items-center justify-center bg-neutral-950/50 backdrop-blur-sm border border-white/10 rounded-2xl p-8 text-center">
          <div>
            <p className="text-white/60 mb-2 font-mono text-sm tracking-widest">ERROR 3D SCENE</p>
            <p className="text-white/40 text-xs">El modelo 3D no se pudo cargar. La URL de Spline es inválida o ha expirado.</p>
          </div>
        </div>
      }
    >
      <Suspense 
        fallback={
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-white/50 font-mono text-sm animate-pulse tracking-widest">Cargando Modelo 3D...</span>
          </div>
        }
      >
        <Spline
          scene={scene}
          className={className}
        />
      </Suspense>
    </ErrorBoundary>
  )
}
