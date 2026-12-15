import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

export function SectionHeading({ title, description, children, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div>
        <h1 className="app-page-title">{title}</h1>
        {description && (
          <p className="app-copy mt-1">{description}</p>
        )}
      </div>
      {children && (
        <div className="mt-4 sm:mt-0 flex items-center gap-2">
          {children}
        </div>
      )}
    </div>
  );
}
