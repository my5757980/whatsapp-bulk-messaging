import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { fieldClass } from './input';

/** Native select styled like Input: accessible, keyboard friendly and easy to automate. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(fieldClass, 'max-w-full pr-8', className)} {...props} />;
}
