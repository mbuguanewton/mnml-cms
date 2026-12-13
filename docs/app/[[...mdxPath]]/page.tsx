import { generateStaticParamsFor, importPage } from 'nextra/pages';
import { Summary } from '../../components/summary';
import { useMDXComponents as getMDXComponents } from '../../mdx-components';

export const generateStaticParams = generateStaticParamsFor('mdxPath');
// Unknown paths (e.g. /admin) 404 here, before Nextra tries to import them and logs an error.
export const dynamicParams = false;

type Props = { params: Promise<{ mdxPath?: string[] }> };

export async function generateMetadata(props: Props) {
  const params = await props.params;
  const { metadata } = await importPage(params.mdxPath);
  return metadata;
}

const { wrapper: Wrapper, h1: H1 } = getMDXComponents();

export default async function Page(props: Props) {
  const params = await props.params;
  const { default: MDXContent, toc, metadata, sourceCode } = await importPage(params.mdxPath);
  const { summary } = metadata as { summary?: string };
  // Each page's title gets its summary under it, so no page repeats the text.
  const components = {
    h1: (title: React.ComponentProps<'h1'>) => (
      <>
        <H1 {...title} />
        {summary && <Summary text={summary} />}
      </>
    ),
  };
  return (
    <Wrapper toc={toc} metadata={metadata} sourceCode={sourceCode}>
      <MDXContent {...props} params={params} components={components} />
    </Wrapper>
  );
}
