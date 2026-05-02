# 社区团购系统

一个简单的社区团购系统，包含用户购物和管理员管理功能。

---

## ⚠️ 当前限制（重要）

**本环境未真实执行以下验证**：
1. ❌ 后端测试脚本 `test-api.js` 未在 Node 环境运行
2. ❌ 前后端联调未验证
3. ❌ 数据库实际操作未验证

**所有代码逻辑仅通过人工审查完成，需在本地 Node 环境运行验证。**

---

## 快速开始

### 环境要求
- Node.js 16+
- npm 或 yarn

### 启动步骤

**项目根目录**: `c:\Users\30339\Desktop\community_group_buying_system`

#### 方式一：从项目根目录启动

```bash
# 1. 启动后端
cd backend
npm install
npm start

# 2. 启动前端（新开终端，从项目根目录）
cd frontend
npm install
npm run dev

# 3. 运行测试脚本（后端启动后，从项目根目录）
node test-api.js
```

#### 方式二：从各自目录启动

**后端**:
```bash
# 进入 backend 目录
cd c:\Users\30339\Desktop\community_group_buying_system\backend
npm install
npm start
```

**前端**:
```bash
# 进入 frontend 目录
cd c:\Users\30339\Desktop\community_group_buying_system\frontend
npm install
npm run dev
```

**运行测试**:
```bash
# 进入项目根目录
cd c:\Users\30339\Desktop\community_group_buying_system
node test-api.js
```

访问地址：
- 前端: http://localhost:8080
- 后端API: http://localhost:3000

**⚠️ 重要提示**：
- 测试脚本 `test-api.js` 必须在**项目根目录**运行
- 运行测试前必须先启动后端服务
- 看到后端输出 "服务器运行在 http://localhost:3000" 后再运行测试

---

## 后端验证清单（代码逻辑已实现，需运行验证）

### 1. 库存扣减一致性
| 验证项 | 代码位置 | 状态 |
|-------|---------|------|
| 下单时使用数据库事务 | `backend/routes/orders.js:50, 110` | ✅ 代码逻辑已实现 |
| 下单后库存正确减少 | `backend/routes/orders.js:103-107` | ✅ 代码逻辑已实现 |
| 库存不足时拒绝下单 | `backend/routes/orders.js:71-74` | ✅ 代码逻辑已实现 |
| 事务回滚机制 | `backend/routes/orders.js:120-123` | ✅ 代码逻辑已实现 |

**需在本地 Node 环境运行验证**

---

### 2. 取消订单库存回滚
| 验证项 | 代码位置 | 状态 |
|-------|---------|------|
| 取消订单时回滚库存 | `backend/routes/orders.js:148-161` | ✅ 代码逻辑已实现 |
| 使用事务保证原子性 | `backend/routes/orders.js:148` | ✅ 代码逻辑已实现 |
| 修复原 Bug：pending 状态取消也能回滚 | `backend/routes/orders.js:148` | ✅ 已修复 |

**原 Bug 说明**：
- 原代码：`if (status === 'cancelled' && order.status !== 'pending')`
- 问题：只有非 pending 状态取消才回滚，pending 状态取消不回滚
- 修复后：`if (status === 'cancelled' && order.status !== 'cancelled')`

**需在本地 Node 环境运行验证**

---

### 3. 已送达订单不可取消
| 验证项 | 代码位置 | 状态 |
|-------|---------|------|
| 已送达订单不能取消 | `backend/routes/orders.js:144-146` | ✅ 代码逻辑已实现（新增） |
| 已送达订单库存不回滚 | `backend/routes/orders.js:148` | ✅ 代码逻辑已实现 |

**新增保护逻辑**：
```javascript
if (order.status === 'delivered' && status !== 'delivered') {
  return res.status(400).json({ error: '已送达的订单不能修改状态' });
}
```

**需在本地 Node 环境运行验证**

---

### 4. 数量有效性校验
| 验证项 | 代码位置 | 状态 |
|-------|---------|------|
| 数量为 0 时拒绝 | `backend/routes/orders.js:69-72` | ✅ 代码逻辑已实现（新增） |
| 数量为负数时拒绝 | `backend/routes/orders.js:69-72` | ✅ 代码逻辑已实现（新增） |
| 数量为小数时拒绝 | `backend/routes/orders.js:69-72` | ✅ 代码逻辑已实现（新增） |
| 商品ID不能为空 | `backend/routes/orders.js:64-67` | ✅ 代码逻辑已实现（新增） |

