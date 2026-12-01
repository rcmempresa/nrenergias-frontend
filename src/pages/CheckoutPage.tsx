import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { toast } from 'react-toastify';

// IBAN da empresa — alterar aqui se necessário
const EMPRESA_IBAN = 'PT50 0000 0000 0000 0000 0000 0'; // ← substitui pelo IBAN real
const EMPRESA_NOME = 'Nuno Robinson Unipessoal LDA';
const EMPRESA_LOJA = 'Estrada Padre Silvano Ernesto Jardim, Porto Santo';

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartItems, totalPrice, montagem } = location.state || { cartItems: [], totalPrice: 0, montagem: false };

  let finalPrice = totalPrice;
  const isLowValueOrder = finalPrice < 100;
  if (isLowValueOrder) finalPrice += 5;

  const [address, setAddress] = useState({
    nome: '',
    rua: '',
    cidade: '',
    codigoPostal: '',
    telefone: '',
    email: '',
    nif: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('transferencia');
  const [comprovantivoFile, setComprovantivoFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAddress(prev => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = async () => {
    const { nome, rua, cidade, codigoPostal, telefone, email, nif } = address;

    if (!nome || !rua || !cidade || !codigoPostal || !telefone || !email || !nif) {
      toast.info('Por favor, preencha todos os campos de endereço.');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Criar pedido
      const createOrderResponse = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/checkout/add`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          shipping_details: {
            full_name: nome,
            address: rua,
            city: cidade,
            zip_code: codigoPostal,
            nif: nif,
            country: 'Portugal',
            phone: telefone,
          },
          payment: { payment_method: paymentMethod },
          order: {
            total_amount: finalPrice,
            items: [
              ...cartItems.map(item => ({
                product_id: item.product_id !== null ? item.product_id : item.nome,
                service_id: item.service_id || null,
                quantity: item.quantidade,
                price: parseFloat(item.preco_unitario),
              })),
              ...(montagem ? [{ product_id: 'montagem', service_id: null, quantity: 1, price: 400 }] : []),
            ],
          },
        }),
      });

      const orderResult = await createOrderResponse.json();

      if (!createOrderResponse.ok) {
        toast.error(orderResult.message || orderResult.error || 'Erro ao criar o pedido.');
        return;
      }

      const orderId = orderResult.order_id;

      // Limpar carrinho guest após pedido
      localStorage.removeItem('guestCart');

      // Upload comprovativo se transferência e ficheiro seleccionado
      if (paymentMethod === 'transferencia' && comprovantivoFile) {
        const formData = new FormData();
        formData.append('comprovativo', comprovantivoFile);
        formData.append('orderId', String(orderId));
        await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/checkout/comprovativo`, {
          method: 'POST',
          body: formData,
        }).catch(() => {}); // falha silenciosa — pode enviar depois por email
      }

      navigate('/pedido/confirmacao', {
        state: { orderId, finalPrice, nome, paymentMethod },
      });

    } catch (error) {
      console.error('Erro ao finalizar pedido:', error);
      toast.error('Erro ao finalizar o pedido.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Helmet>
        <title>Checkout | NRenergias</title>
        <meta name="description" content="Entre em contacto com a NRenergias — estamos disponíveis para esclarecer dúvidas, fornecer orçamentos e ajudar na escolha dos melhores produtos eletrónicos e soluções sustentáveis. Atendimento em todo o país." />
        <meta name="keywords" content="carrinho NRenergias, finalização de compra, checkout, produtos eletrónicos, soluções sustentáveis, energia solar, pagamento seguro, Portugal"/>
        <link rel="canonical" href="https://loja.nrtechsolucion.pt/checkout" />
      </Helmet>

      <Header />

      <div className="mt-60 container mx-auto p-8 bg-white rounded-lg shadow-md">
        <h1 className="text-3xl font-bold mb-6">Finalizar Compra</h1>

        {cartItems.length === 0 ? (
          <p className="text-gray-500">O teu carrinho está vazio.</p>
        ) : (
          <>
            {/* Resumo do carrinho */}
            <table className="w-full mb-6 border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="p-4 text-left">Produto</th>
                  <th className="p-4">Qtd</th>
                  <th className="p-4">Preço</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map(item => (
                  <tr key={item.product_id} className="border-b">
                    <td className="p-4">{item.nome}</td>
                    <td className="p-4 text-center">{item.quantidade}</td>
                    <td className="p-4 text-right">{parseFloat(item.preco_total).toFixed(2)}€</td>
                  </tr>
                ))}
                {montagem && (
                  <tr className="bg-blue-100 text-sm text-gray-800">
                    <td className="p-4 text-right" colSpan={2}>Montagem do equipamento</td>
                    <td className="p-4 text-right">+400,00€</td>
                  </tr>
                )}
                {isLowValueOrder && (
                  <tr className="bg-yellow-100 text-sm text-gray-800">
                    <td className="p-4 text-right" colSpan={2}>Taxa para encomendas inferiores a 100€ (Porto Santo)</td>
                    <td className="p-4 text-right">+5,00€</td>
                  </tr>
                )}
                <tr className="border-t font-bold bg-blue-100">
                  <td className="p-4 text-right" colSpan={2}>Total:</td>
                  <td className="p-4 text-right">{finalPrice.toFixed(2)}€</td>
                </tr>
              </tbody>
            </table>

            {/* Formulário de Endereço */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">Dados de Entrega</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input type="text" name="nome" placeholder="Nome completo" value={address.nome} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="email" name="email" placeholder="Email" value={address.email} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="text" name="telefone" placeholder="Telefone" value={address.telefone} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="text" name="rua" placeholder="Rua / Avenida" value={address.rua} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="text" name="cidade" placeholder="Cidade" value={address.cidade} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="text" name="codigoPostal" placeholder="Código Postal" value={address.codigoPostal} onChange={handleInputChange} className="border p-2 rounded" />
                <input type="text" name="nif" placeholder="Número de Contribuinte" value={address.nif} onChange={handleInputChange} className="border p-2 rounded" />
              </div>
            </div>

            {/* Método de Pagamento */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">Método de Pagamento</h2>
              <div className="flex flex-col sm:flex-row gap-4">

                {/* Transferência bancária */}
                <label className={`flex-1 cursor-pointer border-2 rounded-lg p-4 flex flex-col gap-2 transition-colors ${paymentMethod === 'transferencia' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <div className="flex items-center gap-2">
                    <input type="radio" name="payment" value="transferencia" checked={paymentMethod === 'transferencia'} onChange={() => setPaymentMethod('transferencia')} />
                    <span className="font-semibold">Transferência Bancária (IBAN)</span>
                  </div>
                  <p className="text-sm text-gray-600">Transfere o valor para o nosso IBAN e envia o comprovativo.</p>
                </label>

                {/* Pagar na loja */}
                <label className={`flex-1 cursor-pointer border-2 rounded-lg p-4 flex flex-col gap-2 transition-colors ${paymentMethod === 'loja' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <div className="flex items-center gap-2">
                    <input type="radio" name="payment" value="loja" checked={paymentMethod === 'loja'} onChange={() => setPaymentMethod('loja')} />
                    <span className="font-semibold">Pagar na Loja</span>
                  </div>
                  <p className="text-sm text-gray-600">Levanta e paga na nossa loja física.</p>
                </label>
              </div>

              {/* Detalhes de transferência */}
              {paymentMethod === 'transferencia' && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="font-semibold text-blue-800 mb-2">Dados para transferência:</p>
                  <p className="text-sm"><span className="font-medium">Beneficiário:</span> {EMPRESA_NOME}</p>
                  <p className="text-sm font-mono mt-1"><span className="font-medium font-sans">IBAN:</span> {EMPRESA_IBAN}</p>
                  <p className="text-sm mt-1 text-gray-600">Referência: o teu nome + nº de pedido (enviado por email)</p>

                  <div className="mt-4">
                    <p className="text-sm font-medium mb-1">Comprovativo de transferência <span className="text-gray-400">(opcional — podes enviar depois por email)</span></p>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setComprovantivoFile(e.target.files?.[0] || null)}
                      className="text-sm w-full border border-gray-300 rounded p-2"
                    />
                    {comprovantivoFile && <p className="text-xs text-green-600 mt-1">✓ {comprovantivoFile.name}</p>}
                  </div>
                </div>
              )}

              {/* Detalhes loja */}
              {paymentMethod === 'loja' && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="font-semibold text-green-800 mb-1">Loja física:</p>
                  <p className="text-sm">{EMPRESA_LOJA}</p>
                  <p className="text-sm text-gray-600 mt-1">Apresenta o número do pedido (enviado por email) no momento do pagamento.</p>
                </div>
              )}
            </div>

            {/* Confirmar Pedido */}
            <div className="text-right">
              <button
                onClick={handlePlaceOrder}
                disabled={isSubmitting}
                className={`bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isSubmitting ? 'A processar...' : 'Confirmar Pedido'}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="mb-48"></div>
      <Footer />
    </div>
  );
};

export default CheckoutPage;
