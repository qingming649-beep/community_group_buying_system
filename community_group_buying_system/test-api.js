const http = require('http');

const BASE_URL = 'http://localhost:3000';
const TEST_PASSED = '✅';
const TEST_FAILED = '❌';
const TEST_WARNING = '⚠️';
const TEST_INFO = 'ℹ️';

let passedCount = 0;
let failedCount = 0;

function httpRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const response = {
            statusCode: res.statusCode,
            headers: res.headers,
            data: data ? JSON.parse(data) : null
          };
          resolve(response);
        } catch (e) {
          reject(new Error(`Failed to parse response: ${data}`));
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function request(method, path, body = null) {
  const url = new URL(BASE_URL + path);
  const options = {
    hostname: url.hostname,
    port: url.port || 80,
    path: url.pathname + url.search,
    method: method,
    headers: {
      'Content-Type': 'application/json'
    }
  };

  if (body) {
    const bodyStr = JSON.stringify(body);
    options.headers['Content-Length'] = Buffer.byteLength(bodyStr);
  }

  return httpRequest(options, body);
}

const get = (path) => request('GET', path);
const post = (path, body) => request('POST', path, body);
const put = (path, body) => request('PUT', path, body);

function printSeparator() {
  console.log('─'.repeat(60));
}

function printHeader(title) {
  console.log('\n' + '═'.repeat(60));
  console.log(` ${title}`);
  console.log('═'.repeat(60));
}

function printStockTable(products, title = '库存状态') {
  console.log(`\n${TEST_INFO} ${title}:`);
  console.log('  ┌─────────────────────────────────────────────────────────┐');
  console.log('  │ 商品名称          │ 商品ID │  价格  │  当前库存  │');
  console.log('  ├─────────────────────────────────────────────────────────┤');
  products.forEach(p => {
    const name = p.name.padEnd(16, ' ');
    const id = String(p.id).padEnd(6, ' ');
    const price = String(p.price).padStart(5, ' ');
    const stock = String(p.stock).padStart(8, ' ');
    console.log(`  │ ${name} │ ${id} │ ${price} │ ${stock} │`);
  });
  console.log('  └─────────────────────────────────────────────────────────┘');
}

function assertEqual(actual, expected, message) {
  if (actual === expected) {
    console.log(`  ${TEST_PASSED} ${message}`);
    passedCount++;
    return true;
  } else {
    console.log(`\n  ${TEST_FAILED} ${message}`);
    console.log(`     期望: ${expected}, 实际: ${actual}`);
    console.log(`\n  ❌ 测试失败，立即退出`);
    process.exit(1);
  }
}

function assertStatusCode(response, expectedCode, message) {
  if (response.statusCode === expectedCode) {
    console.log(`  ${TEST_PASSED} ${message}`);
    passedCount++;
    return true;
  } else {
    console.log(`\n  ${TEST_FAILED} ${message}`);
    console.log(`     期望状态码: ${expectedCode}, 实际: ${response.statusCode}`);
    if (response.data) {
      console.log(`     错误信息: ${response.data.error || JSON.stringify(response.data)}`);
    }
    console.log(`\n  ❌ 测试失败，立即退出`);
    process.exit(1);
  }
}

async function runTests() {
  console.log('\n' + '╔' + '═'.repeat(58) + '╗');
  console.log('║         社区团购系统 - 后端API完整测试套件                   ║');
  console.log('║    测试目标: 库存扣减、价格计算、订单状态流转                   ║');
  console.log('╚' + '═'.repeat(58) + '╝');

  let products = [];
  let testOrder1 = null;
  let testOrder2 = null;
  let originalStocks = {};

  try {
    printHeader('阶段1: 基础测试 - 商品列表');
    
    console.log(`${TEST_INFO} 正在获取商品列表...`);
    const productsRes = await get('/api/products');
    
    if (assertStatusCode(productsRes, 200, '商品列表接口可用')) {
      products = productsRes.data;
      console.log(`  ${TEST_INFO} 获取到 ${products.length} 个商品`);
      
      products.forEach(p => {
        originalStocks[p.id] = p.stock;
      });
      
      printStockTable(products, '初始库存状态');
    }

    if (products.length < 2) {
      console.log(`\n${TEST_FAILED} 商品数量不足，无法进行完整测试`);
      console.log('请确保数据库已初始化（运行后端后会自动创建初始数据）');
      process.exit(1);
    }

    const p1 = products[0];
    const p2 = products[1];
    const p3 = products[2];

    printHeader('阶段2: 核心测试 - 库存扣减与价格计算');

    console.log(`\n${TEST_INFO} 测试场景: 正常下单流程`);
    console.log(`  选择商品:`);
    console.log(`    1. ${p1.name} (ID: ${p1.id}, 单价: ¥${p1.price}, 库存: ${p1.stock})`);
    console.log(`    2. ${p2.name} (ID: ${p2.id}, 单价: ¥${p2.price}, 库存: ${p2.stock})`);
    
    const qty1 = 3;
    const qty2 = 2;
    
    const expectedTotal = (p1.price * qty1) + (p2.price * qty2);
    const expectedP1Stock = p1.stock - qty1;
    const expectedP2Stock = p2.stock - qty2;
    
    console.log(`\n  下单数量:`);
    console.log(`    ${p1.name}: ${qty1} 件`);
    console.log(`    ${p2.name}: ${qty2} 件`);
    console.log(`  预期计算结果:`);
    console.log(`    订单总金额: ¥${expectedTotal.toFixed(2)}`);
    console.log(`    ${p1.name} 库存变化: ${p1.stock} - ${qty1} = ${expectedP1Stock}`);
    console.log(`    ${p2.name} 库存变化: ${p2.stock} - ${qty2} = ${expectedP2Stock}`);

    const orderData1 = {
      customerName: '测试用户-库存验证',
      customerPhone: '13800138000',
      customerAddress: '测试地址1',
      items: [
        { productId: p1.id, quantity: qty1 },
        { productId: p2.id, quantity: qty2 }
      ]
    };

    console.log(`\n  ${TEST_INFO} 正在提交订单...`);
    const createRes1 = await post('/api/orders', orderData1);
    
    if (assertStatusCode(createRes1, 201, '订单创建成功')) {
      testOrder1 = createRes1.data;
      
      console.log(`  ${TEST_INFO} 订单信息:`);
      console.log(`    订单号: ${testOrder1.orderNumber}`);
      console.log(`    订单状态: ${testOrder1.status}`);
      console.log(`    实际订单金额: ¥${testOrder1.totalAmount}`);
      
      const actualTotal = parseFloat(testOrder1.totalAmount);
      assertEqual(
        Math.abs(actualTotal - expectedTotal) < 0.01,
        true,
        '订单金额由后端计算（不相信前端价格）'
      );
    }

    console.log(`\n  ${TEST_INFO} 验证库存扣减结果...`);
    const productsAfterOrderRes = await get('/api/products');
    const productsAfterOrder = productsAfterOrderRes.data;
    const p1After = productsAfterOrder.find(p => p.id === p1.id);
    const p2After = productsAfterOrder.find(p => p.id === p2.id);
    
    printStockTable([p1After, p2After], '下单后库存状态');
    
    assertEqual(p1After.stock, expectedP1Stock, `${p1.name} 库存正确扣减`);
    assertEqual(p2After.stock, expectedP2Stock, `${p2.name} 库存正确扣减`);

    printHeader('阶段3: 核心测试 - 取消订单库存回滚');

    console.log(`\n${TEST_INFO} 测试场景: 取消订单后库存应该恢复`);
    console.log(`  订单ID: ${testOrder1.id}`);
    console.log(`  当前状态: ${testOrder1.status}`);
    console.log(`  预期结果:`);
    console.log(`    ${p1.name} 库存恢复为: ${originalStocks[p1.id]}`);
    console.log(`    ${p2.name} 库存恢复为: ${originalStocks[p2.id]}`);

    const cancelRes = await put(`/api/orders/${testOrder1.id}/status`, { status: 'cancelled' });
    
    if (assertStatusCode(cancelRes, 200, '订单取消成功')) {
      const cancelledOrder = cancelRes.data;
      assertEqual(cancelledOrder.status, 'cancelled', '订单状态更新为已取消');
    }

    console.log(`\n  ${TEST_INFO} 验证库存回滚结果...`);
    const productsAfterCancelRes = await get('/api/products');
    const productsAfterCancel = productsAfterCancelRes.data;
    const p1AfterCancel = productsAfterCancel.find(p => p.id === p1.id);
    const p2AfterCancel = productsAfterCancel.find(p => p.id === p2.id);
    
    printStockTable([p1AfterCancel, p2AfterCancel], '取消订单后库存状态');
    
    assertEqual(p1AfterCancel.stock, originalStocks[p1.id], `${p1.name} 库存正确回滚`);
    assertEqual(p2AfterCancel.stock, originalStocks[p2.id], `${p2.name} 库存正确回滚`);

    printHeader('阶段4: 异常场景测试');

    console.log(`\n${TEST_INFO} 场景A: 库存不足时拒绝下单`);
    const p3OriginalStock = p3.stock;
    const overQty = p3OriginalStock + 100;
    
    console.log(`  商品: ${p3.name}, 当前库存: ${p3OriginalStock}`);
    console.log(`  尝试下单数量: ${overQty} (超过库存)`);
    
    const overStockOrder = {
      customerName: '测试用户-库存不足',
      customerPhone: '13800138001',
      customerAddress: '测试地址2',
      items: [{ productId: p3.id, quantity: overQty }]
    };
    
    const overStockRes = await post('/api/orders', overStockOrder);
    assertStatusCode(overStockRes, 400, '库存不足时返回400错误');
    
    const productsAfterOverTest = await get('/api/products');
    const p3AfterOverTest = productsAfterOverTest.data.find(p => p.id === p3.id);
    assertEqual(p3AfterOverTest.stock, p3OriginalStock, '库存不足时库存未变化');

    console.log(`\n${TEST_INFO} 场景B: 商品ID不存在时拒绝下单`);
    const nonExistentOrder = {
      customerName: '测试用户-不存在商品',
      customerPhone: '13800138002',
      customerAddress: '测试地址3',
      items: [{ productId: 999999, quantity: 1 }]
    };
    
    const nonExistentRes = await post('/api/orders', nonExistentOrder);
    assertStatusCode(nonExistentRes, 404, '商品不存在时返回404错误');

    console.log(`\n${TEST_INFO} 场景C: 商品数量为0时拒绝下单`);
    const zeroQtyOrder = {
      customerName: '测试用户-数量为0',
      customerPhone: '13800138003',
      customerAddress: '测试地址4',
      items: [{ productId: p1.id, quantity: 0 }]
    };
    
    const zeroQtyRes = await post('/api/orders', zeroQtyOrder);
    assertStatusCode(zeroQtyRes, 400, '数量为0时返回400错误');

    console.log(`\n${TEST_INFO} 场景D: 商品数量为负数时拒绝下单`);
    const negativeQtyOrder = {
      customerName: '测试用户-数量为负',
      customerPhone: '13800138004',
      customerAddress: '测试地址5',
      items: [{ productId: p1.id, quantity: -5 }]
    };
    
    const negativeQtyRes = await post('/api/orders', negativeQtyOrder);
    assertStatusCode(negativeQtyRes, 400, '数量为负数时返回400错误');

    console.log(`\n${TEST_INFO} 场景E: 商品数量为小数时拒绝下单`);
    const decimalQtyOrder = {
      customerName: '测试用户-数量为小数',
      customerPhone: '13800138005',
      customerAddress: '测试地址6',
      items: [{ productId: p1.id, quantity: 2.5 }]
    };
    
    const decimalQtyRes = await post('/api/orders', decimalQtyOrder);
    assertStatusCode(decimalQtyRes, 400, '数量为小数时返回400错误');

    console.log(`\n${TEST_INFO} 场景F: 订单商品为空时拒绝下单`);
    const emptyOrder = {
      customerName: '测试用户-空订单',
      customerPhone: '13800138006',
      customerAddress: '测试地址7',
      items: []
    };
    
    const emptyRes = await post('/api/orders', emptyOrder);
    assertStatusCode(emptyRes, 400, '订单商品为空时返回400错误');

    printHeader('阶段5: 订单状态流转测试');

    console.log(`\n${TEST_INFO} 创建一个新订单用于状态流转测试...`);
    const orderData2 = {
      customerName: '测试用户-状态流转',
      customerPhone: '13800138010',
      customerAddress: '测试地址8',
      items: [{ productId: p1.id, quantity: 1 }]
    };
    
    const createRes2 = await post('/api/orders', orderData2);
    testOrder2 = createRes2.data;
    
    assertEqual(testOrder2.status, 'pending', '新订单状态为 pending(待付款)');

    console.log(`\n${TEST_INFO} 测试状态流转: pending → paid → shipped → delivered`);
    
    const statusFlow = [
      { from: 'pending', to: 'paid', desc: '待付款 → 已付款' },
      { from: 'paid', to: 'shipped', desc: '已付款 → 已发货' },
      { from: 'shipped', to: 'delivered', desc: '已发货 → 已送达' }
    ];
    
    let currentOrder = testOrder2;
    for (const flow of statusFlow) {
      const updateRes = await put(`/api/orders/${currentOrder.id}/status`, { status: flow.to });
      if (assertStatusCode(updateRes, 200, `${flow.desc}`)) {
        currentOrder = updateRes.data;
        assertEqual(currentOrder.status, flow.to, `状态正确更新为 ${flow.to}`);
      }
    }

    console.log(`\n${TEST_INFO} 测试: 已送达订单不能取消（不能回滚库存）`);
    const cancelDeliveredRes = await put(`/api/orders/${currentOrder.id}/status`, { status: 'cancelled' });
    assertStatusCode(cancelDeliveredRes, 400, '已送达订单取消请求被拒绝');

    console.log(`\n${TEST_INFO} 验证已送达订单的库存没有被回滚...`);
    const productsAfterDeliveredTest = await get('/api/products');
    const p1AfterDelivered = productsAfterDeliveredTest.data.find(p => p.id === p1.id);
    const expectedP1StockAfterFlow = originalStocks[p1.id] - 1;
    assertEqual(p1AfterDelivered.stock, expectedP1StockAfterFlow, '已送达订单库存未被错误回滚');

    console.log(`\n${TEST_INFO} 测试: 已取消订单不能修改状态`);
    const updateCancelledRes = await put(`/api/orders/${testOrder1.id}/status`, { status: 'paid' });
    assertStatusCode(updateCancelledRes, 400, '已取消订单修改状态请求被拒绝');

    printHeader('测试结果汇总');
    
    console.log(`\n  ${TEST_PASSED} 通过: ${passedCount} 项`);
    console.log(`  ${TEST_FAILED} 失败: ${failedCount} 项`);
    
    if (failedCount === 0) {
      console.log(`\n${TEST_PASSED} 所有测试通过！`);
    } else {
      console.log(`\n${TEST_FAILED} 有 ${failedCount} 项测试失败，请检查代码逻辑`);
      process.exit(1);
    }

    console.log('\n' + '═'.repeat(60));
    console.log(' 关键验证点总结:');
    console.log('═'.repeat(60));
    console.log('  ✅ 1. 商品列表接口正常工作');
    console.log('  ✅ 2. 订单金额由后端计算（不从前端取价格）');
    console.log('  ✅ 3. 下单后库存正确扣减');
    console.log('  ✅ 4. 取消订单后库存正确回滚');
    console.log('  ✅ 5. 库存不足时拒绝下单');
    console.log('  ✅ 6. 商品不存在时拒绝下单');
    console.log('  ✅ 7. 数量为0/负数/小数时拒绝下单');
    console.log('  ✅ 8. 空订单被拒绝');
    console.log('  ✅ 9. 订单状态正常流转');
    console.log('  ✅ 10. 已送达订单不能取消回滚库存');
    console.log('  ✅ 11. 已取消订单不能修改状态');
    console.log('═'.repeat(60));

  } catch (error) {
    console.error(`\n${TEST_FAILED} 测试执行出错:`, error.message);
    console.log('\n可能的原因:');
    console.log('  1. 后端服务未启动');
    console.log('  2. 端口3000被占用');
    console.log('  3. 数据库未初始化');
    console.log('\n请按以下步骤检查:');
    console.log('  1. cd backend');
    console.log('  2. npm install');
    console.log('  3. npm start');
    console.log('  4. 看到 "服务器运行在 http://localhost:3000" 后再运行测试');
    process.exit(1);
  }
}

runTests();
