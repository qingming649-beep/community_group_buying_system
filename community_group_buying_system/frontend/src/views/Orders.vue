<template>
  <div class="orders-page">
    <h2>📋 我的订单</h2>
    
    <el-empty v-if="orders.length === 0" description="暂无订单" />
    
    <template v-else>
      <el-card v-for="order in orders" :key="order.id" class="order-card" shadow="hover">
        <template #header>
          <div class="order-header">
            <div class="order-info">
              <span class="order-number">订单号: {{ order.orderNumber }}</span>
              <span class="order-date">{{ formatDate(order.createdAt) }}</span>
            </div>
            <el-tag :type="getStatusType(order.status)" size="large">
              {{ getStatusText(order.status) }}
            </el-tag>
          </div>
        </template>
        
        <el-table :data="order.OrderItems" style="width: 100%" size="small">
          <el-table-column prop="Product.name" label="商品名称" width="200">
            <template #default="scope">
              {{ scope.row.Product?.name || '未知商品' }}
            </template>
          </el-table-column>
          <el-table-column prop="price" label="单价" width="120">
            <template #default="scope">
              ¥{{ scope.row.price }}
            </template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="100" />
          <el-table-column label="小计" width="120">
            <template #default="scope">
              ¥{{ (scope.row.price * scope.row.quantity).toFixed(2) }}
            </template>
          </el-table-column>
        </el-table>
        
        <div class="order-footer">
          <div class="customer-info">
            <span>收货人: {{ order.customerName }}</span>
            <span>电话: {{ order.customerPhone }}</span>
            <span>地址: {{ order.customerAddress }}</span>
          </div>
          <div class="order-amount">
            <span>订单金额: <strong>¥{{ order.totalAmount }}</strong></span>
          </div>
        </div>
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { orderApi } from '../api';

const orders = ref([]);

const loadOrders = async () => {
  try {
    const response = await orderApi.getAll();
    orders.value = response.data;
  } catch (error) {
    ElMessage.error('加载订单失败: ' + (error.response?.data?.error || error.message));
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getStatusText = (status) => {
  const statusMap = {
    pending: '待付款',
    paid: '已付款',
    shipped: '已发货',
    delivered: '已送达',
    cancelled: '已取消'
  };
  return statusMap[status] || status;
};

const getStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    paid: 'primary',
    shipped: 'info',
    delivered: 'success',
    cancelled: 'danger'
  };
  return typeMap[status] || 'info';
};

onMounted(() => {
  loadOrders();
});
</script>

<style scoped>
.orders-page {
  max-width: 1200px;
  margin: 0 auto;
}

.orders-page h2 {
  margin-bottom: 20px;
  color: #303133;
}

.order-card {
  margin-bottom: 20px;
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.order-info {
  display: flex;
  gap: 20px;
}

.order-number {
  font-weight: bold;
  color: #409eff;
}

.order-date {
  color: #909399;
  font-size: 14px;
}

.order-footer {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.customer-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 14px;
  color: #606266;
}

.order-amount {
  font-size: 18px;
}

.order-amount strong {
  color: #e6a23c;
  font-size: 24px;
}
</style>
