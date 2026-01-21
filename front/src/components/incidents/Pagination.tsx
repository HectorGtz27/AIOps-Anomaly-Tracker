import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { PaginationInfo, IncidentFilters } from "@/api/incidents"

interface PaginationProps {
  pagination: PaginationInfo
  onPageChange: (page: number) => void
  loading?: boolean
  filters?: IncidentFilters
}

export function Pagination({ pagination, onPageChange, loading = false, filters }: PaginationProps) {
  const { page, total_pages, has_next, has_prev, total_count } = pagination

  if (total_pages <= 1) {
    return null
  }

  const handlePrevious = () => {
    if (has_prev && !loading) {
      onPageChange(page - 1)
    }
  }

  const handleNext = () => {
    if (has_next && !loading) {
      onPageChange(page + 1)
    }
  }

  const handlePageClick = (pageNum: number) => {
    if (pageNum !== page && !loading) {
      onPageChange(pageNum)
    }
  }

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages = []
    const maxVisible = 5
    
    if (total_pages <= maxVisible) {
      // Show all pages if total is small
      for (let i = 1; i <= total_pages; i++) {
        pages.push(i)
      }
    } else {
      // Show pages around current page
      let start = Math.max(1, page - 2)
      let end = Math.min(total_pages, page + 2)
      
      // Adjust if we're near the beginning or end
      if (page <= 3) {
        end = Math.min(5, total_pages)
      }
      if (page >= total_pages - 2) {
        start = Math.max(1, total_pages - 4)
      }
      
      for (let i = start; i <= end; i++) {
        pages.push(i)
      }
    }
    
    return pages
  }

  const pageNumbers = getPageNumbers()

  const hasActiveFilters = filters && (filters.importance_level || filters.status)
  
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200">
      <div className="flex items-center text-sm text-gray-700">
        <span>
          Page {page} of {total_pages} 
          {hasActiveFilters ? (
            <span className="text-blue-600 font-medium"> ({total_count} filtered incidents)</span>
          ) : (
            <span> ({total_count} total incidents)</span>
          )}
        </span>
      </div>
      
      <div className="flex items-center space-x-2">
        {/* Previous Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrevious}
          disabled={!has_prev || loading}
          className="flex items-center gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        {/* Page Numbers */}
        <div className="flex items-center space-x-1">
          {pageNumbers.map((pageNum) => (
            <Button
              key={pageNum}
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              onClick={() => handlePageClick(pageNum)}
              disabled={loading}
              className="w-8 h-8 p-0"
            >
              {pageNum}
            </Button>
          ))}
        </div>

        {/* Next Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleNext}
          disabled={!has_next || loading}
          className="flex items-center gap-1"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
