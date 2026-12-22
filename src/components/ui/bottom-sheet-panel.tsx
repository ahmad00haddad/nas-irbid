import type { ReactNode } from "react";
import { Drawer } from "vaul";

/** لوحة تطلع من أسفل الشاشة وتُغلق بالسحب أو بالنقر خارجها. */
export interface BottomSheetProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  children: ReactNode;
}

export default function BottomSheetPanel({ open, onOpenChange, title, children }: BottomSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[70] bg-foreground/45" />
        <Drawer.Content
          dir="rtl"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[71] mx-auto max-h-[88dvh] max-w-lg rounded-t-[1.75rem] border border-b-0 border-border/60 bg-background outline-none"
        >
          <div className="mx-auto mt-3 h-1.5 w-11 rounded-full bg-foreground/15" />
          <div className="max-h-[calc(88dvh-1.25rem)] overflow-y-auto px-6 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] pt-4">
            <Drawer.Title className="mb-4 font-display text-2xl text-foreground">{title}</Drawer.Title>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