**新增校验逻辑**：
```javascript
if (!item.productId) {
  return res.status(400).json({ error: '商品ID不能为空' });
}

if (!item.quantity || item.quantity <= 0 || !Number.isInteger(item.quantity)) {
  return res.status(400).json({ error: '商品数量必须是正整数' });
}
```

**需在本地 Node 环境运行验证**

---

### 5. 价格计算安全性
| 验证项 | 代码位置 | 状态 |
|-------|---------|------|
| 订单金额由后端计算 | `backend/routes/orders.js:76` | ✅ 代码逻辑已实现 |
| 不从前端取价格 | `backend/routes/orders.js:76, 81` | ✅ 代码逻辑已实现 |
| 使用数据库中的价格 | `backend/routes/orders.js:76` | ✅ 代码逻辑已实现 |

**关键代码**：
```javascript
// 从数据库查询商品，使用数据库中的价格计算
const product = await Product.findByPk(item.productId, { transaction });
totalAmount += product.price * item.quantity;  // ✅ 使用数据库价格

orderItems.push({
  productId: item.productId,
  quantity: item.quantity,
  price: product.price,  // ✅ 使用数据库价格，不是前端传入的
  productName: product.name
});
```

**前端只发送**：`{ productId, quantity }`，不发送价格

**需在本地 Node 环境运行验证**

---

## test-api.js 覆盖场景

### 成功场景（预期通过）

| 场景 | 测试阶段 | 验证点 |
|-----|---------|-------|
| 商品列表查询 | 阶段1 | 接口可用，返回商品数据 |
| 正常下单 | 阶段2 | 订单创建成功，金额正确计算 |
| 下单后库存扣减 | 阶段2 | 库存正确减少（打印表格对比） |
| 取消订单 | 阶段3 | 订单状态更新为 cancelled |
| 取消后库存回滚 | 阶段3 | 库存正确恢复（打印表格对比） |
| 订单状态流转 | 阶段5 | pending → paid → shipped → delivered |
| 新订单状态 | 阶段5 | 新订单默认状态为 pending |

### 失败场景（预期拒绝）

| 场景 | 测试阶段 | 预期状态码 | 预期错误信息 |
|-----|---------|-----------|-------------|
| 库存不足 | 阶段4 | 400 | 商品 "XXX" 库存不足 |
| 商品不存在 | 阶段4 | 404 | 商品ID XXX 不存在 |
| 数量为 0 | 阶段4 | 400 | 商品数量必须是正整数 |
| 数量为负数 | 阶段4 | 400 | 商品数量必须是正整数 |
| 数量为小数 | 阶段4 | 400 | 商品数量必须是正整数 |
| 订单商品为空 | 阶段4 | 400 | 订单商品不能为空 |
| 已送达订单取消 | 阶段5 | 400 | 已送达的订单不能修改状态 |
| 已取消订单修改 | 阶段5 | 400 | 已取消的订单不能修改状态 |

### 测试脚本特性

| 特性 | 说明 |
|-----|------|
| 严格模式 | 每个断言失败时立即 `process.exit(1)`，不会继续执行后续测试 |
| 可视化输出 | 打印库存变化表格，直观对比下单前、下单后、取消后的库存 |
| 完整覆盖 | 5个测试阶段，20+ 验证点 |

---

## 接口验证流程（需在本地 Node 环境运行验证）

### 核心验证目标

1. **库存扣减的一致性**：下单后库存必须减少，不能出现下单后库存还是原来的情况
2. **价格计算的安全性**：订单金额必须由后端计算，不相信前端传来的价格
3. **订单状态的正确性**：已送达订单不能取消回滚库存

---

### 验证流程 1: 正常下单 - 库存扣减

**目的**：验证下单后库存正确扣减

#### 步骤

**1. 查询下单前的库存**
```bash
curl http://localhost:3000/api/products
```

**预期输出**（找到"新鲜苹果"的库存）：
```json
[
  {
    "id": 1,
    "name": "新鲜苹果",
    "price": 9.9,
    "stock": 100,
    "category": "水果"
  }
]
```

**记录**：苹果初始库存 = 100

**2. 提交订单（购买5个苹果）**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "张三",
    "customerPhone": "13800138000",
    "customerAddress": "北京市朝阳区",
    "items": [
      {"productId": 1, "quantity": 5}
    ]
  }'
