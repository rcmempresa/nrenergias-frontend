import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { toast } from 'react-toastify';


const EMPRESA_IBAN = 'PT50 0000 0000 0000 0000 0000 0'; // ← substitui pelo IBAN real
const EMPRESA_NOME = 'Nuno Robinson Unipessoal LDA';
const EMPRESA_LOJA = 'Estrada Padre Silvano Ernesto Jardim, Porto Santo';

const ConfirmacaoPedido = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const pedido = location.state;

  if (!pedido) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow flex flex-col items-center justify-center p-6">
          <h1 className="text-2xl font-bold mb-4">Nenhum pedido encontrado</h1>
          <button onClick={() => navigate('/')} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Voltar ao início
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  const nomeCliente = pedido.nome || 'cliente';
  const valor = parseFloat(pedido.finalPrice) || 0;
  const metodo = pedido.paymentMethod || 'transferencia';

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Helmet>
        <title>Pedido Confirmado | NRenergias</title>
        <meta name="description" content="Pedido confirmado com sucesso na NRenergias." />
        <link rel="canonical" href="https://loja.nrtechsolucion.pt/pedido/confirmacao" />
      </Helmet>
      <Header />
      <main className="container mx-auto p-6 sm:p-8 bg-white rounded-lg shadow-md mt-20 mb-24 max-w-md sm:max-w-3xl">
        <h1 className="text-3xl font-bold mb-4 text-green-700 mt-16 sm:mt-20 text-center sm:text-left">
          Pedido Confirmado! ✅
        </h1>

        <p className="mb-6 text-center sm:text-left text-gray-700">
          Obrigado pelo teu pedido, <strong>{nomeCliente}</strong>. O nº do teu pedido é <strong>#{pedido.orderId}</strong>.
        </p>

        {/* Transferência bancária */}
        {metodo === 'transferencia' && (
          <div className="mb-6 p-4 sm:p-6 border border-blue-300 rounded-lg bg-blue-50">
            <h2 className="text-xl font-semibold mb-3 text-blue-800">Dados para Transferência Bancária</h2>
            <div className="space-y-1 text-sm">
              <p><span className="font-medium">Beneficiário:</span> {EMPRESA_NOME}</p>
              <p className="font-mono"><span className="font-medium font-sans">IBAN:</span> {EMPRESA_IBAN}</p>
              <p><span className="font-medium">Valor:</span> {valor.toFixed(2)}€</p>
              <p><span className="font-medium">Referência:</span> {nomeCliente} — Pedido #{pedido.orderId}</p>
            </div>
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
              <strong>Importante:</strong> Após efectuares a transferência, envia o comprovativo para o nosso email ou WhatsApp para agilizar o processamento.
            </div>
          </div>
        )}

        {/* Pagar na loja */}
        {metodo === 'loja' && (
          <div className="mb-6 p-4 sm:p-6 border border-green-300 rounded-lg bg-green-50">
            <h2 className="text-xl font-semibold mb-3 text-green-800">Pagamento na Loja</h2>
            <p className="text-sm text-gray-700">{EMPRESA_LOJA}</p>
            <p className="text-sm text-gray-600 mt-2">
              Apresenta o número do pedido <strong>#{pedido.orderId}</strong> quando vieres levantar e pagar.
            </p>
          </div>
        )}

        <div className="p-4 border border-green-500 rounded bg-green-50 shadow-sm">
          <h2 className="text-lg font-semibold mb-2 text-green-700">Resumo do Pedido</h2>
          <p className="text-green-800 text-sm">
            Enviámos as informações do pedido para o teu email. Verifica a caixa de entrada ou a pasta de spam.
            <span className="block mt-1">Obrigado por escolheres a NRenergias!</span>
          </p>
        </div>

        <button
          onClick={() => navigate('/')}
          className="mt-8 bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 w-full sm:w-auto"
        >
          Voltar ao início
        </button>
      </main>
      <Footer />
    </div>
  );
};

export default ConfirmacaoPedido;
