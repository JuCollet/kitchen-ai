import { cn } from '@/lib/utils'

/**
 * The yellow wave behind Mochi on the home page (Figma "Mochi", frame "Final"). Inline, so that
 * it takes its colour from the theme (`text-yellow`). Never distorted: its height is
 * `--wave-height`, set by the caller, and its width follows. The drawing (x 0 to 3944) is
 * extended on both sides by a flat band at the height of its ends, so a page wider than the
 * wave shows it centred, its ends running flat to the page's edges; a narrower page crops its
 * sides (phones keep only its middle).
 */
export function HeroSplash({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('h-(--wave-height) overflow-hidden', className)}>
      <svg
        viewBox="-6000 0 15944 1430"
        focusable="false"
        className="absolute bottom-0 left-1/2 h-full w-[calc(var(--wave-height)*15944/1430)] max-w-none -translate-x-1/2 text-yellow"
      >
        <path
          fill="currentColor"
          d="M-6000 1045.02H0C30.9978 1037.12 61.896 1029.32 93.7909 1025.62C149.507 1019.32 213.795 1033.42 265.325 1006.22C373.967 948.722 270.11 772.83 366.093 681.434C389.018 659.735 418.919 646.536 450.116 643.136C637.2 622.737 632.316 879.125 910.399 835.227C966.315 826.428 1026.52 807.528 1071.37 771.73C1181.61 683.834 1044.36 489.343 1133.07 351.249C1154.4 317.951 1185.89 292.152 1221.87 276.553C1483.71 162.758 1605.61 589.238 1827.28 501.942C2070.58 406.147 2063.8 -32.0333 2402.88 1.86517C2469.26 8.46487 2533.05 39.2635 2578.3 88.7612C2722.13 245.954 2582.49 552.54 2730.6 600.238C2874.23 646.536 3009.48 358.449 3218.69 441.145C3262.55 458.444 3299.52 490.643 3322.55 531.841C3429.5 722.632 3179.72 879.925 3241.91 1040.82C3251.28 1065.12 3268.93 1087.72 3292.85 1098.92C3403.88 1150.61 3591.76 808.828 3944 970.021C4120 1050.5 4300 1045.02 4500 1045.02H9944V1430H-6000V1045.02Z"
        />
      </svg>
    </div>
  )
}