```

**预期输出**：
```json
{
  "id": 1,
  "orderNumber": "ORD20260502...",
  "totalAmount": "49.5",
  "status": "pending",
  "OrderItems": [
    {
      "productId": 1,
      "quantity": 5,
      "price": "9.9"
    }
  ]
}
```

**验证点**：
- `totalAmount` = 49.5 (9.9 × 5) （预期：后端计算正确）
- 即使前端传入 `"price": 0.01`，后端也会忽略，使用数据库中的价格

**3. 查询下单后的库存**
```bash
curl http://localhost:3000/api/products
```

**预期输出**：
```json
[
  {
    "id": 1,
    "name": "新鲜苹果",
    "stock": 95,
    ...
  }
]
```

**验证**：100 - 5 = 95 （预期：库存正确扣减）

---

### 验证流程 2: 取消订单 - 库存回滚

**目的**：验证取消订单后库存正确恢复

#### 步骤

**1. 确认当前库存**
```bash
curl http://localhost:3000/api/products
```

**记录**：苹果当前库存 = 95

**2. 取消订单（订单ID=1）**
```bash
curl -X PUT http://localhost:3000/api/orders/1/status \
  -H "Content-Type: application/json" \
  -d '{"status": "cancelled"}'
```

**预期输出**：
```json
{
  "id": 1,
  "status": "cancelled",
  ...
}
```

**3. 验证库存恢复**
```bash
curl http://localhost:3000/api/products
```

**预期输出**：
```json
[
  {
    "id": 1,
    "name": "新鲜苹果",
    "stock": 100,
    ...
  }
]
```

**验证**：95 + 5 = 100 （预期：库存正确回滚）

---

### 验证流程 3: 异常场景 - 库存不足

**目的**：验证库存不足时拒绝下单

#### 步骤

**1. 查看商品库存（假设苹果当前库存=100）**

**2. 尝试下单超过库存的数量**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "测试",
    "customerPhone": "13800138000",
    "customerAddress": "测试地址",
    "items": [
      {"productId": 1, "quantity": 999}
    ]
  }'
```

**预期输出**（状态码 400）：
```json
{
  "error": "商品 \"新鲜苹果\" 库存不足，当前库存: 100"
}
```

**3. 验证库存未变化**
```bash
curl http://localhost:3000/api/products
```

**预期**：苹果库存仍为 100 （预期：库存未被错误扣减）

---

### 验证流程 4: 异常场景 - 非法数量

**目的**：验证数量为0、负数、小数时拒绝下单

#### 测试用例

**场景A: 数量为0**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "测试",
    "customerPhone": "13800138000",
    "customerAddress": "测试地址",
    "items": [{"productId": 1, "quantity": 0}]
  }'
```
**预期**：状态码 400，错误信息包含"商品数量必须是正整数"

**场景B: 数量为负数**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "测试",
    "customerPhone": "13800138000",
    "customerAddress": "测试地址",
    "items": [{"productId": 1, "quantity": -5}]
  }'
```
**预期**：状态码 400

**场景C: 数量为小数**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "测试",
    "customerPhone": "13800138000",
    "customerAddress": "测试地址",
    "items": [{"productId": 1, "quantity": 2.5}]
  }'
```
**预期**：状态码 400

---

### 验证流程 5: 订单状态流转

**目的**：验证已送达订单不能取消回滚库存

#### 步骤

**1. 创建一个订单**
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "状态测试",
    "customerPhone": "13800138000",
    "customerAddress": "测试地址",
    "items": [{"productId": 1, "quantity": 1}]
  }'
```

**记录**：订单ID（假设为2），苹果初始库存100，下单后应为99

**2. 状态流转：pending → paid → shipped → delivered**
```bash
# pending → paid
curl -X PUT http://localhost:3000/api/orders/2/status \
  -H "Content-Type: application/json" \
  -d '{"status": "paid"}'

# paid → shipped
curl -X PUT http://localhost:3000/api/orders/2/status \
  -H "Content-Type: application/json" \
  -d '{"status": "shipped"}'

# shipped → delivered
curl -X PUT http://localhost:3000/api/orders/2/status \
  -H "Content-Type: application/json" \
  -d '{"status": "delivered"}'
```

**3. 尝试取消已送达的订单**
```bash
curl -X PUT http://localhost:3000/api/orders/2/status \
  -H "Content-Type: application/json" \
  -d '{"status": "cancelled"}'
```

