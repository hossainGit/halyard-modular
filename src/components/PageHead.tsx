import type { ReactNode, Ref } from 'react'

interface Props {
  title: string
  lede: ReactNode
  fields: [string, ReactNode][]
  titleRef?: Ref<HTMLHeadingElement>
}

/** Inner-page header drawn as the patch sheet's title block, on the printed grid. */
export function PageHead({ title, lede, fields, titleRef }: Props) {
  return (
    <header className="pagehead sheet-grid">
      <div className="wrap pagehead__inner">
        <div className="pagehead__main">
          <h1 className="display" ref={titleRef} tabIndex={titleRef ? -1 : undefined}>
            {title}
          </h1>
          <p className="pagehead__lede">{lede}</p>
        </div>
        <dl className="titleblock" aria-label="Sheet details">
          {fields.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  )
}
