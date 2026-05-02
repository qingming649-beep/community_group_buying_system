<template>
  <div class="product-list">
    <h2>🛒 商品列表</h2>
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :md="8" :lg="6" v-for="product in products" :key="product.id">
        <el-card class="product-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="product-name">{{ product.name }}</span>
              <el-tag v-if="product.stock === 0" type="danger" size="small">已售罄</el-tag>
              <el-tag v-else-if="product.stock < 10" type="warning" size="small">库存紧张</el-tag>
            </div>
          </template>
          <div class="product-info">
            <p class="product-desc">{{ product.description || '暂无描述' }}</p>
            <div class="product-meta">
              <el-tag type="info" size="small">{{ product.category || '其他' }}</el-tag>
              <span class="stock">库存: {{ product.stock }}</span>
            </div>
            <div class="product-price">
              <span class="price">¥{{ product.price }}</span>
            </div>
          </div>
          <template #footer>
            <div class="card-footer">
              <el-input-number
                v-model="product.quantity"
                :min="1"
                :max="product.stock"
                size="small"
                :disabled="product.stock === 0"
              />
              <el-button
                type="primary"
                size="small"
                :disabled="product.stock === 0"
                @click="addToCart(product)"
              >
                加入购物车
              </el-button>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { productApi } from '../api';
import { useCartStore } from '../stores/cart';

const products = ref([]);
const cartStore = useCartStore();

const loadProducts = async () => {
  try {
    const response = await productApi.getAll();
    products.value = response.data.map(p => ({
      ...p,
      quantity: 1
    }));
  } catch (error) {
    ElMessage.error('加载商品失败: ' + (error.response?.data?.error || error.message));
  }
};

const addToCart = (product) => {
  if (product.stock === 0) {
    ElMessage.warning('该商品已售罄');
    return;
  }
  if (product.quantity > product.stock) {
    ElMessage.warning(`库存不足，当前库存: ${product.stock}`);
    return;
  }
  cartStore.addItem(product, product.quantity);
  ElMessage.success(`已将 ${product.quantity} 件"${product.name}"加入购物车`);
};

onMounted(() => {
  loadProducts();
});
</script>

<style scoped>
.product-list {
  max-width: 1400px;
  margin: 0 auto;
}

.product-list h2 {
  margin-bottom: 20px;
  color: #303133;
}

.product-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-name {
  font-weight: bold;
  font-size: 16px;
  color: #303133;
}

.product-info {
  min-height: 120px;
}

.product-desc {
  color: #606266;
  font-size: 14px;
  margin-bottom: 10px;
  line-height: 1.5;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.stock {
  font-size: 13px;
  color: #909399;
}

.product-price {
  text-align: center;
}

.price {
  font-size: 24px;
  font-weight: bold;
  color: #e6a23c;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
