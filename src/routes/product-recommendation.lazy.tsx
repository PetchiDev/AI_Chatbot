import { createLazyFileRoute } from '@tanstack/react-router'
import { ProductRecommendationEngine } from '@/features/ProductRecommendation/ProductRecommendationEngine'

export const Route = createLazyFileRoute('/product-recommendation')({
  component: ProductRecommendationPage,
})

function ProductRecommendationPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-120px)]">
      <ProductRecommendationEngine />
    </div>
  )
}

