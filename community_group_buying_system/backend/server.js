const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { sequelize, Product } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

const productsRouter = require('./routes/products');
const ordersRouter = require('./routes/orders');

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

async function initData() {
  const count = await Product.count();
  if (count === 0) {
    await Product.bulkCreate([
      {
        name: '新鲜苹果',
        price: 9.9,
        stock: 100,
        description: '山东红富士苹果，脆甜多汁',
        category: '水果'
      },
      {
        name: '有机鸡蛋',
        price: 29.9,
        stock: 50,
        description: '农家散养土鸡蛋，30枚装',
        category: '禽蛋'
      },
      {
        name: '新鲜牛奶',
        price: 12.9,
        stock: 80,
        description: '鲜牛奶，250ml*12盒',
        category: '乳制品'
      },
      {
        name: '新鲜蔬菜包',
        price: 39.9,
        stock: 30,
        description: '当季新鲜蔬菜，5种组合装',
        category: '蔬菜'
      },
      {
        name: '东北大米',
        price: 59.9,
        stock: 40,
        description: '五常大米，5kg装',
        category: '粮油'
      },
      {
        name: '新鲜草莓',
        price: 25.9,
        stock: 20,
        description: '丹东99草莓，新鲜采摘',
        category: '水果'
      }
    ]);
    console.log('初始商品数据已创建');
  }
}

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('数据库连接成功');
    
    await sequelize.sync({ force: false });
    console.log('数据库同步完成');
    
    await initData();
    
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log('API地址:');
      console.log(`  - 商品API: http://localhost:${PORT}/api/products`);
      console.log(`  - 订单API: http://localhost:${PORT}/api/orders`);
    });
  } catch (error) {
    console.error('服务器启动失败:', error);
  }
}

startServer();
