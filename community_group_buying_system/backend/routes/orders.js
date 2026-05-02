const express = require('express');
const router = express.Router();
const { sequelize, Product, Order, OrderItem } = require('../models');

function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `ORD${year}${month}${day}${hour}${minute}${second}${random}`;
}

router.get('/', async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [{
        model: OrderItem,
        include: [Product]
      }],
      order: [['createdAt', 'DESC']]
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{
        model: OrderItem,
        include: [Product]
      }]
    });
    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { customerName, customerPhone, customerAddress, items } = req.body;
    
    if (!items || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ error: '订单商品不能为空' });
    }
    
    let totalAmount = 0;
    const orderItems = [];
    
    for (const item of items) {
      if (!item.productId) {
        await transaction.rollback();
        return res.status(400).json({ error: '商品ID不能为空' });
      }
      
      if (!item.quantity || item.quantity <= 0 || !Number.isInteger(item.quantity)) {
        await transaction.rollback();
        return res.status(400).json({ error: '商品数量必须是正整数' });
      }
      
      const product = await Product.findByPk(item.productId, { transaction });
      
      if (!product) {
        await transaction.rollback();
        return res.status(404).json({ error: `商品ID ${item.productId} 不存在` });
      }
      
      if (product.stock < item.quantity) {
        await transaction.rollback();
        return res.status(400).json({ error: `商品 "${product.name}" 库存不足，当前库存: ${product.stock}` });
      }
      
      totalAmount += product.price * item.quantity;
      
      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        productName: product.name
      });
    }
    
    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customerName,
      customerPhone,
      customerAddress,
      totalAmount,
      status: 'pending'
    }, { transaction });
    
    for (const item of orderItems) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price
      }, { transaction });
      
      const product = await Product.findByPk(item.productId, { transaction });
      await product.update(
        { stock: product.stock - item.quantity },
        { transaction }
      );
    }
    
    await transaction.commit();
    
    const createdOrder = await Order.findByPk(order.id, {
      include: [{
        model: OrderItem,
        include: [Product]
      }]
    });
    
    res.status(201).json(createdOrder);
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ error: '订单不存在' });
    }
    
    const { status } = req.body;
    const validStatuses = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: '无效的订单状态' });
    }
    
    if (order.status === 'cancelled' && status !== 'cancelled') {
      return res.status(400).json({ error: '已取消的订单不能修改状态' });
    }
    
    if (order.status === 'delivered' && status !== 'delivered') {
      return res.status(400).json({ error: '已送达的订单不能修改状态' });
    }
    
    if (status === 'cancelled' && order.status !== 'cancelled' && order.status !== 'delivered') {
      const transaction = await sequelize.transaction();
      try {
        const orderItems = await OrderItem.findAll({
          where: { orderId: order.id },
          transaction
        });
        
        for (const item of orderItems) {
          const product = await Product.findByPk(item.productId, { transaction });
          await product.update(
            { stock: product.stock + item.quantity },
            { transaction }
          );
        }
        
        await order.update({ status }, { transaction });
        await transaction.commit();
      } catch (error) {
        await transaction.rollback();
        throw error;
      }
    } else if (status !== 'cancelled') {
      await order.update({ status });
    }
    
    const updatedOrder = await Order.findByPk(order.id, {
      include: [{
        model: OrderItem,
        include: [Product]
      }]
    });
    
    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
