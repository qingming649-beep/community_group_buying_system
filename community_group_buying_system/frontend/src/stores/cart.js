import { reactive, computed } from 'vue';

const cart = reactive({
  items: []
});

export function useCartStore() {
  const totalItems = computed(() => {
    return cart.items.reduce((sum, item) => sum + item.quantity, 0);
  });

  const totalPrice = computed(() => {
    return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  });

  const addItem = (product, quantity = 1) => {
    const existingItem = cart.items.find(item => item.productId === product.id);
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: quantity,
        stock: product.stock
      });
    }
  };

  const removeItem = (productId) => {
    const index = cart.items.findIndex(item => item.productId === productId);
    if (index > -1) {
      cart.items.splice(index, 1);
    }
  };

  const updateQuantity = (productId, quantity) => {
    const item = cart.items.find(item => item.productId === productId);
    if (item) {
      if (quantity <= 0) {
        removeItem(productId);
      } else if (quantity <= item.stock) {
        item.quantity = quantity;
      }
    }
  };

  const clearCart = () => {
    cart.items = [];
  };

  return {
    items: cart.items,
    totalItems,
    totalPrice,
    addItem,
    removeItem,
    updateQuantity,
    clearCart
  };
}
