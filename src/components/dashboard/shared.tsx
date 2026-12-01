import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react'
import type { Pagination } from '@/lib/dashboard/types'

export function SearchInput({
  placeholder,
  value,
  onChange,
  className = 'flex-1 min-w-[200px]',
}: {
  placeholder: string
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <div className={className}>
      <div className="relative">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="ps-10"
        />
      </div>
    </div>
  )
}

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
    </div>
  )
}

export function PaginationBar({
  pagination,
  onPageChange,
  pageSize = 50,
}: {
  pagination: Pagination
  onPageChange: (page: number) => void
  pageSize?: number
}) {
  if (pagination.totalPages <= 1) return null

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-slate-600">
        عرض {((pagination.page - 1) * pageSize + 1).toLocaleString('en-US')} -{' '}
        {Math.min(pagination.page * pageSize, pagination.total).toLocaleString('en-US')} من{' '}
        {pagination.total.toLocaleString('en-US')}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page === 1}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <span>
          {pagination.page} / {pagination.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page === pagination.totalPages}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
