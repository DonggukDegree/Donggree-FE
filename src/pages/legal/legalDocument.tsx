import { Fragment } from 'react';

import { LEGAL_PAGES, LEGAL_REVISION, type TLegalPage } from '../../constants/legal.ts';

interface IProps {
  kind: TLegalPage;
  source: string;
  onAction?: (action: 'section' | 'history') => void;
}

// 저장소의 문단, 소제목, 목록, 링크만 지원한다. HTML은 모두 React의 텍스트로 처리한다.
function inline(text: string) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part) => {
    const match = /^\[([^\]]+)\]\(((?:https:\/\/|mailto:|\/privacy\.html)[^)]*)\)$/.exec(part);
    return match ? (
      <a key={part} href={match[2]} className="font-semibold underline underline-offset-4 hover:text-primary-90">
        {match[1]}
      </a>
    ) : (
      part
    );
  });
}

function paragraph(block: string) {
  if (block.startsWith('**') && block.endsWith('**')) return <h3 className="pt-2 font-bold">{block.slice(2, -2)}</h3>;
  if (!block.startsWith('- ')) return <p>{inline(block)}</p>;
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-primary-90">
      {block.split('\n').map((line) => (
        <li key={line}>{inline(line.slice(2))}</li>
      ))}
    </ul>
  );
}

export default function LegalDocument({ kind, source, onAction }: IProps) {
  const info = LEGAL_PAGES[kind];
  const { effectiveDate, effectiveLabel, version } = LEGAL_REVISION;
  const [intro, ...parts] = source.trim().replaceAll('\r\n', '\n').split(/^## /m);
  const sections = parts.map((part, i) => {
    const [title, ...blocks] = part.trim().split(/\n\n+/);
    return { title, blocks, id: 'article-' + (i + 1), number: i + 1 };
  });
  const contents = (
    <ol className="grid gap-1">
      {sections.map(({ title, id, number }) => (
        <li key={id}>
          <a
            href={'#' + id}
            onClick={() => onAction?.('section')}
            className="flex items-baseline gap-3 rounded-sm py-1.5 text-sm leading-5 hover:text-primary-90 focus-visible:underline"
          >
            <span className="w-4 shrink-0 text-xs font-semibold tabular-nums text-coolgray-60">
              {String(number).padStart(2, '0')}
            </span>
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <main className="page-body mx-auto w-full max-w-[1120px] px-6 pt-10 pb-20 text-coolgray-90 lg:px-10 lg:pt-18 lg:pb-28 break-keep [overflow-wrap:anywhere]">
      <nav
        aria-label="약관 및 정책"
        className="flex gap-6 border-b border-coolgray-20 text-sm font-semibold lg:gap-8 lg:text-base"
      >
        {(['privacy', 'terms'] as const).map((key) => (
          <a
            key={key}
            href={'/' + key + '.html'}
            aria-current={key === kind ? 'page' : undefined}
            className="border-b-2 border-transparent pb-3 text-coolgray-60 hover:text-coolgray-90 aria-[current=page]:border-primary-90 aria-[current=page]:text-coolgray-90"
          >
            {LEGAL_PAGES[key].title}
          </a>
        ))}
      </nav>
      <div className="my-8 lg:my-12">
        <h1 className="text-heading-4 lg:text-heading-2">{info.title}</h1>
        <p className="mt-3 text-sm text-coolgray-60">
          시행일 {effectiveDate ? <time dateTime={effectiveDate}>{effectiveLabel}</time> : effectiveLabel}
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[270px_1fr] lg:gap-16">
        <nav
          aria-label="문서 목차"
          className="lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-auto lg:border-r lg:border-coolgray-20 lg:pr-4"
        >
          <div className="hidden lg:block">
            <p className="mb-4 font-bold">목차</p>
            {contents}
          </div>
          <details className="rounded-lg bg-coolgray-10 px-4 py-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-semibold">목차</summary>
            <div className="mt-3">{contents}</div>
          </details>
        </nav>
        <article className="min-w-0 text-[15px] leading-7 lg:text-base lg:leading-8">
          <p className="border-l-3 border-primary-60 pl-4 font-medium">{intro?.trim()}</p>
          {sections.map(({ title, id, number, blocks }) => (
            <section key={id} id={id} tabIndex={-1} className="mt-10 scroll-mt-28 space-y-3 lg:mt-12">
              <h2 className="mb-4 text-lg leading-snug font-bold lg:text-xl">
                <span className="mr-2 text-primary-90">{kind === 'terms' ? '제' + number + '조' : number + '.'}</span>
                {title}
              </h2>
              {blocks.map((block) => (
                <Fragment key={block}>{paragraph(block)}</Fragment>
              ))}
            </section>
          ))}
          <aside className="mt-12 border-t border-coolgray-20 pt-6 text-sm leading-6 text-coolgray-60">
            <p className="mb-1 font-semibold">{version} 변경 안내</p>
            <p>{info.update}</p>
            <a
              href={info.history}
              target="_blank"
              rel="noreferrer"
              onClick={() => onAction?.('history')}
              className="mt-3 inline-block text-sm text-coolgray-60 underline underline-offset-4 hover:text-coolgray-90"
            >
              이전 버전 보기<span aria-hidden="true"> ↗</span>
            </a>
          </aside>
        </article>
      </div>
    </main>
  );
}
