import SidebarForm from '@/components/SidebarForm';
import Head from 'next/head';


export default function Home() {

  return (
    <>
      <Head>
        <title>Calculadora de Rotas - Sistema de Rotas</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="main-layout">
          <SidebarForm
          />
      </div>
    </>
  );
}