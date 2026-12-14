// Inline icons (Tabler style, 24×24, stroke): a few paths rather than an icon library.

// pathLength 1 lets CSS draw a path from 0 to 1 (stroke-dasharray), whatever its real length.
type IconProps = { path: string; pathLength?: number }

function Icon({ path, pathLength }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} pathLength={pathLength} />
    </svg>
  )
}

export const PlayIcon = () => <Icon path="M7 4v16l13-8z" />
export const PauseIcon = () => <Icon path="M6 5h4v14H6zM14 5h4v14h-4z" />
export const StopIcon = () => <Icon path="M6 6h12v12H6z" />
export const ResetIcon = () => (
  <Icon path="M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4M4 13a8.1 8.1 0 0 0 15.5 2M20 19v-4h-4" />
)
export const ArrowLeftIcon = () => <Icon path="M5 12h14M5 12l6 6M5 12l6-6" />
export const ArrowRightIcon = () => <Icon path="M5 12h14M13 18l6-6M13 6l6 6" />
export const CheckIcon = () => <Icon path="M5 12l5 5L20 7" pathLength={1} />
export const FlameIcon = () => (
  <Icon path="M12 12c2-2.96 0-7-1-8 0 3.038-1.773 4.741-3 6-1.226 1.26-2 3.24-2 5a6 6 0 1 0 12 0c0-1.532-1.056-3.94-2-5-1.786 3-2.791 3-4 2z" />
)
export const MaximizeIcon = () => (
  <Icon path="M16 4h4v4M14 10l6-6M8 20H4v-4M4 20l6-6M16 20h4v-4M14 14l6 6M8 4H4v4M4 4l6 6" />
)
export const MinimizeIcon = () => (
  <Icon path="M5 9h4V5M3 3l6 6M5 15h4v4M3 21l6-6M19 9h-4V5M15 9l6-6M19 15h-4v4M15 15l6 6" />
)
export const TimerIcon = () => (
  <Icon path="M12 13m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 10v3l2 2M7 4L4.25 6M17 4l2.75 2" />
)
