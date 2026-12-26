"use client";
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getCart, cartCreate, cartLinesAdd, cartLinesUpdate, cartLinesRemove, cartDiscountCodesUpdate } from '../lib/shopify';

const CartContext = createContext();
const STORAGE_KEY = 'sb_cart_id';

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([]);
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartError, setCartError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [discountCodes, setDiscountCodes] = useState([]);
  const [discountAmount, setDiscountAmount] = useState(0);

  const cartIdRef = useRef(null);
  const codesRef = useRef([]); // latest applied codes, readable inside queued tasks
  const queue = useRef(Promise.resolve()); // runs cart mutations one at a time

  const saveId = (id) => {
    cartIdRef.current = id;
    try {
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  };

  const applyCart = (cart) => {
    if (!cart) {
      saveId(null);
      setCartItems([]);
      setCheckoutUrl(null);
      codesRef.current = [];
      setDiscountCodes([]);
      setDiscountAmount(0);
      return;
    }
    saveId(cart.id);
    setCartItems(cart.items);
    setCheckoutUrl(cart.checkoutUrl);
    codesRef.current = cart.discountCodes || [];
    setDiscountCodes(cart.discountCodes || []);
    setDiscountAmount(cart.discount || 0);
  };

  // Restore the cart after refresh / when the visitor comes back
  useEffect(() => {
    let id = null;
    try { id = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (!id) return;
    cartIdRef.current = id;
    getCart(id)
      .then((cart) => applyCart(cart)) // null => cart expired or order completed
      .catch(() => {});                // network blip: keep id, try again next load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Serialise server calls; on failure resync from Shopify so UI never lies
  const run = useCallback((optimistic, task) => {
    setCartError('');
    if (optimistic) optimistic();
    setIsSyncing(true);
    queue.current = queue.current
      .then(task)
      .then((cart) => { if (cart) applyCart(cart); })
      .catch(async (err) => {
        console.error('Cart error:', err);
        setCartError('We could not update your cart. Please try again.');
        if (cartIdRef.current) {
          try { applyCart(await getCart(cartIdRef.current)); } catch (e) {}
        }
      })
      .finally(() => setIsSyncing(false));
    return queue.current;
  }, []);

  const toggleCart = () => setIsCartOpen((o) => !o);
  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  // product: { id: <variant id>, title, image, price }
  const addToCart = (product, quantity = 1) => {
    run(
      () => {
        setCartItems((prev) => {
          const existing = prev.find((i) => i.id === product.id);
          if (existing) return prev.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i));
          return [...prev, { ...product, quantity }];
        });
      },
      async () => {
        const line = { merchandiseId: product.id, quantity };
        if (cartIdRef.current) {
          try {
            return await cartLinesAdd(cartIdRef.current, [line]);
          } catch (e) {
            // cart may have expired: start a fresh one
            saveId(null);
          }
        }
        return cartCreate([line]);
      }
    );
    openCart();
  };

  const removeFromCart = (variantId) => {
    const item = cartItems.find((i) => i.id === variantId);
    run(
      () => setCartItems((prev) => prev.filter((i) => i.id !== variantId)),
      async () => {
        if (!item?.lineId || !cartIdRef.current) return null;
        return cartLinesRemove(cartIdRef.current, [item.lineId]);
      }
    );
  };

  const updateQuantity = (variantId, amount) => {
    const item = cartItems.find((i) => i.id === variantId);
    if (!item) return;
    const quantity = Math.max(1, item.quantity + amount);
    if (quantity === item.quantity) return;
    run(
      () => setCartItems((prev) => prev.map((i) => (i.id === variantId ? { ...i, quantity } : i))),
      async () => {
        if (!item.lineId || !cartIdRef.current) return null;
        return cartLinesUpdate(cartIdRef.current, [{ id: item.lineId, quantity }]);
      }
    );
  };

  // Returns { ok, message } so the drawer can show feedback next to the input
  const applyDiscount = (raw) =>
    new Promise((resolve) => {
      const code = (raw || '').trim();
      if (!code) return resolve({ ok: false, message: 'Enter a discount code.' });

      setCartError('');
      setIsSyncing(true);
      queue.current = queue.current
        .then(async () => {
          // checked here (not before queueing) so a code can be applied right after addToCart
          if (!cartIdRef.current) return resolve({ ok: false, message: 'Add an item to your cart first.' });
          const existing = codesRef.current.map((d) => d.code);
          const next = [...existing.filter((c) => c.toLowerCase() !== code.toLowerCase()), code];
          let cart = await cartDiscountCodesUpdate(cartIdRef.current, next);
          const entry = (cart?.discountCodes || []).find((d) => d.code.toLowerCase() === code.toLowerCase());

          if (!entry || !entry.applicable) {
            // Shopify rejected it (unknown, expired, or conditions not met): drop it again
            cart = await cartDiscountCodesUpdate(cartIdRef.current, existing);
            applyCart(cart);
            return resolve({ ok: false, message: 'This code is not valid for your cart.' });
          }
          applyCart(cart);
          resolve({ ok: true, message: `${entry.code.toUpperCase()} applied.` });
        })
        .catch((err) => {
          console.error('Discount error:', err);
          resolve({ ok: false, message: 'Could not apply the code. Please try again.' });
        })
        .finally(() => setIsSyncing(false));
    });

  const removeDiscount = (code) => {
    if (!cartIdRef.current) return;
    setIsSyncing(true);
    queue.current = queue.current
      .then(async () => {
        const next = codesRef.current.map((d) => d.code).filter((c) => c.toLowerCase() !== code.toLowerCase());
        applyCart(await cartDiscountCodesUpdate(cartIdRef.current, next));
      })
      .catch((err) => {
        console.error('Discount error:', err);
        setCartError('Could not remove the code. Please try again.');
      })
      .finally(() => setIsSyncing(false));
  };

  const cartTotal = cartItems.reduce((total, item) => total + parseFloat(item.price) * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems, isCartOpen, toggleCart, openCart, closeCart,
        addToCart, removeFromCart, updateQuantity, cartTotal,
        checkoutUrl, cartError, isSyncing,
        discountCodes, discountAmount, applyDiscount, removeDiscount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