**预期输出**（状态码 400）：
```json
{
  "error": "已送达的订单不能修改状态"
}
```

**4. 验证库存未被回滚**
```bash
curl http://localhost:3000/api/products
```

**预期**：苹果库存仍为 99 （预期：已送达订单的库存不会被错误回滚）

---

### 运行自动化测试脚本

所有上述验证流程已封装在 `test-api.js` 中。

#### 运行命令：

```bash
# 必须在项目根目录运行
node test-api.js
```

#### 预期输出格式（关键部分）：

**阶段1 - 初始库存（下单前）**：
```
═ 阶段1: 基础测试 - 商品列表 ════════════════════════════════
  ℹ️ 初始库存状态:
    ┌─────────────────────────────────────────────────────────┐
    │ 商品名称          │ 商品ID │  价格  │  当前库存  │
    ├─────────────────────────────────────────────────────────┤
    │ 新鲜苹果           │ 1      │   9.9 │      100 │  ← 下单前
    │ 有机鸡蛋           │ 2      │  29.9 │       50 │  ← 下单前
    └─────────────────────────────────────────────────────────┘
```

**阶段2 - 下单后库存**：
```
═ 阶段2: 核心测试 - 库存扣减与价格计算 ════════════════════════
  ✅ 订单创建成功
  ✅ 订单金额由后端计算（不相信前端价格）
  ℹ️ 下单后库存状态:
    ┌─────────────────────────────────────────────────────────┐
    │ 商品名称          │ 商品ID │  价格  │  当前库存  │
    ├─────────────────────────────────────────────────────────┤
    │ 新鲜苹果           │ 1      │   9.9 │       97 │  ← 100 - 3 = 97
    │ 有机鸡蛋           │ 2      │  29.9 │       48 │  ← 50 - 2 = 48
    └─────────────────────────────────────────────────────────┘
```

**阶段3 - 取消后库存（回滚验证）**：
```
═ 阶段3: 核心测试 - 取消订单库存回滚 ════════════════════════
  ✅ 订单取消成功
  ℹ️ 取消订单后库存状态:
    ┌─────────────────────────────────────────────────────────┐
    │ 商品名称          │ 商品ID │  价格  │  当前库存  │
    ├─────────────────────────────────────────────────────────┤
    │ 新鲜苹果           │ 1      │   9.9 │      100 │  ← 97 + 3 = 100
    │ 有机鸡蛋           │ 2      │  29.9 │       50 │  ← 48 + 2 = 50
    └─────────────────────────────────────────────────────────┘
```

**断言失败时的输出（立即退出）**：
```
  ❌ 新鲜苹果 库存正确扣减
     期望: 97, 实际: 100

  ❌ 测试失败，立即退出
```

---

## 技术架构

### 后端
- **框架**: Node.js + Express
- **数据库**: SQLite + Sequelize ORM
- **关键特性**: 
  - 数据库事务确保库存操作原子性
  - 订单金额从数据库查询商品价格后计算（不相信前端）
  - 严格的数量验证（必须是正整数）

### 前端
- **框架**: Vue 3 + Vite
- **UI组件**: Element Plus
- **状态管理**: 简单的 reactive store（购物车）

### 订单状态流转
```
pending (待付款) → paid (已付款) → shipped (已发货) → delivered (已送达)
     ↓
  cancelled (已取消) ← 只能从 pending/paid/shipped 取消
```

**规则**：
- 已送达 (delivered) 的订单不能取消（防止库存被错误回滚）
- 已取消 (cancelled) 的订单不能修改状态
- 取消订单时自动回滚库存

---

## 项目结构

```
community_group_buying_system/
├── backend/
│   ├── models/           # 数据模型
│   │   ├── Product.js    # 商品模型
│   │   ├── Order.js      # 订单模型
│   │   ├── OrderItem.js  # 订单项模型
│   │   └── index.js      # 模型关系
│   ├── routes/
│   │   ├── products.js   # 商品API
│   │   └── orders.js     # 订单API（核心库存逻辑）
│   ├── database.js       # 数据库连接
│   ├── server.js         # 服务入口
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── views/        # 页面组件
│   │   ├── api/          # API调用
│   │   ├── stores/       # 状态管理
│   │   └── router/       # 路由
│   └── package.json
├── test-api.js           # 自动化测试脚本
└── README.md
```
