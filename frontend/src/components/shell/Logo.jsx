/** DevPulse mark: a pulse line in a rounded square. */
function Logo({ size = 24, withWordmark = true }) {
  return (
    <span className="logo">
      <svg
        className="logo__mark"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden="true"
      >
        <rect width="24" height="24" rx="6.5" fill="var(--accent)" />
        <path
          d="M4.5 12.5h3.2l1.9-4.5 3.1 8.5 2.2-6 1.3 2h3.3"
          fill="none"
          stroke="#fff"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {withWordmark ? <span className="logo__word">DevPulse</span> : null}
    </span>
  )
}

export default Logo
