import { PLATFORM_COLOR } from "../../lib/platforms"

/*
 * Platform marks. GitHub uses its public mark (needed for "Continue with
 * GitHub"); LeetCode and Codeforces use simple neutral glyphs in their
 * platform colour rather than reproducing their logos.
 */

const GITHUB_PATH =
  "M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"

function PlatformIcon({ platform, size = 16, mono = false, className }) {
  const color = mono ? "currentColor" : PLATFORM_COLOR[platform] ?? "currentColor"

  if (platform === "github") {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill={mono ? "currentColor" : color}
        aria-hidden="true"
        className={className}
      >
        <path d={GITHUB_PATH} />
      </svg>
    )
  }

  if (platform === "leetcode") {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="M14.5 3.5L6 12l8.5 8.5" />
        <path d="M10.5 12H20" />
      </svg>
    )
  }

  if (platform === "codeforces") {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill={color}
        aria-hidden="true"
        className={className}
      >
        <rect x="3" y="10" width="5" height="11" rx="1.2" opacity="0.65" />
        <rect x="9.5" y="4" width="5" height="17" rx="1.2" />
        <rect x="16" y="13" width="5" height="8" rx="1.2" opacity="0.8" />
      </svg>
    )
  }

  return null
}

export default PlatformIcon
