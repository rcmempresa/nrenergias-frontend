import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const CartPage = () => {
  const [cartItems, setCartItems] = useState([]);
  const [cartId, setCartId] = useState(null);
  const [totalPrice, setTotalPrice] = useState(0);
  const [montagem, setMontagem] = useState(false);
  const navigate = useNavigate();

  const isGuest = !localStorage.getItem('token');

  // Carregar os produtos do carrinho
  useEffect(() => {
    if (isGuest) {
      // Carrinho guest: ler do localStorage
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      setCartItems(guestCart);
      return;
    }

    const fetchCartItems = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/carrinho/listar`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        });

        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }

        if (!response.ok) throw new Error("Erro ao buscar o carrinho");

        const data = await response.json();
        setCartItems(data.items);
        setCartId(data.cart_id);
      } catch (error) {
        console.error("Erro ao carregar o carrinho:", error);
      }
    };

    fetchCartItems();
  }, []);

  // 🛒 Atualiza o preço total sempre que os itens ou a montagem mudam
  useEffect(() => {
    let total = cartItems.reduce((acc, item) => acc + parseFloat(item.preco_total), 0);
    if (montagem) {
      total += 400; 
    }
    setTotalPrice(total);
  }, [cartItems, montagem]);

  const handleRemoveItem = async (id, isProduct) => {
    if (isGuest) {
      const updated = cartItems.filter(item => item.product_id !== id);
      localStorage.setItem('guestCart', JSON.stringify(updated));
      setCartItems(updated);
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/carrinho/remover/${id}`, {
        method: 'DELETE',
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ isProduct })
      });
      const result = await response.json();
      if (response.ok) {
        setCartItems(cartItems.filter(item =>
          (isProduct ? item.product_id !== id : item.service_id !== id)
        ));
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error("Erro ao remover o item:", error);
      toast.error('Erro ao remover o item do carrinho');
    }
  };

  const handleIncreaseQuantity = async (id, isProduct) => {
    if (isGuest) {
      const updated = cartItems.map(item =>
        item.product_id === id
          ? { ...item, quantidade: item.quantidade + 1, preco_total: (parseFloat(item.preco_unitario) * (item.quantidade + 1)).toFixed(2) }
          : item
      );
      localStorage.setItem('guestCart', JSON.stringify(updated));
      setCartItems(updated);
      return;
    }
    if (!cartId) return;
    try {
      const token = localStorage.getItem('token');
      const body = { cartId, ...(isProduct ? { productId: id } : { serviceId: id }) };
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/carrinho/aumentar`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const updatedItem = await response.json();
      if (response.ok) {
        setCartItems(cartItems.map(item =>
          (item.product_id === id || item.service_id === id)
            ? { ...item, quantidade: updatedItem.quantidade, preco_total: updatedItem.preco_total }
            : item
        ));
      } else {
        toast.error(updatedItem.message);
      }
    } catch (error) {
      console.error("Erro ao aumentar quantidade:", error);
    }
  };

  const handleDecreaseQuantity = async (id, isProduct) => {
    if (isGuest) {
      const item = cartItems.find(i => i.product_id === id);
      if (!item || item.quantidade <= 1) return;
      const updated = cartItems.map(i =>
        i.product_id === id
          ? { ...i, quantidade: i.quantidade - 1, preco_total: (parseFloat(i.preco_unitario) * (i.quantidade - 1)).toFixed(2) }
          : i
      );
      localStorage.setItem('guestCart', JSON.stringify(updated));
      setCartItems(updated);
      return;
    }
    if (!cartId) return;
    try {
      const token = localStorage.getItem('token');
      const body = { cartId, ...(isProduct ? { productId: id } : { serviceId: id }) };
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/carrinho/diminuir`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const updatedItem = await response.json();
      if (response.ok) {
        setCartItems(cartItems.map(item =>
          (item.product_id === id || item.service_id === id)
            ? { ...item, quantidade: updatedItem.quantidade, preco_total: updatedItem.preco_total }
            : item
        ));
      } else {
        toast.error(updatedItem.message);
      }
    } catch (error) {
      console.error("Erro ao diminuir quantidade:", error);
    }
  };

  const handleGoToCheckout = () => {
    if (cartItems.length === 0) {
      toast.info("Seu carrinho está vazio! Adicione produtos antes de continuar.");
      return;
    }

    // 🆕 Passa o estado da montagem para a página de checkout
    navigate('/checkout', { state: { cartItems, totalPrice, montagem } });
  };

  // 💰 Duplica a lógica da taxa de baixo valor para exibir no carrinho
  const currentTotalWithoutFees = cartItems.reduce((acc, item) => acc + parseFloat(item.preco_total), 0);

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Helmet>
        <title>Carrinho | NRenergias</title>
        <meta name="description" content="Entre em contacto com a NRenergias — estamos disponíveis para esclarecer dúvidas, fornecer orçamentos e ajudar na escolha dos melhores produtos eletrónicos e soluções sustentáveis. Atendimento em todo o país." />
        <meta name="keywords" content="carrinho NRenergias, finalização de compra, checkout, produtos eletrónicos, soluções sustentáveis, energia solar, pagamento seguro, Portugal"/>
        <link rel="canonical" href="https://loja.nrtechsolucion.pt/carrinho" />
      </Helmet>
      <Header />
      <div className=" mt-60 container mx-auto p-8 bg-white rounded-lg shadow-md mt-20">
        <h1 className="text-3xl font-bold mb-6">O teu Carrinho</h1>

        {cartItems.length === 0 ? (
          <p className="text-gray-500 text-center">O teu carrinho está vazio.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="p-4">Produto</th>
                  <th className="p-4">Preço</th>
                  <th className="p-4">Quantidade</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Ação</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map(item => {
                  const id = item.product_id ?? item.service_id;
                  const isProduct = !!item.product_id;

                  return (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-4 flex items-center">
                        <img src={item.imagem_url} alt={item.nome} className="w-16 h-16 mr-4" />
                        <div>
                          <p className="font-semibold">{item.nome}</p>
                        </div>
                      </td>
                      <td className="p-4">{parseFloat(item.preco_unitario).toFixed(2)}€</td>
                      <td className="p-4">
                        <div className="flex items-center">
                          <button className="px-3 py-1 border rounded" onClick={() => handleDecreaseQuantity(id, isProduct)}>-</button>
                          <input
                            type="number"
                            value={item.quantidade}
                            readOnly
                            className="w-12 mx-2 text-center border rounded"
                          />
                          <button className="px-3 py-1 border rounded" onClick={() => handleIncreaseQuantity(id, isProduct)}>+</button>
                        </div>
                      </td>
                      <td className="p-4 font-semibold">{parseFloat(item.preco_total).toFixed(2)}€</td>
                      <td className="p-4">
                        <button className="text-red-500 hover:underline" onClick={() => handleRemoveItem(id, isProduct)}>Remover</button>
                      </td>
                    </tr>
                  );
                })}
                {/* 🆕 Opção de Montagem na Tabela do Carrinho */}
                <tr className="bg-blue-100 text-sm text-gray-800">
                  <td className="p-4 text-right" colSpan="3">
                    Montagem do equipamento (até 3 metros de tubo de cobre)
                  </td>
                  <td className="p-4 text-right">+400,00€</td>
                  <td>
                    {/* Checkbox para a montagem */}
                    <input
                      type="checkbox"
                      id="montagem"
                      checked={montagem}
                      onChange={() => setMontagem(!montagem)}
                      className="w-4 h-4 accent-blue-500"
                    />
                  </td>
                </tr>
                <tr className="border-t bg-blue-300">
                  <td colSpan="3" className="p-4 text-right font-semibold text-white">TOTAL:</td>
                  <td className="p-4 font-semibold text-white bg-blue-500">{totalPrice.toFixed(2)}€</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 flex justify-between">
          <Link to="/produtos" className="text-blue-600 hover:text-blue-800">Continuar a comprar</Link>
          {cartItems.length > 0 && (
            <button
              onClick={handleGoToCheckout}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Fazer o checkout
            </button>
          )}
        </div>
      </div>
      <div className="mb-52"></div>
      <Footer />
    </div>
  );
};

export default CartPage;