import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export type Row = { [key: string]: unknown }

export type TableProps<T extends Row> = {
  rows: T[]
}

export function TableChat<T extends Row>({ rows }: TableProps<T>) {
  const columns = rows.length > 0 ? (Object.keys(rows[0]) as (keyof T)[]) : []
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead className="font-semibold" key={String(column)}>{String(column).toUpperCase()}</TableHead>
          ))}
        </TableRow>
      </TableHeader>

      <TableBody>
        {rows.map((row, rowIndex) => (
          <TableRow key={rowIndex}>
            {columns.map((column) => (
              <TableCell key={String(column)}>
                {row[column] as React.ReactNode}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
