import { Html, Head, Main, NextScript } from 'next/document';
import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core';

export default function Document() {
  return (
    <Html lang="pt-BR" {...mantineHtmlProps}>
      <Head>
        <meta charSet="utf-8" />
        <meta name="description" content="Sistema de cálculo de rotas e custos de combustível" />
        <link rel="icon" href="/favicon.ico" />
        <ColorSchemeScript defaultColorScheme="auto" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}