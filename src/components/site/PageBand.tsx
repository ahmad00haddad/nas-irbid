import type { ReactNode } from "react";

/** رأس الصفحات الداخلية: شريط عنابي، ونون تحكي وظيفة الصفحة، وصف من النقشة. */
export function PageBand({ figure, eyebrow, title, lead, children }: {
  figure?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="bg-primary text-card">
      <div className="container mx-auto flow-root px-6 pb-7 pt-8 md:flex md:flex-row-reverse md:items-center md:justify-between md:gap-14 md:pb-10 md:pt-14">
        {figure && <div className="float-left mb-2 mr-4 w-20 shrink-0 md:float-none md:m-0 md:w-44 lg:w-52">{figure}</div>}
        <div className="max-w-3xl">
          {eyebrow && <div className="mb-2 text-xs font-bold tracking-widest text-gold md:mb-4">{eyebrow}</div>}
          <h1 className="text-balance font-display text-[2rem] leading-[1.5] text-card md:text-6xl md:leading-[1.4]">{title}</h1>
          {lead && <p className="mt-3 clear-left text-base leading-loose text-card/85 md:mt-4 md:text-lg">{lead}</p>}
          {children}
        </div>
      </div>
      <div className="container mx-auto px-6 pb-3" aria-hidden="true">
        <div className="pattern-noon-row h-[54px]" />
      </div>
    </header>
  );
}
