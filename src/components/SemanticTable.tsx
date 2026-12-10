import type { ReactNode } from 'react';

export interface SemanticTableColumn {
  key: string;
  label: ReactNode;
  headerClassName?: string;
}

interface SemanticTableProps {
  caption: string;
  captionClassName?: string;
  regionLabel?: string;
  columns: SemanticTableColumn[];
  children: ReactNode;
  containerClassName?: string;
  tableClassName?: string;
  headerRowClassName?: string;
  bodyClassName?: string;
}

export function SemanticTable({
  caption,
  captionClassName = 'sr-only',
  regionLabel,
  columns,
  children,
  containerClassName,
  tableClassName,
  headerRowClassName,
  bodyClassName,
}: SemanticTableProps) {
  return (
    <div
      role="region"
      aria-label={regionLabel ?? caption}
      tabIndex={0}
      className={[
        'min-w-0 max-w-full overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-inset',
        containerClassName,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <table className={tableClassName}>
        <caption className={captionClassName}>{caption}</caption>
        <thead>
          <tr className={headerRowClassName}>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.headerClassName}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={bodyClassName}>{children}</tbody>
      </table>
    </div>
  );
}
