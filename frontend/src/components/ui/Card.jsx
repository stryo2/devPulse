/**
 * The one card used everywhere. `title`/`subtitle`/`actions` render a header;
 * `flush` drops body padding for edge-to-edge lists and tables.
 */
function Card({
  title,
  subtitle,
  icon,
  actions,
  children,
  footer,
  note,
  flush = false,
  className = "",
  bodyClassName = "",
  as: Tag = "section",
  ...rest
}) {
  const hasHead = Boolean(title || actions)

  return (
    <Tag className={`card ${className}`.trim()} {...rest}>
      {hasHead ? (
        <header className="card__head">
          <div className="card__heading">
            {title ? (
              <h2 className="card__title">
                {icon}
                {title}
              </h2>
            ) : null}
            {subtitle ? <div className="card__subtitle">{subtitle}</div> : null}
          </div>
          {actions ? <div className="card__actions">{actions}</div> : null}
        </header>
      ) : null}

      <div
        className={`card__body${flush ? " card__body--flush" : ""} ${bodyClassName}`.trim()}
      >
        {children}
      </div>

      {note ? <p className="card__note">{note}</p> : null}
      {footer ? <div className="card__footer">{footer}</div> : null}
    </Tag>
  )
}

export default Card
